-- ========================================================
-- Barangay Document Request and Tracking System (BCRTS)
-- Seed Document Types Script
-- ========================================================

USE barangay_document_db;

INSERT INTO document_types (document_name, description, is_available)
VALUES
('Barangay Clearance', 'Barangay clearance for applicable purposes.', TRUE),
('Certificate of Residency', 'Certification of barangay residency.', TRUE),
('Certificate of Indigency', 'Certification subject to eligibility assessment.', TRUE)
ON DUPLICATE KEY UPDATE description=VALUES(description);
