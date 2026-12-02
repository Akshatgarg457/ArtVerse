package com.productverse.backend.admin.service;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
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
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminCommunityService {

    private final DesignRepository designRepository;
    private final DesignLikeRepository likeRepository;
    private final DesignCommentRepository commentRepository;
    private final UserService userService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public AdminCommunityService(DesignRepository designRepository,
                                 DesignLikeRepository likeRepository,
                                 DesignCommentRepository commentRepository,
                                 UserService userService,
                                 AuditService auditService,
                                 NotificationService notificationService) {
        this.designRepository = designRepository;
        this.likeRepository = likeRepository;
        this.commentRepository = commentRepository;
        this.userService = userService;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public CommunityDesignDetailDto designDetail(Long designId) {
        Design design = designRepository.findById(designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design", designId));
        return toDetail(design);
    }

    @Transactional
    public void archiveDesign(String adminEmail, Long designId) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Design design = designRepository.findById(designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design", designId));

        if (design.getStatus() == DesignStatus.ARCHIVED) {
            throw new BusinessException("ALREADY_ARCHIVED", "This design is already removed from the community");
        }

        design.setStatus(DesignStatus.ARCHIVED);
        designRepository.save(design);

        auditService.record(admin.getId(), adminEmail, "COMMUNITY_DESIGN_ARCHIVED",
                "DESIGN", designId, "Design \"" + design.getName() + "\" removed from the community feed");

        notificationService.notifyUser(design.getOwner().getId(), "COMMUNITY_MODERATION",
                "Design removed from community",
                "\"" + design.getName() + "\" was removed from the community feed by a moderator.",
                "/designs");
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
