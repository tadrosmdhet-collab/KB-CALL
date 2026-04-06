const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET_KEY = process.env.SECRET_KEY || 'your_secret_key';

app.use(cors());
app.use(bodyParser.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Access Denied' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid Token' });
        req.user = user;
        next();
    });
};

// --- AUTH ROUTES ---
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
        if (err || !user) return res.status(400).json({ message: 'User not found' });
        
        const validPassword = bcrypt.compareSync(password, user.password);
        if (!validPassword) return res.status(400).json({ message: 'Invalid password' });

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '1h' });
        res.json({ token, role: user.role });
    });
});

// --- PROVINCES & DISTRICTS ---
app.get('/api/provinces', (req, res) => {
    db.all(`SELECT * FROM provinces`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/api/districts/:province_id', (req, res) => {
    db.all(`SELECT * FROM districts WHERE province_id = ?`, [req.params.province_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- OFFICES ---
app.post('/api/offices', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const { district_id, name, code, address, lat, lng } = req.body;
    db.run(`INSERT INTO offices (district_id, name, code, address, lat, lng) VALUES (?, ?, ?, ?, ?, ?)`,
        [district_id, name, code, address, lat, lng], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, message: 'Office created' });
        });
});

app.get('/api/offices', (req, res) => {
    db.all(`SELECT offices.*, districts.name as district_name, provinces.name as province_name 
            FROM offices 
            JOIN districts ON offices.district_id = districts.id
            JOIN provinces ON districts.province_id = provinces.id`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- SHIPMENT TYPES & CHECK ---
app.get('/api/shipment-types', (req, res) => {
    db.all(`SELECT * FROM shipment_types`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/shipment-check', authenticateToken, (req, res) => {
    const { type_id } = req.body;
    db.get(`SELECT * FROM shipment_types WHERE id = ?`, [type_id], (err, type) => {
        if (err || !type) return res.status(404).json({ message: 'Type not found' });
        
        let status = 'allowed';
        if (type.is_allowed === 0) status = 'blocked';
        else if (type.requires_review === 1) status = 'pending_review';

        // Log the attempt
        db.run(`INSERT INTO shipment_logs (user_id, shipment_type_id, status) VALUES (?, ?, ?)`,
            [req.user.id, type_id, status]);

        res.json({ status, message: type.notes || '' });
    });
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM notifications WHERE status = 'active' ORDER BY created_at DESC`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/notifications', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const { title, content, priority } = req.body;
    db.run(`INSERT INTO notifications (title, content, priority) VALUES (?, ?, ?)`,
        [title, content, priority], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID });
        });
});

// --- TRAINING ---
app.get('/api/training-scripts', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM training_scripts`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- USERS MANAGEMENT (ADMIN ONLY) ---
app.get('/api/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    db.all(`SELECT id, username, full_name, phone, role, status, permissions, created_at FROM users`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const { username, password, full_name, phone, role, permissions } = req.body;
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    db.run(`INSERT INTO users (username, password, full_name, phone, role, permissions) VALUES (?, ?, ?, ?, ?, ?)`,
        [username, hashedPassword, full_name, phone, role, JSON.stringify(permissions)], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, message: 'User created' });
        });
});

app.put('/api/users/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const { full_name, phone, role, status, permissions, password } = req.body;
    
    let query = `UPDATE users SET full_name = ?, phone = ?, role = ?, status = ?, permissions = ?`;
    let params = [full_name, phone, role, status, JSON.stringify(permissions)];

    if (password) {
        query += `, password = ?`;
        params.push(bcrypt.hashSync(password, 10));
    }

    query += ` WHERE id = ?`;
    params.push(req.params.id);

    db.run(query, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'User updated' });
    });
});

app.delete('/api/users/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    db.run(`DELETE FROM users WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'User deleted' });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
