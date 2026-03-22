package com.code1ngay.parttimemanager.model.entity;

import com.code1ngay.parttimemanager.model.enums.TimesheetMarkStatus;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "timesheets")
public class Timesheet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "schedule_id", unique = true)
    private Schedule schedule;

    @Column(name = "check_in_time")
    private LocalDateTime checkInTime;

    @Column(name = "check_out_time")
    private LocalDateTime checkOutTime;

    @Column(name = "worked_hours")
    private BigDecimal workedHours;

    @Column(name = "check_in_latitude", precision = 10, scale = 7)
    private BigDecimal checkInLatitude;

    @Column(name = "check_in_longitude", precision = 10, scale = 7)
    private BigDecimal checkInLongitude;

    @Column(name = "check_in_accuracy_meters", precision = 8, scale = 2)
    private BigDecimal checkInAccuracyMeters;

    @Enumerated(EnumType.STRING)
    @Column(name = "check_in_status")
    private TimesheetMarkStatus checkInStatus;

    @Column(name = "check_out_latitude", precision = 10, scale = 7)
    private BigDecimal checkOutLatitude;

    @Column(name = "check_out_longitude", precision = 10, scale = 7)
    private BigDecimal checkOutLongitude;

    @Column(name = "check_out_accuracy_meters", precision = 8, scale = 2)
    private BigDecimal checkOutAccuracyMeters;

    @Enumerated(EnumType.STRING)
    @Column(name = "check_out_status")
    private TimesheetMarkStatus checkOutStatus;

    private String note;
}
