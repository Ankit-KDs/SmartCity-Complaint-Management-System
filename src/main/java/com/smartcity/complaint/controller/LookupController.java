package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.StateResponse;
import com.smartcity.complaint.service.LookupService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Lookup", description = "Reference data endpoints for states, departments, categories, and officers")
public class LookupController {

    private final LookupService lookupService;

    @GetMapping("/states")
    @Operation(summary = "List all states")
    public ResponseEntity<List<StateResponse>> getStates() {
        return ResponseEntity.ok(lookupService.getStates());
    }

    @GetMapping("/departments")
    @Operation(summary = "List all departments")
    public ResponseEntity<List<DepartmentResponse>> getDepartments() {
        return ResponseEntity.ok(lookupService.getDepartments());
    }

    @GetMapping("/categories")
    @Operation(summary = "List all complaint categories")
    public ResponseEntity<List<CategoryResponse>> getCategories() {
        return ResponseEntity.ok(lookupService.getCategories());
    }
}
