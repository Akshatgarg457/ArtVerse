package com.productverse.backend.notification.dto;

import java.time.Instant;

public record NotificationDto(
        Long id,
        String type,
        String title,
        String message,
        String link,
        boolean read,
        Instant createdAt
) {}
