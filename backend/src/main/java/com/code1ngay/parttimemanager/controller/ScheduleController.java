package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.dto.ScheduleAssignmentRequest;
import com.code1ngay.parttimemanager.model.entity.Schedule;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.ScheduleService;
import com.code1ngay.parttimemanager.service.ShiftService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/schedules")
@RequiredArgsConstructor
public class ScheduleController {
    private final ScheduleService service;
    private final DemoAuthService authService;
    private final ShiftService shiftService;

    @GetMapping
    public List<Schedule> all(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.findAllByStoreIds(authService.managedStoreIds(actor));
    }

    @GetMapping("/user/{userId}")
    public List<Schedule> byUser(@PathVariable Long userId, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.ADMIN && !actor.getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không được xem lịch của người dùng khác.");
        }
        if (actor.getRole() == Role.ADMIN) {
            return service.findByUserIdAndStoreIds(userId, authService.managedStoreIds(actor));
        }
        return service.findByUserId(userId);
    }

    @PostMapping
    public ResponseEntity<?> assign(@Valid @RequestBody ScheduleAssignmentRequest req, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        var shift = shiftService.findById(req.getShiftId());
        Long storeId = shift.getStore() != null ? shift.getStore().getId() : null;
        authService.requireManageStore(actor, storeId);
        try {
            return ResponseEntity.ok(service.assign(req));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        Schedule schedule = service.findById(id);
        Long storeId = schedule.getShift() != null && schedule.getShift().getStore() != null
                ? schedule.getShift().getStore().getId()
                : null;
        authService.requireManageStore(actor, storeId);
        service.delete(id);
    }
}
