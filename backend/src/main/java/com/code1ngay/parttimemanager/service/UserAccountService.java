package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.repository.AvailabilityRepository;
import com.code1ngay.parttimemanager.repository.ScheduleRepository;
import com.code1ngay.parttimemanager.repository.StoreRepository;
import com.code1ngay.parttimemanager.repository.TimesheetRepository;
import com.code1ngay.parttimemanager.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserAccountService {
    private final UserAccountRepository repo;
    private final ScheduleRepository scheduleRepository;
    private final AvailabilityRepository availabilityRepository;
    private final TimesheetRepository timesheetRepository;
    private final StoreRepository storeRepository;

    public List<UserAccount> findAll() { return repo.findAll(); }
    public UserAccount findById(Long id) { return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("User not found")); }

    public UserAccount create(UserAccount user) {
        normalizeUser(user);
        validateUser(user, null);
        return repo.save(user);
    }

    public UserAccount update(Long id, UserAccount payload) {
        UserAccount current = findById(id);

        if (StringUtils.hasText(payload.getUsername())) current.setUsername(payload.getUsername().trim());
        if (StringUtils.hasText(payload.getFullName())) current.setFullName(payload.getFullName().trim());

        current.setPhone(trimToNull(payload.getPhone()));
        current.setEmail(trimToNull(payload.getEmail()));

        if (payload.getRole() != null) current.setRole(payload.getRole());
        if (payload.getHourlyRate() != null) current.setHourlyRate(payload.getHourlyRate());
        if (payload.getActive() != null) current.setActive(payload.getActive());
        if (StringUtils.hasText(payload.getPassword())) current.setPassword(payload.getPassword());

        normalizeUser(current);
        syncManagedStoresByRole(current);
        validateUser(current, id);
        return repo.save(current);
    }

    @Transactional
    public void delete(Long id) {
        if (!repo.existsById(id)) throw new IllegalArgumentException("User not found");
        if (timesheetRepository.existsByScheduleUserId(id)) {
            throw new IllegalArgumentException("Không thể xóa nhân viên đã có chấm công.");
        }
        availabilityRepository.deleteByUserId(id);
        scheduleRepository.deleteByUserId(id);
        repo.deleteById(id);
    }

    private void validateUser(UserAccount user, Long currentId) {
        if (!StringUtils.hasText(user.getUsername())) throw new IllegalArgumentException("Username không được để trống.");
        if (!StringUtils.hasText(user.getFullName())) throw new IllegalArgumentException("Họ tên không được để trống.");
        if (!StringUtils.hasText(user.getPassword())) throw new IllegalArgumentException("Mật khẩu không được để trống.");
        if (user.getRole() == null) throw new IllegalArgumentException("Role không hợp lệ.");
        if (user.getHourlyRate() != null && user.getHourlyRate().signum() < 0) {
            throw new IllegalArgumentException("Lương giờ không được âm.");
        }

        Optional<UserAccount> existed = repo.findByUsername(user.getUsername().trim());
        if (existed.isPresent() && (currentId == null || !existed.get().getId().equals(currentId))) {
            throw new IllegalArgumentException("Username đã tồn tại.");
        }
    }

    private void normalizeUser(UserAccount user) {
        if (user == null) return;
        if (StringUtils.hasText(user.getUsername())) user.setUsername(user.getUsername().trim());
        if (StringUtils.hasText(user.getFullName())) user.setFullName(user.getFullName().trim());
        user.setPhone(trimToNull(user.getPhone()));
        user.setEmail(trimToNull(user.getEmail()));
        if (user.getHourlyRate() == null) user.setHourlyRate(BigDecimal.ZERO);
        if (user.getActive() == null) user.setActive(true);
        syncManagedStoresByRole(user);
    }

    private String trimToNull(String value) {
        if (!StringUtils.hasText(value)) return null;
        return value.trim();
    }

    private void syncManagedStoresByRole(UserAccount user) {
        if (user == null) return;
        if (user.getRole() == Role.ADMIN) {
            user.setManagedStores(new LinkedHashSet<>(storeRepository.findByActiveTrue()));
            return;
        }
        if (user.getManagedStores() != null) {
            user.getManagedStores().clear();
        }
    }
}
