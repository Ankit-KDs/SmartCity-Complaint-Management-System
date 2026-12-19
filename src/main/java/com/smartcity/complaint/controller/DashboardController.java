package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.DashboardStatsResponse;
import com.smartcity.complaint.dto.MySummaryResponse;
import com.smartcity.complaint.dto.OfficerPerformanceResponse;
import com.smartcity.complaint.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Dashboard", description = "Analytics and role-based summary dashboard endpoints")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "Get complaint statistics and 30-day trends (admin)")
    public ResponseEntity<DashboardStatsResponse> getStats(@RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(dashboardService.getStats(stateId));
    }

    @GetMapping("/officer-performance")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "Get officer resolution performance metrics (admin)")
    public ResponseEntity<List<OfficerPerformanceResponse>> getOfficerPerformance(
            @RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(dashboardService.getOfficerPerformance(stateId));
    }

    @GetMapping("/my-summary")
    @PreAuthorize("hasAnyRole('CITIZEN', 'OFFICER')")
    @Operation(summary = "Get personal complaint counts for the current citizen or officer")
    public ResponseEntity<MySummaryResponse> getMySummary() {
        return ResponseEntity.ok(dashboardService.getMySummary());
    }
}
