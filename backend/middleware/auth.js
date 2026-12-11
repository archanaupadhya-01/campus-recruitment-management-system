const jwt = require('jsonwebtoken');

const { pool } = require('../config/db');
const { getAuthConfig } = require('../config/auth');

const ACCESS_COOKIE = 'crm_access';
const JWT_ISSUER = 'campus-recruitment-management';
const JWT_AUDIENCE = 'campus-recruitment-management-client';

async function requireAuth(req, res, next) {
    const token = req.cookies?.[ACCESS_COOKIE];
    if (typeof token !== 'string' || token === '') {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    let claims;
    try {
        const { jwtSecret } = getAuthConfig();
        claims = jwt.verify(token, jwtSecret, {
            algorithms: ['HS256'],
            audience: JWT_AUDIENCE,
            issuer: JWT_ISSUER
        });
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    if (
        !claims
        || typeof claims !== 'object'
        || typeof claims.sub !== 'string'
        || !/^[1-9]\d*$/.test(claims.sub)
        || typeof claims.jti !== 'string'
    ) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    try {
        const [rows] = await pool.execute(
            'SELECT id, email, role, is_active FROM users WHERE id = ?',
            [claims.sub]
        );
        const user = rows[0];

        if (!user || !user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        req.auth = {
            id: String(user.id),
            email: user.email,
            role: user.role,
            tokenId: claims.jti
        };
        return next();
    } catch (error) {
        console.error('Authentication verification failed:', error.code || error.message);
        return res.status(500).json({
            success: false,
            message: 'Unable to verify authentication'
        });
    }
}

function requireRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.auth) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        if (!allowedRoles.includes(req.auth.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to perform this action'
            });
        }

        return next();
    };
}

module.exports = {
    ACCESS_COOKIE,
    JWT_AUDIENCE,
    JWT_ISSUER,
    requireAuth,
    requireRoles
};
