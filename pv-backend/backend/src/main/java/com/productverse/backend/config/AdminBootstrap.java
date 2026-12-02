package com.productverse.backend.config;

import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Provisions the first platform administrator from environment variables.
 * Runs only when ADMIN_EMAIL and ADMIN_PASSWORD are set; it never overwrites an
 * existing account, so it is safe to leave enabled on restarts.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String displayName;

    public AdminBootstrap(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          @Value("${app.bootstrap.admin.email:}") String email,
                          @Value("${app.bootstrap.admin.password:}") String password,
                          @Value("${app.bootstrap.admin.name:Platform Admin}") String displayName) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.displayName = displayName;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank() || password == null || password.length() < 8) {
            return;
        }
        String normalized = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        userRepository.save(User.builder()
                .email(normalized)
                .passwordHash(passwordEncoder.encode(password))
                .displayName(displayName)
                .role(UserRole.ADMIN)
                .status(AccountStatus.ACTIVE)
                .build());
        log.info("Provisioned platform administrator account for {}", normalized);
    }
}
