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
public class ComplaintDetailResponse {

    private final Long id;
    private final String trackingId;
    private final String title;
    private final String description;
    private final String category;
    private final String department;
    private final String state;
    private final ComplaintStatus status;
    private final Priority priority;
    private final String address;
    private final Double latitude;
    private final Double longitude;
    private final String imageUrl;
    private final String resolutionImageUrl;
    private final String assignedOfficerName;
    private final boolean escalated;
    private final int escalationLevel;
    private final LocalDateTime slaDeadline;
    private final LocalDateTime createdAt;
    private final LocalDateTime resolvedAt;
    private final List<StatusHistoryResponse> history;
}
