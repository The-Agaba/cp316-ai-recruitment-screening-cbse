package com.udom.cp316.recruitment.controller;

import com.udom.cp316.recruitment.dto.AuthDtos.AuthResponse;
import com.udom.cp316.recruitment.dto.AuthDtos.LoginRequest;
import com.udom.cp316.recruitment.dto.AuthDtos.RegisterRequest;
import com.udom.cp316.recruitment.dto.AuthDtos.VerificationResponse;
import com.udom.cp316.recruitment.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @GetMapping("/verify-email")
    public ResponseEntity<VerificationResponse> verifyEmail(@RequestParam("token") String token) {
        return ResponseEntity.ok(authService.verifyEmail(token));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<VerificationResponse> resendVerification(
            @RequestParam(value = "email", required = false) String email,
            Principal principal
    ) {
        String targetEmail = (principal != null && principal.getName() != null && !principal.getName().isBlank())
                ? principal.getName()
                : email;
        if (targetEmail == null || targetEmail.isBlank()) {
            return ResponseEntity.badRequest().body(new VerificationResponse(false, "Email is required.", null));
        }
        return ResponseEntity.ok(authService.resendVerification(targetEmail));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, String>> me(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(Map.of("email", principal.getName()));
    }
}
