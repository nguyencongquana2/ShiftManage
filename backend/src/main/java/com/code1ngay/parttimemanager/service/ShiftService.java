package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.model.entity.Shift;
import com.code1ngay.parttimemanager.repository.StoreRepository;
import com.code1ngay.parttimemanager.repository.AvailabilityRepository;
import com.code1ngay.parttimemanager.repository.ScheduleRepository;
import com.code1ngay.parttimemanager.repository.ShiftRepository;
import com.code1ngay.parttimemanager.repository.TimesheetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShiftService {
    private final ShiftRepository repo;
    private final ScheduleRepository scheduleRepository;
    private final AvailabilityRepository availabilityRepository;
    private final TimesheetRepository timesheetRepository;
    private final StoreRepository storeRepository;

    public List<Shift> findAll() { return repo.findAll(); }
    public List<Shift> findByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByStoreIdIn(storeIds);
    }
    public Shift findById(Long id) { return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Shift not found")); }

    public Shift create(Shift shift) {
        if (shift.getStore() != null && shift.getStore().getId() != null) {
            shift.setStore(storeRepository.findById(shift.getStore().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Store not found")));
        }
        validate(shift);
        return repo.save(shift);
    }

    public Shift update(Long id, Shift payload) {
        Shift current = findById(id);
        if (StringUtils.hasText(payload.getName())) current.setName(payload.getName().trim());
        if (payload.getStartTime() != null) current.setStartTime(payload.getStartTime());
        if (payload.getEndTime() != null) current.setEndTime(payload.getEndTime());
        if (payload.getSalaryMultiplier() != null) current.setSalaryMultiplier(payload.getSalaryMultiplier());
        if (payload.getRequiredStaff() != null) current.setRequiredStaff(payload.getRequiredStaff());
        if (payload.getStore() != null && payload.getStore().getId() != null) {
            current.setStore(storeRepository.findById(payload.getStore().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Store not found")));
        }
        validate(current);
        return repo.save(current);
    }

    @Transactional
    public void delete(Long id) {
        if (!repo.existsById(id)) throw new IllegalArgumentException("Shift not found");
        if (timesheetRepository.existsByScheduleShiftId(id)) {
            throw new IllegalArgumentException("Không thể xóa ca làm đã có chấm công.");
        }
        availabilityRepository.deleteByShiftId(id);
        scheduleRepository.deleteByShiftId(id);
        repo.deleteById(id);
    }

    private void validate(Shift shift) {
        if (!StringUtils.hasText(shift.getName())) throw new IllegalArgumentException("Tên ca không được để trống.");
        if (shift.getStore() == null || shift.getStore().getId() == null) throw new IllegalArgumentException("Cửa hàng không hợp lệ.");
        if (shift.getStartTime() == null || shift.getEndTime() == null) throw new IllegalArgumentException("Thời gian bắt đầu/kết thúc không hợp lệ.");
        if (shift.getEndTime().equals(shift.getStartTime())) throw new IllegalArgumentException("Giờ kết thúc không được trùng giờ bắt đầu.");
        if (shift.getSalaryMultiplier() == null || shift.getSalaryMultiplier().signum() <= 0) {
            throw new IllegalArgumentException("Hệ số lương phải lớn hơn 0.");
        }
        if (shift.getRequiredStaff() == null || shift.getRequiredStaff() <= 0) {
            throw new IllegalArgumentException("Số lượng nhân viên tối đa phải lớn hơn 0.");
        }
        shift.setName(shift.getName().trim());
    }
}
