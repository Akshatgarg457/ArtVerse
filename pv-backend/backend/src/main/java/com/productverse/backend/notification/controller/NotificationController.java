package com.productverse.backend.notification.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.dto.NotificationDto;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserService userService;

    public NotificationController(NotificationService notificationService, UserService userService) {
        this.notificationService = notificationService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<NotificationDto>>> list(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User user = userService.findByEmailOrThrow(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(notificationService.list(
                user.getId(), unreadOnly,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> unreadCount(@AuthenticationPrincipal UserDetails principal) {
        User user = userService.findByEmailOrThrow(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(notificationService.unreadCount(user.getId())));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@AuthenticationPrincipal UserDetails principal,
                                                      @PathVariable Long id) {
        User user = userService.findByEmailOrThrow(principal.getUsername());
        notificationService.markRead(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.message("Notification marked as read"));
    }

    @PostMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllRead(@AuthenticationPrincipal UserDetails principal) {
        User user = userService.findByEmailOrThrow(principal.getUsername());
        notificationService.markAllRead(user.getId());
        return ResponseEntity.ok(ApiResponse.message("All notifications marked as read"));
    }
}
