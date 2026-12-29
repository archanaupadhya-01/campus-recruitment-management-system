const { pool } = require('../config/db');

function validateName(name) {
    if (typeof name !== 'string' || name.trim() === '') {
        return 'Department name is required';
    }

    if (name.trim().length > 100) {
        return 'Department name must be 100 characters or fewer';
    }

    return null;
}

function parsePositiveId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

async function getDepartments(req, res) {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search.trim()
            : '';

        let query = 'SELECT id, name FROM departments';
        const params = [];

        if (search) {
            query += ' WHERE name LIKE ?';
            params.push(`%${search}%`);
        }

        query += ' ORDER BY name ASC';

        const [departments] = await pool.execute(query, params);
        return res.status(200).json({
            success: true,
            data: departments
        });
    } catch (error) {
        console.error('Department list failed:', error.code || 'unknown database error');
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch departments'
        });
    }
}

async function getDepartmentById(req, res) {
    const id = parsePositiveId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Department id must be a positive integer'
        });
    }

    try {
        const [rows] = await pool.execute(
            'SELECT id, name FROM departments WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('Department lookup failed:', error.code || 'unknown database error');
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch department'
        });
    }
}

async function createDepartment(req, res) {
    const validationError = validateName(req.body?.name);
    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    const name = req.body.name.trim();

    try {
        const [result] = await pool.execute(
            'INSERT INTO departments (name) VALUES (?)',
            [name]
        );

        return res.status(201).json({
            success: true,
            message: 'Department created',
            data: {
                id: result.insertId,
                name
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Department name already exists'
            });
        }

        console.error('Department creation failed:', error.code || 'unknown database error');
        return res.status(500).json({
            success: false,
            message: 'Unable to create department'
        });
    }
}

async function updateDepartment(req, res) {
    const id = parsePositiveId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Department id must be a positive integer'
        });
    }

    const validationError = validateName(req.body?.name);
    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    const name = req.body.name.trim();

    try {
        const [result] = await pool.execute(
            'UPDATE departments SET name = ? WHERE id = ?',
            [name, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Department updated',
            data: {
                id,
                name
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Department name already exists'
            });
        }

        console.error('Department update failed:', error.code || 'unknown database error');
        return res.status(500).json({
            success: false,
            message: 'Unable to update department'
        });
    }
}

async function deleteDepartment(req, res) {
    const id = parsePositiveId(req.params.id);
    if (!id) {
        return res.status(400).json({
            success: false,
            message: 'Department id must be a positive integer'
        });
    }

    try {
        const [result] = await pool.execute(
            'DELETE FROM departments WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Department deleted'
        });
    } catch (error) {
        if (
            error.code === 'ER_ROW_IS_REFERENCED_2'
            || error.code === 'ER_ROW_IS_REFERENCED'
        ) {
            return res.status(409).json({
                success: false,
                message: 'Department cannot be deleted because related records exist'
            });
        }

        console.error('Department deletion failed:', error.code || 'unknown database error');
        return res.status(500).json({
            success: false,
            message: 'Unable to delete department'
        });
    }
}

module.exports = {
    getDepartments,
    getDepartmentById,
    createDepartment,
    updateDepartment,
    deleteDepartment
};
