package com.smartcity.complaint.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/test")
public class TestController {

    // Temporary endpoint to verify role-based authorization; remove once complaint endpoints are added.
    @GetMapping("/role-check")
    @PreAuthorize("hasRole('STATE_ADMIN')")
    public ResponseEntity<Map<String, String>> roleCheck() {
        return ResponseEntity.ok(Map.of("message", "Access granted for STATE_ADMIN"));
    }
}
