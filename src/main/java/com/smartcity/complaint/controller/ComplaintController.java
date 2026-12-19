package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.AssignComplaintRequest;
import com.smartcity.complaint.dto.ComplaintDetailResponse;
import com.smartcity.complaint.dto.ComplaintResponse;
import com.smartcity.complaint.dto.CreateComplaintRequest;
import com.smartcity.complaint.dto.FeedbackRequest;
import com.smartcity.complaint.dto.FeedbackResponse;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.PublicComplaintTrackResponse;
import com.smartcity.complaint.dto.ReopenComplaintRequest;
import com.smartcity.complaint.dto.UpdateStatusRequest;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    @GetMapping
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<PageResponse<ComplaintResponse>> getAdminComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long officerId,
            @RequestParam(required = false) Long stateId,
            @RequestParam(required = false) Boolean escalated,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(complaintService.getAdminComplaints(
                page, size, sortBy, sortDir, status, priority, categoryId,
                departmentId, officerId, stateId, escalated, overdue,
                fromDate, toDate, keyword
        ));
    }

    @GetMapping("/escalated")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<PageResponse<ComplaintResponse>> getEscalatedComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Long stateId) {
        return ResponseEntity.ok(complaintService.getEscalatedComplaints(page, size, stateId));
    }

    @PostMapping
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<ComplaintResponse> createComplaint(@Valid @RequestBody CreateComplaintRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(complaintService.createComplaint(request));
    }

    @PostMapping(value = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<ComplaintResponse> uploadImage(@PathVariable Long id,
                                                         @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(complaintService.uploadImage(id, file));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ComplaintResponse> assignComplaint(@PathVariable Long id,
                                                             @Valid @RequestBody AssignComplaintRequest request) {
        return ResponseEntity.ok(complaintService.assignComplaint(id, request));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('OFFICER')")
    public ResponseEntity<ComplaintResponse> updateStatus(@PathVariable Long id,
                                                          @Valid @RequestBody UpdateStatusRequest request) {
        return ResponseEntity.ok(complaintService.updateStatus(id, request));
    }

    @PutMapping("/{id}/reopen")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<ComplaintResponse> reopenComplaint(@PathVariable Long id,
                                                             @Valid @RequestBody ReopenComplaintRequest request) {
        return ResponseEntity.ok(complaintService.reopenComplaint(id, request));
    }

    @PostMapping("/{id}/feedback")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<FeedbackResponse> submitFeedback(@PathVariable Long id,
                                                           @Valid @RequestBody FeedbackRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(complaintService.submitFeedback(id, request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<PageResponse<ComplaintResponse>> getMyComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) ComplaintStatus status) {
        return ResponseEntity.ok(complaintService.getMyComplaints(page, size, status));
    }

    @GetMapping("/officer/my")
    @PreAuthorize("hasRole('OFFICER')")
    public ResponseEntity<PageResponse<ComplaintResponse>> getOfficerComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) ComplaintStatus status) {
        return ResponseEntity.ok(complaintService.getOfficerComplaints(page, size, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ComplaintDetailResponse> getComplaintById(@PathVariable Long id) {
        return ResponseEntity.ok(complaintService.getComplaintById(id));
    }

    @GetMapping("/track/{trackingId}")
    public ResponseEntity<PublicComplaintTrackResponse> trackByTrackingId(@PathVariable String trackingId) {
        return ResponseEntity.ok(complaintService.trackByTrackingId(trackingId));
    }
}
