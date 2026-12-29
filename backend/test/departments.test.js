const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const departmentController = require('../controllers/departmentController');

async function invoke(handler, { params = {}, query = {}, body = {} } = {}) {
    let statusCode;
    let payload;

    const response = {
        status(code) {
            statusCode = code;
            return this;
        },
        json(data) {
            payload = data;
            return this;
        }
    };

    await handler({ params, query, body }, response);
    return { statusCode, payload };
}

async function withMockedExecute(execute, callback) {
    const originalExecute = pool.execute;
    pool.execute = execute;

    try {
        await callback();
    } finally {
        pool.execute = originalExecute;
    }
}

test('lists departments using a trimmed parameterized search', async () => {
    const departments = [{ id: 1, name: 'Computer Science' }];
    let query;
    let params;

    await withMockedExecute(async (sql, values) => {
        query = sql;
        params = values;
        return [departments];
    }, async () => {
        const response = await invoke(departmentController.getDepartments, {
            query: { search: '  Computer  ' }
        });

        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.payload.data, departments);
        assert.match(query, /WHERE name LIKE \?/);
        assert.deepEqual(params, ['%Computer%']);
    });
});

test('rejects a blank department name before querying the database', async () => {
    let executeCalled = false;

    await withMockedExecute(async () => {
        executeCalled = true;
        return [{ insertId: 1 }];
    }, async () => {
        const response = await invoke(departmentController.createDepartment, {
            body: { name: '   ' }
        });

        assert.equal(response.statusCode, 400);
        assert.equal(response.payload.message, 'Department name is required');
        assert.equal(executeCalled, false);
    });
});

test('creates departments with trimmed names and parameterized SQL', async () => {
    let query;
    let params;

    await withMockedExecute(async (sql, values) => {
        query = sql;
        params = values;
        return [{ insertId: 7 }];
    }, async () => {
        const response = await invoke(departmentController.createDepartment, {
            body: { name: '  Computer Science  ' }
        });

        assert.equal(response.statusCode, 201);
        assert.deepEqual(response.payload.data, {
            id: 7,
            name: 'Computer Science'
        });
        assert.equal(query, 'INSERT INTO departments (name) VALUES (?)');
        assert.deepEqual(params, ['Computer Science']);
    });
});

test('reports duplicate department names as a conflict', async () => {
    await withMockedExecute(async () => {
        const error = new Error('Duplicate department');
        error.code = 'ER_DUP_ENTRY';
        throw error;
    }, async () => {
        const response = await invoke(departmentController.createDepartment, {
            body: { name: 'Computer Science' }
        });

        assert.equal(response.statusCode, 409);
        assert.equal(response.payload.message, 'Department name already exists');
    });
});

test('does not expose database error details in department API responses', async () => {
    const originalConsoleError = console.error;
    console.error = () => {};
    try {
        await withMockedExecute(async () => {
            throw new Error('private connection string and password');
        }, async () => {
            const response = await invoke(departmentController.getDepartments);
            assert.equal(response.statusCode, 500);
            assert.equal(response.payload.message, 'Unable to fetch departments');
            assert.equal(Object.hasOwn(response.payload, 'error'), false);
            assert.doesNotMatch(JSON.stringify(response.payload), /password|connection string/);
        });
    } finally {
        console.error = originalConsoleError;
    }
});
