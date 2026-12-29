const { pool } = require('../config/db');

const EMPLOYMENT_TYPES = new Set(['internship', 'full_time', 'contract']);
const MAX_UNSIGNED_BIGINT = '18446744073709551615';

function parseId(value) {
    const text = String(value);
    if (!/^[1-9]\d{0,19}$/.test(text)) {
        return null;
    }
    if (text.length === MAX_UNSIGNED_BIGINT.length && text > MAX_UNSIGNED_BIGINT) {
        return null;
    }
    return text;
}

function parseDeadline(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if (!match) {
        return null;
    }

    const [, yearText, monthText, dayText, hourText, minuteText] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const date = new Date(year, month - 1, day, hour, minute);

    if (
        date.getFullYear() !== year
        || date.getMonth() !== month - 1
        || date.getDate() !== day
        || date.getHours() !== hour
        || date.getMinutes() !== minute
    ) {
        return null;
    }

    return `${yearText}-${monthText}-${dayText} ${hourText}:${minuteText}:00`;
}

function parsePayload(body) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'A JSON object is required' };
    }

    const allowedFields = new Set([
        'companyId',
        'jobRole',
        'description',
        'employmentType',
        'minimumCgpa',
        'applicationDeadline',
        'salaryPackage',
        'status'
    ]);
    const unsupportedField = Object.keys(body).find((field) => !allowedFields.has(field));
    if (unsupportedField) {
        return { error: `Unsupported placement drive field: ${unsupportedField}` };
    }

    const companyId = parseId(body.companyId);
    if (!companyId) {
        return { error: 'A valid company is required' };
    }

    const jobRole = typeof body.jobRole === 'string' ? body.jobRole.trim() : '';
    if (!jobRole || jobRole.length > 200) {
        return { error: 'Job role is required and must be 200 characters or fewer' };
    }

    let description = null;
    if (body.description !== undefined && body.description !== null) {
        if (typeof body.description !== 'string' || body.description.length > 5000) {
            return { error: 'Description must be 5000 characters or fewer' };
        }
        description = body.description.trim() || null;
    }

    if (!EMPLOYMENT_TYPES.has(body.employmentType)) {
        return { error: 'A valid employment type is required' };
    }

    if (
        body.status !== undefined
        && !['draft', 'published', 'closed'].includes(body.status)
    ) {
        return { error: 'Status must be draft, published, or closed' };
    }

    const cgpaText = typeof body.minimumCgpa === 'number'
        ? String(body.minimumCgpa)
        : typeof body.minimumCgpa === 'string'
            ? body.minimumCgpa.trim()
            : '';
    if (!/^(?:\d{1,2})(?:\.\d{1,2})?$/.test(cgpaText)) {
        return { error: 'Minimum CGPA must be between 0 and 10 with at most two decimal places' };
    }
    const minimumCgpa = Number(cgpaText);
    if (!Number.isFinite(minimumCgpa) || minimumCgpa < 0 || minimumCgpa > 10) {
        return { error: 'Minimum CGPA must be between 0 and 10' };
    }

    const applicationDeadline = parseDeadline(body.applicationDeadline);
    if (!applicationDeadline) {
        return { error: 'A valid application deadline is required' };
    }

    let salaryPackage = null;
    if (body.salaryPackage !== undefined && body.salaryPackage !== null) {
        if (typeof body.salaryPackage !== 'string' || body.salaryPackage.trim().length > 100) {
            return { error: 'Package must be 100 characters or fewer' };
        }
        salaryPackage = body.salaryPackage.trim() || null;
    }

    return {
        value: {
            companyId,
            jobRole,
            description,
            employmentType: body.employmentType,
            minimumCgpa,
            applicationDeadline,
            salaryPackage,
            status: body.status
        }
    };
}

function formatDriveRows(rows) {
    const drives = new Map();

    for (const row of rows) {
        const id = String(row.id);
        let drive = drives.get(id);
        if (!drive) {
            drive = {
                id,
                companyId: String(row.companyId),
                companyName: row.companyName,
                title: row.title,
                description: row.description,
                applicationDeadline: row.applicationDeadline,
                status: row.status,
                jobOpenings: []
            };
            drives.set(id, drive);
        }

        if (row.jobOpeningId !== null) {
            drive.jobOpenings.push({
                id: String(row.jobOpeningId),
                title: row.jobRole,
                description: row.jobDescription,
                employmentType: row.employmentType,
                salaryPackage: row.salaryPackage,
                minimumCgpa: row.minimumCgpa
            });
        }
    }

    return [...drives.values()];
}

async function getPlacementDrives(req, res) {
    try {
        const studentVisibilityFilter = req.auth.role === 'student'
            ? `WHERE d.status = 'published'
                AND (d.application_deadline IS NULL OR d.application_deadline > CURRENT_TIMESTAMP)`
            : '';
        const [rows] = await pool.execute(
            `SELECT
                d.id,
                d.company_id AS companyId,
                c.name AS companyName,
                d.title,
                d.description,
                DATE_FORMAT(d.application_deadline, '%Y-%m-%dT%H:%i') AS applicationDeadline,
                d.status,
                j.id AS jobOpeningId,
                j.title AS jobRole,
                j.description AS jobDescription,
                j.employment_type AS employmentType,
                j.salary_package AS salaryPackage,
                e.minimum_cgpa AS minimumCgpa
             FROM placement_drives d
             JOIN companies c ON c.id = d.company_id
             LEFT JOIN job_openings j ON j.drive_id = d.id
             LEFT JOIN eligibility_criteria e ON e.job_opening_id = j.id
             ${studentVisibilityFilter}
             ORDER BY d.created_at DESC, d.id DESC, j.id ASC`
        );

        return res.status(200).json({
            success: true,
            data: formatDriveRows(rows)
        });
    } catch (error) {
        console.error('Placement drive list failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch placement drives'
        });
    }
}

async function getPlacementDriveById(req, res) {
    const id = parseId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Placement drive id must be a positive integer'
        });
    }

    try {
        const [rows] = await pool.execute(
            `SELECT
                d.id,
                d.company_id AS companyId,
                c.name AS companyName,
                d.title,
                d.description,
                DATE_FORMAT(d.application_deadline, '%Y-%m-%dT%H:%i') AS applicationDeadline,
                d.status,
                j.id AS jobOpeningId,
                j.title AS jobRole,
                j.description AS jobDescription,
                j.employment_type AS employmentType,
                j.salary_package AS salaryPackage,
                e.minimum_cgpa AS minimumCgpa
             FROM placement_drives d
             JOIN companies c ON c.id = d.company_id
             LEFT JOIN job_openings j ON j.drive_id = d.id
             LEFT JOIN eligibility_criteria e ON e.job_opening_id = j.id
             WHERE d.id = ?
             ORDER BY j.id ASC`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Placement drive not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: formatDriveRows(rows)[0]
        });
    } catch (error) {
        console.error('Placement drive lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch placement drive'
        });
    }
}

async function createPlacementDrive(req, res) {
    const parsed = parsePayload(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const drive = parsed.value;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [companies] = await connection.execute(
            'SELECT id FROM companies WHERE id = ? FOR UPDATE',
            [drive.companyId]
        );
        if (companies.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        const [driveResult] = await connection.execute(
            `INSERT INTO placement_drives
                (company_id, title, description, application_deadline, status)
             VALUES (?, ?, ?, ?, ?)`,
            [
                drive.companyId,
                drive.jobRole,
                drive.description,
                drive.applicationDeadline,
                drive.status || 'draft'
            ]
        );
        const [jobResult] = await connection.execute(
            `INSERT INTO job_openings
                (drive_id, title, description, employment_type, salary_package)
             VALUES (?, ?, ?, ?, ?)`,
            [
                driveResult.insertId,
                drive.jobRole,
                drive.description,
                drive.employmentType,
                drive.salaryPackage
            ]
        );
        await connection.execute(
            'INSERT INTO eligibility_criteria (job_opening_id, minimum_cgpa) VALUES (?, ?)',
            [jobResult.insertId, drive.minimumCgpa]
        );
        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Placement drive created',
            data: {
                id: String(driveResult.insertId),
                companyId: drive.companyId,
                title: drive.jobRole,
                jobRole: drive.jobRole,
                description: drive.description,
                employmentType: drive.employmentType,
                minimumCgpa: drive.minimumCgpa,
                applicationDeadline: drive.applicationDeadline.replace(' ', 'T').slice(0, 16),
                salaryPackage: drive.salaryPackage,
                status: drive.status || 'draft'
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Placement drive creation rollback failed:', rollbackError.code || rollbackError.message);
            }
        }
        console.error('Placement drive creation failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to create placement drive'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function updatePlacementDrive(req, res) {
    const id = parseId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Placement drive id must be a positive integer'
        });
    }

    const parsed = parsePayload(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const drive = parsed.value;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [existing] = await connection.execute(
            'SELECT id, status FROM placement_drives WHERE id = ? FOR UPDATE',
            [id]
        );
        if (existing.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Placement drive not found'
            });
        }

        const [companies] = await connection.execute(
            'SELECT id FROM companies WHERE id = ? FOR UPDATE',
            [drive.companyId]
        );
        if (companies.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        const [jobs] = await connection.execute(
            'SELECT id FROM job_openings WHERE drive_id = ? ORDER BY id FOR UPDATE',
            [id]
        );
        if (jobs.length > 1) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: 'This drive has multiple job openings and cannot be edited as a single-role drive'
            });
        }

        await connection.execute(
            `UPDATE placement_drives
             SET company_id = ?, title = ?, description = ?, application_deadline = ?,
                 status = COALESCE(?, status)
             WHERE id = ?`,
            [
                drive.companyId,
                drive.jobRole,
                drive.description,
                drive.applicationDeadline,
                drive.status ?? null,
                id
            ]
        );

        let jobOpeningId;
        if (jobs.length === 1) {
            jobOpeningId = jobs[0].id;
            await connection.execute(
                `UPDATE job_openings
                 SET title = ?, description = ?, employment_type = ?, salary_package = ?
                 WHERE id = ?`,
                [
                    drive.jobRole,
                    drive.description,
                    drive.employmentType,
                    drive.salaryPackage,
                    jobOpeningId
                ]
            );
            const [criteria] = await connection.execute(
                'SELECT id FROM eligibility_criteria WHERE job_opening_id = ? FOR UPDATE',
                [jobOpeningId]
            );
            if (criteria.length > 0) {
                await connection.execute(
                    'UPDATE eligibility_criteria SET minimum_cgpa = ? WHERE job_opening_id = ?',
                    [drive.minimumCgpa, jobOpeningId]
                );
            } else {
                await connection.execute(
                    'INSERT INTO eligibility_criteria (job_opening_id, minimum_cgpa) VALUES (?, ?)',
                    [jobOpeningId, drive.minimumCgpa]
                );
            }
        } else {
            const [jobResult] = await connection.execute(
                `INSERT INTO job_openings
                    (drive_id, title, description, employment_type, salary_package)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    id,
                    drive.jobRole,
                    drive.description,
                    drive.employmentType,
                    drive.salaryPackage
                ]
            );
            jobOpeningId = jobResult.insertId;
            await connection.execute(
                'INSERT INTO eligibility_criteria (job_opening_id, minimum_cgpa) VALUES (?, ?)',
                [jobOpeningId, drive.minimumCgpa]
            );
        }

        await connection.commit();
        return res.status(200).json({
            success: true,
            message: 'Placement drive updated',
            data: {
                id,
                companyId: drive.companyId,
                title: drive.jobRole,
                jobRole: drive.jobRole,
                description: drive.description,
                employmentType: drive.employmentType,
                minimumCgpa: drive.minimumCgpa,
                applicationDeadline: drive.applicationDeadline.replace(' ', 'T').slice(0, 16),
                salaryPackage: drive.salaryPackage,
                status: drive.status || existing[0].status
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Placement drive update rollback failed:', rollbackError.code || rollbackError.message);
            }
        }
        console.error('Placement drive update failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to update placement drive'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function deletePlacementDrive(req, res) {
    const id = parseId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Placement drive id must be a positive integer'
        });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [drives] = await connection.execute(
            'SELECT id FROM placement_drives WHERE id = ? FOR UPDATE',
            [id]
        );
        if (drives.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Placement drive not found'
            });
        }

        const [jobOpenings] = await connection.execute(
            'SELECT id FROM job_openings WHERE drive_id = ? FOR UPDATE',
            [id]
        );
        const jobOpeningIds = jobOpenings.map((jobOpening) => jobOpening.id);
        if (jobOpeningIds.length > 0) {
            const openingPlaceholders = jobOpeningIds.map(() => '?').join(', ');
            const [applications] = await connection.execute(
                `SELECT id FROM applications
                 WHERE job_opening_id IN (${openingPlaceholders})
                 FOR UPDATE`,
                jobOpeningIds
            );
            const applicationIds = applications.map((application) => application.id);
            if (applicationIds.length > 0) {
                const applicationPlaceholders = applicationIds.map(() => '?').join(', ');
                await connection.execute(
                    `DELETE FROM interview_schedules
                     WHERE application_id IN (${applicationPlaceholders})`,
                    applicationIds
                );
                await connection.execute(
                    `DELETE FROM application_status_history
                     WHERE application_id IN (${applicationPlaceholders})`,
                    applicationIds
                );
                await connection.execute(
                    `DELETE FROM applications
                     WHERE id IN (${applicationPlaceholders})`,
                    applicationIds
                );
            }
        }

        await connection.execute('DELETE FROM placement_drives WHERE id = ?', [id]);
        await connection.commit();
        return res.status(200).json({
            success: true,
            message: 'Placement drive deleted'
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Placement drive deletion rollback failed:', rollbackError.code || rollbackError.message);
            }
        }
        if (
            error.code === 'ER_ROW_IS_REFERENCED_2'
            || error.code === 'ER_ROW_IS_REFERENCED'
        ) {
            return res.status(409).json({
                success: false,
                message: 'Placement drive cannot be deleted while related recruitment records exist'
            });
        }

        console.error('Placement drive deletion failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to delete placement drive'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

module.exports = {
    createPlacementDrive,
    deletePlacementDrive,
    getPlacementDriveById,
    getPlacementDrives,
    updatePlacementDrive
};
