const { pool } = require('../config/db');

const VALID_AUDIENCES = ['all', 'students', 'companies'];

async function getAnnouncements(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT
                id,
                title,
                message,
                audience,
                is_published AS isPublished,
                DATE_FORMAT(COALESCE(published_at, created_at), '%Y-%m-%dT%H:%i') AS publishedAt,
                DATE_FORMAT(expires_at, '%Y-%m-%dT%H:%i') AS expiresAt
             FROM announcements
             ORDER BY COALESCE(published_at, created_at) DESC, id DESC
             LIMIT 50`
        );

        return res.status(200).json({
            success: true,
            data: rows.map((row) => ({
                id: String(row.id),
                title: row.title,
                message: row.message,
                audience: row.audience,
                isPublished: Boolean(row.isPublished),
                publishedAt: row.publishedAt,
                expiresAt: row.expiresAt
            }))
        });
    } catch (error) {
        console.error('Get announcements failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to load announcements'
        });
    }
}

async function createAnnouncement(req, res) {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ success: false, message: 'Invalid announcement payload' });
    }

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const audience = typeof body.audience === 'string' ? body.audience.trim() : 'all';

    if (!title || title.length > 200) {
        return res.status(400).json({ success: false, message: 'Title is required (max 200 characters)' });
    }
    if (!message) {
        return res.status(400).json({ success: false, message: 'Message is required' });
    }
    if (!VALID_AUDIENCES.includes(audience)) {
        return res.status(400).json({ success: false, message: 'Audience must be all, students, or companies' });
    }

    try {
        const [result] = await pool.execute(
            `INSERT INTO announcements (title, message, audience, is_published, published_at, created_by_user_id)
             VALUES (?, ?, ?, TRUE, CURRENT_TIMESTAMP, ?)`,
            [title, message, audience, req.auth.id]
        );

        return res.status(201).json({
            success: true,
            message: 'Announcement published',
            data: {
                id: String(result.insertId),
                title,
                message,
                audience,
                isPublished: true
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'An announcement with this title already exists'
            });
        }
        console.error('Create announcement failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to publish announcement'
        });
    }
}

async function deleteAnnouncement(req, res) {
    const id = String(req.params.id || '').trim();
    if (!/^[1-9]\d{0,19}$/.test(id)) {
        return res.status(400).json({ success: false, message: 'Invalid announcement ID' });
    }

    try {
        const [result] = await pool.execute(
            `DELETE FROM announcements WHERE id = ?`,
            [id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Announcement not found' });
        }
        return res.status(200).json({ success: true, message: 'Announcement deleted' });
    } catch (error) {
        console.error('Delete announcement failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to delete announcement'
        });
    }
}

module.exports = {
    getAnnouncements,
    createAnnouncement,
    deleteAnnouncement
};
