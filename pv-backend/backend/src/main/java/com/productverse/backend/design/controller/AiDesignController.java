package com.productverse.backend.design.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.design.dto.AiGenerateRequest;
import com.productverse.backend.design.dto.AiGenerateResponse;
import com.productverse.backend.design.service.AiDesignService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/designs/ai")
@Tag(name = "AI Design", description = "AI-powered artwork generation (requires provider configuration)")
public class AiDesignController {

    private final AiDesignService aiDesignService;

    public AiDesignController(AiDesignService aiDesignService) {
        this.aiDesignService = aiDesignService;
    }

    @GetMapping("/status")
    @Operation(summary = "Check if AI generation is configured and available")
    public ResponseEntity<ApiResponse<Boolean>> getStatus() {
        return ResponseEntity.ok(ApiResponse.ok(aiDesignService.isConfigured()));
    }

    @PostMapping("/generate")
    @Operation(summary = "Generate artwork from a text prompt")
    public ResponseEntity<ApiResponse<AiGenerateResponse>> generate(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody AiGenerateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                aiDesignService.generateArtwork(user.getUsername(), request)));
    }
}
