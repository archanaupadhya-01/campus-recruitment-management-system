
const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { testConnection } = require('./config/db');
const { getAuthConfig } = require('./config/auth');
const authRoutes = require('./routes/auth');
const departmentRoutes = require('./routes/departments');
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
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/students', studentRoutes);

// Welcome route
app.get('/', (req, res) => {
    res.send('Campus Recruitment Management System');
});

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
        return res.status(503).json({
            success: false,
            message: 'Database connection failed',
            error: error.code || error.message
        });
    }
});

async function startServer() {
    try {
        getAuthConfig();
        await testConnection();
        console.log('Database connection established');

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Unable to start server:', error.code || error.message);
        process.exit(1);
    }
}

startServer();
