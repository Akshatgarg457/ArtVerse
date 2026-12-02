package com.productverse.backend.community.dto;

public record LikeStatusDto(
        Long designId,
        long likeCount,
        boolean likedByCurrentUser
) {}
