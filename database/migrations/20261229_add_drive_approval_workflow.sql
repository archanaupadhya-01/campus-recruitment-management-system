-- Additive migration: Company Placement Drive Submission & Admin Approval Workflow
-- Preserves all existing placement_drives rows (default approval_status = 'approved').

ALTER TABLE placement_drives
    ADD COLUMN approval_status ENUM('approved', 'pending_approval', 'rejected') NOT NULL DEFAULT 'approved',
    ADD COLUMN rejection_reason VARCHAR(1000) NULL,
    ADD COLUMN reviewed_by_user_id BIGINT UNSIGNED NULL,
    ADD COLUMN reviewed_at DATETIME NULL;
