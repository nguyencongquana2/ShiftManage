package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.model.entity.Shift;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.ShiftService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
public class ShiftController {
    private final ShiftService service;
    private final DemoAuthService authService;

    @GetMapping
    public List<Shift> all(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.ADMIN) {
            return service.findAll();
        }
        Set<Long> managedStoreIds = authService.managedStoreIds(actor);
        return service.findByStoreIds(managedStoreIds);
    }

    @PostMapping
    public Shift create(@RequestBody Shift shift, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        Long storeId = shift != null && shift.getStore() != null ? shift.getStore().getId() : null;
        authService.requireManageStore(actor, storeId);
        return service.create(shift);
    }

    @PutMapping("/{id}")
    public Shift update(@PathVariable Long id, @RequestBody Shift shift, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        Shift current = service.findById(id);
        Long targetStoreId = current.getStore() != null ? current.getStore().getId() : null;
        if (shift != null && shift.getStore() != null && shift.getStore().getId() != null) {
            targetStoreId = shift.getStore().getId();
        }
        authService.requireManageStore(actor, targetStoreId);
        return service.update(id, shift);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        Shift current = service.findById(id);
        authService.requireManageStore(actor, current.getStore() != null ? current.getStore().getId() : null);
        service.delete(id);
    }
}
