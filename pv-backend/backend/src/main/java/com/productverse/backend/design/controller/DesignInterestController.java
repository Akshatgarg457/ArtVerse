package com.productverse.backend.design.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.design.dto.CreateDesignInterestRequest;
import com.productverse.backend.design.dto.DesignInterestDto;
import com.productverse.backend.design.dto.ProposeLicenseTermsRequest;
import com.productverse.backend.design.service.DesignInterestService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/design-interests")
public class DesignInterestController {
    private final DesignInterestService service;

    public DesignInterestController(DesignInterestService service) { this.service = service; }

    @PostMapping("/designs/{designId}")
    public ResponseEntity<ApiResponse<DesignInterestDto>> expressInterest(
            @AuthenticationPrincipal UserDetails user, @PathVariable Long designId,
            @Valid @RequestBody CreateDesignInterestRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(service.expressInterest(user.getUsername(), designId, request)));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<DesignInterestDto>>> forOwner(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(service.forOwner(user.getUsername())));
    }

    @GetMapping("/brand")
    public ResponseEntity<ApiResponse<List<DesignInterestDto>>> forBrand(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(service.forBrand(user.getUsername())));
    }

    @PostMapping("/{interestId}/terms")
    public ResponseEntity<ApiResponse<DesignInterestDto>> proposeTerms(
            @AuthenticationPrincipal UserDetails user, @PathVariable Long interestId,
            @Valid @RequestBody ProposeLicenseTermsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(service.proposeTerms(user.getUsername(), interestId, request)));
    }

    @PostMapping("/{interestId}/decline")
    public ResponseEntity<ApiResponse<DesignInterestDto>> decline(
            @AuthenticationPrincipal UserDetails user, @PathVariable Long interestId) {
        return ResponseEntity.ok(ApiResponse.ok(service.decline(user.getUsername(), interestId)));
    }
}
