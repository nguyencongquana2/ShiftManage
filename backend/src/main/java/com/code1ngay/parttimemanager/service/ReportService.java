package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.dto.PayrollSummaryDto;
import com.code1ngay.parttimemanager.model.entity.Timesheet;
import com.code1ngay.parttimemanager.repository.TimesheetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class ReportService {
    private final TimesheetRepository repo;

    public List<PayrollSummaryDto> payroll() {
        return aggregate(repo.findAll());
    }

    public List<PayrollSummaryDto> payrollByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return aggregate(repo.findByScheduleShiftStoreIdIn(storeIds));
    }

    private List<PayrollSummaryDto> aggregate(List<Timesheet> timesheets) {
        Map<Long, PayrollSummaryDto> map = new HashMap<>();
        for (Timesheet t : timesheets) {
            if (t.getWorkedHours() == null || t.getSchedule() == null || t.getSchedule().getUser() == null) continue;
            Long userId = t.getSchedule().getUser().getId();
            String name = t.getSchedule().getUser().getFullName();
            BigDecimal rate = Optional.ofNullable(t.getSchedule().getUser().getHourlyRate()).orElse(BigDecimal.ZERO);
            BigDecimal mul = t.getSchedule().getShift().getSalaryMultiplier();
            BigDecimal money = t.getWorkedHours().multiply(rate).multiply(mul);
            map.compute(userId, (k, v) -> v == null
                    ? new PayrollSummaryDto(userId, name, t.getWorkedHours(), money)
                    : new PayrollSummaryDto(userId, name, v.getTotalHours().add(t.getWorkedHours()), v.getEstimatedSalary().add(money)));
        }
        return map.values().stream()
                .sorted(Comparator.comparing(PayrollSummaryDto::getEmployeeName, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(PayrollSummaryDto::getUserId))
                .toList();
    }
}
