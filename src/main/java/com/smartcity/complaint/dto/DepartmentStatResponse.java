package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class DepartmentStatResponse {

    private final String name;
    private final long total;
    private final long resolved;
    private final long pending;
}
