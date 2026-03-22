package com.code1ngay.parttimemanager.repository;

import com.code1ngay.parttimemanager.model.entity.Availability;
import com.code1ngay.parttimemanager.model.enums.AvailabilityStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {
    List<Availability> findByUserId(Long userId);
    List<Availability> findByShiftStoreIdIn(Collection<Long> storeIds);
    List<Availability> findByUserIdAndShiftStoreIdIn(Long userId, Collection<Long> storeIds);
    List<Availability> findByStatus(AvailabilityStatus status);
    List<Availability> findByStatusAndShiftStoreIdIn(AvailabilityStatus status, Collection<Long> storeIds);
    boolean existsByUserId(Long userId);
    boolean existsByShiftId(Long shiftId);
    boolean existsByUserIdAndShiftIdAndWorkDate(Long userId, Long shiftId, LocalDate workDate);
    Optional<Availability> findByUserIdAndShiftIdAndWorkDate(Long userId, Long shiftId, LocalDate workDate);
    void deleteByUserId(Long userId);
    void deleteByShiftId(Long shiftId);
}
