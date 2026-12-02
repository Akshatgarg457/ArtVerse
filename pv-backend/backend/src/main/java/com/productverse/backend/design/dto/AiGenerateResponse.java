package com.productverse.backend.design.dto;

public record AiGenerateResponse(
        String imageUrl,
        String provider,
        String prompt
) {}
