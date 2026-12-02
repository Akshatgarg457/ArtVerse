package com.productverse.backend.report.dto;

import java.time.Instant;

public record ReportDto(
        Long id,
        Long reporterId,
        String contentType,
        Long contentId,
        String reason,
        String details,
        String status,
        String resolutionNote,
        Long reviewedById,
        Instant reviewedAt,
        Instant createdAt
) {}
