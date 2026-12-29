const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { pool } = require('../config/db');

async function removeDemoStudents() {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [students] = await connection.execute(
            `SELECT id, email FROM users WHERE role = 'student'`
        );
        console.log(`Found ${students.length} student account(s) to check.`);

        if (students.length === 0) {
            await connection.rollback();
            console.log('No student accounts to remove.');
            return;
        }

        const studentIds = students.map((s) => s.id);
        const placeholders = studentIds.map(() => '?').join(', ');

        // Delete dependent interview_schedules -> application_status_history -> applications -> student_profiles -> users
        const [interviewsRes] = await connection.execute(
            `DELETE i FROM interview_schedules i
             JOIN applications a ON a.id = i.application_id
             WHERE a.student_user_id IN (${placeholders})`,
            studentIds
        );
        const [historyRes] = await connection.execute(
            `DELETE h FROM application_status_history h
             JOIN applications a ON a.id = h.application_id
             WHERE a.student_user_id IN (${placeholders})`,
            studentIds
        );
        const [appsRes] = await connection.execute(
            `DELETE FROM applications WHERE student_user_id IN (${placeholders})`,
            studentIds
        );
        const [profilesRes] = await connection.execute(
            `DELETE FROM student_profiles WHERE user_id IN (${placeholders})`,
            studentIds
        );
        const [usersRes] = await connection.execute(
            `DELETE FROM users WHERE id IN (${placeholders}) AND role = 'student'`,
            studentIds
        );

        await connection.commit();
        console.log('Removed demo student records safely:', {
            interviews: interviewsRes.affectedRows,
            statusHistory: historyRes.affectedRows,
            applications: appsRes.affectedRows,
            profiles: profilesRes.affectedRows,
            users: usersRes.affectedRows
        });

        const [[remaining]] = await connection.execute(
            `SELECT
                (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admins,
                (SELECT COUNT(*) FROM users WHERE role = 'company') AS companies,
                (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
                (SELECT COUNT(*) FROM placement_drives) AS drives,
                (SELECT COUNT(*) FROM announcements) AS announcements`
        );
        console.log('Remaining database counts:', remaining);
    } catch (error) {
        await connection.rollback();
        console.error('Failed to remove demo students:', error.message);
        process.exitCode = 1;
    } finally {
        connection.release();
        await pool.end();
    }
}

removeDemoStudents();
