'use strict';

const { pool } = require('../config/db');

function parsePositiveId(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const str = String(value).trim();
    return /^[1-9]\d{0,19}$/.test(str) ? str : null;
}

async function submitCompanyPlacementDrive(req, res) {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ success: false, message: 'Invalid placement drive payload' });
    }

    const jobRole = typeof body.jobRole === 'string' ? body.jobRole.trim() : '';
    const employmentType = typeof body.employmentType === 'string' ? body.employmentType.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() || null : null;
    const location = typeof body.location === 'string' ? body.location.trim() || null : null;
    const salaryPackage = typeof body.salaryPackage === 'string' ? body.salaryPackage.trim() || null : null;
    const applicationDeadline = typeof body.applicationDeadline === 'string' ? body.applicationDeadline.trim() : '';
    const minimumCgpa = Number(body.minimumCgpa ?? 0);
    const hasGradFrom = body.graduationYearFrom !== undefined && body.graduationYearFrom !== null && String(body.graduationYearFrom).trim() !== '';
    const hasGradTo = body.graduationYearTo !== undefined && body.graduationYearTo !== null && String(body.graduationYearTo).trim() !== '';
    const graduationYearFrom = hasGradFrom ? Number(body.graduationYearFrom) : null;
    const graduationYearTo = hasGradTo ? Number(body.graduationYearTo) : null;

    if (!jobRole || jobRole.length > 200) {
        return res.status(400).json({ success: false, message: 'Job role is required (max 200 chars)' });
    }
    if (!['internship', 'full_time', 'contract'].includes(employmentType)) {
        return res.status(400).json({ success: false, message: 'Valid employment type is required' });
    }
    if (location && location.length > 200) {
        return res.status(400).json({ success: false, message: 'Location must be 200 characters or fewer' });
    }
    if (salaryPackage && salaryPackage.length > 100) {
        return res.status(400).json({ success: false, message: 'Salary/package must be 100 characters or fewer' });
    }
    if (!Number.isFinite(minimumCgpa) || minimumCgpa < 0 || minimumCgpa > 10) {
        return res.status(400).json({ success: false, message: 'Minimum CGPA must be between 0 and 10' });
    }
    if (graduationYearFrom !== null && (!Number.isInteger(graduationYearFrom) || graduationYearFrom < 2000 || graduationYearFrom > 2100)) {
        return res.status(400).json({ success: false, message: 'Graduation year from must be a valid year (2000–2100)' });
    }
    if (graduationYearTo !== null && (!Number.isInteger(graduationYearTo) || graduationYearTo < 2000 || graduationYearTo > 2100)) {
        return res.status(400).json({ success: false, message: 'Graduation year to must be a valid year (2000–2100)' });
    }
    if (graduationYearFrom !== null && graduationYearTo !== null && graduationYearFrom > graduationYearTo) {
        return res.status(400).json({ success: false, message: 'Graduation year from cannot exceed graduation year to' });
    }
    if (!applicationDeadline || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(applicationDeadline)) {
        return res.status(400).json({ success: false, message: 'Valid application deadline is required' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [companies] = await connection.execute(
            `SELECT id, name FROM companies WHERE user_id = ? LIMIT 1`,
            [req.auth.id]
        );
        if (companies.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Create your company profile before submitting a placement drive'
            });
        }

        const companyId = companies[0].id;
        const mysqlDeadline = applicationDeadline.replace('T', ' ').slice(0, 16) + ':00';
        const title = `${companies[0].name} - ${jobRole}`;

        const [driveRes] = await connection.execute(
            `INSERT INTO placement_drives
                (company_id, title, description, application_deadline, status, approval_status)
             VALUES (?, ?, ?, ?, 'draft', 'pending_approval')`,
            [companyId, title, description, mysqlDeadline]
        );
        const driveId = driveRes.insertId;

        const [openingRes] = await connection.execute(
            `INSERT INTO job_openings
                (drive_id, title, description, employment_type, location, salary_package)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [driveId, jobRole, description, employmentType, location, salaryPackage]
        );

        await connection.execute(
            `INSERT INTO eligibility_criteria
                (job_opening_id, minimum_cgpa, graduation_year_from, graduation_year_to)
             VALUES (?, ?, ?, ?)`,
            [openingRes.insertId, minimumCgpa, graduationYearFrom, graduationYearTo]
        );

        await connection.commit();
        return res.status(201).json({
            success: true,
            message: 'Placement drive submitted for admin approval',
            data: {
                id: String(driveId),
                companyId: String(companyId),
                title,
                jobRole,
                employmentType,
                location,
                salaryPackage,
                minimumCgpa,
                graduationYearFrom,
                graduationYearTo,
                applicationDeadline,
                status: 'draft',
                approvalStatus: 'pending_approval'
            }
        });
    } catch (error) {
        await connection.rollback();
        console.error('Submit company placement drive failed:', error.code || error.message);
        return res.status(500).json({ success: false, message: 'Unable to submit placement drive' });
    } finally {
        connection.release();
    }
}

async function listPendingDriveSubmissions(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT pd.id, pd.company_id AS companyId, c.name AS companyName,
                    pd.title, pd.description,
                    DATE_FORMAT(pd.application_deadline, '%Y-%m-%dT%H:%i') AS applicationDeadline,
                    pd.status, pd.approval_status AS approvalStatus,
                    pd.rejection_reason AS rejectionReason,
                    pd.created_at AS submittedAt,
                    jo.title AS jobRole, jo.employment_type AS employmentType,
                    jo.location AS location,
                    jo.salary_package AS salaryPackage,
                    ec.minimum_cgpa AS minimumCgpa,
                    ec.graduation_year_from AS graduationYearFrom,
                    ec.graduation_year_to AS graduationYearTo
             FROM placement_drives pd
             JOIN companies c ON c.id = pd.company_id
             LEFT JOIN job_openings jo ON jo.drive_id = pd.id
             LEFT JOIN eligibility_criteria ec ON ec.job_opening_id = jo.id
             WHERE pd.approval_status = 'pending_approval'
             ORDER BY pd.created_at ASC, pd.id ASC`
        );
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error('List pending drives failed:', error.code || error.message);
        return res.status(500).json({ success: false, message: 'Unable to load pending submissions' });
    }
}

async function approveDriveSubmission(req, res) {
    const driveId = parsePositiveId(req.params.id);
    if (!driveId) {
        return res.status(400).json({ success: false, message: 'Valid placement drive ID is required' });
    }
    try {
        const [rows] = await pool.execute(
            `SELECT id, approval_status FROM placement_drives WHERE id = ? LIMIT 1`,
            [driveId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Placement drive not found' });
        }
        if (rows[0].approval_status !== 'pending_approval') {
            return res.status(409).json({
                success: false,
                message: `Only pending drives can be approved (current: ${rows[0].approval_status})`
            });
        }

        await pool.execute(
            `UPDATE placement_drives
             SET approval_status = 'approved',
                 status = 'published',
                 rejection_reason = NULL,
                 reviewed_by_user_id = ?,
                 reviewed_at = NOW()
             WHERE id = ?`,
            [req.auth.id, driveId]
        );
        return res.status(200).json({
            success: true,
            message: 'Placement drive approved and published',
            data: { id: driveId, status: 'published', approvalStatus: 'approved' }
        });
    } catch (error) {
        console.error('Approve drive failed:', error.code || error.message);
        return res.status(500).json({ success: false, message: 'Unable to approve placement drive' });
    }
}

async function rejectDriveSubmission(req, res) {
    const driveId = parsePositiveId(req.params.id);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (!driveId) {
        return res.status(400).json({ success: false, message: 'Valid placement drive ID is required' });
    }
    if (!reason || reason.length > 1000) {
        return res.status(400).json({ success: false, message: 'A rejection reason is required (max 1000 chars)' });
    }

    try {
        const [rows] = await pool.execute(
            `SELECT id, approval_status FROM placement_drives WHERE id = ? LIMIT 1`,
            [driveId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Placement drive not found' });
        }
        if (rows[0].approval_status !== 'pending_approval') {
            return res.status(409).json({
                success: false,
                message: `Only pending drives can be rejected (current: ${rows[0].approval_status})`
            });
        }

        await pool.execute(
            `UPDATE placement_drives
             SET approval_status = 'rejected',
                 status = 'draft',
                 rejection_reason = ?,
                 reviewed_by_user_id = ?,
                 reviewed_at = NOW()
             WHERE id = ?`,
            [reason, req.auth.id, driveId]
        );
        return res.status(200).json({
            success: true,
            message: 'Placement drive rejected',
            data: { id: driveId, status: 'draft', approvalStatus: 'rejected', rejectionReason: reason }
        });
    } catch (error) {
        console.error('Reject drive failed:', error.code || error.message);
        return res.status(500).json({ success: false, message: 'Unable to reject placement drive' });
    }
}

module.exports = {
    submitCompanyPlacementDrive,
    listPendingDriveSubmissions,
    approveDriveSubmission,
    rejectDriveSubmission
};
