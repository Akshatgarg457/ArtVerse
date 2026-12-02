package com.productverse.backend.brand.controller;

import com.productverse.backend.brand.dto.BrandCommunitySummaryDto;
import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.community.dto.CommunityDesignDetailDto;
import com.productverse.backend.community.dto.FeedItemDto;
import com.productverse.backend.community.service.BrandCommunityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/brand/community")
@PreAuthorize("hasRole('BRAND')")
@Tag(name = "Brand Community", description = "Community designs created on this brand's products")
public class BrandCommunityController {

    private final BrandCommunityService communityService;

    public BrandCommunityController(BrandCommunityService communityService) {
        this.communityService = communityService;
    }

    @GetMapping("/designs")
    @Operation(summary = "Published community designs for the brand's products")
    public ResponseEntity<ApiResponse<PageResponse<FeedItemDto>>> designs(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        return ResponseEntity.ok(ApiResponse.ok(communityService.designs(
                user.getUsername(),
                PageRequest.of(page, Math.min(size, 50), Sort.by("createdAt").descending()))));
    }

    @GetMapping("/designs/{designId}")
    @Operation(summary = "Community design detail with likers and comments")
    public ResponseEntity<ApiResponse<CommunityDesignDetailDto>> designDetail(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId) {
        return ResponseEntity.ok(ApiResponse.ok(
                communityService.designDetail(user.getUsername(), designId)));
    }

    @GetMapping("/summary")
    @Operation(summary = "Community engagement totals for the brand")
    public ResponseEntity<ApiResponse<BrandCommunitySummaryDto>> summary(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(communityService.summary(user.getUsername())));
    }
}
