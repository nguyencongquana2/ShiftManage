package com.code1ngay.parttimemanager.dto;

import com.code1ngay.parttimemanager.model.enums.AvailabilityStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AvailabilityStatusUpdateRequest {
    @NotNull
    private AvailabilityStatus status;
}

