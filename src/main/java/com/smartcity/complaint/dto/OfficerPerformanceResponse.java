package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class OfficerPerformanceResponse {

    private final Long officerId;
    private final String name;
    private final String department;
    private final long assignedCount;
    private final long resolvedCount;
    private final double avgResolutionHours;
    private final long currentlyOpenCount;
    private final long overdueCount;
}
