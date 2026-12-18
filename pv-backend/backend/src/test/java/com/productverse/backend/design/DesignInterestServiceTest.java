package com.productverse.backend.design;

import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.brand.repository.BrandProfileRepository;
import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.design.dto.CreateDesignInterestRequest;
import com.productverse.backend.design.dto.ProposeLicenseTermsRequest;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.entity.DesignInterest;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignInterestRepository;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.design.service.DesignInterestService;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DesignInterestServiceTest {
    @Mock DesignInterestRepository interests;
    @Mock DesignRepository designs;
    @Mock BrandProfileRepository brands;
    @Mock UserService users;
    @Mock NotificationService notifications;

    DesignInterestService service;
    User owner;
    User brand;
    Design design;

    @BeforeEach
    void setUp() {
        service = new DesignInterestService(interests, designs, brands, users, notifications);
        owner = user(1L, UserRole.CUSTOMER);
        brand = user(2L, UserRole.BRAND);
        design = new Design();
        design.setId(10L);
        design.setName("Moon art");
        design.setOwner(owner);
        design.setStatus(DesignStatus.PUBLISHED);
    }

    @Test
    void onlyApprovedBrandCanRequestPublishedDesign() {
        when(users.findByEmailOrThrow("brand@test.com")).thenReturn(brand);
        BrandProfile profile = new BrandProfile();
        profile.setStatus(BrandStatus.PENDING);
        when(brands.findByUserId(2L)).thenReturn(Optional.of(profile));
        assertThatThrownBy(() -> service.expressInterest("brand@test.com", 10L,
                new CreateDesignInterestRequest("Interested")))
                .isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(designs, interests);

        profile.setStatus(BrandStatus.APPROVED);
        design.setStatus(DesignStatus.DRAFT);
        when(designs.findById(10L)).thenReturn(Optional.of(design));
        assertThatThrownBy(() -> service.expressInterest("brand@test.com", 10L,
                new CreateDesignInterestRequest("Interested")))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(interests);
    }

    @Test
    void creatorControlsTermsAndBrandCannotSetThem() {
        DesignInterest interest = new DesignInterest();
        interest.setId(20L);
        interest.setDesign(design);
        interest.setBrand(brand);
        interest.setMessage("Interested");
        when(interests.findById(20L)).thenReturn(Optional.of(interest));
        when(users.findByEmailOrThrow("brand@test.com")).thenReturn(brand);
        when(users.findByEmailOrThrow("owner@test.com")).thenReturn(owner);
        var proposal = new ProposeLicenseTermsRequest(
                DesignInterest.LicenseType.EXCLUSIVE, new BigDecimal("1500.00"));

        assertThatThrownBy(() -> service.proposeTerms("brand@test.com", 20L, proposal))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(interests, never()).save(any());

        when(interests.save(any(DesignInterest.class))).thenAnswer(call -> call.getArgument(0));
        var result = service.proposeTerms("owner@test.com", 20L, proposal);
        assertThat(result.status()).isEqualTo("TERMS_PROPOSED");
        assertThat(result.licenseType()).isEqualTo("EXCLUSIVE");
        assertThat(result.askingPrice()).isEqualByComparingTo("1500.00");
    }

    private static User user(Long id, UserRole role) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setDisplayName(role.name());
        return user;
    }
}
