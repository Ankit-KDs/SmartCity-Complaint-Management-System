package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class OfficerResponse {

    private final Long id;
    private final String name;
    private final String departmentName;
    private final String stateName;
    private final long openComplaintCount;
}
