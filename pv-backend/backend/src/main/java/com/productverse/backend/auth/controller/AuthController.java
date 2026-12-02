package com.productverse.backend.auth.controller;

import com.productverse.backend.auth.dto.*;
import com.productverse.backend.auth.service.AuthService;
import com.productverse.backend.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register, login, and account management")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new user account")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Account created successfully", response));
    }

    @PostMapping("/login")
    @Operation(summary = "Login and receive a JWT access token")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout — client should discard the JWT token")
    public ResponseEntity<ApiResponse<Void>> logout() {
        // Stateless JWT: instruct client to discard token.
        // For added security, maintain a server-side token denylist if needed.
        return ResponseEntity.ok(ApiResponse.message("Logged out successfully"));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change password for the authenticated user")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userDetails.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.message("Password changed successfully"));
    }

    @GetMapping("/security-question")
    @Operation(summary = "Get the security question for an account (password recovery step 1)")
    public ResponseEntity<ApiResponse<SecurityQuestionResponse>> securityQuestion(
            @RequestParam String identifier) {
        return ResponseEntity.ok(ApiResponse.ok(
                new SecurityQuestionResponse(authService.securityQuestion(identifier))));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using the security answer (password recovery step 2)")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.message("Password reset successfully"));
    }

    @PutMapping("/security-question")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Set or update the security question for the signed-in user")
    public ResponseEntity<ApiResponse<Void>> updateSecurityQuestion(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UpdateSecurityQuestionRequest request) {
        authService.updateSecurityQuestion(userDetails.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.message("Security question updated"));
    }
}
