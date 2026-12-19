package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.DashboardStatsResponse;
import com.smartcity.complaint.dto.MySummaryResponse;
import com.smartcity.complaint.dto.OfficerPerformanceResponse;
import com.smartcity.complaint.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<DashboardStatsResponse> getStats(@RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(dashboardService.getStats(stateId));
    }

    @GetMapping("/officer-performance")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<OfficerPerformanceResponse>> getOfficerPerformance(
            @RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(dashboardService.getOfficerPerformance(stateId));
    }

    @GetMapping("/my-summary")
    @PreAuthorize("hasAnyRole('CITIZEN', 'OFFICER')")
    public ResponseEntity<MySummaryResponse> getMySummary() {
        return ResponseEntity.ok(dashboardService.getMySummary());
    }
}
