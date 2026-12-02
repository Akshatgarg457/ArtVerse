package com.productverse.backend.auth;

import com.productverse.backend.auth.dto.ChangePasswordRequest;
import com.productverse.backend.auth.dto.LoginRequest;
import com.productverse.backend.auth.dto.RegisterRequest;
import com.productverse.backend.auth.dto.AuthResponse;
import com.productverse.backend.auth.service.AuthService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.security.jwt.JwtProperties;
import com.productverse.backend.security.jwt.JwtService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private JwtService jwtService;
    @Mock private JwtProperties jwtProperties;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private UserDetailsService userDetailsService;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        authService = new AuthService(
                userRepository, passwordEncoder, jwtService,
                jwtProperties, authenticationManager, userDetailsService
        );
    }

    // ── Registration ─────────────────────────────────────────────────────────

    @Test
    void register_successWithDefaultCustomerRole() {
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        UserDetails mockDetails = mockUserDetails("alice@example.com");
        when(userDetailsService.loadUserByUsername("alice@example.com")).thenReturn(mockDetails);
        when(jwtService.generateToken(any(), any())).thenReturn("mock-token");
        when(jwtProperties.getExpirationMs()).thenReturn(86400000L);

        RegisterRequest req = new RegisterRequest("Alice", "alice", "alice@example.com", "password123", "password123", "Your School Name", "Central High", null);
        AuthResponse response = authService.register(req);

        assertThat(response.accessToken()).isEqualTo("mock-token");
        assertThat(response.user().role()).isEqualTo("CUSTOMER");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_brandRoleForbidden() {
        RegisterRequest req = new RegisterRequest("BrandCo", "brandco", "brand@example.com", "password123", "password123", "Your School Name", "Central High", "BRAND");
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("brand registration form");
    }

    @Test
    void register_adminRoleForbidden() {
        RegisterRequest req = new RegisterRequest("Hacker", "hacker", "hack@example.com", "password123", "password123", "Your School Name", "Central High", "ADMIN");
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Administrator accounts cannot be self-registered");
    }

    @Test
    void register_duplicateEmailThrowsConflict() {
        when(userRepository.existsByEmailIgnoreCase("dup@example.com")).thenReturn(true);
        RegisterRequest req = new RegisterRequest("Dup", "dupuser", "dup@example.com", "password123", "password123", "Your School Name", "Central High", null);
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void register_normalizesEmailToLowercase() {
        when(userRepository.existsByEmailIgnoreCase("upper@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0); u.setId(3L); return u;
        });
        UserDetails mockDetails = mockUserDetails("upper@example.com");
        when(userDetailsService.loadUserByUsername("upper@example.com")).thenReturn(mockDetails);
        when(jwtService.generateToken(any(), any())).thenReturn("tok");
        when(jwtProperties.getExpirationMs()).thenReturn(86400000L);

        RegisterRequest req = new RegisterRequest("Upper", "upperuser", "UPPER@EXAMPLE.COM", "password123", "password123", "Your School Name", "Central High", null);
        authService.register(req);

        verify(userRepository).save(argThat(u -> u.getEmail().equals("upper@example.com")));
    }

    // ── Change password ───────────────────────────────────────────────────────

    @Test
    void changePassword_wrongCurrentPasswordThrows() {
        User user = buildUser("alice@example.com", passwordEncoder.encode("correctpassword"));
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));

        ChangePasswordRequest req = new ChangePasswordRequest("wrongpassword", "newpassword123");
        assertThatThrownBy(() -> authService.changePassword("alice@example.com", req))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Current password is incorrect");
    }

    @Test
    void changePassword_successHashesNewPassword() {
        User user = buildUser("alice@example.com", passwordEncoder.encode("currentpassword"));
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenReturn(user);

        ChangePasswordRequest req = new ChangePasswordRequest("currentpassword", "newpassword123");
        authService.changePassword("alice@example.com", req);

        verify(userRepository).save(argThat(u ->
                passwordEncoder.matches("newpassword123", u.getPasswordHash())));
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private User buildUser(String email, String hash) {
        return User.builder()
                .id(1L).email(email).passwordHash(hash)
                .displayName("Alice").role(UserRole.CUSTOMER)
                .status(AccountStatus.ACTIVE).build();
    }

    private UserDetails mockUserDetails(String email) {
        return new org.springframework.security.core.userdetails.User(
                email, "hash", List.of());
    }
}
