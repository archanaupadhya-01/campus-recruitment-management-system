
const express = require('express');

const app = express();

const PORT = 3000;

// Middleware to read JSON data
app.use(express.json());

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

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
