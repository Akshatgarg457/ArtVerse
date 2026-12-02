package com.productverse.backend.brand.service;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.brand.dto.*;
import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.entity.OrderItem;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.review.entity.Review;
import com.productverse.backend.review.repository.ReviewRepository;
import com.productverse.backend.settings.service.SettingsService;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BrandDashboardService {

    private static final List<OrderStatus> PAID_STATUSES = List.of(
            OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED);
    private static final List<OrderStatus> PENDING_FULFILMENT = List.of(
            OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING);
    private static final List<OrderStatus> COMPLETED = List.of(OrderStatus.DELIVERED);

    private final BrandService brandService;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ReviewRepository reviewRepository;
    private final SettingsService settingsService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final UserService userService;

    public BrandDashboardService(BrandService brandService,
                                 OrderRepository orderRepository,
                                 ProductRepository productRepository,
                                 ProductVariantRepository variantRepository,
                                 ReviewRepository reviewRepository,
                                 SettingsService settingsService,
                                 NotificationService notificationService,
                                 AuditService auditService,
                                 UserService userService) {
        this.brandService = brandService;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.reviewRepository = reviewRepository;
        this.settingsService = settingsService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public BrandDashboardDto overview(String email) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();

        Instant monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                .atStartOfDay().toInstant(ZoneOffset.UTC);
        int lowStockThreshold = settingsService.getInt("inventory.low_stock_threshold", 5);

        return new BrandDashboardDto(
                (int) productRepository.countByBrandId(brandId),
                (int) productRepository.countByBrandIdAndStatus(brandId, ProductStatus.PUBLISHED),
                (int) productRepository.countByBrandIdAndStatus(brandId, ProductStatus.PENDING_APPROVAL),
                (int) productRepository.countByBrandIdAndStatus(brandId, ProductStatus.REJECTED),
                (int) productRepository.countByBrandIdAndStatus(brandId, ProductStatus.DRAFT),
                orderRepository.countBrandOrders(brandId),
                orderRepository.countBrandOrdersByStatus(brandId, PENDING_FULFILMENT),
                orderRepository.countBrandOrdersByStatus(brandId, COMPLETED),
                orderRepository.sumBrandRevenue(brandId, PAID_STATUSES).setScale(2, RoundingMode.HALF_UP),
                orderRepository.sumBrandRevenueBetween(brandId, PAID_STATUSES, monthStart, Instant.now())
                        .setScale(2, RoundingMode.HALF_UP),
                reviewRepository.countByBrandId(brandId),
                roundRating(reviewRepository.averageRatingByBrandId(brandId)),
                variantRepository.countLowStockByBrand(brandId, lowStockThreshold),
                recentOrders(brandId)
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<BrandDashboardDto.BrandOrderDto> orders(String email, String status, Pageable pageable) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();

        OrderStatus orderStatus = null;
        if (status != null && !status.isBlank()) {
            try {
                orderStatus = OrderStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid order status: " + status);
            }
        }
        Page<BrandDashboardDto.BrandOrderDto> page = orderRepository
                .findBrandOrders(brandId, orderStatus, pageable)
                .map(order -> toBrandOrder(order, brandId));
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public BrandDashboardDto.BrandOrderDto getOrder(String email, Long orderId) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();
        Order order = orderRepository.findBrandOrder(brandId, orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        return toBrandOrder(order, brandId);
    }

    @Transactional
    public BrandDashboardDto.BrandOrderDto updateFulfilment(String email, Long orderId, Long itemId,
                                                            UpdateFulfilmentRequest req) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();
        Order order = orderRepository.findBrandOrder(brandId, orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        OrderItem item = order.getItems().stream()
                .filter(i -> i.getId().equals(itemId) && brandId.equals(i.getBrandId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Order item", itemId));

        String next = req.status().trim().toUpperCase();
        if (!isAllowedFulfilmentTransition(item.getFulfilmentStatus(), next)) {
            throw new BusinessException("INVALID_TRANSITION",
                    "Cannot move fulfilment from " + item.getFulfilmentStatus() + " to " + next);
        }

        item.setFulfilmentStatus(next);
        if (req.trackingNumber() != null && !req.trackingNumber().isBlank()) {
            item.setTrackingNumber(req.trackingNumber().trim());
        }
        if (req.carrier() != null && !req.carrier().isBlank()) {
            item.setCarrier(req.carrier().trim());
        }
        if ("SHIPPED".equals(next)) {
            item.setShippedAt(Instant.now());
        }
        if ("DELIVERED".equals(next)) {
            item.setDeliveredAt(Instant.now());
        }

        orderRepository.save(order);

        auditService.record(profile.getUser().getId(), email, "BRAND_ITEM_FULFILMENT_UPDATED",
                "ORDER_ITEM", itemId, "Order " + order.getOrderNumber() + " item " + item.getProductName() + " -> " + next);
        notificationService.notifyUser(order.getUser().getId(), "ORDER_UPDATE",
                "Order update",
                item.getProductName() + " from your order " + order.getOrderNumber() + " is now " + next.toLowerCase() + ".",
                "/orders/" + order.getId());

        return toBrandOrder(order, brandId);
    }

    @Transactional(readOnly = true)
    public List<InventoryItemDto> inventory(String email) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();
        int threshold = settingsService.getInt("inventory.low_stock_threshold", 5);

        Map<Long, Long> sold = new HashMap<>();
        for (Object[] row : orderRepository.soldQuantityByVariant(brandId)) {
            sold.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }

        return variantRepository.findAllByBrandId(brandId).stream()
                .map(v -> new InventoryItemDto(
                        v.getId(), v.getProduct().getId(), v.getProduct().getName(),
                        v.getProduct().getStatus().name(), v.getSku(), v.getSize(), v.getColor(),
                        v.getFit(), v.getStockQuantity(), v.isAvailable(),
                        sold.getOrDefault(v.getId(), 0L),
                        v.getStockQuantity() <= threshold))
                .toList();
    }

    @Transactional(readOnly = true)
    public BrandAnalyticsDto analytics(String email, Instant from, Instant to) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();

        BigDecimal gross = orderRepository.sumBrandRevenueBetween(brandId, PAID_STATUSES, from, to)
                .setScale(2, RoundingMode.HALF_UP);
        long orders = orderRepository.countBrandOrdersBetween(brandId, PAID_STATUSES, from, to);
        BigDecimal aov = orders == 0 ? BigDecimal.ZERO
                : gross.divide(BigDecimal.valueOf(orders), 2, RoundingMode.HALF_UP);

        BigDecimal commissionPercent = settingsService.getDecimal("commission.percent", new BigDecimal("10"));
        BigDecimal commission = gross.multiply(commissionPercent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal net = gross.subtract(commission);

        List<BrandAnalyticsDto.BestSeller> bestSellers = orderRepository
                .bestSellingBrandProducts(brandId).stream()
                .map(row -> new BrandAnalyticsDto.BestSeller(
                        (String) row[0],
                        ((Number) row[1]).longValue(),
                        new BigDecimal(row[2].toString()).setScale(2, RoundingMode.HALF_UP)))
                .toList();

        List<BrandAnalyticsDto.MonthlyPoint> monthly = orderRepository
                .monthlyBrandRevenue(brandId, from).stream()
                .map(row -> new BrandAnalyticsDto.MonthlyPoint(
                        (String) row[0],
                        new BigDecimal(row[1].toString()).setScale(2, RoundingMode.HALF_UP)))
                .toList();

        return new BrandAnalyticsDto(from, to, gross, commissionPercent, commission, net,
                orders, aov, bestSellers, monthly);
    }

    @Transactional(readOnly = true)
    public PageResponse<BrandReviewDto> reviews(String email, Long productId, Integer rating, Pageable pageable) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();
        Page<BrandReviewDto> page = reviewRepository
                .findBrandReviews(brandId, productId, rating, pageable)
                .map(r -> new BrandReviewDto(
                        r.getId(), r.getProduct().getId(), r.getProduct().getName(),
                        r.getUser().getDisplayName(), r.getRating(), r.getTitle(), r.getBody(),
                        r.getBrandReply(), r.getBrandRepliedAt(), r.getCreatedAt()));
        return PageResponse.of(page);
    }

    @Transactional
    public BrandReviewDto replyToReview(String email, Long reviewId, String reply) {
        BrandProfile profile = brandService.findProfileOrThrow(email);
        Long brandId = profile.getUser().getId();
        Review review = reviewRepository.findByIdAndBrandId(reviewId, brandId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));

        review.setBrandReply(reply.trim());
        review.setBrandRepliedAt(Instant.now());
        Review saved = reviewRepository.save(review);

        notificationService.notifyUser(review.getUser().getId(), "REVIEW_REPLY",
                "Brand replied to your review",
                profile.getBrandName() + " replied to your review on " + review.getProduct().getName() + ".",
                "/marketplace/" + review.getProduct().getId());
        auditService.record(profile.getUser().getId(), email, "BRAND_REVIEW_REPLIED",
                "REVIEW", reviewId, "Reply on product " + review.getProduct().getId());

        return new BrandReviewDto(saved.getId(), saved.getProduct().getId(), saved.getProduct().getName(),
                saved.getUser().getDisplayName(), saved.getRating(), saved.getTitle(), saved.getBody(),
                saved.getBrandReply(), saved.getBrandRepliedAt(), saved.getCreatedAt());
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private List<BrandDashboardDto.BrandOrderDto> recentOrders(Long brandId) {
        return orderRepository.findBrandOrders(brandId, null, PageRequest.of(0, 5))
                .getContent().stream().map(o -> toBrandOrder(o, brandId)).toList();
    }

    private BrandDashboardDto.BrandOrderDto toBrandOrder(Order order, Long brandId) {
        List<BrandDashboardDto.BrandOrderItemDto> items = order.getItems().stream()
                .filter(i -> brandId.equals(i.getBrandId()))
                .map(i -> new BrandDashboardDto.BrandOrderItemDto(
                        i.getId(), i.getProductId(), i.getProductName(), i.getProductSku(),
                        i.getSize(), i.getColor(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal(),
                        i.getFulfilmentStatus(), i.getTrackingNumber(), i.getCarrier(),
                        i.getShippedAt(), i.getDeliveredAt()))
                .collect(Collectors.toList());

        BigDecimal subtotal = items.stream()
                .map(BrandDashboardDto.BrandOrderItemDto::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        String paymentStatus = switch (order.getStatus()) {
            case PENDING -> "PENDING";
            case CANCELLED -> "CANCELLED";
            case REFUNDED -> "REFUNDED";
            default -> "PAID";
        };

        return new BrandDashboardDto.BrandOrderDto(
                order.getId(), order.getOrderNumber(), order.getStatus().name(), paymentStatus,
                order.getCreatedAt(), order.getUser().getDisplayName(),
                order.getShippingName(), order.getShippingAddressLine1(), order.getShippingAddressLine2(),
                order.getShippingCity(), order.getShippingState(), order.getShippingPincode(),
                order.getShippingCountry(), order.getShippingPhone(),
                subtotal, items);
    }

    private boolean isAllowedFulfilmentTransition(String current, String next) {
        return switch (current) {
            case "PENDING" -> Set.of("PROCESSING", "CANCELLED").contains(next);
            case "PROCESSING" -> Set.of("SHIPPED", "CANCELLED").contains(next);
            case "SHIPPED" -> "DELIVERED".equals(next);
            default -> false;
        };
    }

    private Double roundRating(Double rating) {
        return rating == null ? null : BigDecimal.valueOf(rating)
                .setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
