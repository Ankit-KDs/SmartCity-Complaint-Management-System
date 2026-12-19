package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.OfficerResponse;
import com.smartcity.complaint.service.OfficerService;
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
public class OfficerController {

    private final OfficerService officerService;

    @GetMapping
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<List<OfficerResponse>> getOfficers(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(officerService.getOfficers(departmentId, stateId));
    }
}
