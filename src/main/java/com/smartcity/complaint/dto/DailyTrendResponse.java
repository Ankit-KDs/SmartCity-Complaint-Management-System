package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
@Builder
public class DailyTrendResponse {

    private final LocalDate date;
    private final long created;
    private final long resolved;
}
