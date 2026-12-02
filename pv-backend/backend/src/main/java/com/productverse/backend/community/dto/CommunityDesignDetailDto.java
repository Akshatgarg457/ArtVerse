package com.productverse.backend.community.dto;

import java.util.List;

public record CommunityDesignDetailDto(
        FeedItemDto design,
        List<DesignLikerDto> likers,
        List<CommentDto> comments
) {}
