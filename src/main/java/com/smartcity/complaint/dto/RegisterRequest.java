package com.smartcity.complaint.dto;

import com.smartcity.complaint.entity.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterRequest {

    @Schema(description = "Full name of the citizen")
    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must not exceed 100 characters")
    private String name;

    @Schema(description = "Unique email address")
    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @Schema(description = "10-digit mobile number")
    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "^[0-9]{10}$", message = "Phone must be 10 digits")
    private String phone;

    @Schema(description = "Password (min 8 characters with at least one letter and one digit)")
    @NotBlank(message = "Password is required")
    @Pattern(
            regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
            message = "Password must be at least 8 characters and contain at least one letter and one number"
    )
    private String password;

    @Schema(description = "State ID where the user is located")
    @NotNull(message = "State is required")
    private Long stateId;

    @Schema(description = "Requested account role (CITIZEN, OFFICER, or STATE_ADMIN). Defaults to CITIZEN.")
    private Role role;

    @Schema(description = "Department ID (required when registering as OFFICER)")
    private Long departmentId;
}
