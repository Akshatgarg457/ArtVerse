package com.productverse.backend.admin.service;

import com.productverse.backend.admin.dto.AdminAnalyticsDto;
import com.productverse.backend.admin.dto.AdminDashboardDto;
import com.productverse.backend.admin.dto.AdminPaymentDto;
import com.productverse.backend.admin.dto.AdminReviewDto;
import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.brand.repository.BrandProfileRepository;
import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.payment.entity.Payment;
import com.productverse.backend.payment.enums.PaymentStatus;
import com.productverse.backend.payment.repository.PaymentRepository;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.report.enums.ReportStatus;
import com.productverse.backend.report.repository.ContentReportRepository;
import com.productverse.backend.review.entity.Review;
import com.productverse.backend.review.repository.ReviewRepository;
import com.productverse.backend.settings.dto.PlatformSettingDto;
import com.productverse.backend.settings.service.SettingsService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import com.productverse.backend.user.service.UserService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@Service
public class AdminManagementService {

    private static final List<OrderStatus> REVENUE_STATUSES = List.of(
            OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED);

    private final UserRepository userRepository;
    private final BrandProfileRepository brandProfileRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final ContentReportRepository reportRepository;
    private final ReviewRepository reviewRepository;
    private final SettingsService settingsService;
    private final AuditService auditService;
    private final UserService userService;

    public AdminManagementService(UserRepository userRepository,
                                  BrandProfileRepository brandProfileRepository,
                                  ProductRepository productRepository,
                                  OrderRepository orderRepository,
                                  PaymentRepository paymentRepository,
                                  ContentReportRepository reportRepository,
                                  ReviewRepository reviewRepository,
                                  SettingsService settingsService,
                                  AuditService auditService,
                                  UserService userService) {
        this.userRepository = userRepository;
        this.brandProfileRepository = brandProfileRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.reportRepository = reportRepository;
        this.reviewRepository = reviewRepository;
        this.settingsService = settingsService;
        this.auditService = auditService;
        this.userService = userService;
    }

    // ── Dashboard ────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminDashboardDto dashboard() {
        Instant monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant sixMonthsAgo = LocalDate.now(ZoneOffset.UTC).minusMonths(5).withDayOfMonth(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant();

        List<AdminDashboardDto.MonthlyPoint> monthly =
                toMonthlySeries(orderRepository.monthlyPlatformRevenue(sixMonthsAgo));

        List<AdminDashboardDto.AuditEntry> recent = auditService.recent().stream()
                .limit(10)
                .map(a -> new AdminDashboardDto.AuditEntry(a.getId(), a.getActorEmail(), a.getAction(),
                        a.getEntityType(), a.getEntityId(), a.getDetails(), a.getCreatedAt()))
                .toList();

        return new AdminDashboardDto(
                userRepository.count(),
                userRepository.countByRole(UserRole.CUSTOMER),
                brandProfileRepository.count(),
                brandProfileRepository.countByStatus(BrandStatus.PENDING)
                        + brandProfileRepository.countByStatus(BrandStatus.UNDER_REVIEW),
                brandProfileRepository.countByStatus(BrandStatus.APPROVED),
                brandProfileRepository.countByStatus(BrandStatus.SUSPENDED),
                productRepository.count(),
                productRepository.countByStatus(ProductStatus.PUBLISHED),
                productRepository.countByStatus(ProductStatus.PENDING_APPROVAL),
                productRepository.countByStatus(ProductStatus.REJECTED),
                orderRepository.count(),
                orderRepository.countByStatus(OrderStatus.PENDING)
                        + orderRepository.countByStatus(OrderStatus.CONFIRMED)
                        + orderRepository.countByStatus(OrderStatus.PROCESSING),
                orderRepository.countByStatus(OrderStatus.DELIVERED),
                orderRepository.countByStatus(OrderStatus.CANCELLED),
                orderRepository.sumPlatformRevenue(REVENUE_STATUSES),
                orderRepository.sumPlatformRevenueSince(REVENUE_STATUSES, monthStart),
                paymentRepository.countByStatus(PaymentStatus.PAID),
                paymentRepository.sumAmountByStatus(PaymentStatus.PAID),
                reportRepository.countByStatus(ReportStatus.OPEN),
                monthly,
                recent
        );
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsDto analytics(Instant from, Instant to) {
        BigDecimal gross = orderRepository.sumPlatformRevenueBetween(REVENUE_STATUSES, from, to);
        long orders = orderRepository.countByStatusInAndCreatedAtGreaterThanEqual(REVENUE_STATUSES, from);
        BigDecimal aov = orders == 0 ? BigDecimal.ZERO
                : gross.divide(BigDecimal.valueOf(orders), 2, RoundingMode.HALF_UP);

        List<AdminAnalyticsDto.TopProduct> topProducts =
                orderRepository.bestSellingPlatformProducts().stream()
                        .map(r -> new AdminAnalyticsDto.TopProduct(
                                (String) r[0],
                                ((Number) r[1]).longValue(),
                                toBigDecimal(r[2])))
                        .toList();

        return new AdminAnalyticsDto(
                from, to, gross, orders, aov,
                userRepository.countByRole(UserRole.CUSTOMER),
                brandProfileRepository.countByStatus(BrandStatus.APPROVED),
                productRepository.countByStatus(ProductStatus.PUBLISHED),
                toMonthlySeries(orderRepository.monthlyPlatformRevenue(from)).stream()
                        .map(p -> new AdminAnalyticsDto.MonthlyPoint(p.month(), p.revenue()))
                        .toList(),
                topProducts
        );
    }

    // ── Payments ─────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<AdminPaymentDto> payments(String status, Pageable pageable) {
        Page<Payment> page;
        if (status != null && !status.isBlank()) {
            PaymentStatus ps;
            try {
                ps = PaymentStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid payment status: " + status);
            }
            page = paymentRepository.findByStatusOrderByCreatedAtDesc(ps, pageable);
        } else {
            page = paymentRepository.findAllByOrderByCreatedAtDesc(pageable);
        }
        return PageResponse.of(page.map(this::toPaymentDto));
    }

    // ── Reviews moderation ───────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<AdminReviewDto> reviews(Integer rating, String search, Pageable pageable) {
        String term = (search == null || search.isBlank()) ? null : search.trim();
        return PageResponse.of(reviewRepository.findAdminReviews(rating, term, pageable)
                .map(this::toAdminReviewDto));
    }

    @Transactional
    public void deleteReview(String adminEmail, Long reviewId) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));
        review.setDeleted(true);
        reviewRepository.save(review);
        auditService.record(admin.getId(), adminEmail, "REVIEW_REMOVED", "REVIEW", reviewId,
                "Removed review on product " + review.getProduct().getName());
    }

    private AdminReviewDto toAdminReviewDto(Review r) {
        return new AdminReviewDto(r.getId(), r.getProduct().getId(), r.getProduct().getName(),
                r.getUser().getDisplayName(), r.getRating(), r.getTitle(), r.getBody(),
                r.getBrandReply(), r.getCreatedAt());
    }

    // ── Settings ─────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<PlatformSettingDto> settings() {
        return settingsService.getAll();
    }

    @Transactional
    public PlatformSettingDto updateSetting(String adminEmail, String key, String value, String description) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        PlatformSettingDto updated = settingsService.update(key, value, description);
        auditService.record(admin.getId(), adminEmail, "SETTING_UPDATED", "SETTING", updated.id(),
                key + " set to " + value);
        return updated;
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private List<AdminDashboardDto.MonthlyPoint> toMonthlySeries(List<Object[]> rows) {
        return rows.stream()
                .map(r -> new AdminDashboardDto.MonthlyPoint(
                        String.valueOf(r[0]), toBigDecimal(r[1])))
                .toList();
    }

    private AdminPaymentDto toPaymentDto(Payment p) {
        Order order = p.getOrder();
        return new AdminPaymentDto(
                p.getId(),
                order != null ? order.getId() : null,
                order != null ? order.getOrderNumber() : null,
                p.getProvider(),
                p.getProviderReference(),
                p.getProviderPaymentId(),
                p.getStatus().name(),
                p.getAmount(),
                p.getCurrency(),
                p.getFailureReason(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        if (value instanceof BigDecimal bd) return bd;
        return new BigDecimal(value.toString());
    }
}
