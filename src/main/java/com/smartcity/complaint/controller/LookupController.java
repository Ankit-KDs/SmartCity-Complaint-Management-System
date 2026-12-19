package com.smartcity.complaint.controller;

import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.StateResponse;
import com.smartcity.complaint.service.LookupService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LookupController {

    private final LookupService lookupService;

    @GetMapping("/states")
    public ResponseEntity<List<StateResponse>> getStates() {
        return ResponseEntity.ok(lookupService.getStates());
    }

    @GetMapping("/departments")
    public ResponseEntity<List<DepartmentResponse>> getDepartments() {
        return ResponseEntity.ok(lookupService.getDepartments());
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryResponse>> getCategories() {
        return ResponseEntity.ok(lookupService.getCategories());
    }
}
