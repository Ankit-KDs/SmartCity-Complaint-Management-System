package com.smartcity.complaint.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AssignComplaintRequest {

    @NotNull(message = "Officer is required")
    private Long officerId;

    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;
}
