-- ========================================================
-- Barangay Document Request and Tracking System (BCRTS)
-- Default Administrator Seed SQL Script
-- ========================================================
-- Admin Credentials:
-- Email: admin@example.com
-- Password: admin123
-- Hash generated with bcrypt (12 rounds)
-- ========================================================

USE barangay_document_db;

INSERT INTO users (full_name, email, password_hash, role, contact_number, created_at)
VALUES (
    'System Administrator',
    'admin@example.com',
    '$2b$12$LT/g5ruMBvTEUCoZYFIv/.wQ4h67625XD2llbGbZO3XFweCRWkggi',
    'Admin',
    '09111111111',
    NOW()
)
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    password_hash = VALUES(password_hash),
    role = VALUES(role);
