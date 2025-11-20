const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Servir arquivos estáticos da pasta frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Banco de dados
const db = new sqlite3.Database('database.sqlite', (err) => {
    if (err) {
        console.error('❌ Erro ao conectar com o banco:', err.message);
    } else {
        console.log('✅ Conectado ao banco de dados SQLite.');
    }
});

// Criar tabelas
db.serialize(() => {
    // Tabela de usuários
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de disciplinas
    db.run(`CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        color TEXT DEFAULT '#007bff',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`);

    // Tabela de tarefas
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        due_date DATE NOT NULL,
        due_time TIME,
        completed BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (subject_id) REFERENCES subjects (id) ON DELETE CASCADE
    )`);
});

// =============================================
// ROTA PRINCIPAL - SERVIR O FRONTEND
// =============================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

// =============================================
// ROTAS DA API
// =============================================

// Rota de teste
app.get('/api/test', (req, res) => {
    res.json({ message: '✅ API EstudaFácil funcionando!', timestamp: new Date() });
});

// =============================================
// AUTENTICAÇÃO
// =============================================

// Registrar usuário
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }

    const sql = `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`;
    db.run(sql, [name, email, password], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'Email já cadastrado' });
            }
            return res.status(500).json({ error: 'Erro interno do servidor' });
        }

        res.json({
            user: {
                id: this.lastID,
                name: name,
                email: email
            }
        });
    });
});

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    const sql = `SELECT id, name, email, created_at FROM users WHERE email = ? AND password = ?`;
    db.get(sql, [email, password], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Erro interno do servidor' });
        }

        if (!row) {
            return res.status(401).json({ error: 'Email ou senha inválidos' });
        }

        res.json({ user: row });
    });
});

// =============================================
// DISCIPLINAS
// =============================================

// Listar disciplinas do usuário
app.get('/api/users/:userId/subjects', (req, res) => {
    const userId = req.params.userId;

    const sql = `SELECT * FROM subjects WHERE user_id = ? ORDER BY created_at DESC`;
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar disciplinas' });
        }
        res.json({ subjects: rows });
    });
});

// Criar disciplina
app.post('/api/users/:userId/subjects', (req, res) => {
    const userId = req.params.userId;
    const { name, color } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Nome da disciplina é obrigatório' });
    }

    const sql = `INSERT INTO subjects (user_id, name, color) VALUES (?, ?, ?)`;
    db.run(sql, [userId, name, color || '#007bff'], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar disciplina' });
        }

        res.json({
            subject: {
                id: this.lastID,
                user_id: userId,
                name: name,
                color: color || '#007bff',
                created_at: new Date().toISOString()
            }
        });
    });
});

// Atualizar disciplina
app.put('/api/users/:userId/subjects/:subjectId', (req, res) => {
    const { userId, subjectId } = req.params;
    const { name, color } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Nome da disciplina é obrigatório' });
    }

    const sql = `UPDATE subjects SET name = ?, color = ? WHERE id = ? AND user_id = ?`;
    db.run(sql, [name, color, subjectId, userId], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar disciplina' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Disciplina não encontrada' });
        }

        res.json({ message: 'Disciplina atualizada com sucesso' });
    });
});

// Deletar disciplina
app.delete('/api/users/:userId/subjects/:subjectId', (req, res) => {
    const { userId, subjectId } = req.params;

    const sql = `DELETE FROM subjects WHERE id = ? AND user_id = ?`;
    db.run(sql, [subjectId, userId], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao deletar disciplina' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Disciplina não encontrada' });
        }

        res.json({ message: 'Disciplina deletada com sucesso' });
    });
});

// =============================================
// TAREFAS
// =============================================

// Listar tarefas da disciplina
app.get('/api/subjects/:subjectId/tasks', (req, res) => {
    const subjectId = req.params.subjectId;

    const sql = `SELECT * FROM tasks WHERE subject_id = ? ORDER BY due_date ASC, due_time ASC`;
    db.all(sql, [subjectId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar tarefas' });
        }
        res.json({ tasks: rows });
    });
});

// Criar tarefa
app.post('/api/subjects/:subjectId/tasks', (req, res) => {
    const subjectId = req.params.subjectId;
    const { title, description, due_date, due_time, completed } = req.body;

    if (!title || !due_date) {
        return res.status(400).json({ error: 'Título e data são obrigatórios' });
    }

    const sql = `INSERT INTO tasks (subject_id, title, description, due_date, due_time, completed) 
                 VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [subjectId, title, description || '', due_date, due_time || '12:00', completed || false], 
    function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar tarefa' });
        }

        res.json({
            task: {
                id: this.lastID,
                subject_id: subjectId,
                title: title,
                description: description || '',
                due_date: due_date,
                due_time: due_time || '12:00',
                completed: completed || false,
                created_at: new Date().toISOString()
            }
        });
    });
});

// Atualizar tarefa
app.put('/api/subjects/:subjectId/tasks/:taskId', (req, res) => {
    const { subjectId, taskId } = req.params;
    const { title, description, due_date, due_time, completed } = req.body;

    if (!title || !due_date) {
        return res.status(400).json({ error: 'Título e data são obrigatórios' });
    }

    const sql = `UPDATE tasks SET title = ?, description = ?, due_date = ?, due_time = ?, completed = ? 
                 WHERE id = ? AND subject_id = ?`;
    
    db.run(sql, [title, description, due_date, due_time, completed, taskId, subjectId], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar tarefa' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Tarefa não encontrada' });
        }

        res.json({ message: 'Tarefa atualizada com sucesso' });
    });
});

// Deletar tarefa
app.delete('/api/subjects/:subjectId/tasks/:taskId', (req, res) => {
    const { subjectId, taskId } = req.params;

    const sql = `DELETE FROM tasks WHERE id = ? AND subject_id = ?`;
    db.run(sql, [taskId, subjectId], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao deletar tarefa' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Tarefa não encontrada' });
        }

        res.json({ message: 'Tarefa deletada com sucesso' });
    });
});

// =============================================
// PERFIL DO USUÁRIO
// =============================================

// Atualizar perfil
app.put('/api/users/:userId', (req, res) => {
    const userId = req.params.userId;
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: 'Nome e email são obrigatórios' });
    }

    const sql = `UPDATE users SET name = ?, email = ? WHERE id = ?`;
    db.run(sql, [name, email, userId], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'Email já está em uso' });
            }
            return res.status(500).json({ error: 'Erro ao atualizar perfil' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        // Buscar usuário atualizado
        db.get(`SELECT id, name, email FROM users WHERE id = ?`, [userId], (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Erro ao buscar usuário' });
            }
            res.json({ user: row });
        });
    });
});

// Alterar senha
app.put('/api/users/:userId/password', (req, res) => {
    const userId = req.params.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Senha atual e nova senha são obrigatórias' });
    }

    // Verificar senha atual
    const checkSql = `SELECT id FROM users WHERE id = ? AND password = ?`;
    db.get(checkSql, [userId, currentPassword], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Erro interno do servidor' });
        }

        if (!row) {
            return res.status(401).json({ error: 'Senha atual incorreta' });
        }

        // Atualizar senha
        const updateSql = `UPDATE users SET password = ? WHERE id = ?`;
        db.run(updateSql, [newPassword, userId], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erro ao alterar senha' });
            }

            res.json({ message: 'Senha alterada com sucesso' });
        });
    });
});

// Deletar conta
app.delete('/api/users/:userId', (req, res) => {
    const userId = req.params.userId;
    const { password } = req.body;

    if (!password) {
        return res.status(400).json({ error: 'Senha é obrigatória para deletar a conta' });
    }

    // Verificar senha
    const checkSql = `SELECT id FROM users WHERE id = ? AND password = ?`;
    db.get(checkSql, [userId, password], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Erro interno do servidor' });
        }

        if (!row) {
            return res.status(401).json({ error: 'Senha incorreta' });
        }

        // Deletar usuário (as tarefas e disciplinas serão deletadas em cascata)
        const deleteSql = `DELETE FROM users WHERE id = ?`;
        db.run(deleteSql, [userId], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Erro ao deletar conta' });
            }

            res.json({ message: 'Conta deletada com sucesso' });
        });
    });
});

// =============================================
// ROTA CATCH-ALL PARA O FRONTEND
// =============================================

// Esta rota deve ser a ÚLTIMA no arquivo
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

// =============================================
// INICIALIZAÇÃO DO SERVIDOR
// =============================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('🚀 ========================================');
    console.log('🚀 Servidor EstudaFácil iniciado!');
    console.log('🚀 ========================================');
    console.log('📡 Servidor rodando em: http://localhost:' + PORT);
    console.log('📍 Frontend: http://localhost:' + PORT);
    console.log('📍 API: http://localhost:' + PORT + '/api/');
    console.log('🚀 ========================================');
    console.log('💡 Use Ctrl+C para parar o servidor');
    console.log('🚀 ========================================');
});