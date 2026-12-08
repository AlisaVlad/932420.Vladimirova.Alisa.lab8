const express = require('express');
const path = require('path');
const blogDb = require('./blogDB');

const app = express();
const PORT = 3000;

app.use(express.static('public'));
app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'blog.html'));
});

app.get('/api/posts', async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 3;
        const data = await blogDb.getPosts(page, limit);
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/posts/:id', async (req, res) => {
    try {
        const post = await blogDb.getPostById(Number(req.params.id));
        if (!post) return res.status(404).json({ error: 'Пост не найден' });
        res.json(post);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/posts', async (req, res) => {
    try {
        const { title, content } = req.body;
        if (!title || !title.trim() || !content || !content.trim()) {
            return res.status(400).json({ error: 'Заполните заголовок и текст' });
        }
        const post = await blogDb.createPost(title.trim(), content.trim());
        res.status(201).json(post);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка создания поста' });
    }
});

app.put('/api/posts/:id', async (req, res) => {
    try {
        const { title, content } = req.body;
        if (!title || !title.trim() || !content || !content.trim()) {
            return res.status(400).json({ error: 'Заполните заголовок и текст' });
        }
        const updated = await blogDb.updatePost(Number(req.params.id), title.trim(), content.trim());
        if (!updated) return res.status(404).json({ error: 'Пост не найден' });
        res.json({ message: 'Пост обновлён' });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка обновления поста' });
    }
});

app.delete('/api/posts/:id', async (req, res) => {
    try {
        const deleted = await blogDb.deletePost(Number(req.params.id));
        if (!deleted) return res.status(404).json({ error: 'Пост не найден' });
        res.json({ message: 'Пост удалён' });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка удаления поста' });
    }
});

app.post('/api/posts/:id/comments', async (req, res) => {
    try {
        const postId = Number(req.params.id);
        const { author, text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Комментарий не может быть пустым' });
        }

        const safeAuthor = (author && author.trim()) ? author.trim() : 'Гость';
        const comment = await blogDb.addComment(postId, safeAuthor, text.trim());
        res.status(201).json(comment);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка добавления комментария' });
    }
});

app.listen(PORT, () => {
    console.log('Сервер запущен: http://localhost:3000');
});
