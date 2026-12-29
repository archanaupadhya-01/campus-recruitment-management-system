const bcrypt = require('bcryptjs');

const { pool } = require('../config/db');

const BCRYPT_COST = 12;
const SETUP_LOCK_NAME = 'campus_recruitment_initial_admin';

class InitialAdminProvisioningError extends Error {
    constructor(message, code) {
        super(message);
        this.name = 'InitialAdminProvisioningError';
        this.code = code;
    }
}

function parseSetupCredentials(input) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new InitialAdminProvisioningError('A JSON object is required', 'INVALID_INPUT');
    }

    if (Object.hasOwn(input, 'role')) {
        throw new InitialAdminProvisioningError(
            'Account role is assigned by the setup tool',
            'INVALID_INPUT'
        );
    }

    if (Object.keys(input).some((field) => field !== 'email' && field !== 'password')) {
        throw new InitialAdminProvisioningError(
            'Only email and password are allowed',
            'INVALID_INPUT'
        );
    }

    const email = typeof input.email === 'string'
        ? input.email.trim().toLowerCase()
        : '';
    if (
        email.length > 254
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw new InitialAdminProvisioningError(
            'A valid email address is required',
            'INVALID_INPUT'
        );
    }

    if (
        typeof input.password !== 'string'
        || input.password.length < 12
        || Buffer.byteLength(input.password, 'utf8') > 72
    ) {
        throw new InitialAdminProvisioningError(
            'Password must be at least 12 characters and no more than 72 UTF-8 bytes',
            'INVALID_INPUT'
        );
    }

    return { email, password: input.password };
}

async function provisionFirstAdmin(input) {
    const { email, password } = parseSetupCredentials(input);
    let connection;
    let lockAcquired = false;
    let transactionStarted = false;

    try {
        connection = await pool.getConnection();
        const [lockRows] = await connection.execute(
            'SELECT GET_LOCK(?, 10) AS acquired',
            [SETUP_LOCK_NAME]
        );
        if (Number(lockRows[0]?.acquired) !== 1) {
            throw new InitialAdminProvisioningError(
                'Initial admin setup is already in progress',
                'SETUP_IN_PROGRESS'
            );
        }
        lockAcquired = true;

        await connection.beginTransaction();
        transactionStarted = true;
        const [adminRows] = await connection.execute(
            'SELECT id FROM users WHERE role = ? LIMIT 1 FOR UPDATE',
            ['admin']
        );
        if (adminRows.length > 0) {
            throw new InitialAdminProvisioningError(
                'An admin account already exists; initial setup is closed',
                'ADMIN_EXISTS'
            );
        }

        const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
        const [result] = await connection.execute(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            [email, passwordHash, 'admin']
        );
        await connection.commit();
        transactionStarted = false;

        return {
            id: String(result.insertId),
            email,
            role: 'admin'
        };
    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    'Initial admin setup rollback failed:',
                    rollbackError.code || rollbackError.message
                );
            }
        }

        if (error instanceof InitialAdminProvisioningError) {
            throw error;
        }
        if (error.code === 'ER_DUP_ENTRY') {
            throw new InitialAdminProvisioningError(
                'An account with this email already exists',
                'EMAIL_EXISTS'
            );
        }

        console.error('Initial admin setup failed:', error.code || error.message);
        throw new InitialAdminProvisioningError(
            'Unable to provision the initial admin account',
            'PROVISIONING_FAILED'
        );
    } finally {
        if (connection) {
            if (lockAcquired) {
                try {
                    const [releaseRows] = await connection.execute(
                        'SELECT RELEASE_LOCK(?) AS released',
                        [SETUP_LOCK_NAME]
                    );
                    if (Number(releaseRows[0]?.released) !== 1) {
                        throw new Error('Setup lock was not released');
                    }
                } catch (error) {
                    console.error(
                        'Initial admin setup lock release failed:',
                        error.code || error.message
                    );
                    connection.destroy();
                    throw new InitialAdminProvisioningError(
                        'Unable to release the setup lock; verify the admin account before retrying',
                        'LOCK_RELEASE_FAILED'
                    );
                }
            }
            connection.release();
        }
    }
}

module.exports = {
    InitialAdminProvisioningError,
    provisionFirstAdmin
};
