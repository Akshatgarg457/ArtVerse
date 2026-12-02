package com.productverse.backend.admin.controller;

import com.productverse.backend.admin.service.AdminCommunityService;
import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.community.dto.CommunityDesignDetailDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/community")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin Community", description = "Community design moderation")
public class AdminCommunityController {

    private final AdminCommunityService communityService;

    public AdminCommunityController(AdminCommunityService communityService) {
        this.communityService = communityService;
    }

    @GetMapping("/designs/{designId}")
    @Operation(summary = "Community design detail with likers and comments")
    public ResponseEntity<ApiResponse<CommunityDesignDetailDto>> designDetail(@PathVariable Long designId) {
        return ResponseEntity.ok(ApiResponse.ok(communityService.designDetail(designId)));
    }

    @PostMapping("/designs/{designId}/archive")
    @Operation(summary = "Remove a design from the community feed")
    public ResponseEntity<ApiResponse<Void>> archiveDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long designId) {
        communityService.archiveDesign(user.getUsername(), designId);
        return ResponseEntity.ok(ApiResponse.message("Design removed from the community"));
    }
}
