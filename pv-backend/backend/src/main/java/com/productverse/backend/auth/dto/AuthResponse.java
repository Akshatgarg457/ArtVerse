package com.productverse.backend.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserInfo user
) {
    public record UserInfo(
            Long id,
            String email,
            String username,
            String displayName,
            String role,
            String status
    ) {}
}
