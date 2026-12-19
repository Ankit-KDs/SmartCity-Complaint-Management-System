package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Builder
public class UserSummary {

    private final Long id;
    private final String name;
    private final String email;
    private final Role role;
    private final Long stateId;
    private final String stateName;
}
