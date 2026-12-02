package com.productverse.backend.user.service;

import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.user.dto.PublicProfileDto;
import com.productverse.backend.user.dto.UpdateProfileRequest;
import com.productverse.backend.user.dto.UserProfileDto;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserProfileDto getCurrentUserProfile(String email) {
        User user = findByEmailOrThrow(email);
        return toProfileDto(user);
    }

    public PublicProfileDto getPublicProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        return toPublicProfileDto(user);
    }

    @Transactional
    public UserProfileDto updateProfile(String email, UpdateProfileRequest request) {
        User user = findByEmailOrThrow(email);

        if (request.displayName() != null && !request.displayName().isBlank()) {
            user.setDisplayName(request.displayName().trim());
        }
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl().trim());
        }
        if (request.profileDescription() != null) {
            user.setProfileDescription(request.profileDescription().trim());
        }

        userRepository.save(user);
        return toProfileDto(user);
    }

    public User findByEmailOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private UserProfileDto toProfileDto(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getEmail(),
                user.getUsername(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getProfileDescription(),
                user.getRole().name(),
                user.getStatus().name(),
                user.getCreatedAt()
        );
    }

    private PublicProfileDto toPublicProfileDto(User user) {
        return new PublicProfileDto(
                user.getId(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getProfileDescription(),
                user.getRole().name(),
                user.getCreatedAt()
        );
    }
}
