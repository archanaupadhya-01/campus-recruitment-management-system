const { pool } = require('../config/db');

function formatInterviewRow(row) {
    return {
        id: String(row.id),
        applicationId: String(row.applicationId),
        roundNumber: Number(row.roundNumber),
        scheduledAt: row.scheduledAt,
        interviewMode: row.interviewMode,
        location: row.location,
        meetingLink: row.meetingLink,
        status: row.status,
        notes: row.notes,
        companyName: row.companyName,
        jobRole: row.jobRole,
        driveTitle: row.driveTitle
    };
}

async function getMyInterviews(req, res) {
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
                c.name AS companyName,
                jo.title AS jobRole,
                pd.title AS driveTitle
             FROM interview_schedules i
             JOIN applications a ON a.id = i.application_id
             JOIN job_openings jo ON jo.id = a.job_opening_id
             JOIN placement_drives pd ON pd.id = jo.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE a.student_user_id = ?
             ORDER BY
                CASE WHEN i.status = 'scheduled' AND i.scheduled_at >= CURRENT_TIMESTAMP THEN 0 ELSE 1 END ASC,
                CASE WHEN i.status = 'scheduled' AND i.scheduled_at >= CURRENT_TIMESTAMP THEN i.scheduled_at END ASC,
                i.scheduled_at DESC,
                i.id DESC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: rows.map(formatInterviewRow)
        });
    } catch (error) {
        console.error('Get student interviews failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load interviews'
        });
    }
}

async function getMyUpcomingInterviews(req, res) {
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
                c.name AS companyName,
                jo.title AS jobRole,
                pd.title AS driveTitle
             FROM interview_schedules i
             JOIN applications a ON a.id = i.application_id
             JOIN job_openings jo ON jo.id = a.job_opening_id
             JOIN placement_drives pd ON pd.id = jo.drive_id
             JOIN companies c ON c.id = pd.company_id
             WHERE a.student_user_id = ?
                AND i.status = 'scheduled'
                AND i.scheduled_at >= CURRENT_TIMESTAMP
             ORDER BY i.scheduled_at ASC, i.id ASC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: rows.map(formatInterviewRow)
        });
    } catch (error) {
        console.error('Get student upcoming interviews failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load upcoming interviews'
        });
    }
}

async function getStudentAnnouncements(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT
                id,
                title,
                message,
                audience,
                DATE_FORMAT(COALESCE(published_at, created_at), '%Y-%m-%dT%H:%i') AS publishedAt,
                DATE_FORMAT(expires_at, '%Y-%m-%dT%H:%i') AS expiresAt
             FROM announcements
             WHERE is_published = TRUE
                AND audience IN ('all', 'students')
                AND (published_at IS NULL OR published_at <= CURRENT_TIMESTAMP)
                AND (expires_at IS NULL OR expires_at >= CURRENT_TIMESTAMP)
             ORDER BY COALESCE(published_at, created_at) DESC, id DESC
             LIMIT 20`
        );

        return res.status(200).json({
            success: true,
            data: rows.map((row) => ({
                id: String(row.id),
                title: row.title,
                message: row.message,
                audience: row.audience,
                publishedAt: row.publishedAt,
                expiresAt: row.expiresAt
            }))
        });
    } catch (error) {
        console.error('Get student announcements failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load announcements'
        });
    }
}

module.exports = {
    getMyInterviews,
    getMyUpcomingInterviews,
    getStudentAnnouncements
};
