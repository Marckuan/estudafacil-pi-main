const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();

// Configurações
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// Banco de dados
const db = new sqlite3.Database('database.sqlite');

// Criar tabelas
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// Rota de teste - ESSENCIAL
app.get('/api/test', (req, res) => {
    res.json({ message: '✅ API FUNCIONANDO!', status: 'OK' });
});

// Rota de registro
app.post('/api/register', (req, res) => {
    console.log('📝 Cadastro:', req.body);
    const { name, email, password } = req.body;
    
    const sql = `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`;
    db.run(sql, [name, email, password], function(err) {
        if (err) {
            return res.status(400).json({ error: 'Email já existe' });
        }
        res.json({ user: { id: this.lastID, name, email } });
    });
});

// Rota de login
app.post('/api/login', (req, res) => {
    console.log('🔐 Login:', req.body.email);
    const { email, password } = req.body;
    
    const sql = `SELECT * FROM users WHERE email = ? AND password = ?`;
    db.get(sql, [email, password], (err, row) => {
        if (err || !row) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        res.json({ user: { id: row.id, name: row.name, email: row.email } });
    });
});

// Iniciar servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log('🚀 SERVIDOR RODANDO NA PORTA ' + PORT);
    console.log('📊 http://localhost:3000');
    console.log('✅ /api/test - Rota de teste');
    console.log('✅ /api/register - Cadastro');
    console.log('✅ /api/login - Login');
});