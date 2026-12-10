
const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const express = require('express');
const { testConnection } = require('./config/db');
const departmentRoutes = require('./routes/departments');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to read JSON data
app.use(express.json());
app.use('/api/departments', departmentRoutes);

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
