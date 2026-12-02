package com.productverse.backend.order.enums;

import java.util.Set;

public enum OrderStatus {
    PENDING,
    CONFIRMED,
    PROCESSING,
    SHIPPED,
    DELIVERED,
    CANCELLED,
    REFUNDED;

    public boolean canTransitionTo(OrderStatus next) {
        return switch (this) {
            case PENDING    -> Set.of(CONFIRMED, CANCELLED).contains(next);
            case CONFIRMED  -> Set.of(PROCESSING, CANCELLED).contains(next);
            case PROCESSING -> Set.of(SHIPPED, CANCELLED).contains(next);
            case SHIPPED    -> Set.of(DELIVERED).contains(next);
            case DELIVERED  -> Set.of(REFUNDED).contains(next);
            case CANCELLED, REFUNDED -> false;
        };
    }
}
