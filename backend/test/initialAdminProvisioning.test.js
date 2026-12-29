const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const test = require('node:test');

const { pool } = require('../config/db');
const {
    InitialAdminProvisioningError,
    provisionFirstAdmin
} = require('../services/initialAdminProvisioning');

const validCredentials = {
    email: '  Initial.Admin@example.com ',
    password: 'VeryStrongPassword123'
};

async function withMockedConnection(connection, callback) {
    const originalGetConnection = pool.getConnection;
    pool.getConnection = async () => connection;

    try {
        await callback();
    } finally {
        pool.getConnection = originalGetConnection;
    }
}

function createConnection({ admins = [], lockAcquired = 1, insertError } = {}) {
    const calls = [];
    let storedPasswordHash;
    const connection = {
        async execute(sql, params) {
            calls.push({ sql, params });
            if (sql.startsWith('SELECT GET_LOCK')) {
                return [[{ acquired: lockAcquired }], []];
            }
            if (sql.startsWith('SELECT id FROM users')) {
                return [admins, []];
            }
            if (sql.startsWith('INSERT INTO users')) {
                if (insertError) {
                    throw insertError;
                }
                storedPasswordHash = params[1];
                return [{ insertId: 7 }, []];
            }
            if (sql.startsWith('SELECT RELEASE_LOCK')) {
                return [[{ released: 1 }], []];
            }
            assert.fail(`Unexpected SQL query: ${sql}`);
        },
        async beginTransaction() {
            calls.push({ sql: 'BEGIN' });
        },
        async commit() {
            calls.push({ sql: 'COMMIT' });
        },
        async rollback() {
            calls.push({ sql: 'ROLLBACK' });
        },
        release() {
            calls.push({ sql: 'RELEASE_CONNECTION' });
        },
        destroy() {
            calls.push({ sql: 'DESTROY_CONNECTION' });
        }
    };

    return {
        connection,
        calls,
        get storedPasswordHash() {
            return storedPasswordHash;
        }
    };
}

test('creates the first admin with a bcrypt hash while holding the setup lock', async () => {
    const mock = createConnection();

    await withMockedConnection(mock.connection, async () => {
        const admin = await provisionFirstAdmin(validCredentials);

        assert.deepEqual(admin, {
            id: '7',
            email: 'initial.admin@example.com',
            role: 'admin'
        });
        assert.notEqual(mock.storedPasswordHash, validCredentials.password);
        assert.match(mock.storedPasswordHash, /^\$2[aby]\$12\$/);
        assert.equal(await bcrypt.compare(validCredentials.password, mock.storedPasswordHash), true);
        assert.deepEqual(mock.calls.map((call) => call.sql), [
            'SELECT GET_LOCK(?, 10) AS acquired',
            'BEGIN',
            'SELECT id FROM users WHERE role = ? LIMIT 1 FOR UPDATE',
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            'COMMIT',
            'SELECT RELEASE_LOCK(?) AS released',
            'RELEASE_CONNECTION'
        ]);
        assert.deepEqual(mock.calls[0].params, ['campus_recruitment_initial_admin']);
        assert.deepEqual(mock.calls[2].params, ['admin']);
        assert.deepEqual(mock.calls[3].params, [
            'initial.admin@example.com',
            mock.storedPasswordHash,
            'admin'
        ]);
    });
});

test('rejects duplicate setup after an admin already exists', async () => {
    const mock = createConnection({ admins: [{ id: 1 }] });

    await withMockedConnection(mock.connection, async () => {
        await assert.rejects(
            provisionFirstAdmin(validCredentials),
            (error) => error instanceof InitialAdminProvisioningError
                && error.code === 'ADMIN_EXISTS'
        );
    });

    assert.ok(mock.calls.some((call) => call.sql === 'ROLLBACK'));
    assert.equal(
        mock.calls.some((call) => call.sql.startsWith('INSERT INTO users')),
        false
    );
    assert.ok(mock.calls.some((call) => call.sql.startsWith('SELECT RELEASE_LOCK')));
});

test('rejects invalid credentials and role overrides before database access', async () => {
    let connectionRequested = false;
    const originalGetConnection = pool.getConnection;
    pool.getConnection = async () => {
        connectionRequested = true;
        throw new Error('Database should not be called');
    };

    try {
        const invalidInputs = [
            { email: 'invalid', password: validCredentials.password },
            { email: 'admin@example.com', password: 'short' },
            { email: 'admin@example.com', password: validCredentials.password, role: 'admin' },
            { email: 'admin@example.com', password: validCredentials.password, extra: true }
        ];

        for (const input of invalidInputs) {
            await assert.rejects(
                provisionFirstAdmin(input),
                (error) => error instanceof InitialAdminProvisioningError
                    && error.code === 'INVALID_INPUT'
            );
        }
    } finally {
        pool.getConnection = originalGetConnection;
    }

    assert.equal(connectionRequested, false);
});

test('does not continue when another setup process holds the database lock', async () => {
    const mock = createConnection({ lockAcquired: 0 });

    await withMockedConnection(mock.connection, async () => {
        await assert.rejects(
            provisionFirstAdmin(validCredentials),
            (error) => error instanceof InitialAdminProvisioningError
                && error.code === 'SETUP_IN_PROGRESS'
        );
    });

    assert.deepEqual(mock.calls.map((call) => call.sql), [
        'SELECT GET_LOCK(?, 10) AS acquired',
        'RELEASE_CONNECTION'
    ]);
});

test('reports an existing email without creating a second account', async () => {
    const duplicateError = new Error('Duplicate email');
    duplicateError.code = 'ER_DUP_ENTRY';
    const mock = createConnection({ insertError: duplicateError });

    await withMockedConnection(mock.connection, async () => {
        await assert.rejects(
            provisionFirstAdmin(validCredentials),
            (error) => error instanceof InitialAdminProvisioningError
                && error.code === 'EMAIL_EXISTS'
        );
    });

    assert.ok(mock.calls.some((call) => call.sql === 'ROLLBACK'));
    assert.ok(mock.calls.some((call) => call.sql.startsWith('SELECT RELEASE_LOCK')));
});
