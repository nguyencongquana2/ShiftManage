package com.code1ngay.parttimemanager.controller;

import com.code1ngay.parttimemanager.dto.PayrollSummaryDto;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.service.DemoAuthService;
import com.code1ngay.parttimemanager.service.ReportService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {
    private final ReportService service;
    private final DemoAuthService authService;

    @GetMapping("/payroll")
    public List<PayrollSummaryDto> payroll(HttpServletRequest request) {
        UserAccount actor = authService.requireCurrentUser(request);
        authService.requireAdmin(actor);
        return service.payrollByStoreIds(authService.managedStoreIds(actor));
    }
}
