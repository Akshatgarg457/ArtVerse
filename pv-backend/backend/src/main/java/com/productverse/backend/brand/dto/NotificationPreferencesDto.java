package com.productverse.backend.brand.dto;

public record NotificationPreferencesDto(
        boolean orderUpdates,
        boolean reviewUpdates,
        boolean accountUpdates
) {}
