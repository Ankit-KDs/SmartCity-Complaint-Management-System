package com.smartcity.complaint.dto;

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
    private final String remarks;
    private final LocalDateTime changedAt;
}
