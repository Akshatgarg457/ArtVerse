package com.productverse.backend.design.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.design.dto.CreateDesignRequest;
import com.productverse.backend.design.dto.DesignDto;
import com.productverse.backend.design.service.DesignService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/designs")
@Tag(name = "Designs", description = "Product design management")
public class DesignController {

    private final DesignService designService;

    public DesignController(DesignService designService) {
        this.designService = designService;
    }

    @GetMapping("/images/{token}")
    @Operation(summary = "Read a saved design preview image")
    public ResponseEntity<byte[]> getPreview(@PathVariable String token) {
        var preview = designService.getPreview(token);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(preview.getContentType()))
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                .body(preview.getImageData());
    }

    @PostMapping
    @Operation(summary = "Create a new design")
    public ResponseEntity<ApiResponse<DesignDto>> createDesign(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody CreateDesignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Design created", designService.createDesign(user.getUsername(), request)));
    }

    @GetMapping("/my")
    @Operation(summary = "List current user's designs")
    public ResponseEntity<ApiResponse<PageResponse<DesignDto>>> getMyDesigns(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 50));
        return ResponseEntity.ok(ApiResponse.ok(designService.getMyDesigns(user.getUsername(), pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a design by ID (owner or admin for private, anyone for public)")
    public ResponseEntity<ApiResponse<DesignDto>> getDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        if (user != null) {
            return ResponseEntity.ok(ApiResponse.ok(designService.getDesignById(user.getUsername(), id)));
        }
        return ResponseEntity.ok(ApiResponse.ok(designService.getPublicDesign(id)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a design")
    public ResponseEntity<ApiResponse<DesignDto>> updateDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateDesignRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(designService.updateDesign(user.getUsername(), id, request)));
    }

    @PostMapping("/{id}/publish")
    @Operation(summary = "Publish a design to the community")
    public ResponseEntity<ApiResponse<DesignDto>> publishDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(designService.publishDesign(user.getUsername(), id)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Archive (soft-delete) a design")
    public ResponseEntity<ApiResponse<Void>> deleteDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        designService.deleteDesign(user.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.message("Design archived"));
    }

    @PostMapping("/{id}/duplicate")
    @Operation(summary = "Duplicate a design")
    public ResponseEntity<ApiResponse<DesignDto>> duplicateDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Design duplicated", designService.duplicateDesign(user.getUsername(), id)));
    }

    @PostMapping("/{id}/remix")
    @Operation(summary = "Remix a published community design")
    public ResponseEntity<ApiResponse<DesignDto>> remixDesign(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateDesignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Remix created", designService.remixDesign(user.getUsername(), id, request)));
    }
}
