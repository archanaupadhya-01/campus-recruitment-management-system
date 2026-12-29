USE campus_recruitment_management;

ALTER TABLE job_openings
    ADD COLUMN salary_package VARCHAR(100) NULL AFTER location;
