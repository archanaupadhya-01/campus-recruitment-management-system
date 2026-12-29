const { pool } = require('../config/db');

const MAX_UNSIGNED_BIGINT = '18446744073709551615';
const APPLICATION_STATUSES = new Set([
    'submitted',
    'under_review',
    'shortlisted',
    'interview',
    'selected',
    'rejected',
    'withdrawn'
]);
const COMPANY_FIELDS = {
    name: {
        column: 'name',
        required: true,
        parse(value) {
            return parseRequiredText(value, 200, 'Company name');
        }
    },
    industry: {
        column: 'industry',
        parse(value) {
            return parseOptionalText(value, 100, 'Industry');
        }
    },
    website: {
        column: 'website',
        parse: parseWebsite
    },
    description: {
        column: 'description',
        parse: parseDescription
    },
    contactEmail: {
        column: 'contact_email',
        parse: parseEmail
    },
    contactPhone: {
        column: 'contact_phone',
        parse(value) {
            return parseOptionalText(value, 30, 'Contact phone');
        }
    }
};

const COMPANY_SELECT = `SELECT
    c.id,
    c.user_id AS userId,
    u.email,
    c.name,
    c.industry,
    c.website,
    c.description,
    c.contact_email AS contactEmail,
    c.contact_phone AS contactPhone,
    c.created_at AS createdAt,
    c.updated_at AS updatedAt
FROM companies c
JOIN users u ON u.id = c.user_id`;

function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseRequiredText(value, maximumLength, label) {
    if (typeof value !== 'string') {
        return { error: `${label} is required` };
    }

    const text = value.trim();
    if (!text) {
        return { error: `${label} is required` };
    }

    if (text.length > maximumLength) {
        return { error: `${label} must be ${maximumLength} characters or fewer` };
    }

    return { value: text };
}

function parseOptionalText(value, maximumLength, label) {
    if (value === undefined || value === null) {
        return { value: null };
    }

    if (typeof value !== 'string') {
        return { error: `${label} must be a string or null` };
    }

    const text = value.trim();
    if (text.length > maximumLength) {
        return { error: `${label} must be ${maximumLength} characters or fewer` };
    }

    return { value: text || null };
}

function parseEmail(value) {
    const parsed = parseOptionalText(value, 254, 'Contact email');
    if (parsed.error || parsed.value === null) {
        return parsed;
    }

    const email = parsed.value.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { error: 'Contact email must be a valid email address' };
    }

    return { value: email };
}

function parseDescription(value) {
    const parsed = parseOptionalText(value, 65535, 'Description');
    if (
        !parsed.error
        && parsed.value !== null
        && Buffer.byteLength(parsed.value, 'utf8') > 65535
    ) {
        return { error: 'Description must be 65535 UTF-8 bytes or fewer' };
    }

    return parsed;
}

function parseWebsite(value) {
    const parsed = parseOptionalText(value, 255, 'Website');
    if (parsed.error || parsed.value === null) {
        return parsed;
    }

    try {
        const url = new URL(parsed.value);
        if (
            !['http:', 'https:'].includes(url.protocol)
            || !url.hostname
            || url.username
            || url.password
        ) {
            throw new Error();
        }

        const website = url.toString();
        if (website.length > 255) {
            return { error: 'Website must be 255 characters or fewer' };
        }

        return { value: website };
    } catch {
        return { error: 'Website must be a valid HTTP or HTTPS URL' };
    }
}

function parseCompanyPayload(body) {
    if (!isObject(body)) {
        return { error: 'A JSON object is required' };
    }

    const updates = [];
    for (const field of Object.keys(body)) {
        if (!Object.hasOwn(COMPANY_FIELDS, field)) {
            return { error: `Unsupported company field: ${field}` };
        }
    }

    for (const [field, definition] of Object.entries(COMPANY_FIELDS)) {
        if (definition.required && !Object.hasOwn(body, field)) {
            return { error: `${field === 'name' ? 'Company name' : field} is required` };
        }

        const parsed = definition.parse(body[field]);
        if (parsed.error) {
            return { error: parsed.error };
        }

        updates.push({
            column: definition.column,
            field,
            value: parsed.value
        });
    }

    return { updates };
}

function parseCompanyId(value) {
    if (typeof value !== 'string' || !/^[1-9]\d{0,19}$/.test(value)) {
        return null;
    }

    if (
        value.length === MAX_UNSIGNED_BIGINT.length
        && value > MAX_UNSIGNED_BIGINT
    ) {
        return null;
    }

    return value;
}

function parseApplicationStatus(body) {
    if (!isObject(body)) {
        return { error: 'A JSON object is required' };
    }

    const fields = Object.keys(body);
    if (fields.length !== 1 || fields[0] !== 'status') {
        return { error: 'Only the application status may be updated' };
    }

    if (typeof body.status !== 'string' || !APPLICATION_STATUSES.has(body.status)) {
        return { error: 'A valid application status is required' };
    }

    return { value: body.status };
}

function addOwnershipFilter(req, params, column = 'c.user_id') {
    if (req.auth.role === 'admin') {
        return '';
    }

    params.push(req.auth.id);
    return ` AND ${column} = ?`;
}

function handleDatabaseError(error, res, operation) {
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            message: 'A company profile already exists for this account'
        });
    }

    if (
        operation === 'delete'
        && (
        error.code === 'ER_ROW_IS_REFERENCED_2'
        || error.code === 'ER_ROW_IS_REFERENCED'
        )
    ) {
        return res.status(409).json({
            success: false,
            message: 'Company cannot be deleted while placement drives exist'
        });
    }

    console.error(`Company ${operation} failed:`, error.code || error.message);
    return res.status(500).json({
        success: false,
        message: `Unable to ${operation} company`
    });
}

async function createCompany(req, res) {
    const parsed = parseCompanyPayload(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const fields = parsed.updates;
    const columns = fields.map((field) => field.column);
    const placeholders = fields.map(() => '?');
    const values = fields.map((field) => field.value);

    try {
        const [result] = await pool.execute(
            `INSERT INTO companies (user_id, ${columns.join(', ')})
             VALUES (?, ${placeholders.join(', ')})`,
            [req.auth.id, ...values]
        );

        return res.status(201).json({
            success: true,
            message: 'Company profile created',
            data: {
                id: String(result.insertId),
                userId: req.auth.id,
                email: req.auth.email,
                ...Object.fromEntries(fields.map(({ field, value }) => [field, value]))
            }
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'create');
    }
}

async function getCompanies(req, res) {
    try {
        const [companies] = await pool.execute(
            `${COMPANY_SELECT} ORDER BY c.name ASC, c.id ASC`
        );

        return res.status(200).json({
            success: true,
            data: companies
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'fetch');
    }
}

async function getCompanyById(req, res) {
    const id = parseCompanyId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Company id must be a positive integer'
        });
    }

    const params = [id];
    const ownershipFilter = addOwnershipFilter(req, params);

    try {
        const [rows] = await pool.execute(
            `${COMPANY_SELECT} WHERE c.id = ?${ownershipFilter}`,
            params
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'fetch');
    }
}

async function getMyCompany(req, res) {
    try {
        const [rows] = await pool.execute(
            `${COMPANY_SELECT} WHERE c.user_id = ?`,
            [req.auth.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company profile not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'fetch');
    }
}

async function getCompanyApplications(req, res) {
    try {
        const [applications] = await pool.execute(
            `SELECT
                a.id,
                sp.first_name AS firstName,
                sp.last_name AS lastName,
                u.email AS studentEmail,
                dept.name AS departmentName,
                sp.student_number AS studentNumber,
                sp.degree_program AS degreeProgram,
                sp.graduation_year AS graduationYear,
                sp.cgpa,
                j.title AS jobRole,
                a.status,
                DATE_FORMAT(a.applied_at, '%Y-%m-%dT%H:%i:%s') AS appliedAt
             FROM applications a
             JOIN student_profiles sp ON sp.user_id = a.student_user_id
             LEFT JOIN departments dept ON dept.id = sp.department_id
             JOIN users u ON u.id = sp.user_id
             JOIN job_openings j ON j.id = a.job_opening_id
             JOIN placement_drives d ON d.id = j.drive_id
             JOIN companies c ON c.id = d.company_id
             WHERE c.user_id = ?
             ORDER BY a.applied_at DESC, a.id DESC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: applications.map((application) => ({
                ...application,
                id: String(application.id),
                studentName: [application.firstName, application.lastName].filter(Boolean).join(' ')
            }))
        });
    } catch (error) {
        console.error('Company application lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch company applications'
        });
    }
}

async function getMyPlacementDrives(req, res) {
    try {
        const [drives] = await pool.execute(
            `SELECT
                d.id AS driveId,
                d.title AS driveTitle,
                d.status,
                d.approval_status AS approvalStatus,
                d.rejection_reason AS rejectionReason,
                d.created_at AS submittedAt,
                d.reviewed_at AS reviewedAt,
                DATE_FORMAT(d.application_deadline, '%Y-%m-%dT%H:%i') AS applicationDeadline,
                j.id AS jobOpeningId,
                COALESCE(j.title, d.title) AS jobRole,
                COALESCE(j.description, d.description) AS description,
                j.employment_type AS employmentType,
                j.location AS location,
                e.minimum_cgpa AS minimumCgpa,
                e.graduation_year_from AS graduationYearFrom,
                e.graduation_year_to AS graduationYearTo,
                j.salary_package AS salaryPackage
             FROM companies c
             JOIN placement_drives d ON d.company_id = c.id
             LEFT JOIN job_openings j ON j.drive_id = d.id
             LEFT JOIN eligibility_criteria e ON e.job_opening_id = j.id
             WHERE c.user_id = ?
             ORDER BY d.created_at DESC, d.id DESC, j.id ASC`,
            [req.auth.id]
        );

        return res.status(200).json({
            success: true,
            data: drives.map((drive) => ({
                ...drive,
                driveId: String(drive.driveId),
                jobOpeningId: drive.jobOpeningId === null
                    ? null
                    : String(drive.jobOpeningId)
            }))
        });
    } catch (error) {
        console.error('Company placement drive lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch company placement drives'
        });
    }
}

async function updateCompanyApplicationStatus(req, res) {
    const id = parseCompanyId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Application id must be a positive integer'
        });
    }

    const parsedStatus = parseApplicationStatus(req.body);
    if (parsedStatus.error) {
        return res.status(400).json({
            success: false,
            message: parsedStatus.error
        });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [applications] = await connection.execute(
            `SELECT a.id, a.status
             FROM applications a
             JOIN job_openings j ON j.id = a.job_opening_id
             JOIN placement_drives d ON d.id = j.drive_id
             JOIN companies c ON c.id = d.company_id
             WHERE a.id = ? AND c.user_id = ?
             FOR UPDATE`,
            [id, req.auth.id]
        );

        if (applications.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }

        if (applications[0].status === parsedStatus.value) {
            await connection.commit();
            return res.status(200).json({
                success: true,
                message: 'Application status is unchanged',
                data: { id, status: parsedStatus.value }
            });
        }

        await connection.execute(
            'UPDATE applications SET status = ? WHERE id = ?',
            [parsedStatus.value, id]
        );
        await connection.execute(
            `INSERT INTO application_status_history
                (application_id, status, changed_by_user_id, note)
             VALUES (?, ?, ?, ?)`,
            [id, parsedStatus.value, req.auth.id, 'Status updated by company']
        );
        await connection.commit();

        return res.status(200).json({
            success: true,
            message: 'Application status updated',
            data: { id, status: parsedStatus.value }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Company application rollback failed:', rollbackError.code || rollbackError.message);
            }
        }

        console.error('Company application status update failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to update application status'
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function updateCompany(req, res) {
    const id = parseCompanyId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Company id must be a positive integer'
        });
    }

    const parsed = parseCompanyPayload(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const assignments = parsed.updates
        .map(({ column }) => `${column} = ?`)
        .join(', ');
    const params = parsed.updates.map(({ value }) => value);
    params.push(id);
    const ownershipFilter = addOwnershipFilter(req, params, 'user_id');

    try {
        await pool.execute(
            `UPDATE companies SET ${assignments} WHERE id = ?${ownershipFilter}`,
            params
        );

        const lookupParams = [id];
        const lookupOwnershipFilter = addOwnershipFilter(req, lookupParams);
        const [rows] = await pool.execute(
            `${COMPANY_SELECT} WHERE c.id = ?${lookupOwnershipFilter}`,
            lookupParams
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Company profile updated',
            data: rows[0]
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'update');
    }
}

async function deleteCompany(req, res) {
    const id = parseCompanyId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Company id must be a positive integer'
        });
    }

    const companyParams = [id];
    const companyOwnershipFilter = addOwnershipFilter(req, companyParams);

    try {
        const [companies] = await pool.execute(
            `SELECT c.id FROM companies c WHERE c.id = ?${companyOwnershipFilter}`,
            companyParams
        );

        if (companies.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        const [drives] = await pool.execute(
            'SELECT id FROM placement_drives WHERE company_id = ? LIMIT 1',
            [id]
        );

        if (drives.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Company cannot be deleted while placement drives exist'
            });
        }

        const deleteParams = [id];
        const deleteOwnershipFilter = addOwnershipFilter(req, deleteParams, 'user_id');
        await pool.execute(
            `DELETE FROM companies WHERE id = ?${deleteOwnershipFilter}`,
            deleteParams
        );

        return res.status(200).json({
            success: true,
            message: 'Company profile deleted'
        });
    } catch (error) {
        return handleDatabaseError(error, res, 'delete');
    }
}

module.exports = {
    createCompany,
    deleteCompany,
    getCompanyApplications,
    getCompanies,
    getCompanyById,
    getMyCompany,
    getMyPlacementDrives,
    updateCompanyApplicationStatus,
    updateCompany
};
