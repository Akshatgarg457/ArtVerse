package com.productverse.backend.storage.service;

import com.productverse.backend.common.exception.BusinessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

/**
 * Local filesystem storage implementation.
 * Replace with S3/GCS adapter for production object storage.
 * The interface contract is: upload → return a public URL string.
 */
@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif"
    );
    private static final long MAX_BYTES_DEFAULT = 10L * 1024 * 1024; // 10 MB

    private final String storageType;
    private final String localBaseDir;
    private final long maxFileSizeMb;

    public StorageService(
            @Value("${app.storage.type:local}") String storageType,
            @Value("${app.storage.local.base-dir:./uploads}") String localBaseDir,
            @Value("${app.storage.max-file-size-mb:10}") long maxFileSizeMb
    ) {
        this.storageType = storageType;
        this.localBaseDir = localBaseDir;
        this.maxFileSizeMb = maxFileSizeMb;
    }

    /**
     * Upload a file and return its accessible URL/path.
     *
     * @param file   uploaded multipart file
     * @param folder logical folder (e.g. "avatars", "products", "designs")
     * @return relative or absolute URL for the stored file
     */
    public String store(MultipartFile file, String folder) {
        validateFile(file);

        if ("local".equalsIgnoreCase(storageType)) {
            return storeLocal(file, folder);
        }
        // Future: delegate to S3/GCS adapter
        throw new BusinessException("STORAGE_NOT_CONFIGURED",
                "Storage type '" + storageType + "' is not implemented. Use 'local' for development.");
    }

    private String storeLocal(MultipartFile file, String folder) {
        try {
            // Sanitize folder name — only alphanumeric and hyphens
            String safeFolder = folder.replaceAll("[^a-zA-Z0-9-]", "");
            Path uploadDir = Paths.get(localBaseDir, safeFolder);
            Files.createDirectories(uploadDir);

            String originalName = file.getOriginalFilename();
            String ext = "";
            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf('.'));
                // Only allow safe extensions
                if (!Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif").contains(ext.toLowerCase())) {
                    throw new BusinessException("FILE_TYPE", "File extension not allowed");
                }
            }

            // Generate a random server-side filename — never trust client filename
            String filename = UUID.randomUUID() + ext;
            Path destination = uploadDir.resolve(filename);

            // Path traversal guard
            if (!destination.normalize().startsWith(uploadDir.normalize())) {
                throw new BusinessException("INVALID_PATH", "Invalid file path");
            }

            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
            log.info("Stored file: {}", destination);

            // Return a relative path; prefix with a CDN base URL in production
            return "/" + safeFolder + "/" + filename;

        } catch (IOException e) {
            log.error("Failed to store file", e);
            throw new BusinessException("STORAGE_ERROR", "Failed to store file: " + e.getMessage());
        }
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("FILE_EMPTY", "No file provided");
        }

        long maxBytes = maxFileSizeMb * 1024 * 1024;
        if (file.getSize() > maxBytes) {
            throw new BusinessException("FILE_TOO_LARGE",
                    "File size exceeds maximum of " + maxFileSizeMb + "MB");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new BusinessException("FILE_TYPE",
                    "Only JPEG, PNG, WebP, and GIF images are allowed");
        }
    }
}
