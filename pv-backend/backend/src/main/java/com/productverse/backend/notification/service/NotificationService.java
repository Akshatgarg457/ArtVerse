package com.productverse.backend.notification.service;

import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.dto.NotificationDto;
import com.productverse.backend.notification.entity.Notification;
import com.productverse.backend.notification.repository.NotificationRepository;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void notifyUser(Long userId, String type, String title, String message, String link) {
        if (userId == null) {
            return;
        }
        if (!isTypeEnabled(userId, type)) {
            return;
        }
        notificationRepository.save(Notification.builder()
                .userId(userId)
                .type(type)
                .title(title)
                .message(message)
                .link(link)
                .read(false)
                .build());
    }

    private boolean isTypeEnabled(Long userId, String type) {
        boolean enabled = userRepository.findById(userId)
                .map(user -> switch (type == null ? "" : type) {
                    case "ORDER_UPDATE" -> user.isNotifyOrderUpdates();
                    default -> type != null && type.contains("REVIEW")
                            ? user.isNotifyReviewUpdates()
                            : user.isNotifyAccountUpdates();
                })
                .orElse(true);
        return enabled;
    }

    @Transactional
    public void notifyAdmins(String type, String title, String message, String link) {
        userRepository.findByRole(UserRole.ADMIN).forEach(admin ->
                notifyUser(admin.getId(), type, title, message, link));
    }

    public PageResponse<NotificationDto> list(Long userId, boolean unreadOnly, Pageable pageable) {
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(userId, pageable)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.of(page.map(this::toDto));
    }

    public long unreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", notificationId));
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndReadFalse(userId);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }

    private NotificationDto toDto(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                n.getLink(), n.isRead(), n.getCreatedAt());
    }
}
