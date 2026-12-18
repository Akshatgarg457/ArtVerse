package com.productverse.backend.cart.service;

import com.productverse.backend.cart.dto.*;
import com.productverse.backend.cart.entity.Cart;
import com.productverse.backend.cart.entity.CartItem;
import com.productverse.backend.cart.repository.CartItemRepository;
import com.productverse.backend.cart.repository.CartRepository;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.service.DesignProductMatch;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository variantRepository;
    private final DesignRepository designRepository;
    private final UserService userService;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductVariantRepository variantRepository,
            DesignRepository designRepository,
            UserService userService
    ) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.variantRepository = variantRepository;
        this.designRepository = designRepository;
        this.userService = userService;
    }

    @Transactional
    public CartDto getCart(String userEmail) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserIdWithItems(user.getId())
                .orElseGet(() -> createCart(user));
        return toDto(cart);
    }

    @Transactional
    public CartDto addItem(String userEmail, AddToCartRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserIdWithItems(user.getId())
                .orElseGet(() -> createCart(user));

        ProductVariant variant = variantRepository.findById(req.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Variant", req.variantId()));

        Product product = variant.getProduct();
        validateVariantPurchasable(variant, product);

        if (variant.getStockQuantity() < req.quantity()) {
            throw new BusinessException("INSUFFICIENT_STOCK",
                    "Only " + variant.getStockQuantity() + " units available");
        }

        // Resolve design (optional)
        Design design = null;
        if (req.designId() != null) {
            design = designRepository.findById(req.designId())
                    .orElseThrow(() -> new ResourceNotFoundException("Design", req.designId()));
            // Design must be owned by the user or be published
            boolean isOwner = design.getOwner().getId().equals(user.getId());
            boolean isPublished = design.getStatus() == DesignStatus.PUBLISHED;
            if (!isOwner && !isPublished) {
                throw new BusinessException("Cannot attach a private design you do not own");
            }
            // The persisted product link is authoritative for older designs whose
            // style label may differ from the marketplace product name.
            if (!DesignProductMatch.matches(design, product)) {
                throw new BusinessException("This saved design is for a different product style");
            }
        }

        // If same variant+design already in cart, increment quantity
        final Long designId = design != null ? design.getId() : null;
        Optional<CartItem> existing = cartItemRepository
                .findByCartIdAndVariantIdAndDesignId(cart.getId(), variant.getId(), designId);

        if (existing.isPresent()) {
            CartItem item = existing.get();
            int newQty = item.getQuantity() + req.quantity();
            if (variant.getStockQuantity() < newQty) {
                throw new BusinessException("INSUFFICIENT_STOCK",
                        "Cannot add " + req.quantity() + " more; only "
                        + variant.getStockQuantity() + " units available");
            }
            item.setQuantity(newQty);
            cartItemRepository.save(item);
        } else {
            BigDecimal unitPrice = variant.getPriceOverride() != null
                    ? variant.getPriceOverride()
                    : product.getBasePrice();

            CartItem item = CartItem.builder()
                    .cart(cart)
                    .product(product)
                    .variant(variant)
                    .design(design)
                    .quantity(req.quantity())
                    .unitPrice(unitPrice)
                    .build();
            cart.getItems().add(item);
            cartItemRepository.save(item);
        }

        return toDto(cartRepository.findByUserIdWithItems(user.getId()).orElseThrow());
    }

    @Transactional
    public CartDto updateItemQuantity(String userEmail, Long itemId, UpdateCartItemRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found"));

        CartItem item = cartItemRepository.findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item", itemId));

        if (item.getVariant().getStockQuantity() < req.quantity()) {
            throw new BusinessException("INSUFFICIENT_STOCK",
                    "Only " + item.getVariant().getStockQuantity() + " units available");
        }

        item.setQuantity(req.quantity());
        cartItemRepository.save(item);
        return toDto(cartRepository.findByUserIdWithItems(user.getId()).orElseThrow());
    }

    @Transactional
    public CartDto removeItem(String userEmail, Long itemId) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found"));

        CartItem item = cartItemRepository.findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item", itemId));

        cart.getItems().remove(item);
        cartItemRepository.delete(item);
        return toDto(cartRepository.findByUserIdWithItems(user.getId()).orElseThrow());
    }

    @Transactional
    public CartDto clearCart(String userEmail) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseGet(() -> createCart(user));
        cart.getItems().clear();
        cartItemRepository.deleteByCartId(cart.getId());
        return toDto(cartRepository.findByUserIdWithItems(user.getId()).orElseThrow());
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    @Transactional
    public Cart createCart(User user) {
        Cart cart = Cart.builder().user(user).build();
        return cartRepository.save(cart);
    }

    private void validateVariantPurchasable(ProductVariant variant, Product product) {
        if (!variant.isAvailable() || variant.getStockQuantity() <= 0) {
            throw new BusinessException("VARIANT_UNAVAILABLE",
                    "This variant is currently unavailable");
        }
        if (product.getStatus() != ProductStatus.PUBLISHED) {
            throw new BusinessException("PRODUCT_UNAVAILABLE",
                    "This product is not currently available for purchase");
        }
    }

    private CartDto toDto(Cart cart) {
        List<String> warnings = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalItems = 0;

        List<CartItemDto> itemDtos = new ArrayList<>();
        for (CartItem item : cart.getItems()) {
            ProductVariant v = item.getVariant();
            Product p = item.getProduct();

            boolean styleMatches = DesignProductMatch.matches(item.getDesign(), p);
            boolean available = styleMatches && v.isAvailable()
                    && v.getStockQuantity() > 0
                    && p.getStatus() == ProductStatus.PUBLISHED;

            if (!available) {
                warnings.add(styleMatches
                        ? "Item '" + p.getName() + "' (" + v.getSku() + ") is no longer available"
                        : "Design '" + item.getDesign().getName() + "' does not match " + p.getName());
            }

            // Recalculate server-side price (in case catalog price changed)
            BigDecimal currentPrice = v.getPriceOverride() != null
                    ? v.getPriceOverride()
                    : p.getBasePrice();

            BigDecimal lineTotal = currentPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            if (available) {
                subtotal = subtotal.add(lineTotal);
                totalItems += item.getQuantity();
            }

            itemDtos.add(new CartItemDto(
                    item.getId(),
                    p.getId(), p.getName(), p.getThumbnailUrl(),
                    v.getId(), v.getSku(), v.getSize(), v.getColor(), v.getFit(),
                    item.getDesign() != null ? item.getDesign().getId() : null,
                    item.getDesign() != null && item.getDesign().getProduct() != null
                            ? item.getDesign().getProduct().getId() : null,
                    item.getDesign() != null ? item.getDesign().getName() : null,
                    item.getDesign() != null ? item.getDesign().getSelectedSleeveType() : null,
                    item.getDesign() != null ? item.getDesign().getSelectedColor() : null,
                    item.getDesign() != null ? (item.getDesign().getFrontPreviewUrl() != null
                            ? item.getDesign().getFrontPreviewUrl() : item.getDesign().getBackPreviewUrl()) : null,
                    item.getDesign() != null && item.getDesign().getFrontPreviewUrl() == null ? "back" : "front",
                    item.getQuantity(),
                    currentPrice,
                    lineTotal,
                    available,
                    v.getStockQuantity(),
                    item.getAddedAt()
            ));
        }

        return new CartDto(cart.getId(), itemDtos, subtotal, totalItems, warnings, cart.getUpdatedAt());
    }
}
