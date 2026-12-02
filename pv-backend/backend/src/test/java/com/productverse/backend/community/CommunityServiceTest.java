package com.productverse.backend.community;

import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.community.dto.CreateCommentRequest;
import com.productverse.backend.community.entity.DesignComment;
import com.productverse.backend.community.entity.DesignLike;
import com.productverse.backend.community.repository.CommunityFeedRepository;
import com.productverse.backend.community.repository.DesignCommentRepository;
import com.productverse.backend.community.repository.DesignLikeRepository;
import com.productverse.backend.community.service.CommunityService;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommunityServiceTest {

    @Mock private DesignRepository designRepository;
    @Mock private DesignLikeRepository likeRepository;
    @Mock private DesignCommentRepository commentRepository;
    @Mock private CommunityFeedRepository feedRepository;
    @Mock private UserService userService;

    private CommunityService communityService;

    @BeforeEach
    void setUp() {
        communityService = new CommunityService(
                designRepository, likeRepository, commentRepository,
                feedRepository, userService
        );
    }

    // ── Likes ─────────────────────────────────────────────────────────────────

    @Test
    void toggleLike_addLikeWhenNotLiked() {
        User user = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(designRepository.findById(10L)).thenReturn(Optional.of(design));
        when(likeRepository.existsByDesignIdAndUserId(10L, 1L)).thenReturn(false);
        when(likeRepository.save(any(DesignLike.class))).thenAnswer(inv -> inv.getArgument(0));
        when(likeRepository.countByDesignId(10L)).thenReturn(1L);

        var result = communityService.toggleLike("user@example.com", 10L);

        assertThat(result.likedByCurrentUser()).isTrue();
        assertThat(result.likeCount()).isEqualTo(1L);
        verify(likeRepository).save(any(DesignLike.class));
    }

    @Test
    void toggleLike_removeLikeWhenAlreadyLiked() {
        User user = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(designRepository.findById(10L)).thenReturn(Optional.of(design));
        when(likeRepository.existsByDesignIdAndUserId(10L, 1L)).thenReturn(true);
        when(likeRepository.countByDesignId(10L)).thenReturn(0L);

        var result = communityService.toggleLike("user@example.com", 10L);

        assertThat(result.likedByCurrentUser()).isFalse();
        assertThat(result.likeCount()).isEqualTo(0L);
        verify(likeRepository).deleteByDesignIdAndUserId(10L, 1L);
    }

    @Test
    void toggleLike_draftDesignThrowsNotFound() {
        User user = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.DRAFT, buildUser(2L, UserRole.CUSTOMER));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(designRepository.findById(10L)).thenReturn(Optional.of(design));

        assertThatThrownBy(() -> communityService.toggleLike("user@example.com", 10L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── Comments ─────────────────────────────────────────────────────────────

    @Test
    void addComment_onPublishedDesignSucceeds() {
        User user = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(designRepository.findById(10L)).thenReturn(Optional.of(design));
        when(commentRepository.save(any(DesignComment.class))).thenAnswer(inv -> {
            DesignComment c = inv.getArgument(0);
            c.setId(1L);
            return c;
        });

        var result = communityService.addComment(
                "user@example.com", 10L,
                new CreateCommentRequest("Great design!"));

        assertThat(result.content()).isEqualTo("Great design!");
        assertThat(result.userId()).isEqualTo(1L);
    }

    @Test
    void deleteComment_ownerCanDelete() {
        User owner = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));
        DesignComment comment = buildComment(1L, design, owner);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(owner);
        when(commentRepository.findById(1L)).thenReturn(Optional.of(comment));

        communityService.deleteComment("user@example.com", 10L, 1L);

        verify(commentRepository).save(argThat(DesignComment::isDeleted));
    }

    @Test
    void deleteComment_nonOwnerNonAdminThrows() {
        User owner = buildUser(1L, UserRole.CUSTOMER);
        User other = buildUser(99L, UserRole.CUSTOMER);
        other.setEmail("other@example.com");
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));
        DesignComment comment = buildComment(1L, design, owner);

        when(userService.findByEmailOrThrow("other@example.com")).thenReturn(other);
        when(commentRepository.findById(1L)).thenReturn(Optional.of(comment));

        assertThatThrownBy(() ->
                communityService.deleteComment("other@example.com", 10L, 1L))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void deleteComment_adminCanDeleteAnyComment() {
        User admin = buildUser(99L, UserRole.ADMIN);
        admin.setEmail("admin@example.com");
        User commentOwner = buildUser(1L, UserRole.CUSTOMER);
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));
        DesignComment comment = buildComment(1L, design, commentOwner);

        when(userService.findByEmailOrThrow("admin@example.com")).thenReturn(admin);
        when(commentRepository.findById(1L)).thenReturn(Optional.of(comment));

        communityService.deleteComment("admin@example.com", 10L, 1L);
        verify(commentRepository).save(argThat(DesignComment::isDeleted));
    }

    @Test
    void updateComment_nonOwnerThrows() {
        User owner = buildUser(1L, UserRole.CUSTOMER);
        User other = buildUser(99L, UserRole.CUSTOMER);
        other.setEmail("other@example.com");
        Design design = buildDesign(10L, DesignStatus.PUBLISHED, buildUser(2L, UserRole.CUSTOMER));
        DesignComment comment = buildComment(1L, design, owner);

        when(userService.findByEmailOrThrow("other@example.com")).thenReturn(other);
        when(commentRepository.findById(1L)).thenReturn(Optional.of(comment));

        assertThatThrownBy(() ->
                communityService.updateComment("other@example.com", 10L, 1L,
                        new CreateCommentRequest("Updated")))
                .isInstanceOf(AccessDeniedException.class);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private User buildUser(Long id, UserRole role) {
        return User.builder()
                .id(id).email("user@example.com").displayName("User")
                .role(role).status(AccountStatus.ACTIVE).passwordHash("hash")
                .build();
    }

    private Design buildDesign(Long id, DesignStatus status, User owner) {
        Design d = new Design();
        d.setId(id);
        d.setOwner(owner);
        d.setName("Test Design");
        d.setStatus(status);
        return d;
    }

    private DesignComment buildComment(Long id, Design design, User user) {
        DesignComment c = new DesignComment();
        c.setId(id);
        c.setDesign(design);
        c.setUser(user);
        c.setContent("Original comment");
        c.setDeleted(false);
        return c;
    }
}
