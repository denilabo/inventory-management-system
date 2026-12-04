package com.example.inventory.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.0", message = "Price must be 0 or more")
        @Digits(integer = 10, fraction = 2, message = "Price allows up to 2 decimal places")
        BigDecimal price,

        @NotNull(message = "Quantity in stock is required")
        @Min(value = 0, message = "Quantity must be 0 or more")
        Integer quantityInStock,

        @Size(max = 100, message = "Category must be at most 100 characters")
        String category
) {}
