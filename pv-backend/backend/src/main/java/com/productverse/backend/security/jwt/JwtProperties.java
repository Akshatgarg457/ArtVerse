package com.productverse.backend.security.jwt;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.Assert;

import jakarta.annotation.PostConstruct;

@Component
@ConfigurationProperties(prefix = "app.jwt")
public class JwtProperties {

    private String secret;
    private long expirationMs = 86400000L; // 24h default
    private String issuer = "productverse";

    @PostConstruct
    public void validate() {
        Assert.hasText(secret, "JWT secret (app.jwt.secret) must not be blank");
        Assert.isTrue(secret.length() >= 32,
                "JWT secret must be at least 32 characters for HS256 security");
    }

    public String getSecret() { return secret; }
    public void setSecret(String secret) { this.secret = secret; }

    public long getExpirationMs() { return expirationMs; }
    public void setExpirationMs(long expirationMs) { this.expirationMs = expirationMs; }

    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }
}
