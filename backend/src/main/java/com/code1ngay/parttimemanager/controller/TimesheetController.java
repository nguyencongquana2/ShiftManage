package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.dto.TimesheetActionRequest;
import com.code1ngay.parttimemanager.model.entity.Timesheet;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.TimesheetService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/timesheets")
@RequiredArgsConstructor
public class TimesheetController {
    private final TimesheetService service;
    private final DemoAuthService authService;

    @GetMapping
    public List<Timesheet> all(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() == Role.ADMIN) return service.findByStoreIds(authService.managedStoreIds(actor));
        return service.findByUserId(actor.getId());
    }

    @PostMapping("/check-in")
    public ResponseEntity<?> checkIn(@Valid @RequestBody TimesheetActionRequest req, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.EMPLOYEE) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Chỉ nhân viên được chấm công.");
        }
        try {
            return ResponseEntity.ok(service.checkIn(req.getScheduleId(), req.getLatitude(), req.getLongitude(), req.getAccuracyMeters(), req.getNote(), actor));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/check-out")
    public ResponseEntity<?> checkOut(@Valid @RequestBody TimesheetActionRequest req, HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        if (actor.getRole() != Role.EMPLOYEE) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Chỉ nhân viên được chấm công.");
        }
        try {
            return ResponseEntity.ok(service.checkOut(req.getScheduleId(), req.getLatitude(), req.getLongitude(), req.getAccuracyMeters(), req.getNote(), actor));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
