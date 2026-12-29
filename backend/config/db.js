const mysql = require('mysql2/promise');

function getDatabaseConfig(env = process.env) {
    const isProduction = env.NODE_ENV === 'production';
    const requiredVariables = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
    if (isProduction) {
        const missingVariables = requiredVariables.filter((name) => !env[name]);
        if (missingVariables.length > 0) {
            throw new Error(`Missing production database configuration: ${missingVariables.join(', ')}`);
        }
    }

    const port = env.DB_PORT ? Number(env.DB_PORT) : 3306;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('DB_PORT must be an integer from 1 to 65535');
    }

    const sslValue = env.DB_SSL?.toLowerCase();
    if (sslValue && !['true', 'false', '1', '0'].includes(sslValue)) {
        throw new Error('DB_SSL must be true, false, 1, or 0');
    }
    const sslEnabled = sslValue
        ? sslValue === 'true' || sslValue === '1'
        : isProduction;
    const ssl = sslEnabled
        ? {
            rejectUnauthorized: true,
            ...(env.DB_SSL_CA ? { ca: env.DB_SSL_CA } : {})
        }
        : undefined;

    return {
        host: env.DB_HOST || 'localhost',
        port,
        user: env.DB_USER,
        password: env.DB_PASSWORD || '',
        database: env.DB_NAME || 'campus_recruitment_management',
        ...(ssl ? { ssl } : {}),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    };
}

const pool = mysql.createPool(getDatabaseConfig());

async function testConnection() {
    const [rows] = await pool.query('SELECT 1 AS result');
    return rows[0];
}

module.exports = {
    getDatabaseConfig,
    pool,
    testConnection
};
