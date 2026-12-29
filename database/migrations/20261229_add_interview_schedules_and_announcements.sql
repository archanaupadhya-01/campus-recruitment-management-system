USE campus_recruitment_management;

CREATE TABLE IF NOT EXISTS interview_schedules (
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

CREATE TABLE IF NOT EXISTS announcements (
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
