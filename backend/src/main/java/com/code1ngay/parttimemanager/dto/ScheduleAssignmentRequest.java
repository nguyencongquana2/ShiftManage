package com.code1ngay.parttimemanager.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ScheduleAssignmentRequest {
    @NotNull
    private Long userId;
    @NotNull
    private Long shiftId;
    @NotNull
    private LocalDate workDate;
    private String note;
}

