package com.productverse.backend.cart.repository;

import com.productverse.backend.cart.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByIdAndCartId(Long itemId, Long cartId);

    Optional<CartItem> findByCartIdAndVariantIdAndDesignId(Long cartId, Long variantId, Long designId);

    void deleteByCartId(Long cartId);
}
