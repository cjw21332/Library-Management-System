-- QCU Library Management System — MySQL / MariaDB schema.
-- Safe to re-run: never drops anything.
CREATE DATABASE IF NOT EXISTS qcu_library CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE qcu_library;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(7) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  middle_name VARCHAR(50) NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  course VARCHAR(100) NULL,
  year_level TINYINT NULL,
  contact_number VARCHAR(20) NULL,
  role ENUM('student','admin') NOT NULL DEFAULT 'student',
  login_attempts INT NOT NULL DEFAULT 0,
  last_login_attempt DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL,
  CONSTRAINT chk_student_id CHECK (student_id REGEXP '^[0-9]{2}-[0-9]{4}$')
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  published_year SMALLINT NULL,
  description TEXT NULL,
  cover_url VARCHAR(500) NULL,
  INDEX idx_books_category (category),
  INDEX idx_books_title (title),
  INDEX idx_books_author (author)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS book_copies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  status ENUM('available','borrowed','maintenance') NOT NULL DEFAULT 'available',
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  INDEX idx_copies_status (book_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS borrowings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  book_copy_id INT NOT NULL,
  borrowed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  due_date DATETIME NOT NULL,
  returned_at DATETIME NULL,
  renewals TINYINT NOT NULL DEFAULT 0,
  status ENUM('active','returned') NOT NULL DEFAULT 'active',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (book_copy_id) REFERENCES book_copies(id) ON DELETE CASCADE,
  INDEX idx_borrowings_user (user_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS meeting_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  capacity INT NOT NULL,
  features JSON NOT NULL,
  status ENUM('available','maintenance') NOT NULL DEFAULT 'available'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  purpose VARCHAR(255) NOT NULL,
  status ENUM('approved','cancelled') NOT NULL DEFAULT 'approved',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES meeting_rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_res_room_time (room_id, start_time, end_time)
) ENGINE=InnoDB;

-- Students request a reset online; staff verify their school ID at the circulation desk and set a new password.
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  reference VARCHAR(12) NOT NULL UNIQUE,
  status ENUM('pending','completed','expired') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Upgrade path for databases created before staff accounts existed.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role ENUM('student','admin') NOT NULL DEFAULT 'student' AFTER contact_number;
