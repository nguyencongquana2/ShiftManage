INSERT INTO users (id, username, password, full_name, phone, email, role, hourly_rate, active)
SELECT 1, 'admin', 'admin123', 'Quản trị viên', NULL, NULL, 'ADMIN', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');

INSERT INTO users (id, username, password, full_name, phone, email, role, hourly_rate, active)
SELECT 2, 'staff01', '123456', 'Nhân viên A', NULL, NULL, 'EMPLOYEE', 25000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'staff01');

INSERT INTO stores (id, name, address, active)
SELECT 1, 'Cửa hàng Quận 1', '12 Nguyễn Huệ, Quận 1, TP.HCM', TRUE
WHERE NOT EXISTS (SELECT 1 FROM stores WHERE id = 1);

INSERT INTO stores (id, name, address, active)
SELECT 2, 'Cửa hàng Quận 7', '55 Nguyễn Thị Thập, Quận 7, TP.HCM', TRUE
WHERE NOT EXISTS (SELECT 1 FROM stores WHERE id = 2);

INSERT INTO manager_stores (user_id, store_id)
SELECT 1, 1
WHERE NOT EXISTS (SELECT 1 FROM manager_stores WHERE user_id = 1 AND store_id = 1);

INSERT INTO manager_stores (user_id, store_id)
SELECT 1, 2
WHERE NOT EXISTS (SELECT 1 FROM manager_stores WHERE user_id = 1 AND store_id = 2);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 1, 'Ca sáng Q1', 1, '08:00:00', '12:00:00', 1.0, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 1);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 2, 'Ca chiều Q1', 1, '13:00:00', '17:00:00', 1.0, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 2);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 3, 'Ca tối Q1', 1, '18:00:00', '22:00:00', 1.2, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 3);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 4, 'Ca sáng Q7', 2, '08:00:00', '12:00:00', 1.0, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 4);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 5, 'Ca chiều Q7', 2, '13:00:00', '17:00:00', 1.0, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 5);

INSERT INTO shifts (id, name, store_id, start_time, end_time, salary_multiplier, required_staff)
SELECT 6, 'Ca tối Q7', 2, '18:00:00', '22:00:00', 1.2, 2
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE id = 6);

UPDATE shifts SET store_id = 1 WHERE store_id IS NULL;
