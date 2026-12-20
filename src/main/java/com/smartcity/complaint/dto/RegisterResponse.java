package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.AccountStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class RegisterResponse {

    private final AccountStatus accountStatus;
    private final String message;
    private final UserProfileResponse user;
}
