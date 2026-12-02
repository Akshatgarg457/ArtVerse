package com.productverse.backend.community.dto;

import java.time.Instant;

public record CommentDto(
        Long id,
        Long designId,
        Long userId,
        String userDisplayName,
        String userAvatarUrl,
        String content,
        Instant createdAt,
        Instant updatedAt
) {}
