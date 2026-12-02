package com.productverse.backend.storage.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.storage.dto.UploadResponse;
import com.productverse.backend.storage.service.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/storage")
@Tag(name = "Storage", description = "File upload for avatars, product images, and design previews")
public class StorageController {

    private final StorageService storageService;

    public StorageController(StorageService storageService) {
        this.storageService = storageService;
    }

    @PostMapping(value = "/upload/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload user avatar image")
    public ResponseEntity<ApiResponse<UploadResponse>> uploadAvatar(
            @RequestParam("file") MultipartFile file) {
        String url = storageService.store(file, "avatars");
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(new UploadResponse(url, "avatar")));
    }

    @PostMapping(value = "/upload/product", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload product image")
    public ResponseEntity<ApiResponse<UploadResponse>> uploadProductImage(
            @RequestParam("file") MultipartFile file) {
        String url = storageService.store(file, "products");
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(new UploadResponse(url, "product")));
    }

    @PostMapping(value = "/upload/design", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload design preview image")
    public ResponseEntity<ApiResponse<UploadResponse>> uploadDesignPreview(
            @RequestParam("file") MultipartFile file) {
        String url = storageService.store(file, "designs");
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(new UploadResponse(url, "design")));
    }
}
