package com.productverse.backend.order.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
        @NotBlank(message = "Recipient name is required")
        @Size(max = 255)
        String shippingName,

        @NotBlank(message = "Address line 1 is required")
        @Size(max = 500)
        String shippingAddressLine1,

        @Size(max = 255)
        String shippingAddressLine2,

        @NotBlank(message = "City is required")
        @Size(max = 100)
        String shippingCity,

        @NotBlank(message = "State is required")
        @Size(max = 100)
        String shippingState,

        @NotBlank(message = "Pincode is required")
        @Pattern(regexp = "^[0-9]{4,10}$", message = "Pincode must be 4-10 digits")
        String shippingPincode,

        @NotBlank(message = "Country is required")
        @Size(max = 100)
        String shippingCountry,

        @Size(max = 20)
        String shippingPhone,

        @Size(max = 500)
        String notes
) {}
