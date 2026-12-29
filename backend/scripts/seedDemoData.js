const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');

const {
    ANNOUNCEMENTS,
    COMPANIES,
    DEPARTMENTS,
    DRIVES,
    STATUS_HISTORY_NOTES,
    STUDENTS,
    buildApplicationPlan,
    getHistoryStatuses
} = require('./demoData');

const BCRYPT_COST = 12;
const SEED_LOCK_NAME = 'campusconnect_demo_data_seed';
const CREDENTIALS_PATH = path.join(
    __dirname,
    '..',
    '..',
    'database',
    'demo-credentials.local.json'
);

function loadCredentials(credentialsPath = CREDENTIALS_PATH) {
    let credentials;
    try {
        credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') {
            throw new Error(
                `Local demo credentials file is missing: ${credentialsPath}`
            );
        }
        if (error instanceof SyntaxError) {
            throw new Error(`Local demo credentials file is not valid JSON: ${error.message}`);
        }
        throw error;
    }

    const expectedStudents = STUDENTS.map((student) => student.email).sort();
    const previousStudents = STUDENTS.map((student) => student.previousEmail).sort();
    const expectedCompanies = COMPANIES.map((company) => company.email).sort();
    const previousCompanies = COMPANIES.map((company) => company.previousEmail).sort();
    const studentEmails = Array.isArray(credentials.studentEmails)
        ? [...credentials.studentEmails].sort()
        : [];
    const companyEmails = Array.isArray(credentials.companyEmails)
        ? [...credentials.companyEmails].sort()
        : [];

    const matchesCurrentOrPrevious = (actual, current, previous) => (
        JSON.stringify(actual) === JSON.stringify(current)
        || JSON.stringify(actual) === JSON.stringify(previous)
    );
    if (
        !matchesCurrentOrPrevious(studentEmails, expectedStudents, previousStudents)
        || !matchesCurrentOrPrevious(companyEmails, expectedCompanies, previousCompanies)
    ) {
        throw new Error(
            'Local credentials must list exactly the current or legacy synthetic accounts'
        );
    }

    for (const [label, password] of [
        ['studentPassword', credentials.studentPassword],
        ['companyPassword', credentials.companyPassword]
    ]) {
        if (
            typeof password !== 'string'
            || password.length < 12
            || Buffer.byteLength(password, 'utf8') > 72
        ) {
            throw new Error(
                `${label} must be at least 12 characters and no more than 72 UTF-8 bytes`
            );
        }
    }

    return credentials;
}

function formatMySqlDate(date) {
    return date.toISOString().slice(0, 19).replace('T', ' ');
}

function shiftedDate(daysFromNow) {
    return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function makeInClause(size) {
    return Array(size).fill('?').join(', ');
}

async function selectIds(connection, table, column, ids) {
    if (ids.length === 0) {
        return [];
    }

    const [rows] = await connection.execute(
        `SELECT * FROM ${table} WHERE ${column} IN (${makeInClause(ids.length)})`,
        ids
    );
    return rows;
}

async function createDemoBackup(connection, accountRows, backupPath) {
    const studentUserIds = accountRows
        .filter((account) => account.role === 'student')
        .map((account) => account.id);
    const companyUserIds = accountRows
        .filter((account) => account.role === 'company')
        .map((account) => account.id);
    const users = await selectIds(connection, 'users', 'id', [
        ...studentUserIds,
        ...companyUserIds
    ]);
    const accounts = users.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        password_hash: user.role === 'company' ? user.password_hash : null
    }));
    const studentProfiles = await selectIds(
        connection,
        'student_profiles',
        'user_id',
        studentUserIds
    );
    const companies = await selectIds(connection, 'companies', 'user_id', companyUserIds);
    const companyIds = companies.map((company) => company.id);
    const placementDrives = await selectIds(
        connection,
        'placement_drives',
        'company_id',
        companyIds
    );
    const driveIds = placementDrives.map((drive) => drive.id);
    const jobOpenings = await selectIds(connection, 'job_openings', 'drive_id', driveIds);
    const openingIds = jobOpenings.map((opening) => opening.id);
    const eligibilityCriteria = await selectIds(
        connection,
        'eligibility_criteria',
        'job_opening_id',
        openingIds
    );
    const criteriaIds = eligibilityCriteria.map((criteria) => criteria.id);
    const eligibleDepartments = await selectIds(
        connection,
        'eligible_departments',
        'eligibility_criteria_id',
        criteriaIds
    );

    const applicationParams = [...studentUserIds, ...openingIds];
    const [applications] = await connection.execute(
        `SELECT * FROM applications
         WHERE student_user_id IN (${makeInClause(studentUserIds.length)})
            OR job_opening_id IN (${makeInClause(openingIds.length)})
         ORDER BY id`,
        applicationParams
    );
    const applicationIds = applications.map((application) => application.id);
    const applicationStatusHistory = await selectIds(
        connection,
        'application_status_history',
        'application_id',
        applicationIds
    );
    const interviewSchedules = await selectIds(
        connection,
        'interview_schedules',
        'application_id',
        applicationIds
    );
    const announcementTitles = ANNOUNCEMENTS.flatMap((announcement) => [
        announcement.previousTitle,
        announcement.title
    ]);
    const [announcements] = await connection.execute(
        `SELECT * FROM announcements
         WHERE title IN (${makeInClause(announcementTitles.length)})
         ORDER BY id`,
        announcementTitles
    );
    const [[database]] = await connection.query('SELECT DATABASE() AS name');

    if (
        accounts.length !== STUDENTS.length + COMPANIES.length
        || studentProfiles.length !== STUDENTS.length
        || companies.length !== COMPANIES.length
        || placementDrives.length !== DRIVES.length
        || jobOpenings.length !== DRIVES.length
        || applications.length < 40
        || interviewSchedules.length < 10
        || announcements.length !== ANNOUNCEMENTS.length
    ) {
        throw new Error('The target database no longer matches the audited synthetic dataset');
    }

    const backup = {
        createdAt: new Date().toISOString(),
        database: database.name,
        contents: {
            users: accounts,
            student_profiles: studentProfiles,
            companies,
            placement_drives: placementDrives,
            job_openings: jobOpenings,
            eligibility_criteria: eligibilityCriteria,
            eligible_departments: eligibleDepartments,
            applications,
            application_status_history: applicationStatusHistory,
            interview_schedules: interviewSchedules,
            announcements
        }
    };
    const resolvedPath = path.resolve(backupPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    fs.writeFileSync(resolvedPath, `${JSON.stringify(backup, null, 2)}\n`, {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600
    });

    return {
        path: resolvedPath,
        counts: Object.fromEntries(
            Object.entries(backup.contents).map(([table, rows]) => [table, rows.length])
        )
    };
}

async function seedDemoData(pool, credentials, options = {}) {
    const applications = buildApplicationPlan();
    const accounts = [
        ...STUDENTS.map((student) => ({
            previousEmail: student.previousEmail,
            email: student.email,
            role: 'student',
            password: credentials.studentPassword
        })),
        ...COMPANIES.map((company) => ({
            previousEmail: company.previousEmail,
            email: company.email,
            role: 'company',
            password: credentials.companyPassword
        }))
    ];
    const passwordHashes = await Promise.all(
        accounts.map((account) => bcrypt.hash(account.password, BCRYPT_COST))
    );
    const connection = await pool.getConnection();
    let lockAcquired = false;
    let transactionStarted = false;
    let connectionDestroyed = false;

    try {
        if (options.requireExistingRecords && !options.backupPath) {
            throw new Error('A backup path is required for in-place synthetic data refinement');
        }
        const [databaseRows] = await connection.query('SELECT DATABASE() AS name');
        if (databaseRows[0]?.name !== 'campus_recruitment_management') {
            throw new Error('Refusing to seed a database other than campus_recruitment_management');
        }

        const [lockRows] = await connection.execute(
            'SELECT GET_LOCK(?, 10) AS acquired',
            [SEED_LOCK_NAME]
        );
        if (Number(lockRows[0]?.acquired) !== 1) {
            throw new Error('Another demo-data seed is already running');
        }
        lockAcquired = true;

        const [adminRows] = await connection.execute(
            'SELECT id FROM users WHERE role = ? ORDER BY id LIMIT 1',
            ['admin']
        );
        if (adminRows.length === 0) {
            throw new Error(
                'No existing admin account was found; demo seeding stopped without creating one'
            );
        }
        const adminUserId = adminRows[0].id;

        await connection.beginTransaction();
        transactionStarted = true;

        const resolvedAccounts = [];
        for (const account of accounts) {
            const emails = [...new Set([account.email, account.previousEmail].filter(Boolean))];
            const [existingUsers] = await connection.execute(
                `SELECT id, email, role FROM users
                 WHERE email IN (${makeInClause(emails.length)})
                 ORDER BY id`,
                emails
            );
            if (existingUsers.length > 1) {
                throw new Error('Both current and legacy accounts exist; refusing to merge identities');
            }

            const existingUser = existingUsers[0] || null;
            if (existingUser && existingUser.role !== account.role) {
                throw new Error(
                    `Synthetic account ${account.email} is assigned to an unexpected role`
                );
            }
            if (!existingUser && options.requireExistingRecords) {
                throw new Error(`Expected existing synthetic account ${account.email} was not found`);
            }
            resolvedAccounts.push({ account, existingUser });
        }

        const existingAccountRows = resolvedAccounts
            .filter(({ existingUser }) => existingUser)
            .map(({ existingUser }) => existingUser);
        let backupResult = null;
        if (options.backupPath) {
            if (existingAccountRows.length !== accounts.length) {
                throw new Error('Refusing to back up an incomplete set of synthetic accounts');
            }
            backupResult = await createDemoBackup(
                connection,
                existingAccountRows,
                options.backupPath
            );
        }

        const usersByEmail = new Map();
        for (let index = 0; index < resolvedAccounts.length; index += 1) {
            const { account, existingUser } = resolvedAccounts[index];
            let userId;
            if (existingUser) {
                userId = existingUser.id;
                if (existingUser.email !== account.email) {
                    await connection.execute(
                        'UPDATE users SET email = ? WHERE id = ? AND role = ?',
                        [account.email, userId, account.role]
                    );
                }
                if (account.role === 'company') {
                    await connection.execute(
                        'UPDATE users SET password_hash = ? WHERE id = ? AND role = ?',
                        [passwordHashes[index], userId, account.role]
                    );
                }
            } else {
                const [result] = await connection.execute(
                    `INSERT INTO users (email, password_hash, role, is_active)
                     VALUES (?, ?, ?, TRUE)`,
                    [account.email, passwordHashes[index], account.role]
                );
                userId = result.insertId;
            }
            usersByEmail.set(account.email, {
                id: userId,
                email: account.email,
                role: account.role
            });
        }

        for (const department of DEPARTMENTS) {
            await connection.execute(
                'INSERT IGNORE INTO departments (name) VALUES (?)',
                [department]
            );
        }
        const [departmentRows] = await connection.execute(
            `SELECT id, name FROM departments WHERE name IN (${makeInClause(DEPARTMENTS.length)})`,
            DEPARTMENTS
        );
        const departmentIds = new Map(
            departmentRows.map((department) => [department.name, department.id])
        );
        if (departmentIds.size !== DEPARTMENTS.length) {
            throw new Error('One or more required demo departments could not be resolved');
        }

        for (const student of STUDENTS) {
            const userId = usersByEmail.get(student.email).id;
            await connection.execute(
                `INSERT INTO student_profiles
                    (user_id, student_number, first_name, last_name, department_id,
                     degree_program, graduation_year, cgpa)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    student_number = VALUES(student_number),
                    first_name = VALUES(first_name),
                    last_name = VALUES(last_name),
                    department_id = VALUES(department_id),
                    degree_program = VALUES(degree_program),
                    graduation_year = VALUES(graduation_year),
                    cgpa = VALUES(cgpa)`,
                [
                    userId,
                    student.studentNumber,
                    student.firstName,
                    student.lastName,
                    departmentIds.get(student.department),
                    student.degreeProgram,
                    student.graduationYear,
                    student.cgpa
                ]
            );
        }

        const companyIds = new Map();
        for (const company of COMPANIES) {
            const userId = usersByEmail.get(company.email).id;
            await connection.execute(
                `INSERT INTO companies
                    (user_id, name, industry, website, description, contact_email, contact_phone)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    name = VALUES(name),
                    industry = VALUES(industry),
                    website = VALUES(website),
                    description = VALUES(description),
                    contact_email = VALUES(contact_email),
                    contact_phone = VALUES(contact_phone)`,
                [
                    userId,
                    company.name,
                    company.industry,
                    company.website,
                    company.description,
                    company.contactEmail,
                    company.contactPhone
                ]
            );
            const [companyRows] = await connection.execute(
                'SELECT id FROM companies WHERE user_id = ?',
                [userId]
            );
            if (companyRows.length !== 1) {
                throw new Error(`Could not resolve company profile for ${company.email}`);
            }
            companyIds.set(company.email, companyRows[0].id);
        }

        const driveRecords = [];
        for (const drive of DRIVES) {
            const company = COMPANIES[drive.companyIndex];
            const companyId = companyIds.get(company.email);
            const deadline = formatMySqlDate(shiftedDate(drive.deadlineDays));
            const [existingDrives] = await connection.execute(
                `SELECT id FROM placement_drives
                 WHERE company_id = ? AND title IN (?, ?)
                 ORDER BY CASE WHEN title = ? THEN 0 ELSE 1 END
                 LIMIT 1`,
                [companyId, drive.title, drive.previousTitle, drive.title]
            );
            let driveId;
            if (existingDrives.length > 0) {
                driveId = existingDrives[0].id;
                await connection.execute(
                    `UPDATE placement_drives
                     SET title = ?, description = ?, application_deadline = ?, status = 'published'
                     WHERE id = ?`,
                    [drive.title, drive.description, deadline, driveId]
                );
            } else {
                const [result] = await connection.execute(
                    `INSERT INTO placement_drives
                        (company_id, title, description, application_deadline, status)
                     VALUES (?, ?, ?, ?, 'published')`,
                    [companyId, drive.title, drive.description, deadline]
                );
                driveId = result.insertId;
            }

            const [existingOpenings] = await connection.execute(
                `SELECT id FROM job_openings
                 WHERE drive_id = ? AND title IN (?, ?)
                 ORDER BY CASE WHEN title = ? THEN 0 ELSE 1 END
                 LIMIT 1`,
                [
                    driveId,
                    drive.opening.title,
                    drive.opening.previousTitle,
                    drive.opening.title
                ]
            );
            let openingId;
            if (existingOpenings.length > 0) {
                openingId = existingOpenings[0].id;
                await connection.execute(
                    `UPDATE job_openings
                     SET title = ?, description = ?, employment_type = ?, location = ?, salary_package = ?
                     WHERE id = ?`,
                    [
                        drive.opening.title,
                        drive.opening.description,
                        drive.opening.employmentType,
                        drive.opening.location,
                        drive.opening.salaryPackage,
                        openingId
                    ]
                );
            } else {
                const [result] = await connection.execute(
                    `INSERT INTO job_openings
                        (drive_id, title, description, employment_type, location, salary_package)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [
                        driveId,
                        drive.opening.title,
                        drive.opening.description,
                        drive.opening.employmentType,
                        drive.opening.location,
                        drive.opening.salaryPackage
                    ]
                );
                openingId = result.insertId;
            }

            await connection.execute(
                `INSERT INTO eligibility_criteria
                    (job_opening_id, minimum_cgpa, graduation_year_from, graduation_year_to)
                 VALUES (?, ?, 2027, 2028)
                 ON DUPLICATE KEY UPDATE
                    minimum_cgpa = VALUES(minimum_cgpa),
                    graduation_year_from = VALUES(graduation_year_from),
                    graduation_year_to = VALUES(graduation_year_to)`,
                [openingId, drive.minimumCgpa]
            );
            const [criteriaRows] = await connection.execute(
                'SELECT id FROM eligibility_criteria WHERE job_opening_id = ?',
                [openingId]
            );
            if (criteriaRows.length !== 1) {
                throw new Error(`Could not resolve eligibility criteria for ${drive.title}`);
            }
            const criteriaId = criteriaRows[0].id;
            await connection.execute(
                'DELETE FROM eligible_departments WHERE eligibility_criteria_id = ?',
                [criteriaId]
            );
            for (const department of drive.departments) {
                await connection.execute(
                    `INSERT INTO eligible_departments (eligibility_criteria_id, department_id)
                     VALUES (?, ?)`,
                    [criteriaId, departmentIds.get(department)]
                );
            }

            driveRecords.push({
                driveId,
                openingId,
                companyUserId: usersByEmail.get(company.email).id
            });
        }

        const applicationRecords = [];
        for (const application of applications) {
            const student = STUDENTS[application.studentIndex];
            const drive = DRIVES[application.driveIndex];
            const studentUserId = usersByEmail.get(student.email).id;
            const driveRecord = driveRecords[application.driveIndex];
            const appliedAt = formatMySqlDate(shiftedDate(-application.appliedDaysAgo));
            await connection.execute(
                `INSERT INTO applications
                    (student_user_id, job_opening_id, status, applied_at)
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    status = VALUES(status),
                    applied_at = LEAST(applications.applied_at, VALUES(applied_at))`,
                [studentUserId, driveRecord.openingId, application.status, appliedAt]
            );

            const [applicationRows] = await connection.execute(
                'SELECT id, applied_at FROM applications WHERE student_user_id = ? AND job_opening_id = ?',
                [studentUserId, driveRecord.openingId]
            );
            if (applicationRows.length !== 1) {
                throw new Error('Could not resolve a seeded student application');
            }
            const applicationId = applicationRows[0].id;
            const applicationDate = new Date(applicationRows[0].applied_at);
            for (const [historyIndex, status] of getHistoryStatuses(application.status).entries()) {
                const note = STATUS_HISTORY_NOTES[status];
                const [historyRows] = await connection.execute(
                    `SELECT id FROM application_status_history
                     WHERE application_id = ? AND status = ?
                     ORDER BY changed_at, id`,
                    [applicationId, status]
                );
                if (historyRows.length === 0) {
                    const changedByUserId = status === 'submitted' || status === 'withdrawn'
                        ? studentUserId
                        : driveRecord.companyUserId;
                    const changedAt = formatMySqlDate(
                        new Date(applicationDate.getTime() + historyIndex * 24 * 60 * 60 * 1000)
                    );
                    await connection.execute(
                        `INSERT INTO application_status_history
                            (application_id, status, changed_by_user_id, note, changed_at)
                         VALUES (?, ?, ?, ?, ?)`,
                        [applicationId, status, changedByUserId, note, changedAt]
                    );
                } else {
                    for (const history of historyRows) {
                        await connection.execute(
                            'UPDATE application_status_history SET note = ? WHERE id = ?',
                            [note, history.id]
                        );
                    }
                }
            }
            applicationRecords.push({
                applicationId,
                studentUserId,
                driveIndex: application.driveIndex,
                status: application.status
            });
        }

        const interviewApplications = applicationRecords.filter(
            (application) => application.status === 'interview' || application.status === 'selected'
        );
        if (interviewApplications.length !== 11) {
            throw new Error('The synthetic dataset must contain exactly 11 interview applications');
        }
        for (const [index, application] of interviewApplications.entries()) {
            const completed = application.status === 'selected';
            const roundNumber = completed ? 4 : (index % 3) + 1;
            const scheduledAt = formatMySqlDate(
                shiftedDate(completed ? -(index + 2) : index + 2)
            );
            const interviewMode = index % 2 === 0 ? 'online' : 'in_person';
            const location = interviewMode === 'in_person'
                ? 'CampusConnect Placement Centre, Bengaluru'
                : null;
            const meetingLink = interviewMode === 'online'
                ? `https://meet.example.test/campusconnect/session-${index + 1}`
                : null;
            const notes = [
                'Online Assessment',
                'Technical Round 1',
                'Technical Round 2',
                'HR Round'
            ][roundNumber - 1];
            const interviewValues = [
                roundNumber,
                scheduledAt,
                interviewMode,
                location,
                meetingLink,
                completed ? 'completed' : 'scheduled',
                notes,
                driveRecords[application.driveIndex].companyUserId
            ];
            const [existingInterviews] = await connection.execute(
                `SELECT id, round_number FROM interview_schedules
                 WHERE application_id = ? ORDER BY id`,
                [application.applicationId]
            );
            if (existingInterviews.length > 1) {
                throw new Error(
                    `Application ${application.applicationId} has multiple synthetic interview schedules`
                );
            }
            if (existingInterviews.length === 1) {
                await connection.execute(
                    `UPDATE interview_schedules
                     SET round_number = ?, scheduled_at = ?, interview_mode = ?, location = ?,
                         meeting_link = ?, status = ?, notes = ?, created_by_user_id = ?
                     WHERE id = ?`,
                    [...interviewValues, existingInterviews[0].id]
                );
            } else {
                await connection.execute(
                    `INSERT INTO interview_schedules
                        (application_id, round_number, scheduled_at, interview_mode, location,
                         meeting_link, status, notes, created_by_user_id)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [application.applicationId, ...interviewValues]
                );
            }
        }

        for (const [index, announcement] of ANNOUNCEMENTS.entries()) {
            const [existingAnnouncements] = await connection.execute(
                `SELECT id FROM announcements
                 WHERE title IN (?, ?) ORDER BY CASE WHEN title = ? THEN 0 ELSE 1 END`,
                [announcement.title, announcement.previousTitle, announcement.title]
            );
            if (existingAnnouncements.length > 1) {
                throw new Error('Both current and legacy announcement titles exist');
            }
            const publishedAt = formatMySqlDate(shiftedDate(-index));
            const expiresAt = formatMySqlDate(
                shiftedDate(announcement.expiresDaysFromNow)
            );
            if (existingAnnouncements.length === 1) {
                await connection.execute(
                    `UPDATE announcements
                     SET title = ?, message = ?, audience = ?, is_published = TRUE,
                         published_at = ?, expires_at = ?, created_by_user_id = ?
                     WHERE id = ?`,
                    [
                        announcement.title,
                        announcement.message,
                        announcement.audience,
                        publishedAt,
                        expiresAt,
                        adminUserId,
                        existingAnnouncements[0].id
                    ]
                );
            } else {
                await connection.execute(
                    `INSERT INTO announcements
                        (title, message, audience, is_published, published_at, expires_at,
                         created_by_user_id)
                     VALUES (?, ?, ?, TRUE, ?, ?, ?)`,
                    [
                        announcement.title,
                        announcement.message,
                        announcement.audience,
                        publishedAt,
                        expiresAt,
                        adminUserId
                    ]
                );
            }
        }

        if (typeof options.beforeCommit === 'function') {
            await options.beforeCommit();
        }
        await connection.commit();
        transactionStarted = false;
        options.databaseCommitted = true;
        return {
            students: STUDENTS.length,
            companies: COMPANIES.length,
            placementDrives: DRIVES.length,
            applications: applicationRecords.length,
            interviewSchedules: interviewApplications.length,
            announcements: ANNOUNCEMENTS.length,
            backup: backupResult
        };
    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    'Demo-data transaction rollback failed:',
                    rollbackError.code || rollbackError.message
                );
            }
        }
        throw error;
    } finally {
        if (lockAcquired) {
            try {
                const [releaseRows] = await connection.execute(
                    'SELECT RELEASE_LOCK(?) AS released',
                    [SEED_LOCK_NAME]
                );
                if (Number(releaseRows[0]?.released) !== 1) {
                    throw new Error('Demo-data seed lock was not released');
                }
            } catch (error) {
                connection.destroy();
                connectionDestroyed = true;
                throw error;
            }
        }
        if (!connectionDestroyed) {
            connection.release();
        }
    }
}

async function main() {
    const args = process.argv.slice(2);
    const apply = args.includes('--apply');
    const refine = args.includes('--refine');
    let backupPath;
    for (let index = 0; index < args.length; index += 1) {
        if (args[index] === '--backup-file') {
            backupPath = args[index + 1];
            index += 1;
        } else if (!['--apply', '--refine'].includes(args[index])) {
            throw new Error(
                'Usage: node backend/scripts/seedDemoData.js [--refine] [--apply --backup-file <path>]'
            );
        }
    }
    if (backupPath && !path.isAbsolute(backupPath)) {
        throw new Error('--backup-file must be an absolute path');
    }
    if (apply && !backupPath) {
        throw new Error('--backup-file is required before any database changes');
    }

    const credentials = loadCredentials();
    if (!apply) {
        console.log(
            'Dry run only: local credentials and synthetic account lists are valid. '
            + 'No database connection was opened or data changed.'
        );
        return;
    }

    require('dotenv').config({
        path: path.join(__dirname, '..', '.env')
    });
    const { pool } = require('../config/db');

    const originalCredentialContents = fs.readFileSync(CREDENTIALS_PATH, 'utf8');
    const updatedCredentials = {
        ...credentials,
        studentEmails: STUDENTS.map((student) => student.email),
        companyEmails: COMPANIES.map((company) => company.email)
    };
    if (refine) {
        updatedCredentials.companyPassword = randomBytes(24).toString('base64url');
        updatedCredentials.notice = 'Synthetic sample accounts only; .test domains are reserved.';
    }
    const temporaryCredentialsPath = `${CREDENTIALS_PATH}.pending-${process.pid}`;
    fs.writeFileSync(
        temporaryCredentialsPath,
        `${JSON.stringify(updatedCredentials, null, 2)}\n`,
        { encoding: 'utf8', flag: 'wx', mode: 0o600 }
    );

    const seedOptions = {
        backupPath,
        requireExistingRecords: refine,
        beforeCommit() {
            fs.renameSync(temporaryCredentialsPath, CREDENTIALS_PATH);
        }
    };
    try {
        const counts = await seedDemoData(pool, updatedCredentials, seedOptions);
        console.log('Synthetic data updated successfully:', counts);
    } catch (error) {
        if (!seedOptions.databaseCommitted && fs.existsSync(temporaryCredentialsPath)) {
            fs.unlinkSync(temporaryCredentialsPath);
        }
        if (!seedOptions.databaseCommitted) {
            fs.writeFileSync(CREDENTIALS_PATH, originalCredentialContents, 'utf8');
        }
        throw error;
    } finally {
        await pool.end();
    }
}

if (require.main === module) {
    main().catch((error) => {
        console.error('Demo-data seed failed:', error.message);
        process.exitCode = 1;
    });
}

module.exports = {
    loadCredentials,
    seedDemoData
};
