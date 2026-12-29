'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { pool } = require('../config/db');
const driveApprovalController = require('../controllers/driveApprovalController');

function createRes() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
}

test('submitCompanyPlacementDrive rejects invalid payload before querying MySQL', async () => {
    const res = createRes();
    await driveApprovalController.submitCompanyPlacementDrive(
        { auth: { id: 10 }, body: { jobRole: '', employmentType: 'full_time', minimumCgpa: 7.5, applicationDeadline: '2027-01-20T10:00' } },
        res
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
});

test('submitCompanyPlacementDrive saves new drive as draft and pending_approval', async () => {
    const originalGetConnection = pool.getConnection;
    const queries = [];
    pool.getConnection = async () => ({
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
        async execute(sql, params) {
            queries.push({ sql, params });
            if (sql.includes('FROM companies')) return [[{ id: 3, name: 'Apex Labs' }]];
            if (sql.includes('INSERT INTO placement_drives')) return [{ insertId: 42 }];
            if (sql.includes('INSERT INTO job_openings')) return [{ insertId: 99 }];
            return [{ insertId: 1 }];
        }
    });

    try {
        const res = createRes();
        await driveApprovalController.submitCompanyPlacementDrive(
            {
                auth: { id: 10 },
                body: {
                    companyId: 999, // Must be ignored
                    jobRole: 'Backend Engineer',
                    employmentType: 'full_time',
                    minimumCgpa: 7.5,
                    salaryPackage: '10 LPA',
                    applicationDeadline: '2027-03-15T12:00'
                }
            },
            res
        );
        assert.equal(res.statusCode, 201);
        assert.equal(res.body.data.status, 'draft');
        assert.equal(res.body.data.approvalStatus, 'pending_approval');
        assert.equal(res.body.data.companyId, '3');
        assert.ok(queries.some((q) => q.sql.includes("'pending_approval'")));
    } finally {
        pool.getConnection = originalGetConnection;
    }
});

test('rejectDriveSubmission rejects missing reason before querying MySQL', async () => {
    const res = createRes();
    await driveApprovalController.rejectDriveSubmission(
        { auth: { id: 1 }, params: { id: '42' }, body: { reason: '   ' } },
        res
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
});

test('approveDriveSubmission refuses already reviewed drive with 409', async () => {
    const originalExecute = pool.execute;
    pool.execute = async () => [[{ id: 42, approval_status: 'approved' }]];
    try {
        const res = createRes();
        await driveApprovalController.approveDriveSubmission(
            { auth: { id: 1 }, params: { id: '42' } },
            res
        );
        assert.equal(res.statusCode, 409);
        assert.equal(res.body.success, false);
    } finally {
        pool.execute = originalExecute;
    }
});

test('approveDriveSubmission publishes a pending drive', async () => {
    const originalExecute = pool.execute;
    let call = 0;
    pool.execute = async () => {
        call++;
        if (call === 1) return [[{ id: 42, approval_status: 'pending_approval' }]];
        return [{ affectedRows: 1 }];
    };
    try {
        const res = createRes();
        await driveApprovalController.approveDriveSubmission(
            { auth: { id: 1 }, params: { id: '42' } },
            res
        );
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.data.status, 'published');
        assert.equal(res.body.data.approvalStatus, 'approved');
    } finally {
        pool.execute = originalExecute;
    }
});

test('rejectDriveSubmission marks pending drive rejected with reason', async () => {
    const originalExecute = pool.execute;
    let call = 0;
    pool.execute = async () => {
        call++;
        if (call === 1) return [[{ id: 42, approval_status: 'pending_approval' }]];
        return [{ affectedRows: 1 }];
    };
    try {
        const res = createRes();
        await driveApprovalController.rejectDriveSubmission(
            { auth: { id: 1 }, params: { id: '42' }, body: { reason: 'Incomplete salary details' } },
            res
        );
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.data.status, 'draft');
        assert.equal(res.body.data.approvalStatus, 'rejected');
        assert.equal(res.body.data.rejectionReason, 'Incomplete salary details');
    } finally {
        pool.execute = originalExecute;
    }
});


const companyController = require('../controllers/companyController');

test('getMyPlacementDrives returns approvalStatus, rejectionReason, and scopes to req.auth.id', async () => {
    const originalExecute = pool.execute;
    let capturedParams = null;
    pool.execute = async (sql, params) => {
        capturedParams = params;
        assert.ok(sql.includes('d.approval_status AS approvalStatus'));
        assert.ok(sql.includes('d.rejection_reason AS rejectionReason'));
        assert.ok(sql.includes('d.reviewed_at AS reviewedAt'));
        return [[{
            driveId: 42,
            driveTitle: 'Apex Labs - Backend Engineer',
            status: 'draft',
            approvalStatus: 'rejected',
            rejectionReason: 'Incomplete package details',
            submittedAt: '2026-12-29T10:00:00',
            reviewedAt: '2026-12-29T12:00:00',
            applicationDeadline: '2027-03-15T12:00',
            jobOpeningId: 99,
            jobRole: 'Backend Engineer',
            description: 'Node.js role',
            minimumCgpa: '7.50',
            salaryPackage: '10 LPA'
        }]];
    };
    try {
        const res = createRes();
        await companyController.getMyPlacementDrives({ auth: { id: 10 } }, res);
        assert.deepEqual(capturedParams, [10]);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.data[0].approvalStatus, 'rejected');
        assert.equal(res.body.data[0].rejectionReason, 'Incomplete package details');
        assert.equal(res.body.data[0].driveId, '42');
    } finally {
        pool.execute = originalExecute;
    }
});
