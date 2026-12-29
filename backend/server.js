
const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { testConnection } = require('./config/db');
const { getAuthConfig } = require('./config/auth');
const { getPublicApiBaseUrl } = require('./config/runtime');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');
const companyRoutes = require('./routes/companies');
const departmentRoutes = require('./routes/departments');
const placementDriveRoutes = require('./routes/placementDrives');
const studentRoutes = require('./routes/students');

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.use(cors({
    origin(origin, callback) {
        if (!origin) {
            return callback(null, false);
        }
        return callback(null, origin === getAuthConfig().appOrigin);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    optionsSuccessStatus: 204
}));

// Middleware to read JSON data
app.use(express.json());
app.use(cookieParser());
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/placement-drives', placementDriveRoutes);
app.use('/api/students', studentRoutes);

// Test API
app.get('/api/test', (req, res) => {
    res.status(200).json({
        message: 'Backend API is working successfully!'
    });
});

// Database health check
app.get('/api/health', async (req, res) => {
    try {
        await testConnection();
        return res.status(200).json({
            success: true,
            message: 'Database connection is healthy'
        });
    } catch (error) {
        console.error('Database health check failed:', error.code || 'unknown database error');
        return res.status(503).json({
            success: false,
            message: 'Service temporarily unavailable'
        });
    }
});

app.get('/runtime-config.js', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.type('application/javascript').send(
        `window.CAMPUS_API_BASE_URL = ${JSON.stringify(getPublicApiBaseUrl())};
window.campusApiUrl = (path) => window.CAMPUS_API_BASE_URL + path;
window.campusApiFetch = (path, options = {}) => fetch(window.campusApiUrl(path), {
    ...options,
    credentials: window.CAMPUS_API_BASE_URL
        && new URL(window.CAMPUS_API_BASE_URL).origin !== window.location.origin
        ? 'include'
        : 'same-origin'
});`
    );
});

app.use(express.static(path.join(__dirname, '..', 'Frontend')));

async function startServer() {
    try {
        getAuthConfig();
        getPublicApiBaseUrl();
        await testConnection();
        console.log('Database connection established');

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Unable to start server:', error.code || error.message);
        process.exit(1);
    }
}

startServer();
