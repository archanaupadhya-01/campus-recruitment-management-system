const { pool } = require('../config/db');

function parsePositiveId(value) {
    if (typeof value !== 'string' && typeof value !== 'number') {
        return null;
    }
    const str = String(value).trim();
    if (!/^[1-9]\d{0,19}$/.test(str)) {
        return null;
    }
    return str;
}

async function getMyCompanyInterviews(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT
                i.id,
                i.application_id AS applicationId,
                i.round_number AS roundNumber,
                DATE_FORMAT(i.scheduled_at, '%Y-%m-%dT%H:%i') AS scheduledAt,
                i.interview_mode AS interviewMode,
                i.location,
                i.meeting_link AS meetingLink,
                i.status,
                i.notes,
                CONCAT(sp.first_name, ' ', sp.last_name) AS studentName,
                u.email AS studentEmail,
                jo.title AS jobRole,
                pd.title AS driveTitle
             FROM interview_schedules i
             JOIN applications a ON a.id = i.application_id
             JOIN student_profiles sp ON sp.user_id = a.student_user_id
             JOIN users u ON u.id = sp.user_id
             JOIN job_openings jo ON jo.id = a.job_opening_id
             JOIN placement_drives pd ON pd.id = jo.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE c.user_id = ?
             ORDER BY i.scheduled_at ASC, i.id ASC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: rows.map((row) => ({
                id: String(row.id),
                applicationId: String(row.applicationId),
                roundNumber: Number(row.roundNumber),
                scheduledAt: row.scheduledAt,
                interviewMode: row.interviewMode,
                location: row.location,
                meetingLink: row.meetingLink,
                status: row.status,
                notes: row.notes,
                studentName: row.studentName,
                studentEmail: row.studentEmail,
                jobRole: row.jobRole,
                driveTitle: row.driveTitle
            }))
        });
    } catch (error) {
        console.error('Get company interviews failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load interviews'
        });
    }
}

async function scheduleCompanyInterview(req, res) {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid interview details'
        });
    }

    const applicationId = parsePositiveId(body.applicationId);
    const roundNumber = Number(body.roundNumber ?? 1);
    const scheduledAt = typeof body.scheduledAt === 'string' ? body.scheduledAt.trim() : '';
    const interviewMode = typeof body.interviewMode === 'string' ? body.interviewMode.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() || null : null;
    const meetingLink = typeof body.meetingLink === 'string' ? body.meetingLink.trim() || null : null;
    const notes = typeof body.notes === 'string' ? body.notes.trim() || null : null;

    if (!applicationId) {
        return res.status(400).json({ success: false, message: 'Valid applicationId is required' });
    }
    if (!Number.isInteger(roundNumber) || roundNumber < 1 || roundNumber > 20) {
        return res.status(400).json({ success: false, message: 'Round number must be between 1 and 20' });
    }
    if (!scheduledAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(scheduledAt)) {
        return res.status(400).json({ success: false, message: 'Valid scheduledAt date/time is required' });
    }
    if (interviewMode !== 'online' && interviewMode !== 'in_person') {
        return res.status(400).json({ success: false, message: 'Interview mode must be online or in_person' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [ownedRows] = await connection.execute(
            `SELECT a.id, a.status
             FROM applications a
             JOIN job_openings jo ON jo.id = a.job_opening_id
             JOIN placement_drives pd ON pd.id = jo.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE a.id = ? AND c.user_id = ?
             FOR UPDATE`,
            [applicationId, req.auth.id]
        );

        if (ownedRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Application not found for your company'
            });
        }

        const mysqlDateTime = scheduledAt.replace('T', ' ').slice(0, 16) + ':00';
        const [insertResult] = await connection.execute(
            `INSERT INTO interview_schedules
                (application_id, round_number, scheduled_at, interview_mode, location, meeting_link, status, notes, created_by_user_id)
             VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)`,
            [applicationId, roundNumber, mysqlDateTime, interviewMode, location, meetingLink, notes, req.auth.id]
        );

        if (ownedRows[0].status !== 'interview' && ownedRows[0].status !== 'selected') {
            await connection.execute(
                `UPDATE applications SET status = 'interview' WHERE id = ?`,
                [applicationId]
            );
            await connection.execute(
                `INSERT INTO application_status_history (application_id, status, changed_by_user_id, note)
                 VALUES (?, 'interview', ?, ?)`,
                [applicationId, req.auth.id, `Interview round ${roundNumber} scheduled`]
            );
        }

        await connection.commit();
        return res.status(201).json({
            success: true,
            message: 'Interview scheduled successfully',
            data: {
                id: String(insertResult.insertId),
                applicationId,
                roundNumber,
                scheduledAt,
                interviewMode,
                location,
                meetingLink,
                status: 'scheduled',
                notes
            }
        });
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'An interview for this round is already scheduled'
            });
        }
        console.error('Schedule company interview failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to schedule interview'
        });
    } finally {
        connection.release();
    }
}

const ALLOWED_INTERVIEW_STATUSES = new Set(['scheduled', 'completed', 'cancelled', 'rescheduled']);

async function updateCompanyInterviewStatus(req, res) {
    const interviewId = parsePositiveId(req.params.id);
    if (!interviewId) {
        return res.status(400).json({ success: false, message: 'Valid interview ID is required' });
    }

    const status = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() || null : undefined;
    if (!ALLOWED_INTERVIEW_STATUSES.has(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status must be scheduled, completed, cancelled, or rescheduled'
        });
    }

    try {
        const [owned] = await pool.execute(
            `SELECT i.id
             FROM interview_schedules i
             JOIN applications a ON a.id = i.application_id
             JOIN job_openings jo ON jo.id = a.job_opening_id
             JOIN placement_drives pd ON pd.id = jo.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE i.id = ? AND c.user_id = ?`,
            [interviewId, req.auth.id]
        );

        if (owned.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Interview not found for your company'
            });
        }

        if (notes !== undefined) {
            await pool.execute(
                `UPDATE interview_schedules SET status = ?, notes = ? WHERE id = ?`,
                [status, notes, interviewId]
            );
        } else {
            await pool.execute(
                `UPDATE interview_schedules SET status = ? WHERE id = ?`,
                [status, interviewId]
            );
        }

        return res.status(200).json({
            success: true,
            message: `Interview marked as ${status}`,
            data: { id: interviewId, status }
        });
    } catch (error) {
        console.error('Update interview status failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to update interview status'
        });
    }
}

module.exports = {
    getMyCompanyInterviews,
    scheduleCompanyInterview,
    updateCompanyInterviewStatus
};
