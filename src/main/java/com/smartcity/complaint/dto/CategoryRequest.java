package com.smartcity.complaint.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryRequest {

    @Schema(description = "Category name")
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must not exceed 100 characters")
    private String name;

    @Schema(description = "Owning department ID")
    @NotNull(message = "Department is required")
    private Long departmentId;

    @Schema(description = "Base SLA resolution window in hours (1-720)")
    @NotNull(message = "SLA hours is required")
    @Min(value = 1, message = "SLA hours must be at least 1")
    @Max(value = 720, message = "SLA hours must not exceed 720")
    private Integer slaHours;
}
