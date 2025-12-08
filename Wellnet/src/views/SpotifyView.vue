<!-- src/views/SpotifyView.vue -->
<template>
  <div class="spotify-view">
    <nav class="navbar">
      <button @click="$router.back()" class="btn-back">← Volver</button>
      <h1>🎵 Buscar Música</h1>
    </nav>

    <div class="spotify-container">
      <div class="search-box">
        <input 
          v-model="searchQuery"
          @keyup.enter="searchMusic"
          type="text" 
          placeholder="Buscar canciones o artistas..."
        />
        <button @click="searchMusic" :disabled="!searchQuery.trim()">
          Buscar 🔍
        </button>
      </div>

      <div v-if="selectedTrack" class="post-box">
        <div class="post-header">
          <div>
            <strong>{{ selectedTrack.name }}</strong>
            <div class="post-sub">{{ selectedTrack.artists?.map(a => a.name).join(', ') }}</div>
          </div>
          <a
            v-if="selectedTrack.external_urls?.spotify || selectedTrack.album?.external_urls?.spotify"
            :href="selectedTrack.external_urls?.spotify || selectedTrack.album?.external_urls?.spotify"
            target="_blank"
            rel="noopener"
          >Abrir en Spotify ↗</a>
        </div>
        <div v-if="getEmbedUrl(selectedTrack)" class="embed-player">
          <iframe
            :src="getEmbedUrl(selectedTrack)"
            width="100%"
            height="152"
            frameborder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          ></iframe>
        </div>
        <textarea
          v-model="postContent"
          rows="3"
          placeholder="Escribe algo sobre esta canción"
        ></textarea>
        <div class="post-actions">
          <button class="btn-secondary" @click="selectedTrack = null; postContent = ''">Cancelar</button>
          <button class="btn-primary" @click="submitPost" :disabled="posting">
            {{ posting ? 'Publicando...' : 'Publicar' }}
          </button>
        </div>
      </div>

      <div v-if="loading" class="loading">Buscando...</div>

      <div v-else-if="results.length > 0" class="results-grid">
        <div v-for="track in results" :key="track.id" class="track-card">
          <img 
            :src="track.album?.images?.[0]?.url || '/placeholder.png'" 
            :alt="track.name"
            class="album-cover"
          />
          <div class="track-info">
            <h3>{{ track.name }}</h3>
            <p>{{ track.artists?.map(a => a.name).join(', ') }}</p>
            <a
              v-if="track.external_urls?.spotify || track.album?.external_urls?.spotify"
              :href="track.external_urls?.spotify || track.album?.external_urls?.spotify"
              target="_blank"
              rel="noopener"
              class="track-link"
            >
              Abrir en Spotify ↗
            </a>
          </div>
          <div class="track-actions">
            <button
              @click="shareTrack(track)"
              class="btn-share"
              :disabled="!(track.external_urls?.spotify || track.album?.external_urls?.spotify)"
              :title="!(track.external_urls?.spotify || track.album?.external_urls?.spotify) ? 'Esta pista no trae enlace de Spotify' : ''"
            >
              Compartir 📤
            </button>
            <button
              @click="startPost(track)"
              class="btn-post"
              :disabled="!(track.external_urls?.spotify || track.album?.external_urls?.spotify)"
            >
              Crear post ✏️
            </button>
            <button
              @click="togglePreview(track)"
              class="btn-preview"
              :disabled="!track.id"
            >
              {{ previewTrackId === track.id ? 'Ocultar preview' : 'Preview ▶️' }}
            </button>
          </div>
          <div v-if="previewTrackId === track.id && getEmbedUrl(track)" class="embed-player">
            <iframe
              :src="getEmbedUrl(track)"
              width="100%"
              height="152"
              frameborder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  </div>

  <transition name="toast-fade">
    <div v-if="toast.show" class="toast" :class="`toast--${toast.type}`">
      {{ toast.message }}
    </div>
  </transition>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { API_CONFIG } from '@/config';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();

const searchQuery = ref('');
const results = ref([]);
const loading = ref(false);
const selectedTrack = ref(null);
const postContent = ref('');
const posting = ref(false);
const previewTrackId = ref(null);

const toast = ref({ show: false, message: '', type: 'info' });
const showToast = (message, type = 'info', duration = 2500) => {
  toast.value = { show: true, message, type };
  setTimeout(() => {
    toast.value.show = false;
  }, duration);
};

const searchMusic = async () => {
  if (!searchQuery.value.trim()) return;

  loading.value = true;
  try {
    const response = await axios.get(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SPOTIFY_SEARCH}`,
      { params: { q: searchQuery.value, type: 'track' } }
    );

    if (response.data.success) {
      results.value = response.data.data?.tracks?.items || [];
      console.log('Spotify API raw items:', response.data.data?.tracks?.items);
      showToast('Resultados actualizados');
    }
  } catch (error) {
    console.error('Error searching music:', error);
    showToast('Error al buscar música', 'error');
  } finally {
    loading.value = false;
  }
};

const shareTrack = async (track) => {
  const spotifyUrl = track?.external_urls?.spotify || track?.album?.external_urls?.spotify;
  if (!spotifyUrl) {
    showToast('No se encontró el enlace de Spotify para esta canción', 'error');
    return;
  }

  const payload = {
    track_id: track.id,
    track_name: track.name,
    artists: track.artists?.map(a => a.name) || [],
    spotify_url: spotifyUrl
  };

  try {
    await axios.post(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SPOTIFY_SHARE}`,
      payload,
      {
        headers: authStore.accessToken
          ? { Authorization: `Bearer ${authStore.accessToken}` }
          : undefined
      }
    );

    // Feedback rápido de que se guardó
    console.log('Share guardado en backend:', payload);

    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(spotifyUrl);
      showToast('Enlace copiado al portapapeles', 'success');
    } else {
      showToast(`Comparte este enlace: ${spotifyUrl}`, 'info', 4000);
    }
  } catch (error) {
    console.error('Error compartiendo canción:', error);
    showToast('No se pudo compartir la canción', 'error');
  }
};

const startPost = (track) => {
  const spotifyUrl = track?.external_urls?.spotify || track?.album?.external_urls?.spotify;
  const artists = track.artists?.map(a => a.name).join(', ') || 'Artista desconocido';
  selectedTrack.value = track;
  postContent.value = `Estoy escuchando "${track.name}" de ${artists}. Escúchala aquí: ${spotifyUrl || ''}`.trim();
};

const getEmbedUrl = (track) => {
  const id = track?.id;
  if (!id) return '';
  return `https://open.spotify.com/embed/track/${id}`;
};

const togglePreview = (track) => {
  if (!track?.id) return;
  previewTrackId.value = previewTrackId.value === track.id ? null : track.id;
};

const submitPost = async () => {
  if (!authStore.user?.user_id) {
    showToast('Debes iniciar sesión para publicar.', 'error');
    return;
  }
  if (!postContent.value.trim()) {
    showToast('El contenido no puede estar vacío.', 'error');
    return;
  }

  posting.value = true;
  try {
    const res = await axios.post(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.POSTS}`,
      {
        user_id: authStore.user.user_id,
        content: postContent.value.trim()
      }
    );
    if (res.data?.success) {
      showToast('Post publicado', 'success');
    } else {
      showToast(res.data?.error || 'Error al publicar', 'error');
      return;
    }
    selectedTrack.value = null;
    postContent.value = '';
  } catch (error) {
    console.error('Error creando post:', error);
    showToast('No se pudo publicar el post', 'error');
  } finally {
    posting.value = false;
  }
};
</script>

<style scoped>
.spotify-view {
  min-height: 100vh;
  background: var(--gray-50);
}

.navbar {
  background: var(--gray-100);
  padding: 15px 30px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.btn-back {
  padding: 10px 20px;
  background: var(--gray-200);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
}

.btn-back:hover {
  background: var(--gray-300);
}

.navbar h1 {
  margin: 0;
  flex: 1;
  color: var(--ink);
  font-size: 22px;
}

.spotify-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 30px 20px;
}

.search-box {
  display: flex;
  gap: 15px;
  margin-bottom: 40px;
  max-width: 700px; /* ← Centrar búsqueda */
  margin-left: auto;
  margin-right: auto;
}

.search-box input {
  flex: 1;
  padding: 15px 20px;
  border: 2px solid var(--gray-200);
  border-radius: 12px;
  font-size: 16px;
  transition: border-color 0.2s;
}

.search-box input:focus {
  outline: none;
  border-color: var(--primary);
}

.search-box button {
  padding: 15px 35px;
  background: var(--primary);
  color: var(--ink);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-weight: bold;
  font-size: 16px;
  transition: background 0.2s;
}

.search-box button:hover:not(:disabled) {
  background: var(--primary-dark);
}

.search-box button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.post-box {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  margin: 0 auto 24px;
  max-width: 700px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}

.post-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.post-sub {
  color: #6b7280;
  font-size: 14px;
}

.post-box textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  font-size: 14px;
  resize: vertical;
}

.post-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}

.btn-secondary {
  padding: 10px 16px;
  background: #e5e7eb;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}

.btn-primary {
  padding: 10px 16px;
  background: #667eea;
  color: #fff;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.loading {
  text-align: center;
  padding: 60px;
  color: #6b7280;
  font-size: 16px;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 25px;
}

/* En desktop grande, máximo 4 columnas */
@media (min-width: 1400px) {
  .results-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.track-card {
  background: var(--gray-100);
  border-radius: 12px;
  padding: 18px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.07);
  transition: all 0.3s;
}

.track-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}

.album-cover {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 10px;
  margin-bottom: 15px;
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.track-info h3 {
  margin: 0 0 8px 0;
  color: var(--ink);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.track-info p {
  margin: 0;
  color: var(--gray-600);
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-share {
  width: 100%;
  padding: 12px;
  background: var(--primary);
  color: var(--ink);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
  transition: background 0.2s;
}

.btn-share:hover {
  background: var(--primary-dark);
}

.track-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}

.btn-post {
  width: 100%;
  padding: 12px;
  background: #76a68a;
  color: #0f1a14;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
  transition: background 0.2s;
}

.btn-post:hover {
  background: #679879;
}

.track-link {
  color: var(--primary-dark);
}

.toast {
  position: fixed;
  bottom: 24px;
  right: 24px;
  padding: 14px 18px;
  border-radius: 10px;
  color: #fff;
  box-shadow: 0 10px 30px rgba(0,0,0,0.15);
  z-index: 9999;
  font-weight: 600;
}

.toast--info { background: #2563eb; }
.toast--success { background: #16a34a; }
.toast--error { background: #dc2626; }

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

/* Tablet */
@media (max-width: 1024px) {
  .results-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* Mobile */
@media (max-width: 768px) {
  .navbar {
    padding: 15px;
  }
  
  .navbar h1 {
    font-size: 18px;
  }
  
  .btn-back {
    padding: 8px 15px;
    font-size: 13px;
  }
  
  .spotify-container {
    padding: 20px 15px;
  }
  
  .search-box {
    flex-direction: column;
    margin-bottom: 30px;
  }
  
  .search-box input,
  .search-box button {
    width: 100%;
  }
  
  .results-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
  }
  
  .track-card {
    padding: 15px;
  }
}

/* Mobile muy pequeño */
@media (max-width: 480px) {
  .results-grid {
    grid-template-columns: 1fr;
  }
}
</style>