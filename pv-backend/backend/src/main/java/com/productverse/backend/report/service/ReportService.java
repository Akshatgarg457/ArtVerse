package com.productverse.backend.report.service;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.report.dto.ReportDto;
import com.productverse.backend.report.dto.ResolveReportRequest;
import com.productverse.backend.report.dto.SubmitReportRequest;
import com.productverse.backend.report.entity.ContentReport;
import com.productverse.backend.report.entity.ModerationAction;
import com.productverse.backend.report.enums.ReportContentType;
import com.productverse.backend.report.enums.ReportStatus;
import com.productverse.backend.report.repository.ContentReportRepository;
import com.productverse.backend.report.repository.ModerationActionRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class ReportService {

    private final ContentReportRepository reportRepository;
    private final ModerationActionRepository moderationActionRepository;
    private final UserService userService;
    private final AuditService auditService;

    public ReportService(ContentReportRepository reportRepository,
                         ModerationActionRepository moderationActionRepository,
                         UserService userService,
                         AuditService auditService) {
        this.reportRepository = reportRepository;
        this.moderationActionRepository = moderationActionRepository;
        this.userService = userService;
        this.auditService = auditService;
    }

    @Transactional
    public ReportDto submit(String reporterEmail, SubmitReportRequest req) {
        User reporter = userService.findByEmailOrThrow(reporterEmail);
        ReportContentType type;
        try {
            type = ReportContentType.valueOf(req.contentType().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException("Invalid content type: " + req.contentType());
        }

        ContentReport report = ContentReport.builder()
                .reporterId(reporter.getId())
                .contentType(type)
                .contentId(req.contentId())
                .reason(req.reason())
                .details(req.details())
                .status(ReportStatus.OPEN)
                .build();
        return toDto(reportRepository.save(report));
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportDto> list(String status, Pageable pageable) {
        if (status != null && !status.isBlank()) {
            ReportStatus rs;
            try {
                rs = ReportStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid report status: " + status);
            }
            return PageResponse.of(reportRepository
                    .findByStatusOrderByCreatedAtDesc(rs, pageable).map(this::toDto));
        }
        return PageResponse.of(reportRepository.findAllByOrderByCreatedAtDesc(pageable).map(this::toDto));
    }

    @Transactional
    public ReportDto resolve(String adminEmail, Long reportId, ResolveReportRequest req) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        ContentReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", reportId));

        ReportStatus status;
        try {
            status = ReportStatus.valueOf(req.status().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException("Invalid report status: " + req.status());
        }
        if (status == ReportStatus.OPEN) {
            throw new BusinessException("INVALID_REPORT_STATUS", "Use DISMISSED or ACTIONED to close a report");
        }

        report.setStatus(status);
        report.setResolutionNote(req.resolutionNote());
        report.setReviewedById(admin.getId());
        report.setReviewedAt(Instant.now());
        ContentReport saved = reportRepository.save(report);

        moderationActionRepository.save(ModerationAction.builder()
                .reportId(report.getId())
                .adminId(admin.getId())
                .action(status == ReportStatus.ACTIONED ? "CONTENT_ACTIONED" : "REPORT_DISMISSED")
                .targetType(report.getContentType().name())
                .targetId(report.getContentId())
                .note(req.resolutionNote())
                .build());

        auditService.record(admin.getId(), adminEmail,
                status == ReportStatus.ACTIONED ? "REPORT_ACTIONED" : "REPORT_DISMISSED",
                "REPORT", report.getId(),
                "Report #" + report.getId() + " (" + report.getContentType() + " "
                        + report.getContentId() + "): " + req.resolutionNote());

        return toDto(saved);
    }

    private ReportDto toDto(ContentReport r) {
        return new ReportDto(r.getId(), r.getReporterId(), r.getContentType().name(),
                r.getContentId(), r.getReason(), r.getDetails(), r.getStatus().name(),
                r.getResolutionNote(), r.getReviewedById(), r.getReviewedAt(), r.getCreatedAt());
    }
}
