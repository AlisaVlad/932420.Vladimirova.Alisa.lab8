const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'blog.db'));

db.serialize(() => {
    db.run('PRAGMA foreign_keys = ON');

    db.run(`
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            published_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            author TEXT NOT NULL,
            text TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
        )
    `);

    db.get('SELECT COUNT(*) AS count FROM posts', (err, row) => {
        if (!err && row.count === 0) {
            db.run('INSERT INTO posts (title, content) VALUES (?, ?)', [
                'Как начать сортировать мусор дома',
                'Начните с малого: выделите отдельную коробку для макулатуры и пакет для пластика.'
            ]);
            db.run('INSERT INTO posts (title, content) VALUES (?, ?)', [
                'Осознанное потребление и свопы',
                'Гаражки и своп-вечеринки помогают дать вещам вторую жизнь без вреда для природы.'
            ]);
        }
    });
});

function getPosts(page = 1, limit = 3) {
    const offset = (page - 1) * limit;
    return new Promise((resolve, reject) => {
        db.get('SELECT COUNT(*) AS total FROM posts', (err, countRow) => {
            if (err) return reject(err);

            const sql = `
                SELECT p.*, COUNT(c.id) AS comments_count
                FROM posts p
                LEFT JOIN comments c ON p.id = c.post_id
                GROUP BY p.id
                ORDER BY p.published_at DESC, p.id DESC
                LIMIT ? OFFSET ?
            `;
            db.all(sql, [limit, offset], (err, rows) => {
                if (err) reject(err);
                else resolve({
                    posts: rows,
                    page,
                    totalPages: Math.max(1, Math.ceil(countRow.total / limit))
                });
            });
        });
    });
}

function getPostById(id) {
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM posts WHERE id = ?', [id], (err, post) => {
            if (err || !post) return resolve(null);

            db.all('SELECT * FROM comments WHERE post_id = ? ORDER BY id ASC', [id], (err, comments) => {
                if (err) reject(err);
                else resolve({ ...post, comments });
            });
        });
    });
}

function createPost(title, content) {
    return new Promise((resolve, reject) => {
        db.run('INSERT INTO posts (title, content) VALUES (?, ?)', [title, content], function (err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, title, content });
        });
    });
}

function updatePost(id, title, content) {
    return new Promise((resolve, reject) => {
        db.run('UPDATE posts SET title = ?, content = ? WHERE id = ?', [title, content, id], function (err) {
            if (err) reject(err);
            else resolve(this.changes > 0);
        });
    });
}

function deletePost(id) {
    return new Promise((resolve, reject) => {
        db.run('DELETE FROM posts WHERE id = ?', [id], function (err) {
            if (err) reject(err);
            else resolve(this.changes > 0);
        });
    });
}

function addComment(postId, author, text) {
    return new Promise((resolve, reject) => {
        db.run('INSERT INTO comments (post_id, author, text) VALUES (?, ?, ?)', [postId, author, text], function (err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, post_id: postId, author, text });
        });
    });
}

module.exports = { getPosts, getPostById, createPost, updatePost, deletePost, addComment };
