package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
@Builder
public class FeedbackResponse {

    private final Long id;
    private final Long complaintId;
    private final String trackingId;
    private final Integer rating;
    private final String comment;
    private final LocalDateTime createdAt;
}
