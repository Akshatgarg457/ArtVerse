package com.productverse.backend.report.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.report.dto.ReportDto;
import com.productverse.backend.report.dto.SubmitReportRequest;
import com.productverse.backend.report.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/reports")
@Tag(name = "Reports", description = "Report abusive or inappropriate content")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    @Operation(summary = "Submit a content report")
    public ResponseEntity<ApiResponse<ReportDto>> submit(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody SubmitReportRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Report submitted", reportService.submit(user.getUsername(), request)));
    }
}
