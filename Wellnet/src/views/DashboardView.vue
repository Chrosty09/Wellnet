<!-- src/views/DashboardView.vue -->
<template>
  <div class="dashboard">
    <nav class="navbar">
      <div class="nav-brand">
        <img src="/logo.png" alt="WellNet" class="brand-logo" />
        <span class="brand-name">WellNet</span>
      </div>
      <div class="nav-user">
        <span>{{ authStore.user?.name || 'Invitado' }}</span>
        <button @click="handleLogout" class="btn-logout">Salir</button>
      </div>
    </nav>

    <div class="dashboard-content">
      <section class="welcome-card">
        <div>
          <p class="eyebrow">Bienestar y música</p>
          <h2>Bienvenido de nuevo</h2>
          <p class="lede">Tu espacio tranquilo para compartir, explorar playlists y cuidar tu salud mental.</p>
          <div class="welcome-actions">
            <button class="btn-primary" @click="showPostsModal = true">Crear publicación</button>
            <router-link to="/spotify" class="btn-ghost">Compartir en Spotify</router-link>
          </div>
        </div>
      </section>

      <section class="menu-grid">
        <router-link to="/chat" class="menu-card">
          <div class="icon">💬</div>
          <h3>Chat</h3>
          <p>Habla con nuestro acompañante virtual.</p>
        </router-link>
        <router-link to="/feed" class="menu-card">
          <div class="icon">📰</div>
          <h3>Feed</h3>
          <p>Explora el pulso de la comunidad.</p>
        </router-link>
        <router-link to="/spotify" class="menu-card">
          <div class="icon">🎧</div>
          <h3>Spotify</h3>
          <p>Comparte lo que estás escuchando.</p>
        </router-link>
        <button type="button" class="menu-card as-button" @click="showPostsModal = true">
          <div class="icon">📝</div>
          <h3>Nueva publicación</h3>
          <p>Comparte una actualización con todos.</p>
        </button>
      </section>

      <section class="recent-posts">
        <div class="section-header">
          <h3>Últimas publicaciones</h3>
          <button class="btn-link" @click="showPostsModal = true">+ Nueva</button>
        </div>

        <div v-if="posts.length" class="posts-list">
          <div v-for="post in posts" :key="post.id || post.created_at" class="post-card">
            <div class="post-header">
              <div>
                <strong>{{ getUserName(post.user_id) }}</strong>
                <span class="post-time">{{ formatDate(post.created_at) }}</span>
              </div>
            </div>
            <p class="post-content">{{ post.content }}</p>
            <div v-if="getSpotifyEmbedUrl(post.content)" class="spotify-embed">
              <iframe
                :src="getSpotifyEmbedUrl(post.content)"
                width="100%"
                height="152"
                frameborder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              ></iframe>
            </div>
            <div class="post-actions">
              <span>❤️ {{ post.likes?.length || 0 }} likes</span>
              <span>💬 {{ post.comments?.length || 0 }} comentarios</span>
            </div>
          </div>
        </div>
        <p v-else class="empty">Aún no hay publicaciones. Comparte el primer mensaje.</p>
      </section>
    </div>

    <div v-if="showPostsModal" class="modal" @click.self="showPostsModal = false">
      <div class="modal-content">
        <h3>Nueva Publicación</h3>
        <textarea
          v-model="newPostContent"
          placeholder="Comparte algo positivo..."
          rows="5"
        ></textarea>
        <div class="modal-actions">
          <button @click="showPostsModal = false" class="btn-cancel">Cancelar</button>
          <button @click="createPost" class="btn-submit">Publicar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { useAuthStore } from '@/stores/auth';
import { API_CONFIG } from '@/config';

const router = useRouter();
const authStore = useAuthStore();

const posts = ref([]);
const showPostsModal = ref(false);
const newPostContent = ref('');
const userNames = ref({});

const handleLogout = () => {
  authStore.logout();
  router.push('/');
};

const fetchUserName = async (userId) => {
  if (!userId || userNames.value[userId]) return userNames.value[userId];
  try {
    const { data } = await axios.get(`${API_CONFIG.BASE_URL}/api/users/${userId}`);
    if (data.success && data.data?.name) {
      userNames.value = { ...userNames.value, [userId]: data.data.name };
      return data.data.name;
    }
  } catch (error) {
    console.error('Error fetching user name:', error);
  }
  return undefined;
};

const hydrateUserNames = async (list) => {
  const ids = [...new Set((list || []).map((p) => p.user_id).filter(Boolean))];
  if (!ids.length) return;
  await Promise.all(ids.map((id) => fetchUserName(id)));
};

const loadPosts = async () => {
  try {
    const { data } = await axios.get(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.POSTS}`);
    if (data.success) {
      posts.value = data.data || [];
      await hydrateUserNames(posts.value);
    }
  } catch (error) {
    console.error('Error loading posts:', error);
  }
};

const createPost = async () => {
  if (!newPostContent.value.trim()) return;

  try {
    const { data } = await axios.post(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.POSTS}`,
      {
        user_id: authStore.user?.user_id,
        content: newPostContent.value
      }
    );

    if (data.success) {
      posts.value.unshift(data.data);
      newPostContent.value = '';
      showPostsModal.value = false;
      // Guardar el nombre del usuario si no está almacenado
      if (authStore.user?.user_id && authStore.user?.name) {
        userNames.value = {
          ...userNames.value,
          [authStore.user.user_id]: authStore.user.name
        };
      }
    }
  } catch (error) {
    console.error('Error creating post:', error);
  }
};

const getUserName = (userId) => {
  if (authStore.user?.user_id === userId) return 'Tú';
  return userNames.value[userId] || 'Usuario';
};

const getSpotifyEmbedUrl = (text = '') => {
  const match = text.match(/https?:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]+)/i);
  if (!match?.[1]) return '';
  return `https://open.spotify.com/embed/track/${match[1]}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-MX', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

onMounted(() => {
  authStore.restoreSession();
  loadPosts();
});
</script>

<style scoped>
.dashboard {
  min-height: 100vh;
  background: var(--gray-50);
  color: var(--ink);
}

.navbar {
  background: rgba(255, 255, 255, 0.9);
  padding: 15px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(6px);
  position: sticky;
  top: 0;
  z-index: 10;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-logo {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
}

.brand-name {
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 15px;
  color: var(--muted);
}

.btn-logout {
  padding: 8px 18px;
  background: #d65f5f;
  color: #fff;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
  transition: background 0.2s ease;
}

.btn-logout:hover {
  background: #c25555;
}

.dashboard-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 30px 20px 60px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.welcome-card {
  background: linear-gradient(135deg, rgba(201, 181, 156, 0.9), rgba(217, 207, 199, 0.95));
  color: var(--ink);
  padding: 40px 34px;
  border-radius: 18px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(47, 42, 36, 0.08);
}

.eyebrow {
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 8px;
}

.welcome-card h2 {
  margin: 0 0 10px 0;
  font-size: 32px;
  color: var(--ink);
}

.lede {
  margin-bottom: 20px;
  color: var(--muted);
}

.welcome-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 10px;
}

.btn-primary,
.btn-ghost,
.btn-link {
  border: none;
  cursor: pointer;
  font-weight: 700;
  border-radius: 12px;
  transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.btn-primary {
  background: var(--primary);
  color: var(--ink);
  padding: 12px 18px;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.08);
}

.btn-primary:hover {
  background: var(--primary-dark);
  transform: translateY(-1px);
}

.btn-ghost {
  background: rgba(255, 255, 255, 0.6);
  color: var(--ink);
  padding: 12px 18px;
  border: 1px solid rgba(47, 42, 36, 0.12);
}

.btn-ghost:hover {
  background: rgba(255, 255, 255, 0.8);
}

.btn-link {
  background: transparent;
  color: var(--muted);
  padding: 8px 10px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 18px;
}

.menu-card {
  background: rgba(255, 255, 255, 0.9);
  padding: 24px 20px;
  border-radius: 14px;
  text-align: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(47, 42, 36, 0.08);
  color: inherit;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.menu-card.as-button {
  width: 100%;
  border: none;
  cursor: pointer;
}

.menu-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.12);
  border-color: rgba(47, 42, 36, 0.16);
}

.menu-card .icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.menu-card h3 {
  margin: 8px 0;
  color: var(--ink);
  font-size: 18px;
}

.menu-card p {
  color: var(--muted);
  margin: 0;
  font-size: 14px;
}

.recent-posts {
  background: rgba(255, 255, 255, 0.9);
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(47, 42, 36, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h3 {
  margin: 0;
  color: var(--ink);
  font-size: 20px;
}

.empty {
  color: var(--muted);
  margin: 10px 0 0 0;
}

.post-card {
  background: rgba(255, 255, 255, 0.95);
  padding: 18px;
  border-radius: 12px;
  margin-bottom: 12px;
  box-shadow: inset 0 0 0 1px rgba(47, 42, 36, 0.06);
}

.post-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
  color: var(--muted);
}

.post-time {
  color: var(--gray-500);
  margin-left: 8px;
}

.post-content {
  margin: 10px 0;
  line-height: 1.6;
  color: var(--gray-700);
  font-size: 15px;
}

.post-actions {
  display: flex;
  gap: 16px;
  font-size: 14px;
  color: var(--gray-600);
}

.spotify-embed {
  margin: 12px 0;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(47, 42, 36, 0.06);
}

.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: rgba(255, 255, 255, 0.98);
  padding: 26px;
  border-radius: 16px;
  max-width: 600px;
  width: 100%;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.12);
  border: 1px solid rgba(47, 42, 36, 0.08);
}

.modal-content h3 {
  margin-top: 0;
  color: var(--ink);
  font-size: 22px;
  margin-bottom: 12px;
}

.modal-content textarea {
  width: 100%;
  padding: 14px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  font-family: inherit;
  font-size: 15px;
  resize: vertical;
  min-height: 120px;
  background: var(--gray-50);
  color: var(--ink);
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
  justify-content: flex-end;
}

.btn-cancel,
.btn-submit {
  padding: 12px 18px;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-weight: 700;
  font-size: 15px;
}

.btn-cancel {
  background: var(--gray-200);
  color: var(--ink);
}

.btn-submit {
  background: var(--primary);
  color: var(--ink);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08);
}

.btn-submit:hover {
  background: var(--primary-dark);
}

@media (max-width: 1024px) {
  .dashboard-content {
    padding: 20px 16px 50px;
  }
}

@media (max-width: 768px) {
  .navbar {
    padding: 12px 16px;
  }

  .brand-name {
    font-size: 20px;
  }

  .nav-user span {
    display: none;
  }

  .welcome-card {
    padding: 28px 24px;
  }

  .menu-grid {
    grid-template-columns: 1fr;
  }

  .recent-posts {
    padding: 18px;
  }
}
</style>