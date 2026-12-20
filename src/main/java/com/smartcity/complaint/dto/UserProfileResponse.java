package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
@Builder
public class UserProfileResponse {

    private final Long id;
    private final String name;
    private final String email;
    private final String phone;
    private final Role role;
    private final boolean enabled;
    private final AccountStatus accountStatus;
    private final String rejectionReason;
    private final Long stateId;
    private final String stateName;
    private final Long departmentId;
    private final String departmentName;
    private final LocalDateTime createdAt;
}
