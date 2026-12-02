package com.productverse.backend.order;

import com.productverse.backend.cart.entity.Cart;
import com.productverse.backend.cart.entity.CartItem;
import com.productverse.backend.cart.repository.CartRepository;
import com.productverse.backend.cart.service.CartService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.order.dto.CheckoutRequest;
import com.productverse.backend.order.dto.OrderDto;
import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.order.service.OrderService;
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
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private OrderRepository orderRepository;
    @Mock private CartRepository cartRepository;
    @Mock private CartService cartService;
    @Mock private ProductVariantRepository variantRepository;
    @Mock private UserService userService;
    @Mock private NotificationService notificationService;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orderRepository, cartRepository, cartService,
                variantRepository, userService, notificationService
        );
    }

    @Test
    void checkout_calculatesServerSideTotals() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariant(product, null, 10);

        CartItem item = new CartItem();
        item.setProduct(product);
        item.setVariant(variant);
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("999.99")); // client price — must be ignored

        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>(List.of(item)));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));
        when(variantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(variantRepository.save(any())).thenReturn(variant);
        when(orderRepository.existsByOrderNumber(anyString())).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(1L);
            o.getItems().forEach(i -> i.setOrder(o));
            return o;
        });
        when(cartRepository.save(any())).thenReturn(cart);

        CheckoutRequest req = buildCheckoutRequest();
        OrderDto result = orderService.checkout("user@example.com", req);

        // Server-calculated: 2 × 500.00 = 1000.00 (above 999 threshold → free shipping)
        assertThat(result.subtotal()).isEqualByComparingTo("1000.00");
        assertThat(result.shippingCharge()).isEqualByComparingTo("0.00");
        assertThat(result.totalAmount()).isEqualByComparingTo("1000.00");
        assertThat(result.status()).isEqualTo("PENDING");
    }

    @Test
    void checkout_appliesShippingBelowThreshold() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("400.00"));
        ProductVariant variant = buildVariant(product, null, 5);

        CartItem item = new CartItem();
        item.setProduct(product);
        item.setVariant(variant);
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("400.00"));

        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>(List.of(item)));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));
        when(variantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(variantRepository.save(any())).thenReturn(variant);
        when(orderRepository.existsByOrderNumber(anyString())).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0); o.setId(2L); return o;
        });
        when(cartRepository.save(any())).thenReturn(cart);

        OrderDto result = orderService.checkout("user@example.com", buildCheckoutRequest());

        // 2 × 400 = 800 < 999 → shipping = 99
        assertThat(result.subtotal()).isEqualByComparingTo("800.00");
        assertThat(result.shippingCharge()).isEqualByComparingTo("99.00");
        assertThat(result.totalAmount()).isEqualByComparingTo("899.00");
    }

    @Test
    void checkout_usesVariantPriceOverride() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariant(product, new BigDecimal("350.00"), 5);

        CartItem item = new CartItem();
        item.setProduct(product);
        item.setVariant(variant);
        item.setQuantity(1);
        item.setUnitPrice(BigDecimal.ZERO); // client sends wrong price

        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>(List.of(item)));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));
        when(variantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(variantRepository.save(any())).thenReturn(variant);
        when(orderRepository.existsByOrderNumber(anyString())).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0); o.setId(3L); return o;
        });
        when(cartRepository.save(any())).thenReturn(cart);

        OrderDto result = orderService.checkout("user@example.com", buildCheckoutRequest());

        assertThat(result.subtotal()).isEqualByComparingTo("350.00");
    }

    @Test
    void checkout_emptyCartThrows() {
        User user = buildUser();
        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>());

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.checkout("user@example.com", buildCheckoutRequest()))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("cart is empty");
    }

    @Test
    void checkout_insufficientStockThrows() {
        User user = buildUser();
        Product product = buildProduct(new BigDecimal("500.00"));
        ProductVariant variant = buildVariant(product, null, 1); // only 1 in stock

        CartItem item = new CartItem();
        item.setProduct(product);
        item.setVariant(variant);
        item.setQuantity(3); // requesting 3
        item.setUnitPrice(new BigDecimal("500.00"));

        Cart cart = new Cart();
        cart.setId(1L);
        cart.setUser(user);
        cart.setItems(new ArrayList<>(List.of(item)));

        when(userService.findByEmailOrThrow("user@example.com")).thenReturn(user);
        when(cartRepository.findByUserIdWithItems(user.getId())).thenReturn(Optional.of(cart));
        when(variantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));

        assertThatThrownBy(() -> orderService.checkout("user@example.com", buildCheckoutRequest()))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void orderStatus_validTransitions() {
        assertThat(OrderStatus.PENDING.canTransitionTo(OrderStatus.CONFIRMED)).isTrue();
        assertThat(OrderStatus.PENDING.canTransitionTo(OrderStatus.CANCELLED)).isTrue();
        assertThat(OrderStatus.CONFIRMED.canTransitionTo(OrderStatus.PROCESSING)).isTrue();
        assertThat(OrderStatus.SHIPPED.canTransitionTo(OrderStatus.DELIVERED)).isTrue();
        assertThat(OrderStatus.DELIVERED.canTransitionTo(OrderStatus.REFUNDED)).isTrue();
    }

    @Test
    void orderStatus_invalidTransitions() {
        assertThat(OrderStatus.DELIVERED.canTransitionTo(OrderStatus.CANCELLED)).isFalse();
        assertThat(OrderStatus.CANCELLED.canTransitionTo(OrderStatus.CONFIRMED)).isFalse();
        assertThat(OrderStatus.REFUNDED.canTransitionTo(OrderStatus.PENDING)).isFalse();
        assertThat(OrderStatus.PENDING.canTransitionTo(OrderStatus.SHIPPED)).isFalse();
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private User buildUser() {
        return User.builder().id(1L).email("user@example.com").displayName("User")
                .role(UserRole.CUSTOMER).status(AccountStatus.ACTIVE)
                .passwordHash("hash").build();
    }

    private Product buildProduct(BigDecimal price) {
        Product p = new Product();
        p.setId(10L);
        p.setName("Test Product");
        p.setSku("TEST-001");
        p.setBasePrice(price);
        p.setStatus(ProductStatus.PUBLISHED);
        p.setImages(new ArrayList<>());
        p.setVariants(new ArrayList<>());
        return p;
    }

    private ProductVariant buildVariant(Product product, BigDecimal priceOverride, int stock) {
        ProductVariant v = new ProductVariant();
        v.setId(20L);
        v.setProduct(product);
        v.setSku("TEST-001-M");
        v.setSize("M");
        v.setColor("Black");
        v.setPriceOverride(priceOverride);
        v.setStockQuantity(stock);
        v.setAvailable(stock > 0);
        return v;
    }

    private CheckoutRequest buildCheckoutRequest() {
        return new CheckoutRequest(
                "Test User", "123 Main St", null,
                "Mumbai", "Maharashtra", "400001", "India", "9876543210", null
        );
    }
}
