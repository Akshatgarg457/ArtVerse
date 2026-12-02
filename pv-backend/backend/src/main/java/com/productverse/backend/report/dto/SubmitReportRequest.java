package com.productverse.backend.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SubmitReportRequest(
        @NotBlank(message = "Content type is required")
        String contentType,

        @NotNull(message = "Content id is required")
        Long contentId,

        @NotBlank(message = "Reason is required")
        @Size(max = 100)
        String reason,

        @Size(max = 1000)
        String details
) {}
