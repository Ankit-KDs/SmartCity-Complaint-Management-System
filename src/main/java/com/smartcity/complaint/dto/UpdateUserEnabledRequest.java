package com.smartcity.complaint.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserEnabledRequest {

    @Schema(description = "Whether the user account is enabled")
    @NotNull(message = "Enabled flag is required")
    private Boolean enabled;
}
