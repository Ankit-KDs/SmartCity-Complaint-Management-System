package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Priority;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
@Builder
public class PublicComplaintTrackResponse {

    private final String trackingId;
    private final String title;
    private final String category;
    private final String department;
    private final ComplaintStatus status;
    private final Priority priority;
    private final LocalDateTime createdAt;
    private final LocalDateTime slaDeadline;
    private final List<StatusHistoryResponse> history;
}
