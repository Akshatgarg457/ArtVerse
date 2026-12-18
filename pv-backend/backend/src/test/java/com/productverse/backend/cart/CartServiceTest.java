package com.productverse.backend.cart;

import com.productverse.backend.cart.dto.AddToCartRequest;
import com.productverse.backend.cart.dto.CartDto;
import com.productverse.backend.cart.entity.Cart;
import com.productverse.backend.cart.entity.CartItem;
import com.productverse.backend.cart.repository.CartItemRepository;
import com.productverse.backend.cart.repository.CartRepository;
import com.productverse.backend.cart.service.CartService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductVariantRepository;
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
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock private CartRepository cartRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private ProductVariantRepository variantRepository;
    @Mock private DesignRepository designRepository;
    @Mock private UserService userService;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartService(
                cartRepository, cartItemRepository,
                variantRepository, designRepository, userService
        );
    }

    @Test
    void addItem_unavailableVariantThrows() {
        User user = buildUser();
        ProductVariant variant = buildVariant(false, 0);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(buildCart(user)));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));

        AddToCartRequest req = new AddToCartRequest(99L, null, 1);
        assertThatThrownBy(() -> cartService.addItem("user@example.com", req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("unavailable");
    }

    @Test
    void addItem_insufficientStockThrows() {
        User user = buildUser();
        ProductVariant variant = buildVariant(true, 2);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(buildCart(user)));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));

        AddToCartRequest req = new AddToCartRequest(99L, null, 5); // requesting 5, only 2 in stock
        assertThatThrownBy(() -> cartService.addItem("user@example.com", req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("2 units available");
    }

    @Test
    void addItem_acceptsLegacyStyleLabelForItsSavedProduct() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        product.setName("Orbit Oversized Street Tee");
        ProductVariant variant = buildVariantWithPrice(product, null, 5);
        Design design = new Design();
        design.setId(42L);
        design.setOwner(user);
        design.setProduct(product);
        design.setSelectedSleeveType("Full Sleeve T-Shirt");

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(buildCart(user)));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));
        when(designRepository.findById(42L)).thenReturn(Optional.of(design));
        when(cartItemRepository.findByCartIdAndVariantIdAndDesignId(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(inv -> inv.getArgument(0));

        cartService.addItem("user@example.com", new AddToCartRequest(99L, 42L, 1));
        verify(cartItemRepository).save(argThat(item ->
                item.getProduct().getId().equals(product.getId()) && item.getDesign().getId().equals(42L)));
    }

    @Test
    void addItem_rejectsDesignLinkedToAnotherProduct() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariantWithPrice(product, null, 5);
        Design design = new Design();
        design.setId(42L);
        design.setOwner(user);
        Product other = buildProduct(new BigDecimal("600.00"));
        other.setId(product.getId() + 1);
        design.setProduct(other);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(buildCart(user)));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));
        when(designRepository.findById(42L)).thenReturn(Optional.of(design));

        assertThatThrownBy(() -> cartService.addItem("user@example.com", new AddToCartRequest(99L, 42L, 1)))
                .isInstanceOf(BusinessException.class).hasMessageContaining("different product style");
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void addItem_usesVariantPriceOverride() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariantWithPrice(product, new BigDecimal("350.00"), 10);

        Cart cart = buildCart(user);
        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(cart));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));
        when(cartItemRepository.findByCartIdAndVariantIdAndDesignId(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(cart));

        AddToCartRequest req = new AddToCartRequest(99L, null, 1);
        cartService.addItem("user@example.com", req);

        verify(cartItemRepository).save(argThat(item ->
                item.getUnitPrice().compareTo(new BigDecimal("350.00")) == 0));
    }

    @Test
    void addItem_useBaseProductPriceWhenNoOverride() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("800.00"));
        ProductVariant variant = buildVariantWithPrice(product, null, 10);

        Cart cart = buildCart(user);
        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(cart));
        when(variantRepository.findById(99L)).thenReturn(Optional.of(variant));
        when(cartItemRepository.findByCartIdAndVariantIdAndDesignId(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.findByUserIdWithItems(user.getId()))
                .thenReturn(Optional.of(cart));

        AddToCartRequest req = new AddToCartRequest(99L, null, 2);
        cartService.addItem("user@example.com", req);

        verify(cartItemRepository).save(argThat(item ->
                item.getUnitPrice().compareTo(new BigDecimal("800.00")) == 0));
    }

    @Test
    void getCart_subtotalExcludesUnavailableItems() {
        User user = buildUser();
        Cart cart = buildCart(user);

        Product p1 = buildProduct(new BigDecimal("500.00"));
        p1.setStatus(ProductStatus.PUBLISHED);
        ProductVariant v1 = buildVariantWithPrice(p1, null, 5);
        v1.setAvailable(true);

        Product p2 = buildProduct(new BigDecimal("300.00"));
        p2.setStatus(ProductStatus.UNPUBLISHED); // unavailable
        ProductVariant v2 = buildVariantWithPrice(p2, null, 0);
        v2.setAvailable(false);

        CartItem item1 = new CartItem();
        item1.setId(1L); item1.setProduct(p1); item1.setVariant(v1);
        item1.setQuantity(2); item1.setUnitPrice(new BigDecimal("500.00"));

        CartItem item2 = new CartItem();
        item2.setId(2L); item2.setProduct(p2); item2.setVariant(v2);
        item2.setQuantity(1); item2.setUnitPrice(new BigDecimal("300.00"));

        cart.getItems().add(item1);
        cart.getItems().add(item2);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));

        CartDto result = cartService.getCart("user@example.com");

        // Only item1 contributes: 2 × 500 = 1000
        assertThat(result.subtotal()).isEqualByComparingTo("1000.00");
        assertThat(result.unavailableWarnings()).hasSize(1);
    }

    @Test
    void getCart_includesSavedDesignPreviewAndStyle() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariantWithPrice(product, null, 3);
        Design design = new Design();
        design.setId(42L);
        design.setName("Night Owl");
        design.setSelectedSleeveType("Full Sleeve T-Shirt");
        design.setSelectedColor("#111827");
        design.setFrontPreviewUrl("/api/v1/designs/images/token");
        CartItem item = new CartItem();
        item.setId(7L);
        item.setProduct(product);
        item.setVariant(variant);
        item.setDesign(design);
        item.setQuantity(1);
        Cart cart = buildCart(user);
        cart.getItems().add(item);

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));

        var result = cartService.getCart("user@example.com").items().get(0);
        assertThat(result.designName()).isEqualTo("Night Owl");
        assertThat(result.designStyle()).isEqualTo("Full Sleeve T-Shirt");
        assertThat(result.designColor()).isEqualTo("#111827");
        assertThat(result.designPreviewUrl()).isEqualTo("/api/v1/designs/images/token");
        assertThat(result.designPreviewSide()).isEqualTo("front");
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private User buildUser() {
        return User.builder().id(1L).email("user@example.com").displayName("User")
                .role(UserRole.CUSTOMER).status(AccountStatus.ACTIVE)
                .passwordHash("hash").build();
    }

    private Cart buildCart(User user) {
        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>());
        return cart;
    }

    private Product buildProduct(BigDecimal basePrice) {
        Product p = new Product();
        p.setId(10L);
        p.setName("Product");
        p.setSku("SKU-001");
        p.setBasePrice(basePrice);
        p.setStatus(ProductStatus.PUBLISHED);
        p.setImages(new ArrayList<>());
        p.setVariants(new ArrayList<>());
        return p;
    }

    private ProductVariant buildVariant(boolean available, int stock) {
        Product p = buildProduct(new BigDecimal("500.00"));
        ProductVariant v = new ProductVariant();
        v.setId(99L);
        v.setProduct(p);
        v.setSku("SKU-001-M");
        v.setAvailable(available);
        v.setStockQuantity(stock);
        return v;
    }

    private ProductVariant buildVariantWithPrice(Product product,
                                                  BigDecimal priceOverride, int stock) {
        ProductVariant v = new ProductVariant();
        v.setId(99L);
        v.setProduct(product);
        v.setSku("SKU-001-M");
        v.setPriceOverride(priceOverride);
        v.setStockQuantity(stock);
        v.setAvailable(stock > 0);
        return v;
    }
}
