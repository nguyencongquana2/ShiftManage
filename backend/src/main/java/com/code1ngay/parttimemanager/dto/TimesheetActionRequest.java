package com.code1ngay.parttimemanager.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TimesheetActionRequest {
    @NotNull
    private Long scheduleId;
    private Double latitude;
    private Double longitude;
    private Double accuracyMeters;
    private String note;
}
