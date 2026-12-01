package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.dto.AuthDtos.AuthResponse;
import com.udom.cp316.recruitment.dto.AuthDtos.LoginRequest;
import com.udom.cp316.recruitment.dto.AuthDtos.RegisterRequest;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.entity.UserRole;
import com.udom.cp316.recruitment.exception.AuthenticationFailureException;
import com.udom.cp316.recruitment.repository.UserRepository;
import com.udom.cp316.recruitment.security.JwtTokenProvider;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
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

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getFullName());
        return new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole().name());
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

        User user = new User(
                request.fullName().trim(),
                request.email().trim().toLowerCase(Locale.ROOT),
                passwordEncoder.encode(request.password()),
                role
        );
        userRepository.save(user);

        String token = jwtTokenProvider.generateToken(user.getEmail(), user.getRole().name(), user.getFullName());
        return new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole().name());
    }
}
