CREATE DATABASE PartTimeManagerDB;
GO
USE PartTimeManagerDB;
GO

CREATE TABLE users (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    username NVARCHAR(50) NOT NULL UNIQUE,
    password NVARCHAR(255) NOT NULL,
    full_name NVARCHAR(100) NOT NULL,
    phone NVARCHAR(20),
    email NVARCHAR(100),
    role NVARCHAR(20) NOT NULL,
    hourly_rate DECIMAL(18,2) DEFAULT 0,
    active BIT NOT NULL DEFAULT 1
);

CREATE TABLE stores (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(150) NOT NULL,
    address NVARCHAR(255),
    active BIT NOT NULL DEFAULT 1
);

CREATE TABLE manager_stores (
    user_id BIGINT NOT NULL,
    store_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, store_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (store_id) REFERENCES stores(id)
);

CREATE TABLE shifts (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL,
    store_id BIGINT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    salary_multiplier DECIMAL(5,2) NOT NULL DEFAULT 1.0,
    required_staff INT NOT NULL DEFAULT 1,
    FOREIGN KEY (store_id) REFERENCES stores(id)
);

CREATE TABLE availability (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    shift_id BIGINT NOT NULL,
    work_date DATE NOT NULL,
    note NVARCHAR(255),
    status NVARCHAR(20) NOT NULL DEFAULT 'PENDING',
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (shift_id) REFERENCES shifts(id)
);

CREATE TABLE schedules (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    shift_id BIGINT NOT NULL,
    work_date DATE NOT NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'ASSIGNED',
    note NVARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (shift_id) REFERENCES shifts(id)
);

CREATE TABLE timesheets (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    schedule_id BIGINT NOT NULL UNIQUE,
    check_in_time DATETIME2,
    check_out_time DATETIME2,
    worked_hours DECIMAL(8,2),
    note NVARCHAR(255),
    FOREIGN KEY (schedule_id) REFERENCES schedules(id)
);

INSERT INTO users (username, password, full_name, role, hourly_rate)
VALUES ('admin', 'admin123', N'Quản trị viên', 'ADMIN', 0),
       ('staff01', '123456', N'Nhân viên A', 'EMPLOYEE', 25000);

INSERT INTO stores (name, address, active)
VALUES (N'Cửa hàng Quận 1', N'12 Nguyễn Huệ, Quận 1, TP.HCM', 1),
       (N'Cửa hàng Quận 7', N'55 Nguyễn Thị Thập, Quận 7, TP.HCM', 1);

INSERT INTO manager_stores (user_id, store_id)
VALUES (1, 1), (1, 2);

INSERT INTO shifts (name, store_id, start_time, end_time, salary_multiplier, required_staff)
VALUES (N'Ca sáng Q1', 1, '08:00:00', '12:00:00', 1.0, 2),
       (N'Ca chiều Q1', 1, '13:00:00', '17:00:00', 1.0, 2),
       (N'Ca tối Q1', 1, '18:00:00', '22:00:00', 1.2, 2),
       (N'Ca sáng Q7', 2, '08:00:00', '12:00:00', 1.0, 2),
       (N'Ca chiều Q7', 2, '13:00:00', '17:00:00', 1.0, 2),
       (N'Ca tối Q7', 2, '18:00:00', '22:00:00', 1.2, 2);
