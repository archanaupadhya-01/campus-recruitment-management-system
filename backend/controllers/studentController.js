const { pool } = require('../config/db');

const PROFILE_FIELDS = {
    firstName: {
        column: 'first_name',
        parse(value) {
            if (typeof value !== 'string') {
                return { error: 'First name must be a string' };
            }

            const firstName = value.trim();
            if (!firstName || firstName.length > 100) {
                return { error: 'First name is required and must be 100 characters or fewer' };
            }

            return { value: firstName };
        }
    },
    lastName: {
        column: 'last_name',
        parse(value) {
            if (typeof value !== 'string') {
                return { error: 'Last name must be a string' };
            }

            const lastName = value.trim();
            if (!lastName || lastName.length > 100) {
                return { error: 'Last name is required and must be 100 characters or fewer' };
            }

            return { value: lastName };
        }
    },
    studentNumber: {
        column: 'student_number',
        parse(value) {
            return parseOptionalText(value, 50, 'Student number');
        }
    },
    phone: {
        column: 'phone',
        parse(value) {
            return parseOptionalText(value, 30, 'Phone');
        }
    },
    departmentId: {
        column: 'department_id',
        parse(value) {
            if (value === null) {
                return { value: null };
            }

            const text = typeof value === 'string' ? value.trim() : String(value);
            if (!/^[1-9]\d*$/.test(text)) {
                return { error: 'Department id must be a positive integer or null' };
            }

            const departmentId = Number(text);
            if (!Number.isSafeInteger(departmentId) || departmentId > 65535) {
                return { error: 'Department id must be between 1 and 65535' };
            }

            return { value: departmentId };
        }
    },
    degreeProgram: {
        column: 'degree_program',
        parse(value) {
            return parseOptionalText(value, 150, 'Degree program');
        }
    },
    graduationYear: {
        column: 'graduation_year',
        parse(value) {
            if (value === null) {
                return { value: null };
            }

            const text = typeof value === 'string' ? value.trim() : String(value);
            if (!/^\d+$/.test(text)) {
                return { error: 'Graduation year must be an integer or null' };
            }

            const graduationYear = Number(text);
            if (
                !Number.isSafeInteger(graduationYear)
                || graduationYear < 1900
                || graduationYear > 65535
            ) {
                return { error: 'Graduation year must be between 1900 and 65535' };
            }

            return { value: graduationYear };
        }
    },
    cgpa: {
        column: 'cgpa',
        parse(value) {
            if (value === null) {
                return { value: null };
            }

            if (typeof value !== 'number' && typeof value !== 'string') {
                return { error: 'CGPA must be a number between 0 and 10, or null' };
            }

            const text = typeof value === 'string' ? value.trim() : String(value);
            if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(text)) {
                return { error: 'CGPA must have no more than two decimal places' };
            }

            const cgpa = Number(text);
            if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
                return { error: 'CGPA must be between 0 and 10' };
            }

            return { value: cgpa };
        }
    }
};

function parseOptionalText(value, maximumLength, label) {
    if (value === null) {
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

function parseProfilePatch(body) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'A JSON object is required' };
    }

    const fields = Object.keys(body);
    if (fields.length === 0) {
        return { error: 'At least one profile field is required' };
    }

    const updates = [];
    for (const field of fields) {
        if (!Object.hasOwn(PROFILE_FIELDS, field)) {
            return { error: `Unsupported profile field: ${field}` };
        }

        const definition = PROFILE_FIELDS[field];

        const parsed = definition.parse(body[field]);
        if (parsed.error) {
            return { error: parsed.error };
        }

        updates.push({
            column: definition.column,
            value: parsed.value
        });
    }

    return { updates };
}

async function findProfile(userId) {
    const [rows] = await pool.execute(
        `SELECT
            student_number AS studentNumber,
            first_name AS firstName,
            last_name AS lastName,
            phone,
            department_id AS departmentId,
            degree_program AS degreeProgram,
            graduation_year AS graduationYear,
            cgpa
         FROM student_profiles
         WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
}

function formatProfileResponse(req, profile) {
    return {
        success: true,
        data: {
            user: {
                id: req.auth.id,
                email: req.auth.email,
                role: req.auth.role
            },
            profile
        }
    };
}

async function getMyStudentProfile(req, res) {
    try {
        const profile = await findProfile(req.auth.id);
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'Student profile not found'
            });
        }

        return res.status(200).json(formatProfileResponse(req, profile));
    } catch (error) {
        console.error('Student profile lookup failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch student profile'
        });
    }
}

function handleProfileWriteError(error, res) {
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            message: 'Student number already belongs to another student'
        });
    }

    if (
        error.code === 'ER_NO_REFERENCED_ROW_2'
        || error.code === 'ER_NO_REFERENCED_ROW'
    ) {
        return res.status(400).json({
            success: false,
            message: 'Department does not exist'
        });
    }

    console.error('Student profile update failed:', error.code || error.message);
    return res.status(500).json({
        success: false,
        message: 'Unable to update student profile'
    });
}

async function updateMyStudentProfile(req, res) {
    const parsed = parseProfilePatch(req.body);
    if (parsed.error) {
        return res.status(400).json({
            success: false,
            message: parsed.error
        });
    }

    const assignments = parsed.updates
        .map((update) => `${update.column} = ?`)
        .join(', ');
    const values = parsed.updates.map((update) => update.value);

    try {
        await pool.execute(
            `UPDATE student_profiles SET ${assignments} WHERE user_id = ?`,
            [...values, req.auth.id]
        );

        const profile = await findProfile(req.auth.id);
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'Student profile not found'
            });
        }

        return res.status(200).json(formatProfileResponse(req, profile));
    } catch (error) {
        return handleProfileWriteError(error, res);
    }
}

module.exports = {
    getMyStudentProfile,
    updateMyStudentProfile
};
