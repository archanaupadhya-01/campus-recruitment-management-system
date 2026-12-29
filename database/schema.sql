CREATE DATABASE IF NOT EXISTS campus_recruitment_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE campus_recruitment_management;

CREATE TABLE users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'company', 'admin') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE = InnoDB;

CREATE TABLE departments (
    id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_departments_name (name)
) ENGINE = InnoDB;

CREATE TABLE student_profiles (
    user_id BIGINT UNSIGNED NOT NULL,
    student_number VARCHAR(50) NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NULL,
    department_id SMALLINT UNSIGNED NULL,
    degree_program VARCHAR(150) NULL,
    graduation_year SMALLINT UNSIGNED NULL,
    cgpa DECIMAL(5, 2) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_student_profiles_student_number (student_number),
    CONSTRAINT chk_student_profiles_cgpa_nonnegative
        CHECK (cgpa IS NULL OR cgpa >= 0),
    CONSTRAINT fk_student_profiles_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_student_profiles_department
        FOREIGN KEY (department_id) REFERENCES departments (id)
        ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE companies (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(200) NOT NULL,
    industry VARCHAR(100) NULL,
    website VARCHAR(255) NULL,
    description TEXT NULL,
    contact_email VARCHAR(254) NULL,
    contact_phone VARCHAR(30) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_companies_user_id (user_id),
    KEY idx_companies_name (name),
    CONSTRAINT fk_companies_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE placement_drives (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    application_deadline DATETIME NULL,
    status ENUM('draft', 'published', 'closed') NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_placement_drives_company_id (company_id),
    KEY idx_placement_drives_status_deadline (status, application_deadline),
    CONSTRAINT fk_placement_drives_company
        FOREIGN KEY (company_id) REFERENCES companies (id)
) ENGINE = InnoDB;

CREATE TABLE job_openings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    drive_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    employment_type ENUM('internship', 'full_time', 'contract') NOT NULL,
    location VARCHAR(200) NULL,
    salary_package VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_job_openings_drive_id (drive_id),
    KEY idx_job_openings_title (title),
    CONSTRAINT fk_job_openings_drive
        FOREIGN KEY (drive_id) REFERENCES placement_drives (id)
        ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE eligibility_criteria (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    job_opening_id BIGINT UNSIGNED NOT NULL,
    minimum_cgpa DECIMAL(5, 2) NULL,
    graduation_year_from SMALLINT UNSIGNED NULL,
    graduation_year_to SMALLINT UNSIGNED NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_eligibility_criteria_job_opening (job_opening_id),
    CONSTRAINT chk_eligibility_minimum_cgpa_nonnegative
        CHECK (minimum_cgpa IS NULL OR minimum_cgpa >= 0),
    CONSTRAINT chk_eligibility_graduation_year_range
        CHECK (
            graduation_year_from IS NULL
            OR graduation_year_to IS NULL
            OR graduation_year_from <= graduation_year_to
        ),
    CONSTRAINT fk_eligibility_criteria_job_opening
        FOREIGN KEY (job_opening_id) REFERENCES job_openings (id)
        ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE eligible_departments (
    -- No rows for a criterion means it has no department restriction.
    eligibility_criteria_id BIGINT UNSIGNED NOT NULL,
    department_id SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (eligibility_criteria_id, department_id),
    CONSTRAINT fk_eligible_departments_criteria
        FOREIGN KEY (eligibility_criteria_id)
        REFERENCES eligibility_criteria (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_eligible_departments_department
        FOREIGN KEY (department_id) REFERENCES departments (id)
) ENGINE = InnoDB;

CREATE TABLE applications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_user_id BIGINT UNSIGNED NOT NULL,
    job_opening_id BIGINT UNSIGNED NOT NULL,
    status ENUM(
        'submitted',
        'under_review',
        'shortlisted',
        'interview',
        'selected',
        'rejected',
        'withdrawn'
    ) NOT NULL DEFAULT 'submitted',
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_applications_student_job (student_user_id, job_opening_id),
    KEY idx_applications_job_status (job_opening_id, status),
    CONSTRAINT fk_applications_student
        FOREIGN KEY (student_user_id) REFERENCES student_profiles (user_id),
    CONSTRAINT fk_applications_job_opening
        FOREIGN KEY (job_opening_id) REFERENCES job_openings (id)
) ENGINE = InnoDB;

CREATE TABLE application_status_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    application_id BIGINT UNSIGNED NOT NULL,
    status ENUM(
        'submitted',
        'under_review',
        'shortlisted',
        'interview',
        'selected',
        'rejected',
        'withdrawn'
    ) NOT NULL,
    changed_by_user_id BIGINT UNSIGNED NULL,
    note VARCHAR(500) NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_application_status_history_application_changed
        (application_id, changed_at),
    CONSTRAINT fk_application_status_history_application
        FOREIGN KEY (application_id) REFERENCES applications (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_application_status_history_user
        FOREIGN KEY (changed_by_user_id) REFERENCES users (id)
        ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE interview_schedules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    application_id BIGINT UNSIGNED NOT NULL,
    round_number SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    scheduled_at DATETIME NOT NULL,
    interview_mode ENUM('online', 'in_person') NOT NULL,
    location VARCHAR(200) NULL,
    meeting_link VARCHAR(500) NULL,
    status ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
    notes VARCHAR(500) NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_interview_schedules_application_round
        (application_id, round_number),
    KEY idx_interview_schedules_scheduled_status (scheduled_at, status),
    CONSTRAINT chk_interview_schedules_round_positive
        CHECK (round_number > 0),
    CONSTRAINT fk_interview_schedules_application
        FOREIGN KEY (application_id) REFERENCES applications (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_interview_schedules_created_by
        FOREIGN KEY (created_by_user_id) REFERENCES users (id)
        ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE announcements (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    audience ENUM('all', 'students', 'companies') NOT NULL DEFAULT 'all',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    published_at DATETIME NULL,
    expires_at DATETIME NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_announcements_title (title),
    KEY idx_announcements_published_audience (is_published, audience, published_at),
    CONSTRAINT fk_announcements_created_by
        FOREIGN KEY (created_by_user_id) REFERENCES users (id)
        ON DELETE SET NULL
) ENGINE = InnoDB;