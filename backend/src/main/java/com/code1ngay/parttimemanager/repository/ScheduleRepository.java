package com.code1ngay.parttimemanager.repository;

import com.code1ngay.parttimemanager.model.entity.Schedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.time.LocalDate;
import java.util.List;

public interface ScheduleRepository extends JpaRepository<Schedule, Long> {
    List<Schedule> findByUserId(Long userId);
    List<Schedule> findByShiftStoreIdIn(Collection<Long> storeIds);
    List<Schedule> findByUserIdAndShiftStoreIdIn(Long userId, Collection<Long> storeIds);
    List<Schedule> findByUserIdAndWorkDate(Long userId, LocalDate workDate);
    List<Schedule> findByUserIdAndWorkDateBetween(Long userId, LocalDate fromDate, LocalDate toDate);
    long countByShiftIdAndWorkDate(Long shiftId, LocalDate workDate);
    boolean existsByUserId(Long userId);
    boolean existsByShiftId(Long shiftId);
    boolean existsByUserIdAndShiftIdAndWorkDate(Long userId, Long shiftId, LocalDate workDate);
    void deleteByUserId(Long userId);
    void deleteByShiftId(Long shiftId);
}
