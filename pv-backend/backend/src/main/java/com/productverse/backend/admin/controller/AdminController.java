package com.productverse.backend.admin.controller;

import com.productverse.backend.admin.dto.AdminUserDto;
import com.productverse.backend.admin.dto.UpdateUserStatusRequest;
import com.productverse.backend.admin.service.AdminService;
import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.order.dto.OrderDto;
import com.productverse.backend.order.dto.UpdateOrderStatusRequest;
import com.productverse.backend.order.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Administrative operations (ADMIN role required)")
public class AdminController {

    private final AdminService adminService;
    private final OrderService orderService;

    public AdminController(AdminService adminService, OrderService orderService) {
        this.adminService = adminService;
        this.orderService = orderService;
    }

    // ── Users ────────────────────────────────────────────────────────────────

    @GetMapping("/users")
    @Operation(summary = "List all users with pagination")
    public ResponseEntity<ApiResponse<PageResponse<AdminUserDto>>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getAllUsers(PageRequest.of(page, Math.min(size, 100),
                        Sort.by("createdAt").descending()))));
    }

    @GetMapping("/users/{userId}")
    @Operation(summary = "Get user details by ID")
    public ResponseEntity<ApiResponse<AdminUserDto>> getUser(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUserById(userId)));
    }

    @PatchMapping("/users/{userId}/status")
    @Operation(summary = "Update user account status")
    public ResponseEntity<ApiResponse<AdminUserDto>> updateUserStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.updateUserStatus(userId, request)));
    }

    // ── Orders ───────────────────────────────────────────────────────────────

    @GetMapping("/orders")
    @Operation(summary = "List all orders (admin view)")
    public ResponseEntity<ApiResponse<PageResponse<OrderDto>>> getAllOrders(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.getAllOrders(status,
                        PageRequest.of(page, Math.min(size, 100),
                                Sort.by("createdAt").descending()))));
    }

    @PatchMapping("/orders/{orderId}/status")
    @Operation(summary = "Update order status")
    public ResponseEntity<ApiResponse<OrderDto>> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.updateStatus(orderId, request)));
    }
}
