-- ========================================================
-- Barangay Document Request and Tracking System (BCRTS)
-- Complete MySQL Database Schema (MySQL 8.0+)
-- ========================================================

CREATE DATABASE IF NOT EXISTS barangay_document_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE barangay_document_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'Resident',
    contact_number VARCHAR(20) NULL,
    birth_date DATE NULL,
    address VARCHAR(150) NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by INT UNSIGNED NULL,
    verified_at DATETIME NULL,
    strikes INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_user_role
        CHECK (role IN ('Resident', 'Staff', 'Admin'))
);

-- 2. DocumentTypes Table
CREATE TABLE IF NOT EXISTS document_types (
    document_type_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    document_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    processing_time VARCHAR(50) NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE
);

ALTER TABLE document_types ADD COLUMN processing_time VARCHAR(50) NULL;
ALTER TABLE document_types ADD COLUMN description VARCHAR(255) NULL;
ALTER TABLE document_types ADD COLUMN is_available BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. DocumentRequests Table
CREATE TABLE IF NOT EXISTS document_requests (
    request_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    document_type_id INT UNSIGNED NOT NULL,
    purpose VARCHAR(255) NOT NULL,
    request_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    remarks VARCHAR(255) NULL,

    CONSTRAINT chk_request_status
        CHECK (
            status IN (
                'Pending',
                'Processing',
                'Approved',
                'Released',
                'Expired'
            )
        ),

    CONSTRAINT fk_request_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_request_document_type
        FOREIGN KEY (document_type_id)
        REFERENCES document_types(document_type_id)
        ON DELETE RESTRICT
);

-- 4. RequestStatusHistory Table
CREATE TABLE IF NOT EXISTS request_status_history (
    history_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    request_id INT UNSIGNED NOT NULL,
    updated_by_user_id INT UNSIGNED NOT NULL,
    previous_status VARCHAR(20) NULL,
    new_status VARCHAR(20) NOT NULL,
    remarks VARCHAR(255) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_previous_status
        CHECK (
            previous_status IS NULL OR
            previous_status IN (
                'Pending',
                'Processing',
                'Approved',
                'Released',
                'Expired'
            )
        ),

    CONSTRAINT chk_new_status
        CHECK (
            new_status IN (
                'Pending',
                'Processing',
                'Approved',
                'Released',
                'Expired'
            )
        ),

    CONSTRAINT fk_history_request
        FOREIGN KEY (request_id)
        REFERENCES document_requests(request_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_history_user
        FOREIGN KEY (updated_by_user_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
);

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    request_id INT UNSIGNED NULL,
    user_id INT UNSIGNED NOT NULL,
    channel VARCHAR(20) NOT NULL,
    message VARCHAR(255) NOT NULL,
    sent_at DATETIME NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT chk_notification_channel
        CHECK (channel IN ('Email', 'SMS', 'System')),

    CONSTRAINT fk_notification_request
        FOREIGN KEY (request_id)
        REFERENCES document_requests(request_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
);

-- 6. Migrations Log Table for automatic schema updates
CREATE TABLE IF NOT EXISTS migrations_log (
    migration_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    migration_name VARCHAR(150) NOT NULL UNIQUE,
    executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Performance
CREATE INDEX idx_requests_user_status ON document_requests(user_id, status);
CREATE INDEX idx_requests_status_date ON document_requests(status, request_date);
CREATE INDEX idx_history_request_date ON request_status_history(request_id, updated_at);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);

-- Initial Document Types Seed Data
INSERT INTO document_types (document_name, description, processing_time, is_available)
VALUES
('Barangay Clearance', 'Official clearance for employment, ID, or legal purposes', '3 days', TRUE),
('Certificate of Residency', 'Certifies residency status within the barangay', '1 day', TRUE),
('Certificate of Indigency', 'Certification for financial assistance or medical aid', '1 day', TRUE),
('Business Permit Endorsement', 'Endorsement for a new or renewed business permit', '5 days', TRUE),
('Barangay ID', 'Official barangay identification card', '7 days', FALSE)
ON DUPLICATE KEY UPDATE description=VALUES(description), processing_time=VALUES(processing_time), is_available=VALUES(is_available);
