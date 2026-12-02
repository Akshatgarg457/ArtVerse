package com.productverse.backend.community.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.community.dto.*;
import com.productverse.backend.community.service.CommunityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/community")
@Tag(name = "Community", description = "Community feed, likes, comments, and remixes")
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    // ── Feed ─────────────────────────────────────────────────────────────────

    @GetMapping("/feed")
    @Operation(summary = "Get recent community designs feed")
    public ResponseEntity<ApiResponse<PageResponse<FeedItemDto>>> getRecentFeed(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.getRecentFeed(PageRequest.of(page, Math.min(size, 50)))));
    }

    @GetMapping("/feed/popular")
    @Operation(summary = "Get popular community designs feed")
    public ResponseEntity<ApiResponse<PageResponse<FeedItemDto>>> getPopularFeed(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.getPopularFeed(PageRequest.of(page, Math.min(size, 50)))));
    }

    @GetMapping("/feed/product/{productId}")
    @Operation(summary = "Get community designs for a specific product")
    public ResponseEntity<ApiResponse<PageResponse<FeedItemDto>>> getFeedByProduct(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.getFeedByProduct(productId,
                        PageRequest.of(page, Math.min(size, 50)))));
    }

    // ── Likes ────────────────────────────────────────────────────────────────

    @PostMapping("/designs/{designId}/like")
    @Operation(summary = "Toggle like on a published design")
    public ResponseEntity<ApiResponse<LikeStatusDto>> toggleLike(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.toggleLike(user.getUsername(), designId)));
    }

    @GetMapping("/designs/{designId}/like")
    @Operation(summary = "Get like count and current user like status")
    public ResponseEntity<ApiResponse<LikeStatusDto>> getLikeStatus(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.getLikeStatus(user.getUsername(), designId)));
    }

    // ── Comments ─────────────────────────────────────────────────────────────

    @GetMapping("/designs/{designId}/comments")
    @Operation(summary = "List comments on a published design")
    public ResponseEntity<ApiResponse<PageResponse<CommentDto>>> getComments(
            @PathVariable Long designId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.getComments(designId,
                        PageRequest.of(page, Math.min(size, 50), Sort.by("createdAt")))));
    }

    @PostMapping("/designs/{designId}/comments")
    @Operation(summary = "Add a comment to a published design")
    public ResponseEntity<ApiResponse<CommentDto>> addComment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId,
            @Valid @RequestBody CreateCommentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(communityService.addComment(user.getUsername(), designId, request)));
    }

    @PutMapping("/designs/{designId}/comments/{commentId}")
    @Operation(summary = "Edit your own comment")
    public ResponseEntity<ApiResponse<CommentDto>> updateComment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId,
            @PathVariable Long commentId,
            @Valid @RequestBody CreateCommentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.updateComment(user.getUsername(), designId, commentId, request)));
    }

    @DeleteMapping("/designs/{designId}/comments/{commentId}")
    @Operation(summary = "Delete a comment (owner or admin)")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId,
            @PathVariable Long commentId) {
        communityService.deleteComment(user.getUsername(), designId, commentId);
        return ResponseEntity.ok(ApiResponse.message("Comment deleted"));
    }
}
