-- CampusEDGE Relational MySQL Schema
-- Location: code/backend/schema.sql

CREATE DATABASE IF NOT EXISTS campusedge;
USE campusedge;

CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roll_no VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin', 'guard') DEFAULT 'student',
    hostel_block VARCHAR(20) DEFAULT 'Hostel B',
    room_number VARCHAR(10) DEFAULT '304',
    phone VARCHAR(15),
    guardian_name VARCHAR(100),
    guardian_phone VARCHAR(15),
    address TEXT,
    course VARCHAR(100) DEFAULT 'B.Tech Computer Engineering',
    year VARCHAR(50) DEFAULT '3rd Year (Semester 5)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    hostel_block VARCHAR(20) DEFAULT 'Hostel B',
    capacity INT DEFAULT 2,
    current_occupancy INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT,
    preferred_room_id INT,
    status ENUM('pending', 'approved', 'waitlisted') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (preferred_room_id) REFERENCES Rooms(id)
);
