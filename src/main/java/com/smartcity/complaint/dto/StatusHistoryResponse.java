package com.smartcity.complaint.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.smartcity.complaint.entity.ComplaintStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
@Builder
public class StatusHistoryResponse {

    private final ComplaintStatus oldStatus;
    private final ComplaintStatus newStatus;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private final String changedBy;

    private final String remarks;
    private final LocalDateTime changedAt;
}
