package com.productverse.backend.settings.dto;

import java.time.Instant;

public record PlatformSettingDto(
        Long id,
        String key,
        String value,
        String description,
        Instant updatedAt
) {}
