const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Initialize database tables
async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                streak INTEGER DEFAULT 0,
                completed_tasks INTEGER DEFAULT 0,
                total_time DECIMAL DEFAULT 0
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS user_tasks (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                task_type VARCHAR(20) NOT NULL, -- 'morning' or 'evening'
                task_id VARCHAR(50) NOT NULL,
                completed BOOLEAN DEFAULT FALSE,
                completed_date DATE DEFAULT CURRENT_DATE,
                UNIQUE(user_id, task_id, completed_date)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS user_sessions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                session_type VARCHAR(20) NOT NULL, -- 'morning' or 'evening'
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                duration INTEGER DEFAULT 0, -- in seconds
                session_date DATE DEFAULT CURRENT_DATE
            )
        `);

        console.log('✅ Database tables initialized successfully');
    } catch (error) {
        console.error('❌ Error initializing database:', error);
    }
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.sendStatus(401);
    }

    jwt.verify(token, process.env.JWT_SECRET || 'dailyboost-secret-key', (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// Routes

// Register user
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user already exists
        const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Create user
        const result = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, streak, completed_tasks, total_time, created_at',
            [name, email, hashedPassword]
        );

        const user = result.rows[0];
        
        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET || 'dailyboost-secret-key',
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'User created successfully',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                stats: {
                    streak: user.streak,
                    completedTasks: user.completed_tasks,
                    totalTime: parseFloat(user.total_time)
                },
                joinDate: user.created_at
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login user
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET || 'dailyboost-secret-key',
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                stats: {
                    streak: user.streak,
                    completedTasks: user.completed_tasks,
                    totalTime: parseFloat(user.total_time)
                },
                joinDate: user.created_at
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user profile
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, email, streak, completed_tasks, total_time, created_at FROM users WHERE id = $1',
            [req.user.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = result.rows[0];
        res.json({
            id: user.id,
            name: user.name,
            email: user.email,
            stats: {
                streak: user.streak,
                completedTasks: user.completed_tasks,
                totalTime: parseFloat(user.total_time)
            },
            joinDate: user.created_at
        });

    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update user profile
app.put('/api/profile', authenticateToken, async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || name.trim().length === 0) {
            return res.status(400).json({ error: 'Name is required' });
        }

        await pool.query(
            'UPDATE users SET name = $1 WHERE id = $2',
            [name.trim(), req.user.userId]
        );

        res.json({ message: 'Profile updated successfully' });

    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Save task completion
app.post('/api/tasks/complete', authenticateToken, async (req, res) => {
    try {
        const { taskType, taskId, completed } = req.body;

        if (!taskType || !taskId || typeof completed !== 'boolean') {
            return res.status(400).json({ error: 'Invalid task data' });
        }

        if (completed) {
            // Mark task as completed
            await pool.query(
                `INSERT INTO user_tasks (user_id, task_type, task_id, completed) 
                 VALUES ($1, $2, $3, $4) 
                 ON CONFLICT (user_id, task_id, completed_date) 
                 DO UPDATE SET completed = $4`,
                [req.user.userId, taskType, taskId, true]
            );

            // Update user stats
            await pool.query(
                'UPDATE users SET completed_tasks = completed_tasks + 1 WHERE id = $1',
                [req.user.userId]
            );
        } else {
            // Mark task as incomplete
            await pool.query(
                'DELETE FROM user_tasks WHERE user_id = $1 AND task_id = $2 AND completed_date = CURRENT_DATE',
                [req.user.userId, taskId]
            );

            // Update user stats
            await pool.query(
                'UPDATE users SET completed_tasks = GREATEST(completed_tasks - 1, 0) WHERE id = $1',
                [req.user.userId]
            );
        }

        res.json({ message: 'Task updated successfully' });

    } catch (error) {
        console.error('Task completion error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user's tasks for today
app.get('/api/tasks/today', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT task_id FROM user_tasks WHERE user_id = $1 AND completed = true AND completed_date = CURRENT_DATE',
            [req.user.userId]
        );

        const completedTasks = result.rows.map(row => row.task_id);
        res.json({ completedTasks });

    } catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Save session data
app.post('/api/sessions', authenticateToken, async (req, res) => {
    try {
        const { sessionType, duration } = req.body;

        if (!sessionType || typeof duration !== 'number') {
            return res.status(400).json({ error: 'Invalid session data' });
        }

        await pool.query(
            'INSERT INTO user_sessions (user_id, session_type, duration) VALUES ($1, $2, $3)',
            [req.user.userId, sessionType, duration]
        );

        // Update total time
        await pool.query(
            'UPDATE users SET total_time = total_time + $1 WHERE id = $2',
            [duration / 60, req.user.userId] // Convert seconds to minutes
        );

        res.json({ message: 'Session saved successfully' });

    } catch (error) {
        console.error('Session save error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update streak
app.post('/api/streak/update', authenticateToken, async (req, res) => {
    try {
        await pool.query(
            'UPDATE users SET streak = streak + 1 WHERE id = $1',
            [req.user.userId]
        );

        res.json({ message: 'Streak updated successfully' });

    } catch (error) {
        console.error('Streak update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
async function startServer() {
    await initDB();
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 DailyBoost server running on port ${PORT}`);
        console.log(`🌐 Open http://localhost:${PORT} to view the app`);
    });
}

startServer().catch(console.error);

module.exports = app;