package com.productverse.backend.design.service;

import com.productverse.backend.common.exception.ServiceUnavailableException;
import com.productverse.backend.design.dto.AiGenerateRequest;
import com.productverse.backend.design.dto.AiGenerateResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Optional AI artwork generation service.
 * Backed by an external provider (e.g. OpenAI DALL-E, Stability AI).
 *
 * When app.ai.provider=none (default), all methods throw ServiceUnavailableException.
 * The entire design workflow functions without AI — this is an optional enhancement.
 * API keys are never exposed to the frontend.
 */
@Service
public class AiDesignService {

    private static final Logger log = LoggerFactory.getLogger(AiDesignService.class);

    private final String provider;
    private final String apiKey;
    private final int maxRequestsPerUserPerDay;

    public AiDesignService(
            @Value("${app.ai.provider:none}") String provider,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.max-requests-per-user-per-day:10}") int maxRequestsPerUserPerDay
    ) {
        this.provider = provider;
        this.apiKey = apiKey;
        this.maxRequestsPerUserPerDay = maxRequestsPerUserPerDay;
    }

    public boolean isConfigured() {
        return !"none".equalsIgnoreCase(provider) && apiKey != null && !apiKey.isBlank();
    }

    /**
     * Generate an artwork image from a text prompt.
     * Returns a URL to the generated image (server-side URL, never raw provider URL exposed).
     *
     * @param userEmail   the requesting user (for rate limiting)
     * @param request     generation parameters
     */
    public AiGenerateResponse generateArtwork(String userEmail, AiGenerateRequest request) {
        if (!isConfigured()) {
            throw new ServiceUnavailableException(
                    "AI design generation is not configured. "
                    + "Set app.ai.provider and app.ai.api-key to enable this feature.");
        }

        // Rate limiting hook — implement with Redis or DB counter in production
        log.info("AI generation requested by {} using provider {}", userEmail, provider);

        // Provider dispatch
        return switch (provider.toLowerCase()) {
            case "openai"    -> callOpenAi(request);
            case "stability" -> callStabilityAi(request);
            default -> throw new ServiceUnavailableException(
                    "Unknown AI provider: " + provider);
        };
    }

    private AiGenerateResponse callOpenAi(AiGenerateRequest request) {
        // Stub — implement with openai-java SDK or RestTemplate when provider is configured
        // Never call this when apiKey is blank (checked by isConfigured())
        throw new ServiceUnavailableException(
                "OpenAI provider integration is not yet implemented. "
                + "Add the openai-java dependency and implement this method.");
    }

    private AiGenerateResponse callStabilityAi(AiGenerateRequest request) {
        throw new ServiceUnavailableException(
                "Stability AI provider integration is not yet implemented.");
    }
}
