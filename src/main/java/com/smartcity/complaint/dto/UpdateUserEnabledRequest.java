package com.smartcity.complaint.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserEnabledRequest {

    @NotNull(message = "Enabled flag is required")
    private Boolean enabled;
}
