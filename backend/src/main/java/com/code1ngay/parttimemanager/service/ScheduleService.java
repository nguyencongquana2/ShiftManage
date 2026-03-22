package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.dto.ScheduleAssignmentRequest;
import com.code1ngay.parttimemanager.model.entity.Schedule;
import com.code1ngay.parttimemanager.model.entity.Shift;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.ScheduleStatus;
import com.code1ngay.parttimemanager.repository.ScheduleRepository;
import com.code1ngay.parttimemanager.repository.TimesheetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class ScheduleService {
    private final ScheduleRepository repo;
    private final UserAccountService userService;
    private final ShiftService shiftService;
    private final TimesheetRepository timesheetRepository;

    public List<Schedule> findAll() {
        return repo.findAll().stream()
                .sorted(Comparator.comparing(Schedule::getWorkDate).reversed().thenComparing(Schedule::getId, Comparator.reverseOrder()))
                .toList();
    }
    public List<Schedule> findAllByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByShiftStoreIdIn(storeIds).stream()
                .sorted(Comparator.comparing(Schedule::getWorkDate).reversed().thenComparing(Schedule::getId, Comparator.reverseOrder()))
                .toList();
    }
    public List<Schedule> findByUserId(Long userId) {
        return repo.findByUserId(userId).stream()
                .sorted(Comparator.comparing(Schedule::getWorkDate).thenComparing(s -> s.getShift() != null ? s.getShift().getStartTime() : null,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }
    public List<Schedule> findByUserIdAndStoreIds(Long userId, Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByUserIdAndShiftStoreIdIn(userId, storeIds).stream()
                .sorted(Comparator.comparing(Schedule::getWorkDate).thenComparing(s -> s.getShift() != null ? s.getShift().getStartTime() : null,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }
    public Schedule findById(Long id) { return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Schedule not found")); }

    public Schedule assign(ScheduleAssignmentRequest req) {
        if (repo.existsByUserIdAndShiftIdAndWorkDate(req.getUserId(), req.getShiftId(), req.getWorkDate())) {
            throw new IllegalArgumentException("Lịch này đã tồn tại.");
        }
        validateShiftCapacity(req);
        validateNoOverlap(req);
        UserAccount user = userService.findById(req.getUserId());
        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("Không thể xếp lịch cho tài khoản đang bị khóa.");
        }
        Schedule s = new Schedule();
        s.setUser(user);
        s.setShift(shiftService.findById(req.getShiftId()));
        s.setWorkDate(req.getWorkDate());
        s.setNote(StringUtils.hasText(req.getNote()) ? req.getNote().trim() : null);
        s.setStatus(ScheduleStatus.ASSIGNED);
        return repo.save(s);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) throw new IllegalArgumentException("Schedule not found");
        if (timesheetRepository.findByScheduleId(id).isPresent()) {
            throw new IllegalArgumentException("Không thể xóa lịch đã có chấm công.");
        }
        repo.deleteById(id);
    }

    private void validateNoOverlap(ScheduleAssignmentRequest req) {
        Shift newShift = shiftService.findById(req.getShiftId());
        LocalDate workDate = req.getWorkDate();
        LocalDateTime newStart = resolveStartDateTime(workDate, newShift);
        LocalDateTime newEnd = resolveEndDateTime(workDate, newShift);
        List<Schedule> candidates = repo.findByUserIdAndWorkDateBetween(
                req.getUserId(),
                workDate.minusDays(1),
                workDate.plusDays(1)
        );

        for (Schedule existed : candidates) {
            Shift oldShift = existed.getShift();
            LocalDate oldWorkDate = existed.getWorkDate();
            LocalDateTime oldStart = resolveStartDateTime(oldWorkDate, oldShift);
            LocalDateTime oldEnd = resolveEndDateTime(oldWorkDate, oldShift);
            boolean overlap = newStart.isBefore(oldEnd) && newEnd.isAfter(oldStart);
            if (overlap) throw new IllegalArgumentException("Ca làm bị trùng lịch.");
        }
    }

    private LocalDateTime resolveStartDateTime(LocalDate workDate, Shift shift) {
        return workDate.atTime(shift.getStartTime());
    }

    private LocalDateTime resolveEndDateTime(LocalDate workDate, Shift shift) {
        LocalDate endDate = shift.getEndTime().isAfter(shift.getStartTime()) ? workDate : workDate.plusDays(1);
        return endDate.atTime(shift.getEndTime());
    }

    private void validateShiftCapacity(ScheduleAssignmentRequest req) {
        Shift shift = shiftService.findById(req.getShiftId());
        long assignedCount = repo.countByShiftIdAndWorkDate(req.getShiftId(), req.getWorkDate());
        int requiredStaff = shift.getRequiredStaff() == null ? 1 : shift.getRequiredStaff();
        if (assignedCount >= requiredStaff) {
            throw new IllegalArgumentException(
                    String.format("Ca này đã đủ số người (%d/%d), không thể duyệt thêm.", assignedCount, requiredStaff)
            );
        }
    }
}
