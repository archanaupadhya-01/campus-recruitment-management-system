const { pool } = require('../config/db');

const APPLICATION_STATUSES = [
    'submitted',
    'under_review',
    'shortlisted',
    'interview',
    'selected',
    'rejected',
    'withdrawn'
];

const ANALYTICS_QUERIES = [
    `SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student') AS totalStudents,
        (SELECT COUNT(*) FROM users WHERE role = 'company') AS totalCompanies,
        (SELECT COUNT(*) FROM placement_drives) AS totalPlacementDrives,
        (SELECT COUNT(*) FROM applications) AS totalApplications,
        (SELECT COUNT(DISTINCT student_user_id)
            FROM applications WHERE status = 'selected') AS selectedStudents,
        (SELECT COUNT(*) FROM interview_schedules
            WHERE status = 'scheduled' AND scheduled_at >= CURRENT_TIMESTAMP)
            AS scheduledInterviews`,
    `SELECT status, COUNT(*) AS applicationCount
     FROM applications
     GROUP BY status`,
    `SELECT
        d.id,
        d.name,
        COUNT(DISTINCT sp.user_id) AS totalStudents,
        COUNT(DISTINCT CASE
            WHEN a.status = 'selected' THEN a.student_user_id
        END) AS selectedStudents
     FROM departments d
     LEFT JOIN student_profiles sp ON sp.department_id = d.id
     LEFT JOIN applications a
        ON a.student_user_id = sp.user_id AND a.status = 'selected'
     GROUP BY d.id, d.name
     ORDER BY selectedStudents DESC, totalStudents DESC, d.name ASC`,
    `SELECT
        c.id,
        c.name,
        COUNT(DISTINCT a.student_user_id) AS applicantCount,
        COUNT(DISTINCT a.id) AS applicationCount,
        COUNT(DISTINCT CASE
            WHEN a.status = 'selected' THEN a.student_user_id
        END) AS selectedStudents
     FROM companies c
     LEFT JOIN placement_drives pd ON pd.company_id = c.id
     LEFT JOIN job_openings jo ON jo.drive_id = pd.id
     LEFT JOIN applications a ON a.job_opening_id = jo.id
     GROUP BY c.id, c.name
     ORDER BY applicantCount DESC, applicationCount DESC, c.name ASC`,
    `SELECT
        a.id,
        CONCAT(sp.first_name, ' ', sp.last_name) AS studentName,
        u.email AS studentEmail,
        c.name AS companyName,
        jo.title AS jobRole,
        a.status,
        a.applied_at AS appliedAt
     FROM applications a
     JOIN student_profiles sp ON sp.user_id = a.student_user_id
     JOIN users u ON u.id = sp.user_id
     JOIN job_openings jo ON jo.id = a.job_opening_id
     JOIN placement_drives pd ON pd.id = jo.drive_id
     JOIN companies c ON c.id = pd.company_id
     ORDER BY a.applied_at DESC, a.id DESC
     LIMIT 10`,
    `SELECT
        i.id,
        CONCAT(sp.first_name, ' ', sp.last_name) AS studentName,
        c.name AS companyName,
        jo.title AS jobRole,
        i.scheduled_at AS scheduledAt,
        i.interview_mode AS interviewMode,
        i.location,
        i.meeting_link AS meetingLink
     FROM interview_schedules i
     JOIN applications a ON a.id = i.application_id
     JOIN student_profiles sp ON sp.user_id = a.student_user_id
     JOIN job_openings jo ON jo.id = a.job_opening_id
     JOIN placement_drives pd ON pd.id = jo.drive_id
     JOIN companies c ON c.id = pd.company_id
     WHERE i.status = 'scheduled'
        AND i.scheduled_at >= CURRENT_TIMESTAMP
     ORDER BY i.scheduled_at ASC, i.id ASC
     LIMIT 10`
];

function toCount(value, label) {
    const count = Number(value);
    if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error(`Invalid count returned for ${label}`);
    }
    return count;
}

function normalizeStatusCounts(rows) {
    const counts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
    for (const row of rows) {
        if (!Object.hasOwn(counts, row.status)) {
            throw new Error(`Unexpected application status returned: ${row.status}`);
        }
        counts[row.status] = toCount(row.applicationCount, row.status);
    }
    return counts;
}

function normalizeDepartmentRows(rows) {
    return rows.map((row) => {
        const totalStudents = toCount(row.totalStudents, 'department students');
        const selectedStudents = toCount(row.selectedStudents, 'department selections');
        return {
            id: String(row.id),
            name: row.name,
            totalStudents,
            selectedStudents,
            placementRate: totalStudents === 0
                ? 0
                : Number((selectedStudents / totalStudents * 100).toFixed(1))
        };
    });
}

function normalizeCompanyRows(rows) {
    return rows.map((row) => ({
        id: String(row.id),
        name: row.name,
        applicantCount: toCount(row.applicantCount, 'company applicants'),
        applicationCount: toCount(row.applicationCount, 'company applications'),
        selectedStudents: toCount(row.selectedStudents, 'company selections')
    }));
}

async function getAdminAnalytics(req, res) {
    try {
        const [
            [overviewRows],
            [statusRows],
            [departmentRows],
            [companyRows],
            [recentApplications],
            [upcomingInterviews]
        ] = await Promise.all(ANALYTICS_QUERIES.map((sql) => pool.execute(sql)));

        const overview = overviewRows[0];
        if (!overview) {
            throw new Error('Admin analytics overview query returned no row');
        }

        return res.json({
            success: true,
            data: {
                overview: {
                    totalStudents: toCount(overview.totalStudents, 'students'),
                    totalCompanies: toCount(overview.totalCompanies, 'companies'),
                    totalPlacementDrives: toCount(
                        overview.totalPlacementDrives,
                        'placement drives'
                    ),
                    totalApplications: toCount(
                        overview.totalApplications,
                        'applications'
                    ),
                    selectedStudents: toCount(
                        overview.selectedStudents,
                        'selected students'
                    ),
                    scheduledInterviews: toCount(
                        overview.scheduledInterviews,
                        'scheduled interviews'
                    )
                },
                applicationStatuses: normalizeStatusCounts(statusRows),
                departmentStatistics: normalizeDepartmentRows(departmentRows),
                companyStatistics: normalizeCompanyRows(companyRows),
                recentApplications,
                upcomingInterviews
            }
        });
    } catch (error) {
        console.error('Admin analytics query failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load admin analytics'
        });
    }
}

module.exports = {
    APPLICATION_STATUSES,
    ANALYTICS_QUERIES,
    getAdminAnalytics
};
