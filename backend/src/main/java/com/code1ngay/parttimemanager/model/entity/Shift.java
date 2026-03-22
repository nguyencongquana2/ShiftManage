package com.code1ngay.parttimemanager.model.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@Entity
@Table(name = "shifts")
public class Shift {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @ManyToOne
    @JoinColumn(name = "store_id")
    private Store store;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "salary_multiplier", nullable = false)
    private BigDecimal salaryMultiplier = BigDecimal.ONE;

    @Column(name = "required_staff", nullable = false, columnDefinition = "integer default 1")
    private Integer requiredStaff = 1;
}
