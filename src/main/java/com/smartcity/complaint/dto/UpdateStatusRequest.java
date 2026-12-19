package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.ComplaintStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateStatusRequest {

    @NotNull(message = "New status is required")
    private ComplaintStatus newStatus;

    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;
}
