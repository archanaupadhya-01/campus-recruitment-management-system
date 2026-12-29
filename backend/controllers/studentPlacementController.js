const { pool } = require('../config/db');

function parseJobOpeningId(body) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        return null;
    }

    const fields = Object.keys(body);
    if (fields.length !== 1 || fields[0] !== 'jobOpeningId') {
        return null;
    }

    const value = String(body.jobOpeningId);
    if (!/^[1-9]\d{0,19}$/.test(value)) {
        return null;
    }
    if (value.length === 20 && value > '18446744073709551615') {
        return null;
    }

    return value;
}

function assessEligibility(profile, opportunity) {
    const reasons = [];
    const minimumCgpa = opportunity.minimumCgpa === null
        ? null
        : Number(opportunity.minimumCgpa);
    const studentCgpa = profile.cgpa === null ? null : Number(profile.cgpa);

    if (minimumCgpa !== null) {
        if (studentCgpa === null) {
            reasons.push('Add your CGPA to your profile to check this requirement.');
        } else if (studentCgpa < minimumCgpa) {
            reasons.push(`Minimum CGPA required: ${minimumCgpa.toFixed(2)}.`);
        }
    }

    if (opportunity.graduationYearFrom !== null || opportunity.graduationYearTo !== null) {
        if (profile.graduationYear === null) {
            reasons.push('Add your graduation year to your profile to check this requirement.');
        } else if (
            opportunity.graduationYearFrom !== null
            && profile.graduationYear < opportunity.graduationYearFrom
        ) {
            reasons.push(`Graduation year must be ${opportunity.graduationYearFrom} or later.`);
        } else if (
            opportunity.graduationYearTo !== null
            && profile.graduationYear > opportunity.graduationYearTo
        ) {
            reasons.push(`Graduation year must be ${opportunity.graduationYearTo} or earlier.`);
        }
    }

    if (opportunity.eligibleDepartmentIds) {
        const eligibleDepartmentIds = opportunity.eligibleDepartmentIds
            .split(',')
            .map(Number);
        if (
            profile.departmentId === null
            || !eligibleDepartmentIds.includes(Number(profile.departmentId))
        ) {
            reasons.push('Your department is not included in this opportunity.');
        }
    }

    return {
        eligible: reasons.length === 0,
        reasons
    };
}

async function findMyProfile(executor, userId) {
    const [rows] = await executor.execute(
        `SELECT department_id AS departmentId, graduation_year AS graduationYear, cgpa
         FROM student_profiles
         WHERE user_id = ?`,
        [userId]
    );
    return rows[0] || null;
}

function formatOpportunity(row, profile) {
    const eligibility = assessEligibility(profile, row);
    return {
        jobOpeningId: String(row.jobOpeningId),
        driveId: String(row.driveId),
        companyName: row.companyName,
        jobRole: row.jobRole,
        description: row.jobDescription || row.driveDescription,
        employmentType: row.employmentType || null,
        location: row.location || null,
        minimumCgpa: row.minimumCgpa,
        salaryPackage: row.salaryPackage,
        applicationDeadline: row.applicationDeadline,
        eligibility,
        application: row.applicationId === null
            ? null
            : {
                id: String(row.applicationId),
                status: row.applicationStatus
            }
    };
}

async function getStudentOpportunities(req, res) {
    try {
        const profile = await findMyProfile(pool, req.auth.id);
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'Student profile not found'
            });
        }

        const [rows] = await pool.execute(
            `SELECT
                d.id AS driveId,
                c.name AS companyName,
                d.description AS driveDescription,
                DATE_FORMAT(d.application_deadline, '%Y-%m-%dT%H:%i') AS applicationDeadline,
                j.id AS jobOpeningId,
                j.title AS jobRole,
                j.description AS jobDescription,
                j.employment_type AS employmentType,
                j.location AS location,
                j.salary_package AS salaryPackage,
                e.minimum_cgpa AS minimumCgpa,
                e.graduation_year_from AS graduationYearFrom,
                e.graduation_year_to AS graduationYearTo,
                (
                    SELECT GROUP_CONCAT(ed.department_id ORDER BY ed.department_id)
                    FROM eligible_departments ed
                    WHERE ed.eligibility_criteria_id = e.id
                ) AS eligibleDepartmentIds,
                a.id AS applicationId,
                a.status AS applicationStatus
             FROM placement_drives d
             JOIN companies c ON c.id = d.company_id
             JOIN job_openings j ON j.drive_id = d.id
             LEFT JOIN eligibility_criteria e ON e.job_opening_id = j.id
             LEFT JOIN applications a
                ON a.job_opening_id = j.id AND a.student_user_id = ?
             WHERE d.status = 'published'
                AND (d.application_deadline IS NULL OR d.application_deadline > CURRENT_TIMESTAMP)
             ORDER BY d.application_deadline IS NULL, d.application_deadline ASC, d.id DESC, j.id ASC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: rows.map((row) => formatOpportunity(row, profile))
        });
    } catch (error) {
        console.error('Student placement opportunity lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch placement opportunities'
        });
    }
}

async function getMyApplications(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT
                a.id,
                a.job_opening_id AS jobOpeningId,
                a.status,
                DATE_FORMAT(a.applied_at, '%Y-%m-%dT%H:%i:%s') AS appliedAt,
                DATE_FORMAT(a.updated_at, '%Y-%m-%dT%H:%i:%s') AS updatedAt,
                (
                    SELECT h.note
                    FROM application_status_history h
                    WHERE h.application_id = a.id
                    ORDER BY h.changed_at DESC, h.id DESC
                    LIMIT 1
                ) AS latestUpdate,
                c.name AS companyName,
                j.title AS jobRole,
                d.id AS driveId
             FROM applications a
             JOIN job_openings j ON j.id = a.job_opening_id
             JOIN placement_drives d ON d.id = j.drive_id
             JOIN companies c ON c.id = d.company_id
             WHERE a.student_user_id = ?
             ORDER BY a.applied_at DESC, a.id DESC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: rows.map((application) => ({
                ...application,
                id: String(application.id),
                jobOpeningId: String(application.jobOpeningId),
                driveId: String(application.driveId)
            }))
        });
    } catch (error) {
        console.error('Student application lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch your applications'
        });
    }
}

async function applyToJobOpening(req, res) {
    const jobOpeningId = parseJobOpeningId(req.body);
    if (!jobOpeningId) {
        return res.status(400).json({
            success: false,
            message: 'A valid jobOpeningId is required'
        });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [opportunities] = await connection.execute(
            `SELECT
                d.id AS driveId,
                d.status AS driveStatus,
                CASE
                    WHEN d.application_deadline IS NULL
                        OR d.application_deadline > CURRENT_TIMESTAMP
                    THEN 1
                    ELSE 0
                END AS deadlineOpen,
                e.minimum_cgpa AS minimumCgpa,
                e.graduation_year_from AS graduationYearFrom,
                e.graduation_year_to AS graduationYearTo,
                (
                    SELECT GROUP_CONCAT(ed.department_id ORDER BY ed.department_id)
                    FROM eligible_departments ed
                    WHERE ed.eligibility_criteria_id = e.id
                ) AS eligibleDepartmentIds
             FROM job_openings j
             JOIN placement_drives d ON d.id = j.drive_id
             LEFT JOIN eligibility_criteria e ON e.job_opening_id = j.id
             WHERE j.id = ?
             FOR UPDATE`,
            [jobOpeningId]
        );
        if (opportunities.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Job opening not found'
            });
        }

        const opportunity = opportunities[0];
        if (opportunity.driveStatus !== 'published' || Number(opportunity.deadlineOpen) !== 1) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: 'This placement opportunity is no longer accepting applications'
            });
        }

        const profile = await findMyProfile(connection, req.auth.id);
        if (!profile) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Student profile not found'
            });
        }

        const eligibility = assessEligibility(profile, opportunity);
        if (!eligibility.eligible) {
            await connection.rollback();
            return res.status(403).json({
                success: false,
                message: 'You are not eligible for this placement opportunity',
                data: { reasons: eligibility.reasons }
            });
        }

        const [existingApplications] = await connection.execute(
            `SELECT id
             FROM applications
             WHERE student_user_id = ? AND job_opening_id = ?
             FOR UPDATE`,
            [req.auth.id, jobOpeningId]
        );
        if (existingApplications.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: 'You have already applied for this job opening'
            });
        }

        const [result] = await connection.execute(
            'INSERT INTO applications (student_user_id, job_opening_id, status) VALUES (?, ?, ?)',
            [req.auth.id, jobOpeningId, 'submitted']
        );
        await connection.execute(
            `INSERT INTO application_status_history
                (application_id, status, changed_by_user_id, note)
             VALUES (?, ?, ?, ?)`,
            [result.insertId, 'submitted', req.auth.id, 'Application submitted']
        );
        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Your application was submitted successfully',
            data: {
                id: String(result.insertId),
                jobOpeningId,
                status: 'submitted'
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Student application rollback failed:', rollbackError.code || rollbackError.message);
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'You have already applied for this job opening'
            });
        }

        console.error('Student application submission failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to submit your application'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

module.exports = {
    applyToJobOpening,
    getMyApplications,
    getStudentOpportunities
};
