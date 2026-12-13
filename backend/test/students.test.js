const assert = require('node:assert/strict');
const test = require('node:test');

const { pool } = require('../config/db');
const studentController = require('../controllers/studentController');

function createResponse() {
    return {
        statusCode: undefined,
        payload: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.payload = data;
            return this;
        }
    };
}

async function invoke(handler, { auth, body = {} } = {}) {
    const req = { auth, body };
    const res = createResponse();
    await handler(req, res);
    return { req, res };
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

const studentAuth = {
    id: '84',
    email: 'student@example.com',
    role: 'student'
};

test('reads only the authenticated student profile', async () => {
    const profile = {
        studentNumber: 'S-100',
        firstName: 'Ada',
        lastName: 'Lovelace',
        phone: null,
        departmentId: 2,
        degreeProgram: 'Computer Science',
        graduationYear: 2027,
        cgpa: '9.25'
    };
    let query;
    let params;

    await withMockedExecute(async (sql, values) => {
        query = sql;
        params = values;
        return [[profile], []];
    }, async () => {
        const { res } = await invoke(studentController.getMyStudentProfile, {
            auth: studentAuth
        });

        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.payload.data, {
            user: {
                id: '84',
                email: 'student@example.com',
                role: 'student'
            },
            profile
        });
        assert.match(query, /FROM student_profiles\s+WHERE user_id = \?/);
        assert.deepEqual(params, ['84']);
    });
});

test('returns not found when the authenticated user has no student profile', async () => {
    await withMockedExecute(async () => [[], []], async () => {
        const { res } = await invoke(studentController.getMyStudentProfile, {
            auth: studentAuth
        });

        assert.equal(res.statusCode, 404);
        assert.equal(res.payload.message, 'Student profile not found');
    });
});

test('updates only allowed fields with parameterized values and returns the saved profile', async () => {
    const profile = {
        studentNumber: null,
        firstName: 'Grace',
        lastName: 'Hopper',
        phone: null,
        departmentId: 3,
        degreeProgram: null,
        graduationYear: null,
        cgpa: '10.00'
    };
    let updateQuery;
    let updateParams;

    await withMockedExecute(async (sql, values) => {
        if (sql.startsWith('UPDATE student_profiles')) {
            updateQuery = sql;
            updateParams = values;
            return [{ affectedRows: 1 }];
        }

        return [[profile], []];
    }, async () => {
        const { res } = await invoke(studentController.updateMyStudentProfile, {
            auth: studentAuth,
            body: {
                firstName: ' Grace ',
                departmentId: '3',
                cgpa: '10.00'
            }
        });

        assert.equal(res.statusCode, 200);
        assert.match(
            updateQuery,
            /^UPDATE student_profiles SET first_name = \?, department_id = \?, cgpa = \? WHERE user_id = \?$/
        );
        assert.deepEqual(updateParams, ['Grace', 3, 10, '84']);
        assert.deepEqual(res.payload.data.profile, profile);
    });
});

test('rejects invalid CGPA, unsupported fields, and empty patches before database access', async () => {
    let executeCalled = false;
    const invalidPatches = [
        { cgpa: 10.01 },
        { cgpa: -0.01 },
        { cgpa: '8.999' },
        { role: 'admin' },
        { userId: '1' },
        JSON.parse('{"__proto__": {"role": "admin"}}'),
        { constructor: 'unexpected' },
        {}
    ];

    await withMockedExecute(async () => {
        executeCalled = true;
        return [{ affectedRows: 1 }];
    }, async () => {
        for (const body of invalidPatches) {
            const { res } = await invoke(studentController.updateMyStudentProfile, {
                auth: studentAuth,
                body
            });

            assert.equal(res.statusCode, 400, JSON.stringify(body));
        }
    });

    assert.equal(executeCalled, false);
});

test('accepts clearing optional profile values with null', async () => {
    const profile = {
        studentNumber: null,
        firstName: 'Ada',
        lastName: 'Lovelace',
        phone: null,
        departmentId: null,
        degreeProgram: null,
        graduationYear: null,
        cgpa: null
    };
    let updateParams;

    await withMockedExecute(async (sql, values) => {
        if (sql.startsWith('UPDATE student_profiles')) {
            updateParams = values;
            return [{ affectedRows: 1 }];
        }

        return [[profile], []];
    }, async () => {
        const { res } = await invoke(studentController.updateMyStudentProfile, {
            auth: studentAuth,
            body: {
                phone: null,
                departmentId: null,
                cgpa: null
            }
        });

        assert.equal(res.statusCode, 200);
        assert.deepEqual(updateParams, [null, null, null, '84']);
        assert.deepEqual(res.payload.data.profile, profile);
    });
});

test('maps duplicate student numbers and unknown departments to client errors', async () => {
    const duplicateError = new Error('Duplicate student number');
    duplicateError.code = 'ER_DUP_ENTRY';
    await withMockedExecute(async () => {
        throw duplicateError;
    }, async () => {
        const { res } = await invoke(studentController.updateMyStudentProfile, {
            auth: studentAuth,
            body: { studentNumber: 'S-100' }
        });

        assert.equal(res.statusCode, 409);
    });

    const departmentError = new Error('Department does not exist');
    departmentError.code = 'ER_NO_REFERENCED_ROW_2';
    await withMockedExecute(async () => {
        throw departmentError;
    }, async () => {
        const { res } = await invoke(studentController.updateMyStudentProfile, {
            auth: studentAuth,
            body: { departmentId: 3 }
        });

        assert.equal(res.statusCode, 400);
        assert.equal(res.payload.message, 'Department does not exist');
    });
});
