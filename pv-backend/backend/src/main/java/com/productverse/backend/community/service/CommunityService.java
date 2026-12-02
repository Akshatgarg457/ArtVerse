package com.productverse.backend.community.service;

import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.community.dto.*;
import com.productverse.backend.community.entity.DesignComment;
import com.productverse.backend.community.entity.DesignLike;
import com.productverse.backend.community.repository.CommunityFeedRepository;
import com.productverse.backend.community.repository.DesignCommentRepository;
import com.productverse.backend.community.repository.DesignLikeRepository;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommunityService {

    private final DesignRepository designRepository;
    private final DesignLikeRepository likeRepository;
    private final DesignCommentRepository commentRepository;
    private final CommunityFeedRepository feedRepository;
    private final UserService userService;

    public CommunityService(
            DesignRepository designRepository,
            DesignLikeRepository likeRepository,
            DesignCommentRepository commentRepository,
            CommunityFeedRepository feedRepository,
            UserService userService
    ) {
        this.designRepository = designRepository;
        this.likeRepository = likeRepository;
        this.commentRepository = commentRepository;
        this.feedRepository = feedRepository;
        this.userService = userService;
    }

    // ── Feed ──────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<FeedItemDto> getRecentFeed(Pageable pageable) {
        Page<FeedItemDto> page = feedRepository.findRecentPublished(pageable)
                .map(this::toFeedItem);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedItemDto> getPopularFeed(Pageable pageable) {
        Page<FeedItemDto> page = feedRepository.findPopularPublished(pageable)
                .map(this::toFeedItem);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedItemDto> getFeedByProduct(Long productId, Pageable pageable) {
        Page<FeedItemDto> page = feedRepository.findFeedByProduct(productId, pageable)
                .map(this::toFeedItem);
        return PageResponse.of(page);
    }

    // ── Likes ────────────────────────────────────────────────────────────────

    @Transactional
    public LikeStatusDto toggleLike(String userEmail, Long designId) {
        User user = userService.findByEmailOrThrow(userEmail);
        Design design = findPublishedOrThrow(designId);

        boolean liked = likeRepository.existsByDesignIdAndUserId(designId, user.getId());
        if (liked) {
            likeRepository.deleteByDesignIdAndUserId(designId, user.getId());
        } else {
            DesignLike like = DesignLike.builder().design(design).user(user).build();
            likeRepository.save(like);
        }
        long count = likeRepository.countByDesignId(designId);
        return new LikeStatusDto(designId, count, !liked);
    }

    @Transactional(readOnly = true)
    public LikeStatusDto getLikeStatus(String userEmail, Long designId) {
        findPublishedOrThrow(designId);
        User user = userService.findByEmailOrThrow(userEmail);
        long count = likeRepository.countByDesignId(designId);
        boolean liked = likeRepository.existsByDesignIdAndUserId(designId, user.getId());
        return new LikeStatusDto(designId, count, liked);
    }

    public long getLikeCount(Long designId) {
        return likeRepository.countByDesignId(designId);
    }

    // ── Comments ─────────────────────────────────────────────────────────────

    @Transactional
    public CommentDto addComment(String userEmail, Long designId, CreateCommentRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Design design = findPublishedOrThrow(designId);

        DesignComment comment = DesignComment.builder()
                .design(design)
                .user(user)
                .content(req.content().trim())
                .build();

        return toCommentDto(commentRepository.save(comment));
    }

    @Transactional(readOnly = true)
    public PageResponse<CommentDto> getComments(Long designId, Pageable pageable) {
        findPublishedOrThrow(designId);
        Page<CommentDto> page = commentRepository
                .findActiveByDesignId(designId, pageable)
                .map(this::toCommentDto);
        return PageResponse.of(page);
    }

    @Transactional
    public CommentDto updateComment(String userEmail, Long designId, Long commentId,
                                   CreateCommentRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        DesignComment comment = findCommentOrThrow(commentId, designId);
        assertCommentOwner(user, comment);
        comment.setContent(req.content().trim());
        return toCommentDto(commentRepository.save(comment));
    }

    @Transactional
    public void deleteComment(String userEmail, Long designId, Long commentId) {
        User user = userService.findByEmailOrThrow(userEmail);
        DesignComment comment = findCommentOrThrow(commentId, designId);
        // Owner or admin can delete
        boolean isAdmin = user.getRole() == UserRole.ADMIN;
        boolean isOwner = comment.getUser().getId().equals(user.getId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You cannot delete this comment");
        }
        comment.setDeleted(true);
        commentRepository.save(comment);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private Design findPublishedOrThrow(Long designId) {
        return designRepository.findById(designId)
                .filter(d -> d.getStatus() == DesignStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Design", designId));
    }

    private DesignComment findCommentOrThrow(Long commentId, Long designId) {
        DesignComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", commentId));
        if (!comment.getDesign().getId().equals(designId) || comment.isDeleted()) {
            throw new ResourceNotFoundException("Comment", commentId);
        }
        return comment;
    }

    private void assertCommentOwner(User user, DesignComment comment) {
        if (!comment.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You can only edit your own comments");
        }
    }

    private FeedItemDto toFeedItem(Design d) {
        long likeCount = likeRepository.countByDesignId(d.getId());
        long commentCount = commentRepository.countByDesignIdAndDeletedFalse(d.getId());
        long remixCount = designRepository.countByOriginalDesignId(d.getId());

        return new FeedItemDto(
                d.getId(), d.getName(), d.getDescription(),
                d.getOwner().getId(), d.getOwner().getDisplayName(), d.getOwner().getAvatarUrl(),
                d.getProduct() != null ? d.getProduct().getId() : null,
                d.getProduct() != null ? d.getProduct().getName() : null,
                d.getFrontPreviewUrl(), d.getBackPreviewUrl(),
                likeCount, commentCount, remixCount,
                d.getOriginalDesign() != null ? d.getOriginalDesign().getId() : null,
                d.getCreatedAt()
        );
    }

    private CommentDto toCommentDto(DesignComment c) {
        return new CommentDto(
                c.getId(), c.getDesign().getId(),
                c.getUser().getId(), c.getUser().getDisplayName(), c.getUser().getAvatarUrl(),
                c.getContent(), c.getCreatedAt(), c.getUpdatedAt()
        );
    }
}
