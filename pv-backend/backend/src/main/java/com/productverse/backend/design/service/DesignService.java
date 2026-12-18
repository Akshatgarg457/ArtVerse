package com.productverse.backend.design.service;

import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.design.dto.CreateDesignRequest;
import com.productverse.backend.design.dto.DesignDto;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.entity.DesignPreviewImage;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.design.repository.DesignPreviewImageRepository;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Base64;
import java.util.UUID;

@Service
public class DesignService {

    private static final int MAX_ARTWORK_JSON_BYTES = 5_000_000;
    private static final int MAX_PREVIEW_BYTES = 2_000_000;

    private final DesignRepository designRepository;
    private final DesignPreviewImageRepository previewRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final UserService userService;

    public DesignService(
            DesignRepository designRepository,
            DesignPreviewImageRepository previewRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            UserService userService
    ) {
        this.designRepository = designRepository;
        this.previewRepository = previewRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.userService = userService;
    }

    @Transactional
    public DesignDto createDesign(String ownerEmail, CreateDesignRequest req) {
        User owner = userService.findByEmailOrThrow(ownerEmail);
        assertNameAvailable(owner.getId(), req.name(), null);
        validateArtworkSize(req.frontArtworkJson());
        validateArtworkSize(req.backArtworkJson());

        Design design = new Design();
        design.setOwner(owner);
        design.setName(req.name());
        design.setDescription(req.description());
        design.setStatus(DesignStatus.DRAFT);
        applyRequestFields(design, req);

        designRepository.save(design);
        storePreviews(design, req);
        return toDto(designRepository.save(design));
    }

    @Transactional(readOnly = true)
    public PageResponse<DesignDto> getMyDesigns(String ownerEmail, Pageable pageable) {
        User owner = userService.findByEmailOrThrow(ownerEmail);
        Page<DesignDto> page = designRepository
                .findByOwnerIdOrderByUpdatedAtDesc(owner.getId(), pageable)
                .map(this::toDto);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public DesignDto getDesignById(String requestorEmail, Long id) {
        Design design = findOrThrow(id);
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        // PUBLISHED designs are visible to all; DRAFT/ARCHIVED only to owner or admin
        if (design.getStatus() != DesignStatus.PUBLISHED) {
            assertOwnerOrAdmin(requestor, design);
        }
        return toDto(design);
    }

    @Transactional(readOnly = true)
    public DesignDto getPublicDesign(Long id) {
        Design design = findOrThrow(id);
        if (design.getStatus() != DesignStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Design", id);
        }
        return toDto(design);
    }

    @Transactional
    public DesignDto updateDesign(String ownerEmail, Long id, CreateDesignRequest req) {
        User owner = userService.findByEmailOrThrow(ownerEmail);
        Design design = findOrThrow(id);
        assertOwnerOrAdmin(owner, design);
        if (req.name() != null && !req.name().trim().equalsIgnoreCase(design.getName())) {
            assertNameAvailable(owner.getId(), req.name(), id);
        }

        if (design.getStatus() == DesignStatus.ARCHIVED) {
            throw new BusinessException("Cannot edit an archived design");
        }
        validateArtworkSize(req.frontArtworkJson());
        validateArtworkSize(req.backArtworkJson());

        design.setName(req.name());
        if (req.description() != null) design.setDescription(req.description());
        applyRequestFields(design, req);

        storePreviews(design, req);
        return toDto(designRepository.save(design));
    }

    @Transactional
    public DesignDto publishDesign(String ownerEmail, Long id) {
        User owner = userService.findByEmailOrThrow(ownerEmail);
        Design design = findOrThrow(id);
        assertOwnerOrAdmin(owner, design);

        if (design.getStatus() == DesignStatus.ARCHIVED) {
            throw new BusinessException("Cannot publish an archived design");
        }
        if (design.getFrontArtworkJson() == null && design.getBackArtworkJson() == null) {
            throw new BusinessException("PUBLISH_ERROR",
                    "Design must have at least front or back artwork to be published");
        }
        design.setStatus(DesignStatus.PUBLISHED);
        return toDto(designRepository.save(design));
    }

    @Transactional
    public void deleteDesign(String ownerEmail, Long id) {
        User owner = userService.findByEmailOrThrow(ownerEmail);
        Design design = findOrThrow(id);
        assertOwnerOrAdmin(owner, design);
        design.setStatus(DesignStatus.ARCHIVED);
        designRepository.save(design);
    }

    @Transactional
    public DesignDto duplicateDesign(String requestorEmail, Long id) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Design original = findOrThrow(id);

        // Can duplicate own designs, or published designs
        if (original.getStatus() != DesignStatus.PUBLISHED
                && !original.getOwner().getId().equals(requestor.getId())) {
            throw new AccessDeniedException("Cannot duplicate a private design you do not own");
        }

        Design copy = new Design();
        copy.setOwner(requestor);
        copy.setName(original.getName() + " (copy)");
        copy.setDescription(original.getDescription());
        copy.setProduct(original.getProduct());
        copy.setVariant(original.getVariant());
        copy.setSelectedColor(original.getSelectedColor());
        copy.setSelectedSize(original.getSelectedSize());
        copy.setSelectedFit(original.getSelectedFit());
        copy.setSelectedSleeveType(original.getSelectedSleeveType());
        copy.setFrontArtworkJson(original.getFrontArtworkJson());
        copy.setBackArtworkJson(original.getBackArtworkJson());
        copy.setEditorStateJson(original.getEditorStateJson());
        copy.setStatus(DesignStatus.DRAFT);
        return toDto(designRepository.save(copy));
    }

    @Transactional
    public DesignDto remixDesign(String requestorEmail, Long originalId, CreateDesignRequest req) {
        User requestor = userService.findByEmailOrThrow(requestorEmail);
        Design original = findOrThrow(originalId);

        if (original.getStatus() != DesignStatus.PUBLISHED) {
            throw new AccessDeniedException("Can only remix published designs");
        }
        if (original.getOwner().getId().equals(requestor.getId())) {
            throw new BusinessException("Cannot remix your own design; use duplicate instead");
        }

        validateArtworkSize(req.frontArtworkJson());
        validateArtworkSize(req.backArtworkJson());

        Design remix = new Design();
        remix.setOwner(requestor);
        String requestedName = req.name() == null ? "" : req.name().trim();
        remix.setName(requestedName.isEmpty() || "Remix".equalsIgnoreCase(requestedName)
                ? original.getName() + " (Remix)"
                : requestedName);
        remix.setDescription(req.description() != null ? req.description() : original.getDescription());
        remix.setOriginalDesign(original);
        remix.setRemixedFromUser(original.getOwner());
        remix.setStatus(DesignStatus.DRAFT);

        // Start from a full copy of the original so the remix opens editable in the studio.
        remix.setProduct(original.getProduct());
        remix.setVariant(original.getVariant());
        remix.setSelectedColor(original.getSelectedColor());
        remix.setSelectedSize(original.getSelectedSize());
        remix.setSelectedFit(original.getSelectedFit());
        remix.setSelectedSleeveType(original.getSelectedSleeveType());
        remix.setFrontArtworkJson(original.getFrontArtworkJson());
        remix.setBackArtworkJson(original.getBackArtworkJson());
        remix.setEditorStateJson(original.getEditorStateJson());
        remix.setFrontPreviewUrl(original.getFrontPreviewUrl());
        remix.setBackPreviewUrl(original.getBackPreviewUrl());

        Long originalProductId = original.getProduct() != null ? original.getProduct().getId() : null;
        if (req.productId() != null && !req.productId().equals(originalProductId)) {
            remix.setVariant(null);
        }

        // Explicit values in the request override the inherited copy.
        applyRequestFields(remix, req);

        return toDto(designRepository.save(remix));
    }

    private void applyRequestFields(Design design, CreateDesignRequest req) {
        if (req.productId() != null) {
            Product product = productRepository.findById(req.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", req.productId()));
            design.setProduct(product);
        }
        if (req.variantId() != null) {
            ProductVariant variant = variantRepository.findById(req.variantId())
                    .orElseThrow(() -> new ResourceNotFoundException("Variant", req.variantId()));
            // Ensure variant belongs to the same product
            if (design.getProduct() != null
                    && !variant.getProduct().getId().equals(design.getProduct().getId())) {
                throw new BusinessException("Variant does not belong to the selected product");
            }
            design.setVariant(variant);
        }
        if (req.selectedColor() != null) design.setSelectedColor(req.selectedColor());
        if (req.selectedSize() != null) design.setSelectedSize(req.selectedSize());
        if (req.selectedFit() != null) design.setSelectedFit(req.selectedFit());
        if (req.selectedSleeveType() != null) design.setSelectedSleeveType(req.selectedSleeveType());
        if (req.frontArtworkJson() != null) design.setFrontArtworkJson(req.frontArtworkJson());
        if (req.backArtworkJson() != null) design.setBackArtworkJson(req.backArtworkJson());
        if (req.editorStateJson() != null) design.setEditorStateJson(req.editorStateJson());
        if (req.frontPreviewUrl() != null && !req.frontPreviewUrl().startsWith("data:"))
            design.setFrontPreviewUrl(validPreviewUrl(req.frontPreviewUrl()));
        if (req.backPreviewUrl() != null && !req.backPreviewUrl().startsWith("data:"))
            design.setBackPreviewUrl(validPreviewUrl(req.backPreviewUrl()));
    }

    private String validPreviewUrl(String value) {
        if (value.length() > 500) throw new BusinessException("Preview URL is too long");
        return value;
    }

    private void storePreviews(Design design, CreateDesignRequest req) {
        storePreview(design, "front", req.frontPreviewUrl());
        storePreview(design, "back", req.backPreviewUrl());
    }

    private void storePreview(Design design, String side, String input) {
        if (input == null || !input.startsWith("data:")) return;
        int separator = input.indexOf(";base64,");
        if (separator < 0) throw new BusinessException("Invalid preview image");
        String contentType = input.substring(5, separator);
        if (!contentType.equals("image/png") && !contentType.equals("image/jpeg") && !contentType.equals("image/webp"))
            throw new BusinessException("Unsupported preview image format");
        String encoded = input.substring(separator + 8);
        if (encoded.length() > (MAX_PREVIEW_BYTES * 4 / 3 + 8))
            throw new BusinessException("Preview image exceeds 2 MB");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(encoded);
        } catch (IllegalArgumentException ex) {
            throw new BusinessException("Invalid preview image");
        }
        if (bytes.length > MAX_PREVIEW_BYTES || bytes.length < 12 || !validImageSignature(contentType, bytes))
            throw new BusinessException("Invalid or oversized preview image");
        DesignPreviewImage preview = previewRepository.findByDesignIdAndSide(design.getId(), side)
                .orElseGet(DesignPreviewImage::new);
        preview.setDesign(design);
        preview.setSide(side);
        preview.setToken(UUID.randomUUID().toString());
        preview.setContentType(contentType);
        preview.setImageData(bytes);
        previewRepository.save(preview);
        String path = "/api/v1/designs/images/" + preview.getToken();
        if (side.equals("front")) design.setFrontPreviewUrl(path);
        else design.setBackPreviewUrl(path);
    }

    private boolean validImageSignature(String type, byte[] bytes) {
        if (type.equals("image/png")) return bytes[0] == (byte) 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G';
        if (type.equals("image/jpeg")) return bytes[0] == (byte) 0xff && bytes[1] == (byte) 0xd8;
        return bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
    }

    @Transactional(readOnly = true)
    public DesignPreviewImage getPreview(String token) {
        return previewRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Design preview", token));
    }

    private void validateArtworkSize(String json) {
        if (json != null && json.getBytes().length > MAX_ARTWORK_JSON_BYTES) {
            throw new BusinessException("PAYLOAD_TOO_LARGE",
                    "Artwork JSON exceeds maximum allowed size of 5 MB");
        }
    }

    private void assertOwnerOrAdmin(User requestor, Design design) {
        boolean isAdmin = requestor.getRole() == UserRole.ADMIN;
        boolean isOwner = design.getOwner().getId().equals(requestor.getId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not have access to this design");
        }
    }

    private void assertNameAvailable(Long ownerId, String name, Long currentId) {
        if (name == null || name.isBlank()) return;
        designRepository.findFirstByOwnerIdAndNameIgnoreCaseAndStatusNotOrderByUpdatedAtDesc(
                        ownerId, name.trim(), DesignStatus.ARCHIVED)
                .ifPresent(existing -> {
                    if (!existing.getId().equals(currentId)) {
                        throw new ConflictException("A design with this name already exists. Open it to make changes.");
                    }
                });
    }

    private Design findOrThrow(Long id) {
        return designRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Design", id));
    }

    public DesignDto toDto(Design d) {
        long remixCount = designRepository.countByOriginalDesignId(d.getId());
        return new DesignDto(
                d.getId(),
                d.getOwner().getId(),
                d.getOwner().getDisplayName(),
                d.getName(),
                d.getDescription(),
                d.getProduct() != null ? d.getProduct().getId() : null,
                d.getProduct() != null ? d.getProduct().getName() : null,
                d.getVariant() != null ? d.getVariant().getId() : null,
                d.getSelectedColor(), d.getSelectedSize(),
                d.getSelectedFit(), d.getSelectedSleeveType(),
                d.getFrontArtworkJson(), d.getBackArtworkJson(), d.getEditorStateJson(),
                d.getFrontPreviewUrl(), d.getBackPreviewUrl(),
                d.getStatus().name(),
                d.getOriginalDesign() != null ? d.getOriginalDesign().getId() : null,
                remixCount,
                d.getCreatedAt(), d.getUpdatedAt()
        );
    }
}
