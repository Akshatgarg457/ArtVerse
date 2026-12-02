package com.productverse.backend.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResolveReportRequest(
        @NotBlank(message = "Status is required")
        String status,

        @Size(max = 1000)
        String resolutionNote
) {}
