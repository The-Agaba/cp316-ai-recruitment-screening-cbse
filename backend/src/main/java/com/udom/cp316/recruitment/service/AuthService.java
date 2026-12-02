package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.component.api.EmailNotificationComponent;
import com.udom.cp316.recruitment.dto.AuthDtos.AuthResponse;
import com.udom.cp316.recruitment.dto.AuthDtos.LoginRequest;
import com.udom.cp316.recruitment.dto.AuthDtos.RegisterRequest;
import com.udom.cp316.recruitment.dto.AuthDtos.VerificationResponse;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.entity.UserRole;
import com.udom.cp316.recruitment.exception.AuthenticationFailureException;
import com.udom.cp316.recruitment.repository.UserRepository;
import com.udom.cp316.recruitment.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailNotificationComponent emailNotifier;
    private final String frontendUrl;
    private final boolean requireVerifiedEmail;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider,
            EmailNotificationComponent emailNotifier,
            @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl,
            @Value("${app.auth.require-verified-email:false}") boolean requireVerifiedEmail
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.emailNotifier = emailNotifier;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.requireVerifiedEmail = requireVerifiedEmail;
    }

    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        } catch (AuthenticationException ex) {
            throw new AuthenticationFailureException("Invalid email or password for account: " + request.email(), ex);
        }

        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new AuthenticationFailureException("Account not found: " + request.email()));

        if (requireVerifiedEmail && !user.isEmailVerified()) {
            throw new AuthenticationFailureException(
                    "Please verify your email address before signing in. Check your inbox for the verification link.");
        }

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getFullName());
        return new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole().name(), user.isEmailVerified(), null);
    }

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new IllegalArgumentException("An account with email '" + request.email() + "' already exists.");
        }

        UserRole role = UserRole.CANDIDATE;
        if (request.role() != null && !request.role().isBlank()) {
            UserRole requestedRole;
            try {
                requestedRole = UserRole.valueOf(request.role().trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Unsupported role '" + request.role() + "'. Public registration supports CANDIDATE.");
            }
            if (requestedRole == UserRole.RECRUITER) {
                throw new AccessDeniedException(
                        "Self-registration as RECRUITER is disabled. Register as CANDIDATE or sign in with a provisioned recruiter account.");
            }
            role = requestedRole;
        }

        String verificationToken = UUID.randomUUID().toString();
        User user = new User(
                request.fullName().trim(),
                request.email().trim().toLowerCase(Locale.ROOT),
                passwordEncoder.encode(request.password()),
                role
        );
        user.setEmailVerified(false);
        user.setVerificationToken(verificationToken);
        user.setVerificationTokenExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
        userRepository.save(user);

        String notice = sendVerificationSafely(user, verificationToken);

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getFullName());
        return new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole().name(), user.isEmailVerified(), notice);
    }

    public VerificationResponse verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new IllegalArgumentException("Verification token is required.");
        }
        User user = userRepository.findByVerificationToken(rawToken.trim())
                .orElseThrow(() -> new IllegalArgumentException("Verification link is invalid or has already been used."));

        if (user.getVerificationTokenExpiresAt() != null
                && user.getVerificationTokenExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Verification link has expired. Please request a fresh verification email.");
        }

        user.setEmailVerified(true);
        user.setVerificationToken(null);
        user.setVerificationTokenExpiresAt(null);
        userRepository.save(user);

        return new VerificationResponse(
                true,
                "Email verified successfully for " + user.getEmail() + ".",
                user.getEmail()
        );
    }

    public VerificationResponse resendVerification(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found for email: " + email));

        if (user.isEmailVerified()) {
            return new VerificationResponse(true, "Email address is already verified.", user.getEmail());
        }

        String freshToken = UUID.randomUUID().toString();
        user.setVerificationToken(freshToken);
        user.setVerificationTokenExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
        userRepository.save(user);

        String detail = sendVerificationSafely(user, freshToken);
        return new VerificationResponse(false, detail, user.getEmail());
    }

    private String sendVerificationSafely(User user, String token) {
        String link = frontendUrl + "/verify-email?token=" + token;
        try {
            emailNotifier.sendEmailVerification(user.getEmail(), user.getFullName(), link);
            return "Verification email sent to " + user.getEmail() + ".";
        } catch (Exception ex) {
            log.warn("Failed to deliver verification email to {}: {}", user.getEmail(), ex.getMessage());
            return "Account created, but email delivery failed in current mail setup: " + ex.getMessage();
        }
    }
}
