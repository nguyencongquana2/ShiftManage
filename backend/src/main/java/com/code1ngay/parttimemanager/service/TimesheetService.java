package com.code1ngay.parttimemanager.service;

import com.code1ngay.parttimemanager.model.entity.Schedule;
import com.code1ngay.parttimemanager.model.entity.Timesheet;
import com.code1ngay.parttimemanager.model.entity.UserAccount;
import com.code1ngay.parttimemanager.model.enums.Role;
import com.code1ngay.parttimemanager.model.enums.TimesheetMarkStatus;
import com.code1ngay.parttimemanager.repository.TimesheetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.time.DateTimeException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TimesheetService {
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final double EARTH_RADIUS_METERS = 6_371_000d;

    private final TimesheetRepository repo;
    private final ScheduleService scheduleService;

    @Value("${app.timezone:Asia/Ho_Chi_Minh}")
    private String appTimezone;

    @Value("${app.timesheet.geofence.latitude:10.776889}")
    private double officeLatitude;

    @Value("${app.timesheet.geofence.longitude:106.700806}")
    private double officeLongitude;

    @Value("${app.timesheet.geofence.radius-meters:200}")
    private double geofenceRadiusMeters;

    @Value("${app.timesheet.geofence.max-accuracy-meters:80}")
    private double maxGpsAccuracyMeters;

    @Value("${app.timesheet.check-in.earliest-minutes-before-shift:60}")
    private long checkInEarliestMinutesBeforeShift;

    @Value("${app.timesheet.check-out.overtime-minutes-after-shift:15}")
    private long checkOutOvertimeMinutesAfterShift;

    public List<Timesheet> findAll() { return repo.findAll(); }
    public List<Timesheet> findByStoreIds(Collection<Long> storeIds) {
        if (storeIds == null || storeIds.isEmpty()) return List.of();
        return repo.findByScheduleShiftStoreIdIn(storeIds);
    }
    public List<Timesheet> findByUserId(Long userId) {
        return repo.findByScheduleUserId(userId).stream()
                .sorted(
                        Comparator.comparing(
                                (Timesheet t) -> t.getSchedule() != null ? t.getSchedule().getWorkDate() : null,
                                Comparator.nullsLast(Comparator.reverseOrder())
                        ).thenComparing(Timesheet::getId, Comparator.reverseOrder())
                )
                .toList();
    }

    public Timesheet checkIn(Long scheduleId, Double latitude, Double longitude, Double accuracyMeters, String note, UserAccount actor) {
        Schedule schedule = scheduleService.findById(scheduleId);
        validateActorCanCheckAttendance(actor);
        validateActorCanAccessSchedule(actor, schedule);
        Timesheet t = repo.findByScheduleId(scheduleId).orElseGet(Timesheet::new);

        if (t.getCheckInTime() != null) return t;

        LocalDateTime now = nowInAppZone();
        ShiftWindow shiftWindow = resolveShiftWindow(schedule);
        validateCheckInTimeWindow(shiftWindow, now);
        GeoPoint currentPoint = validateAndResolveLocation(latitude, longitude, accuracyMeters, "check-in");

        t.setSchedule(schedule);
        t.setCheckInTime(now);
        t.setCheckInLatitude(toCoordinateDecimal(currentPoint.latitude()));
        t.setCheckInLongitude(toCoordinateDecimal(currentPoint.longitude()));
        t.setCheckInAccuracyMeters(toAccuracyDecimal(currentPoint.accuracyMeters()));
        t.setCheckInStatus(resolveCheckInStatus(now, shiftWindow));
        t.setNote(note);
        return repo.save(t);
    }

    public Timesheet checkOut(Long scheduleId, Double latitude, Double longitude, Double accuracyMeters, String note, UserAccount actor) {
        Timesheet t = repo.findByScheduleId(scheduleId).orElseThrow(() -> new IllegalArgumentException("Chưa check-in."));
        validateActorCanCheckAttendance(actor);
        validateActorCanAccessSchedule(actor, t.getSchedule());

        if (t.getCheckOutTime() != null) return t;

        if (t.getCheckInTime() == null) {
            throw new IllegalArgumentException("Dữ liệu check-in không hợp lệ.");
        }

        ShiftWindow shiftWindow = resolveShiftWindow(t.getSchedule());
        GeoPoint currentPoint = validateAndResolveLocation(latitude, longitude, accuracyMeters, "check-out");
        LocalDateTime now = nowInAppZone();

        t.setCheckOutTime(now);
        t.setCheckOutLatitude(toCoordinateDecimal(currentPoint.latitude()));
        t.setCheckOutLongitude(toCoordinateDecimal(currentPoint.longitude()));
        t.setCheckOutAccuracyMeters(toAccuracyDecimal(currentPoint.accuracyMeters()));
        t.setCheckOutStatus(resolveCheckOutStatus(now, shiftWindow));
        t.setNote(note);
        long minutes = Duration.between(t.getCheckInTime(), now).toMinutes();
        t.setWorkedHours(BigDecimal.valueOf(minutes).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP));
        return repo.save(t);
    }

    private ShiftWindow resolveShiftWindow(Schedule schedule) {
        if (schedule == null || schedule.getWorkDate() == null || schedule.getShift() == null
                || schedule.getShift().getStartTime() == null || schedule.getShift().getEndTime() == null) {
            throw new IllegalArgumentException("Lịch làm không hợp lệ, không thể chấm công.");
        }
        LocalDateTime shiftStart = schedule.getWorkDate().atTime(schedule.getShift().getStartTime());
        LocalDateTime shiftEnd = schedule.getWorkDate().atTime(schedule.getShift().getEndTime());
        if (!shiftEnd.isAfter(shiftStart)) {
            shiftEnd = shiftEnd.plusDays(1);
        }
        return new ShiftWindow(shiftStart, shiftEnd);
    }

    private void validateCheckInTimeWindow(ShiftWindow shiftWindow, LocalDateTime now) {
        LocalDateTime earliestCheckIn = shiftWindow.start().minusMinutes(Math.max(0, checkInEarliestMinutesBeforeShift));
        if (now.isBefore(earliestCheckIn)) {
            throw new IllegalArgumentException("Chỉ được check-in từ " + earliestCheckIn.format(DATE_TIME_FORMATTER) + ".");
        }
        if (now.isAfter(shiftWindow.end())) {
            throw new IllegalArgumentException("Ca làm đã kết thúc, không thể check-in.");
        }
    }

    private TimesheetMarkStatus resolveCheckInStatus(LocalDateTime checkInTime, ShiftWindow shiftWindow) {
        return checkInTime.isAfter(shiftWindow.start()) ? TimesheetMarkStatus.LATE : TimesheetMarkStatus.ON_TIME;
    }

    private TimesheetMarkStatus resolveCheckOutStatus(LocalDateTime checkOutTime, ShiftWindow shiftWindow) {
        LocalDateTime overtimeThreshold = shiftWindow.end().plusMinutes(Math.max(0, checkOutOvertimeMinutesAfterShift));
        if (checkOutTime.isBefore(shiftWindow.end())) {
            return TimesheetMarkStatus.EARLY;
        }
        if (checkOutTime.isAfter(overtimeThreshold)) {
            return TimesheetMarkStatus.OVERTIME;
        }
        return TimesheetMarkStatus.ON_TIME;
    }

    private GeoPoint validateAndResolveLocation(Double latitude, Double longitude, Double accuracyMeters, String actionName) {
        if (latitude == null || longitude == null) {
            throw new IllegalArgumentException("Cần bật GPS và cho phép truy cập vị trí để " + actionName + ".");
        }
        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            throw new IllegalArgumentException("Tọa độ GPS không hợp lệ.");
        }
        if (accuracyMeters == null || accuracyMeters <= 0) {
            throw new IllegalArgumentException("Không đọc được độ chính xác GPS để " + actionName + ".");
        }
        if (accuracyMeters > maxGpsAccuracyMeters) {
            throw new IllegalArgumentException(
                    "GPS chưa đủ chính xác để " + actionName + " (+" + Math.round(accuracyMeters) + " m, tối đa " + Math.round(maxGpsAccuracyMeters) + " m)."
            );
        }
        double distanceMeters = distanceMeters(latitude, longitude, officeLatitude, officeLongitude);
        if (distanceMeters > geofenceRadiusMeters) {
            long actualDistance = Math.round(distanceMeters);
            long limitDistance = Math.round(geofenceRadiusMeters);
            throw new IllegalArgumentException("Bạn đang ngoài khu vực chấm công (cách " + actualDistance + " m, giới hạn " + limitDistance + " m).");
        }
        return new GeoPoint(latitude, longitude, accuracyMeters);
    }

    private double distanceMeters(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double rLat1 = Math.toRadians(lat1);
        double rLat2 = Math.toRadians(lat2);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_METERS * c;
    }

    private BigDecimal toCoordinateDecimal(Double value) {
        return BigDecimal.valueOf(value).setScale(7, RoundingMode.HALF_UP);
    }

    private BigDecimal toAccuracyDecimal(Double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    private LocalDateTime nowInAppZone() {
        return LocalDateTime.now(resolveZoneId());
    }

    private ZoneId resolveZoneId() {
        try {
            return ZoneId.of(appTimezone);
        } catch (DateTimeException ex) {
            return ZoneId.systemDefault();
        }
    }

    private void validateActorCanCheckAttendance(UserAccount actor) {
        if (actor != null && actor.getRole() != Role.EMPLOYEE) {
            throw new IllegalArgumentException("Chỉ nhân viên được chấm công.");
        }
    }

    private void validateActorCanAccessSchedule(UserAccount actor, Schedule schedule) {
        if (actor == null) return;
        Long scheduleUserId = schedule != null && schedule.getUser() != null ? schedule.getUser().getId() : null;
        if (scheduleUserId == null || !scheduleUserId.equals(actor.getId())) {
            throw new IllegalArgumentException("Bạn không được chấm công cho lịch của người khác.");
        }
    }

    private record ShiftWindow(LocalDateTime start, LocalDateTime end) {}

    private record GeoPoint(Double latitude, Double longitude, Double accuracyMeters) {}
}
