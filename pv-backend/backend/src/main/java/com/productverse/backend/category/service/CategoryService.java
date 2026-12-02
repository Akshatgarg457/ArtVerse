package com.productverse.backend.category.service;

import com.productverse.backend.category.dto.CategoryDto;
import com.productverse.backend.category.dto.CreateCategoryRequest;
import com.productverse.backend.category.entity.Category;
import com.productverse.backend.category.repository.CategoryRepository;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getRootCategories() {
        return categoryRepository.findByParentIsNullAndActiveTrueOrderByDisplayOrderAsc()
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getSubcategories(Long parentId) {
        return categoryRepository.findByParentIdAndActiveTrueOrderByDisplayOrderAsc(parentId)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CategoryDto getCategoryById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional
    public CategoryDto createCategory(CreateCategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.name())) {
            throw new ConflictException("Category with name '" + request.name() + "' already exists");
        }

        Category category = new Category();
        category.setName(request.name().trim());
        category.setSlug(request.slug() != null ? request.slug() : slugify(request.name()));
        category.setDescription(request.description());
        category.setImageUrl(request.imageUrl());
        category.setDisplayOrder(request.displayOrder());
        category.setActive(true);

        if (request.parentId() != null) {
            Category parent = findOrThrow(request.parentId());
            category.setParent(parent);
        }

        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto updateCategory(Long id, CreateCategoryRequest request) {
        Category category = findOrThrow(id);
        category.setName(request.name().trim());
        if (request.slug() != null) category.setSlug(request.slug());
        if (request.description() != null) category.setDescription(request.description());
        if (request.imageUrl() != null) category.setImageUrl(request.imageUrl());
        if (request.displayOrder() != null) category.setDisplayOrder(request.displayOrder());
        if (request.parentId() != null) {
            Category parent = findOrThrow(request.parentId());
            category.setParent(parent);
        }
        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = findOrThrow(id);
        category.setActive(false);
        categoryRepository.save(category);
    }

    private Category findOrThrow(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }

    private String slugify(String name) {
        return name.trim().toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-");
    }

    private CategoryDto toDto(Category c) {
        List<CategoryDto> subs = c.getSubcategories() == null ? List.of() :
                c.getSubcategories().stream()
                        .filter(Category::isActive)
                        .map(this::toDtoShallow)
                        .collect(Collectors.toList());
        return new CategoryDto(
                c.getId(), c.getName(), c.getSlug(), c.getDescription(),
                c.getImageUrl(), c.getParent() != null ? c.getParent().getId() : null,
                subs, c.isActive(), c.getDisplayOrder()
        );
    }

    private CategoryDto toDtoShallow(Category c) {
        return new CategoryDto(
                c.getId(), c.getName(), c.getSlug(), c.getDescription(),
                c.getImageUrl(), c.getParent() != null ? c.getParent().getId() : null,
                List.of(), c.isActive(), c.getDisplayOrder()
        );
    }
}
