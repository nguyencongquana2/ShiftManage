package com.code1ngay.parttimemanager.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class PayrollSummaryDto {
    private Long userId;
    private String employeeName;
    private BigDecimal totalHours;
    private BigDecimal estimatedSalary;
}

