USE campus_recruitment_management;

START TRANSACTION;

DELETE FROM interview_schedules;
DELETE FROM application_status_history;
DELETE FROM applications;
DELETE FROM eligible_departments;
DELETE FROM eligibility_criteria;
DELETE FROM job_openings;
DELETE FROM placement_drives;
DELETE FROM student_profiles;
DELETE FROM companies;
DELETE FROM users
WHERE role IN ('student', 'company');

COMMIT;

-- ALTER TABLE implicitly commits in MySQL, so reset counters after the data transaction.
-- The users counter remains above the IDs of any preserved admin accounts.
ALTER TABLE interview_schedules AUTO_INCREMENT = 1;
ALTER TABLE application_status_history AUTO_INCREMENT = 1;
ALTER TABLE applications AUTO_INCREMENT = 1;
ALTER TABLE eligibility_criteria AUTO_INCREMENT = 1;
ALTER TABLE job_openings AUTO_INCREMENT = 1;
ALTER TABLE placement_drives AUTO_INCREMENT = 1;
ALTER TABLE companies AUTO_INCREMENT = 1;
ALTER TABLE users AUTO_INCREMENT = 1;
