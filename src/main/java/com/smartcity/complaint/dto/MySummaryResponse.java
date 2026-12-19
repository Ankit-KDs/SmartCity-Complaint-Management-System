package com.smartcity.complaint.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.util.Map;

@Getter
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class MySummaryResponse {

    private final long totalComplaints;
    private final Map<String, Long> byStatus;
    private final Long overdueCount;
}
