package com.smartcity.complaint.scheduler;

import com.smartcity.complaint.service.SlaEscalationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.sla.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class SlaEscalationScheduler {

    private final SlaEscalationService slaEscalationService;

    @Scheduled(fixedDelayString = "${app.sla.check-interval-ms:60000}")
    public void runEscalation() {
        try {
            slaEscalationService.escalateOverdueComplaints();
        } catch (Exception ex) {
            log.warn("SLA job failed", ex);
        }
    }
}
