package com.productverse.backend.user.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.user.dto.PublicProfileDto;
import com.productverse.backend.user.dto.UpdateProfileRequest;
import com.productverse.backend.user.dto.UserProfileDto;
import com.productverse.backend.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "User profile management")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user profile")
    public ResponseEntity<ApiResponse<UserProfileDto>> getCurrentUser(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(
                ApiResponse.ok(userService.getCurrentUserProfile(userDetails.getUsername())));
    }

    @PatchMapping("/me")
    @Operation(summary = "Update current user profile")
    public ResponseEntity<ApiResponse<UserProfileDto>> updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(
                ApiResponse.ok(userService.updateProfile(userDetails.getUsername(), request)));
    }

    @GetMapping("/{userId}/profile")
    @Operation(summary = "Get public profile of a user")
    public ResponseEntity<ApiResponse<PublicProfileDto>> getPublicProfile(
            @PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getPublicProfile(userId)));
    }
}
