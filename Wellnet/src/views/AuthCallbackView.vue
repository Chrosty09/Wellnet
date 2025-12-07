<!-- src/views/AuthCallbackView.vue -->
<template>
  <div class="callback-container">
    <div class="loading-card">
      <div class="spinner"></div>
      <h2>Autenticando...</h2>
      <p>{{ message }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();
const message = ref('Verificando credenciales...');

onMounted(async () => {
  try {
    // Admite query params en hash (#/auth/callback?token=...) o en search
    const rawQuery = (() => {
      if (window.location.hash && window.location.hash.includes('?')) {
        return window.location.hash.split('?')[1];
      }
      return window.location.search.replace(/^\?/, '');
    })();

    const urlParams = new URLSearchParams(rawQuery);
    const token = urlParams.get('token');
    const userParam = urlParams.get('user');

    if (token && userParam) {
      message.value = 'Iniciando sesión...';

      try {
        const user = JSON.parse(decodeURIComponent(userParam));
        authStore.setAuth(user, token);
        router.push('/dashboard');
      } catch (parseErr) {
        console.error('Error parsing user from callback:', parseErr);
        message.value = 'Error al procesar la sesión. Redirigiendo...';
        setTimeout(() => router.push('/'), 1500);
      }
    } else {
      message.value = 'Error: No se recibió token de autenticación';
      setTimeout(() => {
        router.push('/');
      }, 1500);
    }
  } catch (error) {
    console.error('Error en callback:', error);
    message.value = 'Error al autenticar. Redirigiendo...';
    setTimeout(() => {
      router.push('/');
    }, 2000);
  }
});
</script>

<style scoped>
.callback-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 20% 20%, #efe9e3, #f9f8f6 45%),
    radial-gradient(circle at 80% 0%, #d9cfc7, #f9f8f6 40%),
    #f9f8f6;
}

.loading-card {
  background: rgba(255, 255, 255, 0.92);
  padding: 40px;
  border-radius: 20px;
  text-align: center;
  max-width: 400px;
  box-shadow: 0 18px 40px rgba(0,0,0,0.08);
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #efe9e3;
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-card h2 {
  color: var(--ink);
  margin-bottom: 10px;
}

.loading-card p {
  color: var(--gray-600);
}
</style>