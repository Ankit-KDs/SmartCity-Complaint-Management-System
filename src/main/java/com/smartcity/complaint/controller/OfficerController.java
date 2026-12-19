package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.OfficerResponse;
import com.smartcity.complaint.service.OfficerService;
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
@RequestMapping("/api/officers")
@RequiredArgsConstructor
@Tag(name = "Lookup", description = "Reference data endpoints for states, departments, categories, and officers")
public class OfficerController {

    private final OfficerService officerService;

    @GetMapping
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "List active officers filtered by department and state (admin)")
    public ResponseEntity<List<OfficerResponse>> getOfficers(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(officerService.getOfficers(departmentId, stateId));
    }
}
