package com.productverse.backend.product;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.brand.service.BrandService;
import com.productverse.backend.category.repository.CategoryRepository;
import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.product.dto.CreateProductRequest;
import com.productverse.backend.product.dto.CreateVariantRequest;
import com.productverse.backend.product.dto.ProductDto;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductApprovalHistoryRepository;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.product.service.ProductService;
import com.productverse.backend.settings.service.SettingsService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock private ProductRepository productRepository;
    @Mock private ProductVariantRepository variantRepository;
    @Mock private ProductApprovalHistoryRepository historyRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private UserService userService;
    @Mock private BrandService brandService;
    @Mock private NotificationService notificationService;
    @Mock private AuditService auditService;
    @Mock private SettingsService settingsService;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(
                productRepository, variantRepository, historyRepository, categoryRepository,
                userService, brandService, notificationService, auditService, settingsService
        );
    }

    // ── Create product ────────────────────────────────────────────────────────

    @Test
    void createProduct_customerRoleThrows() {
        User customer = buildUser(UserRole.CUSTOMER);
        when(userService.findByEmailOrThrow("cust@example.com")).thenReturn(customer);

        CreateProductRequest req = buildCreateRequest("Test", "SKU-001");
        assertThatThrownBy(() -> productService.createProduct("cust@example.com", req))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("BRAND or ADMIN");
    }

    @Test
    void createProduct_unapprovedBrandThrows() {
        User brand = buildUser(UserRole.BRAND);
        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenThrow(new AccessDeniedException("Your brand must be approved"));

        CreateProductRequest req = buildCreateRequest("Test", "SKU-001");
        assertThatThrownBy(() -> productService.createProduct("brand@example.com", req))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("approved");
    }

    @Test
    void createProduct_duplicateSkuThrowsConflict() {
        User brand = buildUser(UserRole.BRAND);
        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.existsBySku("SKU-DUP")).thenReturn(true);

        CreateProductRequest req = buildCreateRequest("Test", "SKU-DUP");
        assertThatThrownBy(() -> productService.createProduct("brand@example.com", req))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("SKU-DUP");
    }

    @Test
    void createProduct_brandCreatesDraft() {
        User brand = buildUser(UserRole.BRAND);
        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.existsBySku("SKU-001")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product p = inv.getArgument(0);
            p.setId(1L);
            p.setImages(new ArrayList<>());
            p.setVariants(new ArrayList<>());
            return p;
        });

        CreateProductRequest req = buildCreateRequest("Hoodie", "SKU-001");
        ProductDto result = productService.createProduct("brand@example.com", req);

        assertThat(result.status()).isEqualTo("DRAFT");
        assertThat(result.sku()).isEqualTo("SKU-001");
        verify(historyRepository).save(any());
    }

    @Test
    void createProduct_adminCreatesDraftWithoutBrand() {
        User admin = buildUser(UserRole.ADMIN);
        when(userService.findByEmailOrThrow("admin@example.com")).thenReturn(admin);
        when(productRepository.existsBySku("SKU-002")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product p = inv.getArgument(0);
            p.setId(2L);
            p.setImages(new ArrayList<>());
            p.setVariants(new ArrayList<>());
            return p;
        });

        CreateProductRequest req = buildCreateRequest("Watch", "SKU-002");
        ProductDto result = productService.createProduct("admin@example.com", req);

        assertThat(result.status()).isEqualTo("DRAFT");
        assertThat(result.brandId()).isNull();
        verifyNoInteractions(brandService);
    }

    // ── Submission ───────────────────────────────────────────────────────────

    @Test
    void submitForApproval_withoutVariantsThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.DRAFT, new ArrayList<>());

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.submitForApproval("brand@example.com", 1L))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("variant");
    }

    @Test
    void submitForApproval_movesToPendingAndNotifiesAdmins() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.DRAFT, List.of(new ProductVariant()));

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductDto result = productService.submitForApproval("brand@example.com", 1L);

        assertThat(result.status()).isEqualTo("PENDING_APPROVAL");
        verify(notificationService).notifyAdmins(eq("PRODUCT_SUBMISSION"), anyString(), anyString(), anyString());
    }

    @Test
    void submitForApproval_suspendedProductThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.SUSPENDED, List.of(new ProductVariant()));

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.submitForApproval("brand@example.com", 1L))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Suspended");
    }

    // ── Publishing rules ─────────────────────────────────────────────────────

    @Test
    void publishProduct_beforeApprovalThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.DRAFT, List.of(new ProductVariant()));

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.publishProduct("brand@example.com", 1L))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("approved");
    }

    @Test
    void publishProduct_approvedProductSucceeds() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.APPROVED, List.of(new ProductVariant()));
        product.setImages(new ArrayList<>());

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductDto result = productService.publishProduct("brand@example.com", 1L);
        assertThat(result.status()).isEqualTo("PUBLISHED");
    }

    @Test
    void publishProduct_withNoVariantsThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.APPROVED, new ArrayList<>());

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.publishProduct("brand@example.com", 1L))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("no variants");
    }

    @Test
    void publishProduct_nonOwnerThrows() {
        User owner = buildUser(UserRole.BRAND);
        owner.setId(5L);
        User other = buildUser(UserRole.BRAND);
        other.setId(99L);
        other.setEmail("other@example.com");

        Product product = buildProduct(owner, ProductStatus.APPROVED, List.of(new ProductVariant()));

        when(userService.findByEmailOrThrow("other@example.com")).thenReturn(other);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.publishProduct("other@example.com", 1L))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("do not own");
    }

    // ── Admin approval ───────────────────────────────────────────────────────

    @Test
    void approveProduct_wrongStatusThrows() {
        User admin = buildUser(UserRole.ADMIN);
        Product product = buildProduct(buildUser(UserRole.BRAND), ProductStatus.DRAFT, new ArrayList<>());

        when(userService.findByEmailOrThrow("admin@example.com")).thenReturn(admin);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.approveProduct("admin@example.com", 1L))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("pending approval");
    }

    @Test
    void rejectProduct_notifiesBrand() {
        User admin = buildUser(UserRole.ADMIN);
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.PENDING_APPROVAL, new ArrayList<>());
        product.setImages(new ArrayList<>());

        when(userService.findByEmailOrThrow("admin@example.com")).thenReturn(admin);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductDto result = productService.rejectProduct("admin@example.com", 1L, "Images too low resolution");

        assertThat(result.status()).isEqualTo("REJECTED");
        assertThat(result.rejectionReason()).isEqualTo("Images too low resolution");
        verify(notificationService).notifyUser(eq(5L), eq("PRODUCT_REJECTED"), anyString(), anyString(), anyString());
    }

    // ── Variant options validation ────────────────────────────────────────────

    @Test
    void addVariant_unsupportedFitThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.DRAFT, new ArrayList<>());
        product.setSupportedFits("Regular,Slim,Oversized");

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(variantRepository.existsBySku("SKU-001-XL")).thenReturn(false);

        CreateVariantRequest req = new CreateVariantRequest(
                "SKU-001-XL", "XL", "Black", "Boxy", null, null, 10, null
        );

        assertThatThrownBy(() -> productService.addVariant("brand@example.com", 1L, req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Boxy");
    }

    @Test
    void addVariant_supportedFitSucceeds() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.DRAFT, new ArrayList<>());
        product.setSupportedFits("Regular,Slim,Oversized");

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(variantRepository.existsBySku("SKU-001-M")).thenReturn(false);
        when(variantRepository.save(any(ProductVariant.class))).thenAnswer(inv -> {
            ProductVariant v = inv.getArgument(0);
            v.setId(1L);
            return v;
        });

        CreateVariantRequest req = new CreateVariantRequest(
                "SKU-001-M", "M", "White", "Regular", null, null, 20, null
        );

        var result = productService.addVariant("brand@example.com", 1L, req);
        assertThat(result.fit()).isEqualTo("Regular");
        assertThat(result.stockQuantity()).isEqualTo(20);
    }

    // ── Inventory / stock ────────────────────────────────────────────────────

    @Test
    void updateStock_negativeQuantityThrows() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.PUBLISHED, new ArrayList<>());
        ProductVariant variant = new ProductVariant();
        variant.setId(10L);

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(variantRepository.findByIdAndProductId(10L, 1L)).thenReturn(Optional.of(variant));

        assertThatThrownBy(() -> productService.updateVariantStock("brand@example.com", 1L, 10L, -1))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("negative");
    }

    @Test
    void updateStock_lowStockNotifiesBrand() {
        User brand = buildUser(UserRole.BRAND);
        brand.setId(5L);
        Product product = buildProduct(brand, ProductStatus.PUBLISHED, new ArrayList<>());
        ProductVariant variant = new ProductVariant();
        variant.setId(10L);
        variant.setSku("SKU-001-M");

        when(userService.findByEmailOrThrow("brand@example.com")).thenReturn(brand);
        when(brandService.requireApprovedBrand("brand@example.com"))
                .thenReturn(buildApprovedProfile(brand));
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(variantRepository.findByIdAndProductId(10L, 1L)).thenReturn(Optional.of(variant));
        when(variantRepository.save(any(ProductVariant.class))).thenAnswer(inv -> inv.getArgument(0));
        when(settingsService.getInt("inventory.low_stock_threshold", 5)).thenReturn(5);

        var result = productService.updateVariantStock("brand@example.com", 1L, 10L, 3);

        assertThat(result.stockQuantity()).isEqualTo(3);
        verify(notificationService).notifyUser(eq(5L), eq("LOW_STOCK"), anyString(), anyString(), anyString());
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private User buildUser(UserRole role) {
        return User.builder()
                .id(1L).email(role.name().toLowerCase() + "@example.com")
                .displayName("Test").passwordHash("hash")
                .role(role).status(AccountStatus.ACTIVE)
                .build();
    }

    private BrandProfile buildApprovedProfile(User user) {
        return BrandProfile.builder()
                .id(1L).user(user).brandName("Test Brand")
                .ownerName("Owner").businessEmail(user.getEmail())
                .status(BrandStatus.APPROVED)
                .build();
    }

    private Product buildProduct(User brand, ProductStatus status,
                                  List<ProductVariant> variants) {
        Product p = new Product();
        p.setId(1L);
        p.setName("Test Product");
        p.setSku("TEST-001");
        p.setBasePrice(new BigDecimal("499.00"));
        p.setStatus(status);
        p.setBrand(brand);
        p.setVariants(new ArrayList<>(variants));
        p.setImages(new ArrayList<>());
        p.setCurrency("INR");
        return p;
    }

    private CreateProductRequest buildCreateRequest(String name, String sku) {
        return new CreateProductRequest(
                name, sku, "Description", null,
                new BigDecimal("499.00"), "INR",
                null, null, null, null, null, true
        );
    }
}
