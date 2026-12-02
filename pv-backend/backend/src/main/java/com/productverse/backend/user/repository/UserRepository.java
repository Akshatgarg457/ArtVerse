package com.productverse.backend.user.repository;

import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    Page<User> findByRole(UserRole role, Pageable pageable);

    Page<User> findByStatus(AccountStatus status, Pageable pageable);

    long countByRole(UserRole role);

    long countByRoleAndStatus(UserRole role, AccountStatus status);

    List<User> findByRole(UserRole role);
}
