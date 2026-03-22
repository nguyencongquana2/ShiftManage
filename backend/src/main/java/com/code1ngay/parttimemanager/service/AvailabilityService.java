package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.dto.AvailabilityRequest;
import com.code1ngay.parttimemanager.dto.ScheduleAssignmentRequest;
import com.code1ngay.parttimemanager.model.entity.Availability;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.AvailabilityStatus;
import com.code1ngay.parttimemanager.repository.AvailabilityRepository;
import com.code1ngay.parttimemanager.repository.ScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.time.LocalDate;
import java.util.List;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class AvailabilityService {
    private final AvailabilityRepository repo;
    private final ScheduleRepository scheduleRepository;
    private final ScheduleService scheduleService;
    private final UserAccountService userService;
    private final ShiftService shiftService;

    public List<Availability> findAll() { return repo.findAll(); }
    public List<Availability> findAllByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByShiftStoreIdIn(storeIds);
    }
    public List<Availability> findByUserId(Long userId) { return repo.findByUserId(userId); }
    public List<Availability> findByUserIdAndStoreIds(Long userId, Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByUserIdAndShiftStoreIdIn(userId, storeIds);
    }
    public Availability findById(Long id) {
        return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Availability not found"));
    }
    public List<Availability> findPending() {
        return repo.findByStatus(AvailabilityStatus.PENDING).stream()
                .sorted(Comparator.comparing(Availability::getWorkDate).thenComparing(Availability::getId))
                .toList();
    }
    public List<Availability> findPendingByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByStatusAndShiftStoreIdIn(AvailabilityStatus.PENDING, storeIds).stream()
                .sorted(Comparator.comparing(Availability::getWorkDate).thenComparing(Availability::getId))
                .toList();
    }

    public Availability create(AvailabilityRequest req) {
        LocalDate workDate = req.getWorkDate();
        if (workDate == null || workDate.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Chỉ được đăng ký lịch từ hôm nay trở đi.");
        }
        if (repo.existsByUserIdAndShiftIdAndWorkDate(req.getUserId(), req.getShiftId(), workDate)) {
            throw new IllegalArgumentException("Bạn đã đăng ký ca này trong ngày này.");
        }

        UserAccount user = userService.findById(req.getUserId());
        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("Tài khoản đã bị khóa, không thể đăng ký lịch.");
        }

        Availability a = new Availability();
        a.setUser(user);
        a.setShift(shiftService.findById(req.getShiftId()));
        a.setWorkDate(workDate);
        a.setNote(StringUtils.hasText(req.getNote()) ? req.getNote().trim() : null);
        a.setStatus(AvailabilityStatus.PENDING);
        return repo.save(a);
    }

    @Transactional
    public Availability updateStatus(Long id, AvailabilityStatus status) {
        Availability availability = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Availability not found"));
        Long userId = availability.getUser().getId();
        Long shiftId = availability.getShift().getId();
        LocalDate workDate = availability.getWorkDate();

        boolean hasSchedule = scheduleRepository.existsByUserIdAndShiftIdAndWorkDate(userId, shiftId, workDate);

        if (status == AvailabilityStatus.APPROVED && !hasSchedule) {
            ScheduleAssignmentRequest req = new ScheduleAssignmentRequest();
            req.setUserId(userId);
            req.setShiftId(shiftId);
            req.setWorkDate(workDate);
            req.setNote(availability.getNote());
            scheduleService.assign(req);
        }

        if (status == AvailabilityStatus.REJECTED
                && availability.getStatus() == AvailabilityStatus.APPROVED
                && hasSchedule) {
            throw new IllegalArgumentException("Đăng ký đã được xếp lịch, không thể từ chối.");
        }

        availability.setStatus(status);
        return repo.save(availability);
    }
}
