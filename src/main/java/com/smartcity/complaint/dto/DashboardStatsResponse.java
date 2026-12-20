package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.util.List;
import java.util.Map;

@Getter
@AllArgsConstructor
@Builder
public class DashboardStatsResponse {

    private final long totalComplaints;
    private final Map<String, Long> byStatus;
    private final Map<String, Long> byPriority;
    private final long overdueCount;
    private final long escalatedCount;
    private final long resolvedThisMonth;
    private final double avgResolutionHours;
    private final long pendingApprovalsCount;
    private final List<DepartmentStatResponse> byDepartment;
    private final List<DailyTrendResponse> last30DaysTrend;
}
