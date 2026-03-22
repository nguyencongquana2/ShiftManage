package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.dto.AvailabilityStatusUpdateRequest;
import com.code1ngay.parttimemanager.dto.AvailabilityRequest;
import com.code1ngay.parttimemanager.model.entity.Availability;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.service.AvailabilityService;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.ShiftService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/availability")
@RequiredArgsConstructor
public class AvailabilityController {
    private final AvailabilityService service;
    private final DemoAuthService authService;
    private final ShiftService shiftService;

    @GetMapping
    public List<Availability> all(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.findAllByStoreIds(authService.managedStoreIds(actor));
    }

    @GetMapping("/user/{userId}")
    public List<Availability> byUser(@PathVariable Long userId, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.ADMIN && !actor.getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không được xem đăng ký lịch của người dùng khác.");
        }
        if (actor.getRole() == Role.ADMIN) {
            return service.findByUserIdAndStoreIds(userId, authService.managedStoreIds(actor));
        }
        return service.findByUserId(userId);
    }

    @GetMapping("/pending")
    public List<Availability> pending(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.findPendingByStoreIds(authService.managedStoreIds(actor));
    }

    @PostMapping
    public Availability create(@Valid @RequestBody AvailabilityRequest req, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.ADMIN) {
            req.setUserId(actor.getId());
        } else {
            var shift = shiftService.findById(req.getShiftId());
            Long storeId = shift.getStore() != null ? shift.getStore().getId() : null;
            authService.requireManageStore(actor, storeId);
        }
        return service.create(req);
    }

    @PutMapping("/{id}/status")
    public Availability updateStatus(@PathVariable Long id, @Valid @RequestBody AvailabilityStatusUpdateRequest req, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        Availability availability = service.findById(id);
        Long storeId = availability.getShift() != null && availability.getShift().getStore() != null
                ? availability.getShift().getStore().getId()
                : null;
        authService.requireManageStore(actor, storeId);
        return service.updateStatus(id, req.getStatus());
    }
}
