package com.smartcity.complaint.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AssignComplaintRequest {

    @Schema(description = "ID of the officer to assign")
    @NotNull(message = "Officer is required")
    private Long officerId;

    @Schema(description = "Optional assignment remarks")
    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;
}
