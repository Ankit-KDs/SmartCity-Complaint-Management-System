package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.ComplaintStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateStatusRequest {

    @Schema(description = "Target status (IN_PROGRESS or RESOLVED)")
    @NotNull(message = "New status is required")
    private ComplaintStatus newStatus;

    @Schema(description = "Status update remarks (minimum 10 characters when resolving)")
    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;
}
