package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.CategoryRequest;
import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.CreateAdminUserRequest;
import com.smartcity.complaint.dto.DepartmentRequest;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.EscalationRunResponse;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.UpdateUserEnabledRequest;
import com.smartcity.complaint.dto.UserProfileResponse;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.service.AdminService;
import com.smartcity.complaint.service.SlaEscalationService;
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
public class AdminController {

    private final AdminService adminService;
    private final SlaEscalationService slaEscalationService;

    @PostMapping("/departments")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<DepartmentResponse> createDepartment(@Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createDepartment(request));
    }

    @PutMapping("/departments/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<DepartmentResponse> updateDepartment(@PathVariable Long id,
                                                               @Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.ok(adminService.updateDepartment(id, request));
    }

    @DeleteMapping("/departments/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long id) {
        adminService.deleteDepartment(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/categories")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<CategoryResponse> createCategory(@Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<CategoryResponse> updateCategory(@PathVariable Long id,
                                                           @Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.ok(adminService.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        adminService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<UserProfileResponse> createUser(@Valid @RequestBody CreateAdminUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createUser(request));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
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
    public ResponseEntity<UserProfileResponse> updateUserEnabled(@PathVariable Long id,
                                                                 @Valid @RequestBody UpdateUserEnabledRequest request) {
        return ResponseEntity.ok(adminService.updateUserEnabled(id, request.getEnabled()));
    }

    @PostMapping("/escalation/run")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<EscalationRunResponse> runEscalation() {
        return ResponseEntity.ok(slaEscalationService.escalateOverdueComplaints());
    }
}
