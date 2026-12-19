package com.smartcity.complaint.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class AuthResponse {

    private final String token;
    private final String tokenType;
    private final long expiresIn;
    private final UserSummary user;
}
