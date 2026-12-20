package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.RealtimeEventPayload;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@Slf4j
public class RealtimeEventService {

    private static final long SSE_TIMEOUT_MS = 30 * 60 * 1000L;

    private final List<ConnectedClient> clients = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe(User user) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        Long stateId = user.getState() != null ? user.getState().getId() : null;
        ConnectedClient client = new ConnectedClient(user.getId(), user.getRole(), stateId, emitter);
        clients.add(client);

        Runnable removeClient = () -> clients.remove(client);
        emitter.onCompletion(removeClient);
        emitter.onTimeout(() -> {
            emitter.complete();
            clients.remove(client);
        });
        emitter.onError((ex) -> clients.remove(client));

        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data("ok"));
        } catch (IOException | IllegalStateException ex) {
            clients.remove(client);
        }

        return emitter;
    }

    public void publishComplaintEvent(Complaint complaint, String eventType, String message) {
        if (complaint == null || clients.isEmpty()) {
            return;
        }

        Long complaintStateId = complaint.getState() != null ? complaint.getState().getId() : null;
        Long citizenId = complaint.getCitizen() != null ? complaint.getCitizen().getId() : null;
        Long officerId = complaint.getAssignedOfficer() != null ? complaint.getAssignedOfficer().getId() : null;

        RealtimeEventPayload payload = RealtimeEventPayload.builder()
                .type(eventType)
                .complaintId(complaint.getId())
                .trackingId(complaint.getTrackingId())
                .status(complaint.getStatus())
                .escalated(complaint.isEscalated())
                .escalationLevel(complaint.getEscalationLevel())
                .message(message)
                .timestamp(LocalDateTime.now())
                .build();

        Runnable dispatch = () -> sendToMatchingClients(payload, complaintStateId, citizenId, officerId);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    dispatch.run();
                }
            });
        } else {
            dispatch.run();
        }
    }

    private void sendToMatchingClients(RealtimeEventPayload payload,
                                         Long complaintStateId,
                                         Long citizenId,
                                         Long officerId) {
        for (ConnectedClient client : clients) {
            if (!shouldReceive(client, complaintStateId, citizenId, officerId)) {
                continue;
            }
            try {
                client.emitter().send(SseEmitter.event()
                        .name("complaint-update")
                        .data(payload));
            } catch (IOException | IllegalStateException ex) {
                clients.remove(client);
                log.debug("Removed disconnected SSE client for user {}", client.userId());
            }
        }
    }

    private boolean shouldReceive(ConnectedClient client,
                                  Long complaintStateId,
                                  Long citizenId,
                                  Long officerId) {
        return switch (client.role()) {
            case SUPER_ADMIN -> true;
            case STATE_ADMIN -> client.stateId() != null && client.stateId().equals(complaintStateId);
            case CITIZEN -> citizenId != null && citizenId.equals(client.userId());
            case OFFICER -> officerId != null && officerId.equals(client.userId());
        };
    }

    private record ConnectedClient(Long userId, Role role, Long stateId, SseEmitter emitter) {
    }
}
