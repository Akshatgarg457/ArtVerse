package com.productverse.backend.design.service;

import com.productverse.backend.design.entity.Design;
import com.productverse.backend.product.entity.Product;
import java.util.Locale;

/** Keeps a saved studio style attached to the physical catalog item it describes. */
public final class DesignProductMatch {
    private DesignProductMatch() {}

    public static boolean matches(Design design, Product product) {
        if (design == null) return true;
        if (design.getProduct() != null) {
            return design.getProduct().getId().equals(product.getId());
        }
        return matches(design.getSelectedSleeveType(), product.getName());
    }

    public static boolean matches(String style, String productName) {
        if (style == null || style.isBlank()) return true;
        String name = productName == null ? "" : productName.toLowerCase(Locale.ROOT);
        String selected = style.toLowerCase(Locale.ROOT);
        if (selected.contains("full sleeve") || selected.contains("long sleeve"))
            return name.contains("full sleeve") || name.contains("long sleeve");
        if (selected.contains("oversized")) return name.contains("oversized");
        if (selected.contains("slim fit")) return name.contains("slim") || name.contains("athletic tee");
        if (selected.contains("polo")) return name.contains("polo");
        if (selected.contains("v-neck")) return name.contains("v-neck") || name.contains("v neck");
        if (selected.contains("zip-up")) return name.contains("zip-up") || name.contains("zip up");
        if (selected.contains("sleeveless")) return name.contains("sleeveless");
        if (selected.contains("pullover")) return name.contains("pullover") || name.contains("essential hoodie");
        if (selected.contains("smart watch")) return name.contains("smart");
        if (selected.contains("chronograph")) return name.contains("chronograph");
        if (selected.contains("analog")) return name.contains("analog") || name.contains("classic leather");
        if (selected.contains("minimalist")) return name.contains("minimalist") || name.contains("bauhaus");
        if (selected.contains("campus classic")) return name.contains("campus classic");
        if (selected.contains("ergolite")) return name.contains("ergolite");
        if (selected.contains("messenger")) return name.contains("messenger");
        if (selected.contains("duffle")) return name.contains("duffle");
        if (selected.contains("half sleeve")) return name.contains("signature tee")
                || name.contains("graphic print tee") || name.contains("half sleeve");
        return true;
    }
}
