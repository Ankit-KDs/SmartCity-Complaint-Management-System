package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.EscalationRunResponse;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.ComplaintStatusHistory;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class SlaEscalationService {

    private static final int BATCH_SIZE = 100;

    private final ComplaintRepository complaintRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final PlatformTransactionManager transactionManager;
    private final RealtimeEventService realtimeEventService;

    public EscalationRunResponse escalateOverdueComplaints() {
        LocalDateTime now = LocalDateTime.now();
        List<Complaint> candidates = complaintRepository.findOverdueCandidates(now, ComplaintStatus.RESOLVED);
        int checked = candidates.size();
        int escalated = 0;

        for (int i = 0; i < candidates.size(); i += BATCH_SIZE) {
            List<Complaint> batch = candidates.subList(i, Math.min(i + BATCH_SIZE, candidates.size()));
            try {
                escalated += processBatchInTransaction(batch, now);
            } catch (Exception ex) {
                log.warn("SLA job batch failed", ex);
            }
        }

        if (escalated > 0) {
            log.info("SLA job: checked {}, escalated {}", checked, escalated);
        }
        return EscalationRunResponse.builder()
                .checked(checked)
                .escalated(escalated)
                .build();
    }

    private int processBatchInTransaction(List<Complaint> batch, LocalDateTime now) {
        if (transactionManager == null) {
            return processBatch(batch, now);
        }
        TransactionTemplate template = new TransactionTemplate(transactionManager);
        template.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        Integer count = template.execute(status -> processBatch(batch, now));
        return count != null ? count : 0;
    }

    private int processBatch(List<Complaint> batch, LocalDateTime now) {
        List<Complaint> updatedComplaints = new ArrayList<>();
        List<ComplaintStatusHistory> historyRows = new ArrayList<>();

        for (Complaint complaint : batch) {
            Duration overdue = Duration.between(complaint.getSlaDeadline(), now);
            int targetLevel = computeLevel(overdue);
            if (targetLevel <= complaint.getEscalationLevel()) {
                continue;
            }

            complaint.setEscalated(true);
            complaint.setEscalationLevel(targetLevel);
            updatedComplaints.add(complaint);

            String remarks = String.format(
                    "Auto-escalated to level %d: SLA overdue by %d hours",
                    targetLevel,
                    overdue.toHours()
            );
            historyRows.add(ComplaintStatusHistory.builder()
                    .complaint(complaint)
                    .oldStatus(complaint.getStatus())
                    .newStatus(complaint.getStatus())
                    .changedBy(null)
                    .remarks(remarks)
                    .build());
        }

        if (!updatedComplaints.isEmpty()) {
            complaintRepository.saveAll(updatedComplaints);
            historyRepository.saveAll(historyRows);
            if (realtimeEventService != null) {
                for (Complaint updated : updatedComplaints) {
                    realtimeEventService.publishComplaintEvent(
                            updated,
                            "SLA_ESCALATED",
                            updated.getTrackingId() + " escalated to level " + updated.getEscalationLevel()
                    );
                }
            }
        }
        return updatedComplaints.size();
    }

    private int computeLevel(Duration overdue) {
        if (overdue.compareTo(Duration.ofHours(72)) > 0) {
            return 3;
        }
        if (overdue.compareTo(Duration.ofHours(24)) > 0) {
            return 2;
        }
        return 1;
    }
}
