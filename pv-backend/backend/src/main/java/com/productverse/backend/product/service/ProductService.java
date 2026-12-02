package com.productverse.backend.product.service;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.brand.service.BrandService;
import com.productverse.backend.category.entity.Category;
import com.productverse.backend.category.repository.CategoryRepository;
import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.product.dto.*;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductApprovalHistory;
import com.productverse.backend.product.entity.ProductImage;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductApprovalHistoryRepository;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.settings.service.SettingsService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductApprovalHistoryRepository approvalHistoryRepository;
    private final CategoryRepository categoryRepository;
    private final UserService userService;
    private final BrandService brandService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final SettingsService settingsService;

    public ProductService(
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            ProductApprovalHistoryRepository approvalHistoryRepository,
            CategoryRepository categoryRepository,
            UserService userService,
            BrandService brandService,
            NotificationService notificationService,
            AuditService auditService,
            SettingsService settingsService
    ) {
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.approvalHistoryRepository = approvalHistoryRepository;
        this.categoryRepository = categoryRepository;
        this.userService = userService;
        this.brandService = brandService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.settingsService = settingsService;
    }

    // ── Public catalog — only PUBLISHED products are visible ────────────────

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> searchProducts(ProductSearchRequest req, Pageable pageable) {
        Page<ProductDto> page = productRepository.searchProducts(
                ProductStatus.PUBLISHED,
                req.categoryId(), req.brandId(),
                req.minPrice(), req.maxPrice(),
                req.search(), pageable
        ).map(p -> toDto(p, false));
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public ProductDto getProductById(Long id) {
        Product p = findPublicOrThrow(id);
        return toDto(p, true);
    }

    @Transactional(readOnly = true)
    public ProductDto getProductBySlug(String slug) {
        Product p = productRepository.findBySlug(slug)
                .filter(pr -> pr.getStatus() == ProductStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + slug));
        return toDto(p, true);
    }

    @Transactional(readOnly = true)
    public List<ProductVariantDto> getVariants(Long productId) {
        Product product = findPublicOrThrow(productId);
        return variantRepository.findByProductIdAndAvailableTrue(productId)
                .stream().map(v -> toVariantDto(v, product.getBasePrice())).collect(Collectors.toList());
    }

    // ── Brand management ─────────────────────────────────────────────────────

    @Transactional
    public ProductDto createProduct(String brandEmail, CreateProductRequest req) {
        User author = resolveAuthorForProductManagement(brandEmail);
        User brandOwner = author.getRole() == UserRole.BRAND ? author : null;

        if (productRepository.existsBySku(req.sku())) {
            throw new ConflictException("SKU already in use: " + req.sku());
        }

        Product product = Product.builder()
                .name(req.name())
                .sku(req.sku().toUpperCase())
                .description(req.description())
                .slug(req.slug() != null ? req.slug() : slugify(req.name()))
                .basePrice(req.basePrice())
                .currency(req.currency() != null ? req.currency() : "INR")
                .status(ProductStatus.DRAFT)
                .brand(brandOwner)
                .thumbnailUrl(req.thumbnailUrl())
                .customizable(req.customizable())
                .supportedFits(listToCsv(req.supportedFits()))
                .supportedColors(listToCsv(req.supportedColors()))
                .supportedSleeveTypes(listToCsv(req.supportedSleeveTypes()))
                .build();

        if (req.categoryId() != null) {
            Category cat = categoryRepository.findById(req.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", req.categoryId()));
            product.setCategory(cat);
        }

        Product saved = productRepository.save(product);
        recordHistory(saved, "CREATED", null, ProductStatus.DRAFT, "Product created", author.getId());
        return toDto(saved, false);
    }

    @Transactional
    public ProductDto updateProduct(String requestorEmail, Long productId, CreateProductRequest req) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Product product = findOrThrow(productId);
        boolean isAdmin = requestor.getRole() == UserRole.ADMIN;
        assertOwnerOrAdmin(requestor, product);
        if (!isAdmin) {
            brandService.requireApprovedBrand(requestorEmail);
        }

        ProductStatus original = product.getStatus();
        if (original == ProductStatus.SUSPENDED && !isAdmin) {
            throw new AccessDeniedException("Suspended products cannot be edited");
        }

        product.setName(req.name());
        product.setDescription(req.description());
        product.setBasePrice(req.basePrice());
        product.setCustomizable(req.customizable());
        if (req.thumbnailUrl() != null) product.setThumbnailUrl(req.thumbnailUrl());
        if (req.supportedFits() != null) product.setSupportedFits(listToCsv(req.supportedFits()));
        if (req.supportedColors() != null) product.setSupportedColors(listToCsv(req.supportedColors()));
        if (req.supportedSleeveTypes() != null) product.setSupportedSleeveTypes(listToCsv(req.supportedSleeveTypes()));

        if (req.categoryId() != null) {
            Category cat = categoryRepository.findById(req.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", req.categoryId()));
            product.setCategory(cat);
        }

        // Brand edits to an approved/published product require re-approval.
        if (!isAdmin && (original == ProductStatus.PUBLISHED || original == ProductStatus.APPROVED)) {
            product.setStatus(ProductStatus.PENDING_APPROVAL);
            product.setSubmittedAt(Instant.now());
            product.setReviewedAt(null);
            product.setReviewedById(null);
            product.setRejectionReason(null);
            recordHistory(product, "RESUBMITTED_ON_EDIT", original, ProductStatus.PENDING_APPROVAL,
                    "Product edited after approval — re-approval required", requestor.getId());
            notifyAdminsProduct(product);
        } else if (!isAdmin && original == ProductStatus.REJECTED) {
            product.setStatus(ProductStatus.DRAFT);
        }

        return toDto(productRepository.save(product), true);
    }

    @Transactional
    public ProductDto submitForApproval(String brandEmail, Long productId) {
        User brand = resolveAuthorForProductManagement(brandEmail);
        Product product = findOrThrow(productId);
        assertOwnerOrAdmin(brand, product);

        if (product.getStatus() == ProductStatus.SUSPENDED) {
            throw new BusinessException("INVALID_PRODUCT_STATUS", "Suspended products cannot be submitted");
        }
        if (product.getVariants().isEmpty()) {
            throw new BusinessException("SUBMIT_ERROR", "Add at least one variant before submitting for approval");
        }

        ProductStatus from = product.getStatus();
        product.setStatus(ProductStatus.PENDING_APPROVAL);
        product.setSubmittedAt(Instant.now());
        product.setRejectionReason(null);
        product.setReviewedAt(null);
        product.setReviewedById(null);

        recordHistory(product, "SUBMITTED", from, ProductStatus.PENDING_APPROVAL,
                "Submitted for approval", brand.getId());
        Product saved = productRepository.save(product);
        notifyAdminsProduct(saved);
        return toDto(saved, true);
    }

    @Transactional
    public ProductDto approveProduct(String adminEmail, Long productId) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Product product = findOrThrow(productId);
        if (product.getStatus() != ProductStatus.PENDING_APPROVAL) {
            throw new BusinessException("INVALID_PRODUCT_STATUS",
                    "Only products pending approval can be approved");
        }

        product.setStatus(ProductStatus.APPROVED);
        product.setRejectionReason(null);
        product.setReviewedAt(Instant.now());
        product.setReviewedById(admin.getId());

        recordHistory(product, "APPROVED", ProductStatus.PENDING_APPROVAL, ProductStatus.APPROVED,
                "Approved by administrator", admin.getId());
        Product saved = productRepository.save(product);

        notifyBrand(product, "PRODUCT_APPROVED", "Product approved",
                product.getName() + " was approved. You can now publish it to the marketplace.", "/brand");
        audit(admin, "PRODUCT_APPROVED", product, "Approved product " + product.getName());
        return toDto(saved, true);
    }

    @Transactional
    public ProductDto rejectProduct(String adminEmail, Long productId, String reason) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Product product = findOrThrow(productId);
        if (product.getStatus() != ProductStatus.PENDING_APPROVAL) {
            throw new BusinessException("INVALID_PRODUCT_STATUS",
                    "Only products pending approval can be rejected");
        }

        product.setStatus(ProductStatus.REJECTED);
        product.setRejectionReason(reason);
        product.setReviewedAt(Instant.now());
        product.setReviewedById(admin.getId());

        recordHistory(product, "REJECTED", ProductStatus.PENDING_APPROVAL, ProductStatus.REJECTED,
                reason, admin.getId());
        Product saved = productRepository.save(product);

        notifyBrand(product, "PRODUCT_REJECTED", "Product rejected",
                product.getName() + " was rejected: " + reason, "/brand");
        audit(admin, "PRODUCT_REJECTED", product, "Rejected product " + product.getName() + ": " + reason);
        return toDto(saved, true);
    }

    @Transactional
    public ProductDto publishProduct(String requestorEmail, Long productId) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Product product = findOrThrow(productId);
        boolean isAdmin = requestor.getRole() == UserRole.ADMIN;
        assertOwnerOrAdmin(requestor, product);

        if (!isAdmin) {
            brandService.requireApprovedBrand(requestorEmail);
            if (product.getStatus() != ProductStatus.APPROVED) {
                throw new BusinessException("INVALID_PRODUCT_STATUS",
                        "This product must be approved by an administrator before publishing");
            }
        } else if (product.getStatus() != ProductStatus.APPROVED
                && product.getStatus() != ProductStatus.UNPUBLISHED) {
            throw new BusinessException("INVALID_PRODUCT_STATUS",
                    "Only approved or unpublished products can be published");
        }

        if (product.getVariants().isEmpty()) {
            throw new BusinessException("PUBLISH_ERROR",
                    "Cannot publish a product with no variants");
        }

        ProductStatus from = product.getStatus();
        product.setStatus(ProductStatus.PUBLISHED);
        recordHistory(product, "PUBLISHED", from, ProductStatus.PUBLISHED,
                "Published to marketplace", requestor.getId());
        audit(requestor, "PRODUCT_PUBLISHED", product, "Published " + product.getName());
        return toDto(productRepository.save(product), true);
    }

    @Transactional
    public ProductDto unpublishProduct(String requestorEmail, Long productId) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Product product = findOrThrow(productId);
        assertOwnerOrAdmin(requestor, product);

        if (product.getStatus() != ProductStatus.PUBLISHED) {
            throw new BusinessException("INVALID_PRODUCT_STATUS", "Only published products can be unpublished");
        }
        product.setStatus(ProductStatus.UNPUBLISHED);
        recordHistory(product, "UNPUBLISHED", ProductStatus.PUBLISHED, ProductStatus.UNPUBLISHED,
                "Unpublished from marketplace", requestor.getId());
        audit(requestor, "PRODUCT_UNPUBLISHED", product, "Unpublished " + product.getName());
        return toDto(productRepository.save(product), true);
    }

    @Transactional
    public ProductDto deactivateProduct(String requestorEmail, Long productId) {
        return unpublishProduct(requestorEmail, productId);
    }

    @Transactional
    public ProductDto suspendProduct(String adminEmail, Long productId, String reason) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Product product = findOrThrow(productId);
        if (product.getStatus() == ProductStatus.SUSPENDED) {
            throw new BusinessException("INVALID_PRODUCT_STATUS", "Product is already suspended");
        }
        ProductStatus from = product.getStatus();
        product.setStatus(ProductStatus.SUSPENDED);
        product.setRejectionReason(reason);
        recordHistory(product, "SUSPENDED", from, ProductStatus.SUSPENDED, reason, admin.getId());
        Product saved = productRepository.save(product);

        notifyBrand(product, "PRODUCT_SUSPENDED", "Product suspended",
                product.getName() + " was suspended: " + reason, "/brand");
        audit(admin, "PRODUCT_SUSPENDED", product, "Suspended " + product.getName() + ": " + reason);
        return toDto(saved, true);
    }

    @Transactional
    public ProductDto restoreProduct(String adminEmail, Long productId) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Product product = findOrThrow(productId);
        if (product.getStatus() != ProductStatus.SUSPENDED) {
            throw new BusinessException("INVALID_PRODUCT_STATUS", "Only suspended products can be restored");
        }
        product.setStatus(ProductStatus.UNPUBLISHED);
        product.setRejectionReason(null);
        recordHistory(product, "RESTORED", ProductStatus.SUSPENDED, ProductStatus.UNPUBLISHED,
                "Restored by administrator", admin.getId());
        Product saved = productRepository.save(product);

        notifyBrand(product, "PRODUCT_RESTORED", "Product restored",
                product.getName() + " was restored. You can publish it again.", "/brand");
        audit(admin, "PRODUCT_RESTORED", product, "Restored " + product.getName());
        return toDto(saved, true);
    }

    @Transactional
    public ProductVariantDto addVariant(String requestorEmail, Long productId, CreateVariantRequest req) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Product product = findOrThrow(productId);
        assertOwnerOrAdmin(requestor, product);
        if (requestor.getRole() != UserRole.ADMIN) {
            brandService.requireApprovedBrand(requestorEmail);
        }
        if (product.getStatus() == ProductStatus.SUSPENDED) {
            throw new AccessDeniedException("Cannot modify variants of a suspended product");
        }

        if (variantRepository.existsBySku(req.sku())) {
            throw new ConflictException("Variant SKU already in use: " + req.sku());
        }

        validateVariantOptions(product, req);

        ProductVariant variant = ProductVariant.builder()
                .product(product)
                .sku(req.sku().toUpperCase())
                .size(req.size())
                .color(req.color())
                .fit(req.fit())
                .sleeveType(req.sleeveType())
                .priceOverride(req.priceOverride())
                .stockQuantity(req.stockQuantity())
                .available(req.stockQuantity() > 0)
                .imageUrl(req.imageUrl())
                .build();

        return toVariantDto(variantRepository.save(variant), product.getBasePrice());
    }

    @Transactional
    public ProductVariantDto updateVariantStock(String requestorEmail, Long productId,
                                               Long variantId, int qty) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Product product = findOrThrow(productId);
        assertOwnerOrAdmin(requestor, product);
        if (requestor.getRole() != UserRole.ADMIN) {
            brandService.requireApprovedBrand(requestorEmail);
        }

        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Variant", variantId));

        if (qty < 0) throw new BusinessException("Stock quantity cannot be negative");
        variant.setStockQuantity(qty);
        variant.setAvailable(qty > 0);
        ProductVariant saved = variantRepository.save(variant);

        int threshold = settingsService.getInt("inventory.low_stock_threshold", 5);
        if (product.getBrand() != null && qty <= threshold) {
            notificationService.notifyUser(product.getBrand().getId(), "LOW_STOCK",
                    qty == 0 ? "Out of stock" : "Low stock warning",
                    variant.getSku() + " for " + product.getName() + " has " + qty + " units left.",
                    "/brand?tab=inventory");
        }
        return toVariantDto(saved, product.getBasePrice());
    }

    // ── Queries ──────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> getBrandProducts(Long brandId, String status, Pageable pageable) {
        Page<ProductDto> page;
        if (status != null && !status.isBlank()) {
            ProductStatus ps;
            try {
                ps = ProductStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid product status: " + status);
            }
            page = productRepository.findByBrandIdAndStatus(brandId, ps, pageable)
                    .map(p -> toDto(p, false));
        } else {
            page = productRepository.findByBrandId(brandId, pageable)
                    .map(p -> toDto(p, false));
        }
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> adminList(String status, Pageable pageable) {
        Page<Product> page;
        if (status != null && !status.isBlank()) {
            ProductStatus ps;
            try {
                ps = ProductStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid product status: " + status);
            }
            page = productRepository.findByStatus(ps, pageable);
        } else {
            page = productRepository.findAll(pageable);
        }
        return PageResponse.of(page.map(p -> toDto(p, false)));
    }

    @Transactional(readOnly = true)
    public ProductDto getBrandProduct(Long brandId, Long productId) {
        Product product = findOrThrow(productId);
        if (product.getBrand() == null || !product.getBrand().getId().equals(brandId)) {
            throw new ResourceNotFoundException("Product", productId);
        }
        return toDto(product, true);
    }

    @Transactional(readOnly = true)
    public ProductDto getAdminProduct(Long productId) {
        return toDto(findOrThrow(productId), true);
    }

    @Transactional(readOnly = true)
    public List<ApprovalHistoryDto> approvalHistory(Long productId) {
        findOrThrow(productId);
        return approvalHistoryRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(h -> new ApprovalHistoryDto(h.getId(), h.getProductId(), h.getAction(),
                        h.getFromStatus(), h.getToStatus(), h.getReason(), h.getActorId(), h.getCreatedAt()))
                .toList();
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    public Product findOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
    }

    private Product findPublicOrThrow(Long id) {
        Product p = findOrThrow(id);
        if (p.getStatus() != ProductStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Product", id);
        }
        return p;
    }

    private User resolveAuthorForProductManagement(String email) {
        User user = userService.findByEmailOrThrow(email);
        if (user.getRole() == UserRole.ADMIN) {
            return user;
        }
        if (user.getRole() != UserRole.BRAND) {
            throw new AccessDeniedException("Only BRAND or ADMIN users can manage products");
        }
        BrandProfile profile = brandService.requireApprovedBrand(email);
        return profile.getUser();
    }

    private void assertOwnerOrAdmin(User requestor, Product product) {
        boolean isAdmin = requestor.getRole() == UserRole.ADMIN;
        boolean isOwner = product.getBrand() != null &&
                product.getBrand().getId().equals(requestor.getId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not own this product");
        }
    }

    private void validateVariantOptions(Product product, CreateVariantRequest req) {
        if (req.fit() != null && product.getSupportedFits() != null) {
            List<String> supported = csvToList(product.getSupportedFits());
            if (!supported.isEmpty() && !supported.contains(req.fit())) {
                throw new BusinessException("Fit '" + req.fit() + "' is not supported by this product");
            }
        }
        if (req.sleeveType() != null && product.getSupportedSleeveTypes() != null) {
            List<String> supported = csvToList(product.getSupportedSleeveTypes());
            if (!supported.isEmpty() && !supported.contains(req.sleeveType())) {
                throw new BusinessException("Sleeve type '" + req.sleeveType() + "' is not supported by this product");
            }
        }
    }

    private String listToCsv(List<String> list) {
        if (list == null || list.isEmpty()) return null;
        return String.join(",", list);
    }

    private List<String> csvToList(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(",")).map(String::trim).toList();
    }

    private String slugify(String name) {
        return name.trim().toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-");
    }

    private void recordHistory(Product product, String action, ProductStatus from,
                               ProductStatus to, String reason, Long actorId) {
        Long productId = product.getId();
        approvalHistoryRepository.save(ProductApprovalHistory.builder()
                .productId(productId)
                .action(action)
                .fromStatus(from != null ? from.name() : null)
                .toStatus(to != null ? to.name() : null)
                .reason(reason)
                .actorId(actorId)
                .build());
    }

    private void notifyAdminsProduct(Product product) {
        notificationService.notifyAdmins("PRODUCT_SUBMISSION", "New product submission",
                (product.getBrand() != null ? product.getBrand().getDisplayName() : "A brand")
                        + " submitted " + product.getName() + " for approval.",
                "/admin?tab=product-approvals");
    }

    private void notifyBrand(Product product, String type, String title, String message, String link) {
        if (product.getBrand() != null) {
            notificationService.notifyUser(product.getBrand().getId(), type, title, message, link);
        }
    }

    private void audit(User actor, String action, Product product, String details) {
        auditService.record(actor.getId(), actor.getEmail(), action, "PRODUCT", product.getId(), details);
    }

    public ProductDto toDto(Product p, boolean includeVariants) {
        List<ProductVariantDto> variants = includeVariants ?
                (p.getVariants() == null ? List.of() :
                 p.getVariants().stream().map(v -> toVariantDto(v, p.getBasePrice())).toList())
                : List.of();

        List<ProductImageDto> images = p.getImages() == null ? List.of() :
                p.getImages().stream().map(this::toImageDto).toList();

        return new ProductDto(
                p.getId(), p.getName(), p.getSku(), p.getDescription(), p.getSlug(),
                p.getBasePrice(), p.getCurrency(), p.getStatus().name(),
                p.getCategory() != null ? p.getCategory().getId() : null,
                p.getCategory() != null ? p.getCategory().getName() : null,
                p.getBrand() != null ? p.getBrand().getId() : null,
                p.getBrand() != null ? p.getBrand().getDisplayName() : null,
                p.getThumbnailUrl(),
                csvToList(p.getSupportedFits()),
                csvToList(p.getSupportedColors()),
                csvToList(p.getSupportedSleeveTypes()),
                p.isCustomizable(),
                variants, images,
                null, null, // avg rating and count populated by review service
                p.getRejectionReason(), p.getSubmittedAt(), p.getReviewedAt(),
                p.getCreatedAt()
        );
    }

    public ProductVariantDto toVariantDto(ProductVariant v, BigDecimal basePrice) {
        BigDecimal effective = v.getPriceOverride() != null ? v.getPriceOverride() :
                (basePrice != null ? basePrice : BigDecimal.ZERO);
        return new ProductVariantDto(
                v.getId(), v.getSku(), v.getSize(), v.getColor(),
                v.getFit(), v.getSleeveType(), v.getPriceOverride(), effective,
                v.getStockQuantity(), v.isAvailable(), v.getImageUrl()
        );
    }

    private ProductImageDto toImageDto(ProductImage img) {
        return new ProductImageDto(img.getId(), img.getImageUrl(),
                img.getAltText(), img.getDisplayOrder(), img.isPrimary());
    }
}
