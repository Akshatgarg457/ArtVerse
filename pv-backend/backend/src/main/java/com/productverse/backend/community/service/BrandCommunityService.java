package com.productverse.backend.community.service;

import com.productverse.backend.brand.dto.BrandCommunitySummaryDto;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.community.dto.CommentDto;
import com.productverse.backend.community.dto.CommunityDesignDetailDto;
import com.productverse.backend.community.dto.DesignLikerDto;
import com.productverse.backend.community.dto.FeedItemDto;
import com.productverse.backend.community.entity.DesignComment;
import com.productverse.backend.community.entity.DesignLike;
import com.productverse.backend.community.repository.DesignCommentRepository;
import com.productverse.backend.community.repository.DesignLikeRepository;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BrandCommunityService {

    private final DesignRepository designRepository;
    private final DesignLikeRepository likeRepository;
    private final DesignCommentRepository commentRepository;
    private final UserService userService;

    public BrandCommunityService(DesignRepository designRepository,
                                 DesignLikeRepository likeRepository,
                                 DesignCommentRepository commentRepository,
                                 UserService userService) {
        this.designRepository = designRepository;
        this.likeRepository = likeRepository;
        this.commentRepository = commentRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedItemDto> designs(String brandEmail, Pageable pageable) {
        Long brandId = brandId(brandEmail);
        Page<FeedItemDto> page = designRepository
                .findBrandProductDesigns(brandId, DesignStatus.PUBLISHED, pageable)
                .map(this::toFeedItem);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public BrandCommunitySummaryDto summary(String brandEmail) {
        Long brandId = brandId(brandEmail);
        return new BrandCommunitySummaryDto(
                designRepository.countBrandProductDesigns(brandId, DesignStatus.PUBLISHED),
                likeRepository.countBrandLikes(brandId),
                commentRepository.countBrandComments(brandId),
                designRepository.countBrandRemixes(brandId));
    }

    @Transactional(readOnly = true)
    public CommunityDesignDetailDto designDetail(String brandEmail, Long designId) {
        Long brandId = brandId(brandEmail);
        Design design = designRepository.findById(designId)
                .filter(d -> d.getStatus() == DesignStatus.PUBLISHED)
                .filter(d -> d.getProduct() != null
                        && d.getProduct().getBrand() != null
                        && brandId.equals(d.getProduct().getBrand().getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Design", designId));
        return toDetail(design);
    }

    private Long brandId(String email) {
        User user = userService.findByEmailOrThrow(email);
        return user.getId();
    }

    private CommunityDesignDetailDto toDetail(Design design) {
        List<DesignLikerDto> likers = likeRepository.findLikers(design.getId()).stream()
                .map(this::toLiker)
                .toList();
        List<CommentDto> comments = commentRepository.findActiveListByDesignId(design.getId()).stream()
                .map(this::toCommentDto)
                .toList();
        return new CommunityDesignDetailDto(toFeedItem(design), likers, comments);
    }

    private DesignLikerDto toLiker(DesignLike like) {
        User user = like.getUser();
        return new DesignLikerDto(user.getId(), user.getDisplayName(), user.getAvatarUrl(), like.getCreatedAt());
    }

    private FeedItemDto toFeedItem(Design d) {
        return new FeedItemDto(
                d.getId(), d.getName(), d.getDescription(),
                d.getOwner().getId(), d.getOwner().getDisplayName(), d.getOwner().getAvatarUrl(),
                d.getProduct() != null ? d.getProduct().getId() : null,
                d.getProduct() != null ? d.getProduct().getName() : null,
                d.getFrontPreviewUrl(), d.getBackPreviewUrl(),
                likeRepository.countByDesignId(d.getId()),
                commentRepository.countByDesignIdAndDeletedFalse(d.getId()),
                designRepository.countByOriginalDesignId(d.getId()),
                d.getOriginalDesign() != null ? d.getOriginalDesign().getId() : null,
                d.getCreatedAt());
    }

    private CommentDto toCommentDto(DesignComment c) {
        return new CommentDto(
                c.getId(), c.getDesign().getId(),
                c.getUser().getId(), c.getUser().getDisplayName(), c.getUser().getAvatarUrl(),
                c.getContent(), c.getCreatedAt(), c.getUpdatedAt());
    }
}
