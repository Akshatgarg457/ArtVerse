package com.productverse.backend.integration;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end integration test covering the complete ProductVerse flow:
 * 1. Register & login
 * 2. Get current user
 * 3. Register brand, create product + variant
 * 4. Browse catalog
 * 5. Create a design, publish it
 * 6. Like and comment on the design
 * 7. Add to cart, checkout
 * 8. Verify unauthorized access is denied
 *
 * Requires Docker for Testcontainers MySQL.
 */
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class FullFlowIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // Shared state across ordered tests
    private static String customerToken;
    private static String brandToken;
    private static String adminToken;
    private static Long brandProfileId;
    private static Long productId;
    private static Long variantId;
    private static Long designId;
    private static Long cartItemId;
    private static Long orderId;

    // ── 1. Register customer ──────────────────────────────────────────────────

    @Test
    @Order(1)
    void register_customer() throws Exception {
        Map<String, String> body = Map.of(
                "displayName", "Test Customer",
                "email", "customer@test.com",
                "password", "password123"
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "/api/v1/auth/register", body, String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        JsonNode data = objectMapper.readTree(response.getBody())
                .path("data");
        customerToken = data.path("accessToken").asText();
        assertThat(customerToken).isNotBlank();
        assertThat(data.path("user").path("role").asText()).isEqualTo("CUSTOMER");
    }

    // ── 2. Get current user ────────────────────────────────────────────────────

    @Test
    @Order(2)
    void getCurrentUser_returnsAuthenticatedUser() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/users/me", HttpMethod.GET,
                authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("email").asText()).isEqualTo("customer@test.com");
    }

    // ── 3. Register brand and create product ──────────────────────────────────

    @Test
    @Order(3)
    void register_brandApplication_andAdminApproves() throws Exception {
        // Seed an administrator directly — ADMIN accounts cannot self-register
        if (userRepository.findByEmailIgnoreCase("admin@test.com").isEmpty()) {
            userRepository.save(User.builder()
                    .email("admin@test.com")
                    .passwordHash(passwordEncoder.encode("password123"))
                    .displayName("Platform Admin")
                    .role(UserRole.ADMIN)
                    .status(AccountStatus.ACTIVE)
                    .build());
        }

        Map<String, String> body = Map.of(
                "brandName", "Test Brand",
                "ownerName", "Test Owner",
                "businessEmail", "brand@test.com",
                "contactNumber", "9876543210",
                "description", "Brand used by integration tests",
                "businessAddress", "1 Test Street, Mumbai",
                "businessRegistrationInfo", "GSTIN-TEST-001",
                "brandCategory", "Apparel",
                "password", "password123",
                "confirmPassword", "password123"
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "/api/v1/brands/register", body, String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        brandToken = data.path("accessToken").asText();
        assertThat(data.path("user").path("role").asText()).isEqualTo("BRAND");

        // Brand profile starts as PENDING
        ResponseEntity<String> profileResponse = restTemplate.exchange(
                "/api/v1/brand/profile", HttpMethod.GET, authHeader(brandToken), String.class);
        assertThat(profileResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode profile = objectMapper.readTree(profileResponse.getBody()).path("data");
        brandProfileId = profile.path("id").asLong();
        assertThat(profile.path("status").asText()).isEqualTo("PENDING");

        // Admin logs in and approves the application
        Map<String, String> adminLogin = Map.of(
                "email", "admin@test.com",
                "password", "password123"
        );
        ResponseEntity<String> loginResponse = restTemplate.postForEntity(
                "/api/v1/auth/login", adminLogin, String.class);
        assertThat(loginResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        adminToken = objectMapper.readTree(loginResponse.getBody())
                .path("data").path("accessToken").asText();

        ResponseEntity<String> approveResponse = restTemplate.exchange(
                "/api/v1/admin/brands/" + brandProfileId + "/approve",
                HttpMethod.POST, authHeader(adminToken), String.class);
        assertThat(approveResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(objectMapper.readTree(approveResponse.getBody())
                .path("data").path("status").asText()).isEqualTo("APPROVED");
    }

    @Test
    @Order(4)
    void createProduct_asBrand() throws Exception {
        // First get category ID from seeded data
        ResponseEntity<String> catResponse = restTemplate.getForEntity(
                "/api/v1/categories", String.class);
        JsonNode categories = objectMapper.readTree(catResponse.getBody())
                .path("data");
        Long categoryId = categories.get(0).path("id").asLong();

        Map<String, Object> body = Map.of(
                "name", "Classic T-Shirt",
                "sku", "TSHIRT-001",
                "description", "A comfortable classic t-shirt",
                "basePrice", 499.00,
                "currency", "INR",
                "categoryId", categoryId,
                "customizable", true,
                "supportedFits", java.util.List.of("Regular", "Slim", "Oversized")
        );

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/products", HttpMethod.POST,
                authEntityWithBody(brandToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        productId = data.path("id").asLong();
        assertThat(productId).isPositive();
        assertThat(data.path("status").asText()).isEqualTo("DRAFT");
    }

    @Test
    @Order(5)
    void addVariant_toProduct() throws Exception {
        Map<String, Object> body = Map.of(
                "sku", "TSHIRT-001-M-BLK",
                "size", "M",
                "color", "Black",
                "fit", "Regular",
                "stockQuantity", 50
        );

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/products/" + productId + "/variants",
                HttpMethod.POST, authEntityWithBody(brandToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        variantId = data.path("id").asLong();
        assertThat(variantId).isPositive();
        assertThat(data.path("stockQuantity").asInt()).isEqualTo(50);
    }

    @Test
    @Order(6)
    void submitApproveAndPublishProduct() throws Exception {
        // Brand submits for approval
        ResponseEntity<String> submitResponse = restTemplate.exchange(
                "/api/v1/products/" + productId + "/submit",
                HttpMethod.POST, authHeader(brandToken), String.class);
        assertThat(submitResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(objectMapper.readTree(submitResponse.getBody())
                .path("data").path("status").asText()).isEqualTo("PENDING_APPROVAL");

        // Admin approves
        ResponseEntity<String> approveResponse = restTemplate.exchange(
                "/api/v1/admin/products/" + productId + "/approve",
                HttpMethod.POST, authHeader(adminToken), String.class);
        assertThat(approveResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(objectMapper.readTree(approveResponse.getBody())
                .path("data").path("status").asText()).isEqualTo("APPROVED");

        // Brand publishes to marketplace
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/products/" + productId + "/publish",
                HttpMethod.POST, authHeader(brandToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("status").asText()).isEqualTo("PUBLISHED");
    }

    // ── 4. Browse catalog ──────────────────────────────────────────────────────

    @Test
    @Order(7)
    void browseProducts_returnsActiveProducts() throws Exception {
        ResponseEntity<String> response = restTemplate.getForEntity(
                "/api/v1/products?size=20", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("totalElements").asInt()).isGreaterThanOrEqualTo(1);
    }

    @Test
    @Order(8)
    void getProductById_returnsDetails() throws Exception {
        ResponseEntity<String> response = restTemplate.getForEntity(
                "/api/v1/products/" + productId, String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("name").asText()).isEqualTo("Classic T-Shirt");
        assertThat(data.path("variants")).isNotEmpty();
    }

    // ── 5. Create and publish design ──────────────────────────────────────────

    @Test
    @Order(9)
    void createDesign_asCustomer() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "My Cool Design",
                "description", "A design for a t-shirt",
                "productId", productId,
                "variantId", variantId,
                "selectedColor", "Black",
                "selectedSize", "M",
                "frontArtworkJson", "{\"layers\":[]}"
        );

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/designs", HttpMethod.POST,
                authEntityWithBody(customerToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        designId = data.path("id").asLong();
        assertThat(designId).isPositive();
        assertThat(data.path("status").asText()).isEqualTo("DRAFT");

        ResponseEntity<String> privateResponse = restTemplate.getForEntity(
                "/api/v1/designs/" + designId, String.class);
        assertThat(privateResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    @Order(10)
    void publishDesign_asOwner() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/designs/" + designId + "/publish",
                HttpMethod.POST, authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("status").asText()).isEqualTo("PUBLISHED");

        ResponseEntity<String> publicResponse = restTemplate.getForEntity(
                "/api/v1/designs/" + designId, String.class);
        assertThat(publicResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(objectMapper.readTree(publicResponse.getBody()).path("data")
                .path("frontArtworkJson").asText()).contains("layers");
    }

    // ── 6. Community — likes and comments ─────────────────────────────────────

    @Test
    @Order(11)
    void likeDesign_asBrand() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/community/designs/" + designId + "/like",
                HttpMethod.POST, authHeader(brandToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("likeCount").asLong()).isEqualTo(1L);
        assertThat(data.path("likedByCurrentUser").asBoolean()).isTrue();
    }

    @Test
    @Order(12)
    void commentOnDesign() throws Exception {
        Map<String, String> body = Map.of("content", "Love this design!");

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/community/designs/" + designId + "/comments",
                HttpMethod.POST, authEntityWithBody(brandToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("content").asText()).isEqualTo("Love this design!");
    }

    @Test
    @Order(13)
    void getFeed_returnsPublishedDesigns() throws Exception {
        ResponseEntity<String> response = restTemplate.getForEntity(
                "/api/v1/community/feed", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("totalElements").asLong()).isGreaterThanOrEqualTo(1L);
    }

    // ── 7. Cart and checkout ──────────────────────────────────────────────────

    @Test
    @Order(14)
    void addToCart() throws Exception {
        Map<String, Object> body = Map.of("variantId", variantId, "quantity", 2);

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/cart/items", HttpMethod.POST,
                authEntityWithBody(customerToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("totalItems").asInt()).isEqualTo(2);
        // Server-calculated subtotal: 2 × 499 = 998
        assertThat(data.path("subtotal").decimalValue())
                .isEqualByComparingTo("998.00");
        cartItemId = data.path("items").get(0).path("itemId").asLong();
    }

    @Test
    @Order(15)
    void getCart_returnsCorrectSubtotal() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/cart", HttpMethod.GET,
                authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("subtotal").decimalValue())
                .isEqualByComparingTo("998.00");
    }

    @Test
    @Order(16)
    void checkout_createsOrderWithServerPricing() throws Exception {
        Map<String, Object> body = Map.of(
                "shippingName", "Test Customer",
                "shippingAddressLine1", "123 Main Street",
                "shippingCity", "Mumbai",
                "shippingState", "Maharashtra",
                "shippingPincode", "400001",
                "shippingCountry", "India",
                "shippingPhone", "9876543210"
        );

        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/orders/checkout", HttpMethod.POST,
                authEntityWithBody(customerToken, body), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        orderId = data.path("id").asLong();
        assertThat(orderId).isPositive();
        assertThat(data.path("status").asText()).isEqualTo("PENDING");
        // 998 < 999 threshold → shipping = 99 → total = 1097
        assertThat(data.path("subtotal").decimalValue()).isEqualByComparingTo("998.00");
        assertThat(data.path("shippingCharge").decimalValue()).isEqualByComparingTo("99.00");
        assertThat(data.path("totalAmount").decimalValue()).isEqualByComparingTo("1097.00");
    }

    @Test
    @Order(17)
    void getOrder_asOwner() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/orders/" + orderId, HttpMethod.GET,
                authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("orderNumber").asText()).startsWith("PV-");
        assertThat(data.path("items")).isNotEmpty();
        // Snapshot fields preserved
        assertThat(data.path("items").get(0).path("productName").asText())
                .isEqualTo("Classic T-Shirt");
    }

    // ── 8. Security boundary checks ───────────────────────────────────────────

    @Test
    @Order(18)
    void getOrder_asDifferentUser_returnsForbiddenOrNotFound() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/orders/" + orderId, HttpMethod.GET,
                authHeader(brandToken), String.class);

        // Brand cannot see customer's order — expect 404 (not leaking existence)
        assertThat(response.getStatusCode()).isIn(HttpStatus.NOT_FOUND, HttpStatus.FORBIDDEN);
    }

    @Test
    @Order(19)
    void unauthenticated_requestToProtectedEndpoint_returns401() {
        ResponseEntity<String> response = restTemplate.getForEntity(
                "/api/v1/cart", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    @Order(20)
    void customerCannotAccessAdminEndpoint() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/admin/users", HttpMethod.GET,
                authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    @Order(21)
    void customerCannotPublishAnotherUsersDesign() throws Exception {
        // Try to edit brand's design (doesn't exist — just verifying 404/403 is returned)
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/designs/" + designId + "/publish",
                HttpMethod.POST, authHeader(brandToken), String.class);

        // Brand doesn't own customer's design → 403
        assertThat(response.getStatusCode()).isIn(HttpStatus.FORBIDDEN, HttpStatus.UNAUTHORIZED);
    }

    @Test
    @Order(22)
    void selfRegistration_asAdminFails() throws Exception {
        Map<String, String> body = Map.of(
                "displayName", "Hacker",
                "email", "hacker@test.com",
                "password", "password123",
                "role", "ADMIN"
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "/api/v1/auth/register", body, String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).contains("Administrator accounts cannot be self-registered");
    }

    @Test
    @Order(23)
    void cancelOrder_byOwner() throws Exception {
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/v1/orders/" + orderId + "/cancel?reason=Changed+my+mind",
                HttpMethod.POST, authHeader(customerToken), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode data = objectMapper.readTree(response.getBody()).path("data");
        assertThat(data.path("status").asText()).isEqualTo("CANCELLED");
        assertThat(data.path("cancellationReason").asText()).isEqualTo("Changed my mind");
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private HttpEntity<Void> authHeader(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return new HttpEntity<>(headers);
    }

    private <T> HttpEntity<T> authEntityWithBody(String token, T body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }
}
