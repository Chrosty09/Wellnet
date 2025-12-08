<!-- src/views/FeedView.vue -->
<template>
  <div class="feed-view">
    <nav class="navbar">
      <button @click="$router.back()" class="btn-back">← Volver</button>
      <h1>🐦 Feed Motivacional</h1>
      <button
        @click="loadMore"
        class="btn-refresh"
        :disabled="loading"
      >
        {{ loading ? 'Cargando...' : 'Cargar más publicaciones' }}
      </button>
    </nav>

    <!-- Banner de Aviso -->
     <div v-if="showBanner" class="twitter-banner">
      {{ waitMessage }}
     </div>


    <div class="feed-container">
      <div v-if="loading" class="loading">Cargando tweets...</div>
      
      <div v-else-if="tweets.length === 0" class="empty">
        No hay tweets disponibles
      </div>

      <div v-else class="tweets-grid">
        <div v-for="tweet in tweets" :key="tweet.id" class="tweet-card">
          <div class="tweet-header">
            <strong>{{ tweet.author?.name || 'Usuario' }}</strong>
            <span class="handle">{{ tweet.author?.username }}</span>
          </div>
          <p class="tweet-text">{{ tweet.text }}</p>
          <div class="tweet-footer">
            <span>❤️ {{ tweet.public_metrics?.like_count || 0 }}</span>
            <span>🔁 {{ tweet.public_metrics?.retweet_count || 0 }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { API_CONFIG } from '@/config';

// Para el Banner
const waitMessage = ref("");
const showBanner = ref(false);

const tweets = ref([]);
const loading = ref(false);

// Cargar tweets almacenados localmente (sin consumir API de Twitter)
const fetchLocalFeed = async () => {
  loading.value = true;
  try {
    const response = await axios.get(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TWITTER_FEED}`
    );

    if (response.data.success) {
      tweets.value = response.data.data || [];
    }
  } catch (error) {
    console.error('Error loading local feed:', error);
  } finally {
    loading.value = false;
  }
};

// Ejecutar consulta REAL a Twitter (solo al presionar el botón)
const loadMore = async () => {
  loading.value = true;

  try {
    const fetchResponse = await axios.post(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TWITTER_FETCH}`
    );

    // Si llegó aquí significa que NO hubo error 429 ni 400
    // Así que recargamos el feed local
    await fetchLocalFeed();
    loading.value = false;
    return; // ← IMPORTANTE
  } 
  
  catch (error) {

    // Mostrar banner si el backend responde 429 (Rate Limit)
    if (error.response && error.response.status === 429) {
      waitMessage.value = error.response.data.message || "Debes esperar antes de actualizar.";
      showBanner.value = true;

      // Ocultar banner después de 6 segundos
      setTimeout(() => {
        showBanner.value = false;
        waitMessage.value = "";
      }, 6000);

      loading.value = false;
      return;
    }

    // Otros errores
    console.error("Error inesperado al cargar tweets:", error);
    loading.value = false;
  }
};

onMounted(() => {
  fetchLocalFeed();
});
</script>

<style scoped>
.feed-view {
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

.btn-back, .btn-refresh {
  padding: 10px 20px;
  background: var(--gray-200);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
}

.btn-back:hover, .btn-refresh:hover {
  background: var(--gray-300);
}

.btn-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.navbar h1 {
  margin: 0;
  flex: 1;
  color: var(--ink);
  font-size: 22px;
}

.feed-container {
  max-width: 800px; /* ← Ancho ideal para tweets */
  margin: 0 auto;
  padding: 30px 20px;
}

.loading, .empty {
  text-align: center;
  padding: 60px 20px;
  color: var(--gray-700);
  font-size: 16px;
}

.tweets-grid {
  display: grid;
  gap: 20px;
}

.tweet-card {
  background: var(--gray-100);
  padding: 25px;
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.08);
  transition: all 0.3s;
}

.tweet-card:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.14);
  transform: translateY(-2px);
}

.tweet-header {
  margin-bottom: 12px;
}

.tweet-header strong {
  color: var(--ink);
  font-size: 16px;
}

.handle {
  color: var(--gray-600);
  font-size: 14px;
  margin-left: 8px;
}

.tweet-text {
  margin: 15px 0;
  line-height: 1.7;
  color: var(--gray-700);
  font-size: 15px;
}

.tweet-footer {
  display: flex;
  gap: 25px;
  font-size: 14px;
  color: var(--gray-600);
  padding-top: 12px;
  border-top: 1px solid var(--gray-200);
}

.twitter-banner {
  background: #fff3cd;
  color: #856404;
  padding: 12px;
  border: 1px solid #ffeeba;
  border-radius: 6px;
  margin: 15px auto;
  max-width: 800px;
  text-align: center;
  font-size: 15px;
  font-weight: 500;
}

/* Mobile */
@media (max-width: 768px) {
  .navbar {
    padding: 15px;
  }
  
  .navbar h1 {
    font-size: 18px;
  }
  
  .btn-back, .btn-refresh {
    padding: 8px 15px;
    font-size: 13px;
  }
  
  .feed-container {
    padding: 20px 15px;
  }
  
  .tweet-card {
    padding: 20px;
  }
}
</style>