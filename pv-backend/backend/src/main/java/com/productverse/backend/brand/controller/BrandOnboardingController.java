package com.productverse.backend.brand.controller;

import com.productverse.backend.auth.dto.AuthResponse;
import com.productverse.backend.brand.dto.RegisterBrandRequest;
import com.productverse.backend.brand.service.BrandService;
import com.productverse.backend.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/brands")
@Tag(name = "Brand Onboarding", description = "Public brand application registration")
public class BrandOnboardingController {

    private final BrandService brandService;

    public BrandOnboardingController(BrandService brandService) {
        this.brandService = brandService;
    }

    @PostMapping("/register")
    @Operation(summary = "Apply for a brand account (creates a pending application)")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterBrandRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Brand application submitted",
                        brandService.register(request)));
    }
}
