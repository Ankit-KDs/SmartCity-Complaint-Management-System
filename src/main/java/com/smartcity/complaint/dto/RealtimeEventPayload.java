package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.ComplaintStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
@Builder
public class RealtimeEventPayload {

    private final String type;
    private final Long complaintId;
    private final String trackingId;
    private final ComplaintStatus status;
    private final boolean escalated;
    private final int escalationLevel;
    private final String message;
    private final LocalDateTime timestamp;
}
