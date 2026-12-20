package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.DailyTrendResponse;
import com.smartcity.complaint.dto.DashboardStatsResponse;
import com.smartcity.complaint.dto.DepartmentStatResponse;
import com.smartcity.complaint.dto.MySummaryResponse;
import com.smartcity.complaint.dto.OfficerPerformanceResponse;
import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final CurrentUserUtil currentUserUtil;
    private final AccessGuard accessGuard;

    public DashboardStatsResponse getStats(Long stateId) {
        User currentUser = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(currentUser, stateId);

        Map<String, Long> byStatus = initStatusMap();
        long totalComplaints = 0L;
        for (Object[] row : complaintRepository.countByStatusForScope(scopedStateId)) {
            ComplaintStatus status = (ComplaintStatus) row[0];
            long count = ((Number) row[1]).longValue();
            byStatus.put(status.name(), count);
            totalComplaints += count;
        }

        Map<String, Long> byPriority = initPriorityMap();
        for (Object[] row : complaintRepository.countByPriorityForScope(scopedStateId)) {
            Priority priority = (Priority) row[0];
            long count = ((Number) row[1]).longValue();
            byPriority.put(priority.name(), count);
        }

        LocalDateTime now = LocalDateTime.now();
        long overdueCount = complaintRepository.countOverdueForScope(scopedStateId, now, ComplaintStatus.RESOLVED);
        long escalatedCount = complaintRepository.countActiveEscalatedForScope(scopedStateId, ComplaintStatus.RESOLVED);

        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        long resolvedThisMonth = complaintRepository.countResolvedSinceForScope(
                scopedStateId, ComplaintStatus.RESOLVED, startOfMonth);

        Double rawAvgHours = complaintRepository.getAvgResolutionHoursForScope(scopedStateId);
        double avgResolutionHours = roundTwoDecimals(rawAvgHours != null ? rawAvgHours : 0.0);

        List<DepartmentStatResponse> byDepartment = complaintRepository.getDepartmentStatsForScope(scopedStateId)
                .stream()
                .map(row -> {
                    long total = ((Number) row[1]).longValue();
                    long resolved = ((Number) row[2]).longValue();
                    return DepartmentStatResponse.builder()
                            .name((String) row[0])
                            .total(total)
                            .resolved(resolved)
                            .pending(total - resolved)
                            .build();
                })
                .toList();

        List<DailyTrendResponse> last30DaysTrend = build30DayTrend(scopedStateId);

        List<Role> approvalRoles = currentUser.getRole() == Role.SUPER_ADMIN
                ? List.of(Role.OFFICER, Role.STATE_ADMIN)
                : List.of(Role.OFFICER);
        long pendingApprovalsCount = userRepository.countPendingApprovals(
                AccountStatus.PENDING, approvalRoles, scopedStateId);

        return DashboardStatsResponse.builder()
                .totalComplaints(totalComplaints)
                .byStatus(byStatus)
                .byPriority(byPriority)
                .overdueCount(overdueCount)
                .escalatedCount(escalatedCount)
                .resolvedThisMonth(resolvedThisMonth)
                .avgResolutionHours(avgResolutionHours)
                .pendingApprovalsCount(pendingApprovalsCount)
                .byDepartment(byDepartment)
                .last30DaysTrend(last30DaysTrend)
                .build();
    }

    public List<OfficerPerformanceResponse> getOfficerPerformance(Long stateId) {
        User currentUser = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(currentUser, stateId);

        List<User> officers = userRepository.findOfficers(Role.OFFICER, scopedStateId, null);
        Map<Long, Object[]> metricsByOfficerId = new HashMap<>();
        for (Object[] row : complaintRepository.getOfficerPerformanceMetrics(scopedStateId, LocalDateTime.now())) {
            Long officerId = ((Number) row[0]).longValue();
            metricsByOfficerId.put(officerId, row);
        }

        return officers.stream()
                .map(officer -> {
                    Object[] row = metricsByOfficerId.get(officer.getId());
                    long assigned = row != null ? ((Number) row[1]).longValue() : 0L;
                    long resolved = row != null ? ((Number) row[2]).longValue() : 0L;
                    double avgHours = row != null ? roundTwoDecimals(((Number) row[3]).doubleValue()) : 0.0;
                    long open = row != null ? ((Number) row[4]).longValue() : 0L;
                    long overdue = row != null ? ((Number) row[5]).longValue() : 0L;

                    return OfficerPerformanceResponse.builder()
                            .officerId(officer.getId())
                            .name(officer.getName())
                            .department(officer.getDepartment() != null ? officer.getDepartment().getName() : null)
                            .assignedCount(assigned)
                            .resolvedCount(resolved)
                            .avgResolutionHours(avgHours)
                            .currentlyOpenCount(open)
                            .overdueCount(overdue)
                            .build();
                })
                .toList();
    }

    public MySummaryResponse getMySummary() {
        User currentUser = currentUserUtil.getCurrentUser();
        Map<String, Long> byStatus = initStatusMap();
        List<Object[]> rows = currentUser.getRole() == Role.OFFICER
                ? complaintRepository.countByStatusForOfficer(currentUser.getId())
                : complaintRepository.countByStatusForCitizen(currentUser.getId());

        long total = 0L;
        for (Object[] row : rows) {
            ComplaintStatus status = (ComplaintStatus) row[0];
            long count = ((Number) row[1]).longValue();
            byStatus.put(status.name(), count);
            total += count;
        }

        Long overdueCount = currentUser.getRole() == Role.OFFICER
                ? complaintRepository.countOverdueForOfficer(
                        currentUser.getId(), LocalDateTime.now(), ComplaintStatus.RESOLVED)
                : null;

        return MySummaryResponse.builder()
                .totalComplaints(total)
                .byStatus(byStatus)
                .overdueCount(overdueCount)
                .build();
    }

    private List<DailyTrendResponse> build30DayTrend(Long scopedStateId) {
        LocalDate startDate = LocalDate.now().minusDays(29);
        LocalDateTime fromDateTime = startDate.atStartOfDay();

        Map<LocalDate, Long> createdByDay = toDateCountMap(
                complaintRepository.getCreatedTrendForScope(scopedStateId, fromDateTime));
        Map<LocalDate, Long> resolvedByDay = toDateCountMap(
                complaintRepository.getResolvedTrendForScope(scopedStateId, fromDateTime));

        List<DailyTrendResponse> trend = new ArrayList<>(30);
        for (int i = 0; i < 30; i++) {
            LocalDate day = startDate.plusDays(i);
            trend.add(DailyTrendResponse.builder()
                    .date(day)
                    .created(createdByDay.getOrDefault(day, 0L))
                    .resolved(resolvedByDay.getOrDefault(day, 0L))
                    .build());
        }
        return trend;
    }

    private Map<LocalDate, Long> toDateCountMap(List<Object[]> rows) {
        Map<LocalDate, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            LocalDate day = row[0] instanceof Date sqlDate
                    ? sqlDate.toLocalDate()
                    : LocalDate.parse(row[0].toString());
            map.put(day, ((Number) row[1]).longValue());
        }
        return map;
    }

    private Map<String, Long> initStatusMap() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (ComplaintStatus status : ComplaintStatus.values()) {
            map.put(status.name(), 0L);
        }
        return map;
    }

    private Map<String, Long> initPriorityMap() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Priority priority : Priority.values()) {
            map.put(priority.name(), 0L);
        }
        return map;
    }

    private double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
