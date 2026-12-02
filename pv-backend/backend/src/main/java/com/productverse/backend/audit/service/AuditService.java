package com.productverse.backend.audit.service;

import com.productverse.backend.audit.entity.AuditLog;
import com.productverse.backend.audit.repository.AuditLogRepository;
import com.productverse.backend.common.response.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(Long actorId, String actorEmail, String action,
                       String entityType, Long entityId, String details) {
        auditLogRepository.save(AuditLog.builder()
                .actorId(actorId)
                .actorEmail(actorEmail)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .build());
    }

    public PageResponse<AuditLog> list(Pageable pageable) {
        return PageResponse.of(auditLogRepository.findAllByOrderByCreatedAtDesc(pageable));
    }

    public PageResponse<AuditLog> listForEntity(String entityType, Long entityId, Pageable pageable) {
        return PageResponse.of(auditLogRepository
                .findByEntityTypeAndEntityIdOrderByCreatedAtDesc(entityType, entityId, pageable));
    }

    public java.util.List<AuditLog> recent() {
        return auditLogRepository.findTop20ByOrderByCreatedAtDesc();
    }
}
