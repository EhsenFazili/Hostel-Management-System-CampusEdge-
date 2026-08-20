-- backend/schema.sql

CREATE TABLE Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role ENUM('student', 'admin') DEFAULT 'student'
);

CREATE TABLE Rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    capacity INT DEFAULT 2,
    current_occupancy INT DEFAULT 0
);

CREATE TABLE Applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT,
    preferred_room_id INT,
    status ENUM('pending', 'approved', 'waitlisted') DEFAULT 'pending',
    FOREIGN KEY (student_id) REFERENCES Users(id),
    FOREIGN KEY (preferred_room_id) REFERENCES Rooms(id)
);