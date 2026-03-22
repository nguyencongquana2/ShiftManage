package com.code1ngay.parttimemanager.repository;

import com.code1ngay.parttimemanager.model.entity.Timesheet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TimesheetRepository extends JpaRepository<Timesheet, Long> {
    Optional<Timesheet> findByScheduleId(Long scheduleId);
    List<Timesheet> findByScheduleUserId(Long userId);
    List<Timesheet> findByScheduleShiftStoreIdIn(Collection<Long> storeIds);
    boolean existsByScheduleUserId(Long userId);
    boolean existsByScheduleShiftId(Long shiftId);
}
