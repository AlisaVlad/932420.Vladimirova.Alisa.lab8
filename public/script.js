let page = 1;

document.getElementById('theme-toggle-btn').onclick = () => {
    document.body.classList.toggle('dark-theme');
};

async function loadPosts() {
    const res = await fetch(`/api/posts?page=${page}&limit=3`);
    const data = await res.json();

    document.getElementById('page-info').textContent = `Страница ${data.page} из ${data.totalPages}`;
    document.getElementById('prev-btn').disabled = page <= 1;
    document.getElementById('next-btn').disabled = page >= data.totalPages;

    const list = document.getElementById('posts-list');
    list.innerHTML = '';

    data.posts.forEach(post => {
        const card = document.createElement('div');
        card.className = 'post-card';

        const title = document.createElement('h3');
        title.textContent = post.title;

        const preview = document.createElement('p');
        preview.textContent = post.content.length > 120 ? post.content.slice(0, 120) + '...' : post.content;

        const count = document.createElement('p');
        const countBold = document.createElement('b');
        countBold.textContent = `Комментариев: ${post.comments_count}`;
        count.appendChild(countBold);

        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = 'Комментарии';

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Изменить';
        editBtn.style.marginLeft = '6px';
        editBtn.onclick = () => editPost(post.id, post.title, post.content);

        const delBtn = document.createElement('button');
        delBtn.textContent = 'Удалить';
        delBtn.style.marginLeft = '6px';
        delBtn.onclick = () => deletePost(post.id);

        const pocket = document.createElement('div');
        pocket.className = 'comments-pocket hidden';

        toggleBtn.onclick = () => togglePocket(post.id, pocket);

        card.append(title, preview, count, toggleBtn, editBtn, delBtn, pocket);
        list.appendChild(card);
    });
}

async function togglePocket(postId, pocket) {
    if (!pocket.classList.contains('hidden')) {
        pocket.classList.add('hidden');
        return;
    }

    const res = await fetch(`/api/posts/${postId}`);
    const post = await res.json();

    pocket.innerHTML = '';

    const commentsTitle = document.createElement('h4');
    commentsTitle.textContent = 'Комментарии:';
    const commentsContainer = document.createElement('div');

    if (post.comments.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'Комментариев пока нет. Напишите первый!';
        commentsContainer.appendChild(empty);
    } else {
        post.comments.forEach(c => {
            const item = document.createElement('div');
            item.className = 'comment-item';
            item.textContent = `${c.author}: ${c.text}`;
            commentsContainer.appendChild(item);
        });

        const invite = document.createElement('p');
        invite.textContent = 'Напишите свой комментарий!';
        commentsContainer.appendChild(invite);
    }

    const form = document.createElement('form');
    form.className = 'pocket-form';

    const authorInput = document.createElement('input');
    authorInput.type = 'text';
    authorInput.placeholder = 'Ваше имя (необязательно)';

    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.placeholder = 'Напишите комментарий...';
    textInput.required = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'Отправить комментарий';

    form.onsubmit = async (e) => {
        e.preventDefault();
        const author = authorInput.value.trim();
        const text = textInput.value.trim();
        if (!text) return alert('Комментарий не может быть пустым!');

        const postRes = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ author, text })
        });

        if (!postRes.ok) {
            const errData = await postRes.json();
            return alert('Ошибка: ' + (errData.error || 'не удалось отправить'));
        }

        await loadPosts();
        const updatedCard = [...document.querySelectorAll('.post-card')].find(
            c => c.querySelector('h3').textContent === post.title
        );
        if (updatedCard) {
            updatedCard.querySelector('button').click();
        }
    };

    form.append(authorInput, textInput, submitBtn);
    pocket.append(commentsTitle, commentsContainer, form);
    pocket.classList.remove('hidden');
}


document.getElementById('post-form').onsubmit = async (e) => {
    e.preventDefault();
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();

    await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
    });

    e.target.reset();
    page = 1;
    loadPosts();
};

async function editPost(id, oldTitle, oldContent) {
    const title = prompt('Новый заголовок:', oldTitle);
    const content = prompt('Новый текст:', oldContent);
    if (!title || !content) return;

    await fetch(`/api/posts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
    });
    loadPosts();
}

async function deletePost(id) {
    if (!confirm('Удалить пост?')) return;
    await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    loadPosts();
}

document.getElementById('prev-btn').onclick = () => { page--; loadPosts(); };
document.getElementById('next-btn').onclick = () => { page++; loadPosts(); };

loadPosts();
