package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.CategoryRequest;
import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.CreateAdminUserRequest;
import com.smartcity.complaint.dto.DepartmentRequest;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.EscalationRunResponse;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.RejectApprovalRequest;
import com.smartcity.complaint.dto.UpdateUserEnabledRequest;
import com.smartcity.complaint.dto.UserProfileResponse;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.service.AdminService;
import com.smartcity.complaint.service.SlaEscalationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Super admin management and SLA escalation endpoints")
public class AdminController {

    private final AdminService adminService;
    private final SlaEscalationService slaEscalationService;

    @PostMapping("/departments")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a department")
    public ResponseEntity<DepartmentResponse> createDepartment(@Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createDepartment(request));
    }

    @PutMapping("/departments/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update a department")
    public ResponseEntity<DepartmentResponse> updateDepartment(@PathVariable Long id,
                                                               @Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.ok(adminService.updateDepartment(id, request));
    }

    @DeleteMapping("/departments/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Delete an unused department")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long id) {
        adminService.deleteDepartment(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/categories")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a complaint category with SLA hours")
    public ResponseEntity<CategoryResponse> createCategory(@Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update a complaint category")
    public ResponseEntity<CategoryResponse> updateCategory(@PathVariable Long id,
                                                           @Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.ok(adminService.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Delete an unused complaint category")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        adminService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create an OFFICER or STATE_ADMIN user")
    public ResponseEntity<UserProfileResponse> createUser(@Valid @RequestBody CreateAdminUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createUser(request));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "List users with role, state, and keyword filters")
    public ResponseEntity<PageResponse<UserProfileResponse>> getUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Long stateId,
            @RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(adminService.getUsers(page, size, role, stateId, keyword));
    }

    @PutMapping("/users/{id}/enabled")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Enable or disable a user account")
    public ResponseEntity<UserProfileResponse> updateUserEnabled(@PathVariable Long id,
                                                                 @Valid @RequestBody UpdateUserEnabledRequest request) {
        return ResponseEntity.ok(adminService.updateUserEnabled(id, request.getEnabled()));
    }

    @PostMapping("/escalation/run")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Manually trigger the SLA escalation job")
    public ResponseEntity<EscalationRunResponse> runEscalation() {
        return ResponseEntity.ok(slaEscalationService.escalateOverdueComplaints());
    }

    @GetMapping("/approvals")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "List pending staff registration requests")
    public ResponseEntity<PageResponse<UserProfileResponse>> getPendingApprovals(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminService.getPendingApprovals(page, size));
    }

    @PutMapping("/approvals/{userId}/approve")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "Approve a pending staff registration request")
    public ResponseEntity<UserProfileResponse> approveUser(@PathVariable Long userId) {
        return ResponseEntity.ok(adminService.approveUser(userId));
    }

    @PutMapping("/approvals/{userId}/reject")
    @PreAuthorize("hasAnyRole('STATE_ADMIN', 'SUPER_ADMIN')")
    @Operation(summary = "Reject a pending staff registration request with a reason")
    public ResponseEntity<UserProfileResponse> rejectUser(@PathVariable Long userId,
                                                          @Valid @RequestBody RejectApprovalRequest request) {
        return ResponseEntity.ok(adminService.rejectUser(userId, request.getReason()));
    }
}
