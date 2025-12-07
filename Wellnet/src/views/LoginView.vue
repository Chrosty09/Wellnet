<!-- src/views/LoginView.vue -->
<template>
  <div class="login-container">
    <div class="login-card">
      <div class="logo">
        <h1>🌐 WellNet</h1>
        <p>Plataforma de Apoyo Emocional Estudiantil</p>
      </div>

      <!-- Tabs: Login / Registro -->
      <div class="tabs">
        <button 
          @click="activeTab = 'login'" 
          :class="{ active: activeTab === 'login' }"
          class="tab-btn"
        >
          Iniciar Sesión
        </button>
        <button 
          @click="activeTab = 'register'" 
          :class="{ active: activeTab === 'register' }"
          class="tab-btn"
        >
          Registrarse
        </button>
      </div>

      <!-- Formulario de Login -->
      <div v-if="activeTab === 'login'" class="form-container">
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>Correo Electrónico</label>
            <input 
              v-model="loginForm.email" 
              type="email" 
              placeholder="tu@email.com"
              required
            />
          </div>

          <div class="form-group">
            <label>Contraseña</label>
            <input 
              v-model="loginForm.password" 
              type="password" 
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" class="btn-primary" :disabled="loading">
            {{ loading ? '⏳ Iniciando...' : '🔓 Iniciar Sesión' }}
          </button>
        </form>

        <div class="divider">
          <span>o</span>
        </div>

        <button @click="handleGoogleLogin" class="btn-google" :disabled="loading">
          🔐 Continuar con Google
        </button>
      </div>

      <!-- Formulario de Registro -->
      <div v-else class="form-container">
        <form @submit.prevent="handleRegister">
          <div class="form-group">
            <label>Nombre Completo</label>
            <input 
              v-model="registerForm.name" 
              type="text" 
              placeholder="Carlos Franco"
              required
            />
          </div>

          <div class="form-group">
            <label>Correo Institucional</label>
            <input 
              v-model="registerForm.email" 
              type="email" 
              placeholder="nombre@edu.uaa.mx"
              required
            />
          </div>

          <div class="form-group">
            <label>Carrera</label>
            <input 
              v-model="registerForm.carrera" 
              type="text" 
              placeholder="Ingeniería en Sistemas"
              required
            />
          </div>

          <div class="form-group">
            <label>Año de Ingreso</label>
            <input 
              v-model.number="registerForm.año" 
              type="number" 
              placeholder="2020"
              min="1950"
              :max="new Date().getFullYear()"
              required
            />
          </div>

          <div class="form-group">
            <label>Contraseña</label>
            <input 
              v-model="registerForm.password" 
              type="password" 
              placeholder="Mínimo 8 caracteres"
              required
              minlength="8"
            />
          </div>

          <div class="form-group">
            <label>Confirmar Contraseña</label>
            <input 
              v-model="registerForm.confirmPassword" 
              type="password" 
              placeholder="Repite tu contraseña"
              required
            />
          </div>

          <button type="submit" class="btn-primary" :disabled="loading">
            {{ loading ? '⏳ Registrando...' : '✨ Crear Cuenta' }}
          </button>
        </form>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">{{ success }}</p>

      <div class="footer">
        <p>ISC 7B - Sistemas Distribuidos</p>
        <p>Universidad Autónoma de Aguascalientes</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import axios from 'axios';
import { API_CONFIG } from '@/config';

const router = useRouter();
const authStore = useAuthStore();

const activeTab = ref('login');
const loading = ref(false);
const error = ref(null);
const success = ref(null);

const loginForm = ref({
  email: '',
  password: ''
});

const registerForm = ref({
  name: '',
  email: '',
  carrera: '',
  año: new Date().getFullYear(),
  password: '',
  confirmPassword: ''
});

// Login con email y contraseña
const handleLogin = async () => {
  loading.value = true;
  error.value = null;

  try {
    const response = await axios.post(
      `${API_CONFIG.BASE_URL}/auth/login`,
      {
        email: loginForm.value.email,
        password: loginForm.value.password
      }
    );

    if (response.data.success) {
      // Guardar usuario y token
      authStore.setAuth(response.data.user, response.data.access_token);
      
      success.value = '¡Bienvenido!';
      setTimeout(() => {
        router.push('/dashboard');
      }, 500);
    } else {
      error.value = response.data.error || 'Error al iniciar sesión';
    }
  } catch (err) {
    console.error('Login error:', err);
    error.value = err.response?.data?.error || 'Credenciales incorrectas';
  } finally {
    loading.value = false;
  }
};

// Registro
const handleRegister = async () => {
  error.value = null;
  success.value = null;

  // Validaciones
  if (registerForm.value.password !== registerForm.value.confirmPassword) {
    error.value = 'Las contraseñas no coinciden';
    return;
  }

  if (registerForm.value.password.length < 8) {
    error.value = 'La contraseña debe tener al menos 8 caracteres';
    return;
  }

  // Validar email institucional (opcional, puedes ajustar)
  const allowedDomains = ['edu.uaa.mx', 'gmail.com', 'outlook.com'];
  const emailDomain = registerForm.value.email.split('@')[1];
  if (!allowedDomains.includes(emailDomain)) {
    error.value = `Email debe ser de dominios permitidos: ${allowedDomains.join(', ')}`;
    return;
  }

  loading.value = true;

  try {
    const response = await axios.post(
      `${API_CONFIG.BASE_URL}/auth/register`,
      {
        name: registerForm.value.name,
        email: registerForm.value.email,
        carrera: registerForm.value.carrera,
        año: registerForm.value.año,
        password: registerForm.value.password
      }
    );

    if (response.data.success) {
      success.value = '¡Cuenta creada! Ahora puedes iniciar sesión';
      
      // Limpiar formulario
      registerForm.value = {
        name: '',
        email: '',
        carrera: '',
        año: new Date().getFullYear(),
        password: '',
        confirmPassword: ''
      };

      // Cambiar a tab de login después de 2 segundos
      setTimeout(() => {
        activeTab.value = 'login';
        success.value = null;
      }, 2000);
    } else {
      error.value = response.data.error || 'Error al registrar';
    }
  } catch (err) {
    console.error('Register error:', err);
    error.value = err.response?.data?.error || 'Error al crear cuenta. Intenta de nuevo.';
  } finally {
    loading.value = false;
  }
};

// Login con Google (ya existente)
const handleGoogleLogin = async () => {
  loading.value = true;
  error.value = null;
  
  try {
    await authStore.loginWithGoogle();
  } catch (err) {
    error.value = 'Error al iniciar sesión con Google';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 20% 20%, #efe9e3, #f9f8f6 45%),
    radial-gradient(circle at 80% 0%, #d9cfc7, #f9f8f6 40%),
    #f9f8f6;
  padding: 20px;
}

.login-card {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 24px;
  padding: 40px;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0,0,0,0.08);
  max-height: 90vh;
  overflow-y: auto;
}

.logo {
  text-align: center;
  margin-bottom: 30px;
}

.logo h1 {
  font-size: 44px;
  margin: 0;
  color: var(--ink);
}

.logo p {
  color: var(--gray-600);
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.5;
}

/* Tabs */
.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 25px;
}

.tab-btn {
  padding: 12px;
  background: var(--gray-100);
  border: 2px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
  color: var(--gray-600);
  transition: all 0.2s;
}

.tab-btn:hover {
  background: var(--gray-200);
}

.tab-btn.active {
  background: #fff;
  border-color: var(--primary);
  color: var(--ink);
}

/* Formularios */
.form-container {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 18px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
  color: var(--ink);
  font-size: 14px;
}

.form-group input {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid var(--gray-200);
  border-radius: 10px;
  font-size: 15px;
  transition: border-color 0.2s;
}

.form-group input:focus {
  outline: none;
  border-color: var(--primary);
}

/* Botones */
.btn-primary {
  width: 100%;
  padding: 14px 20px;
  background: var(--primary);
  color: var(--ink);
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 10px;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-dark);
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.12);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Divider */
.divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 25px 0;
  color: var(--gray-500);
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--gray-200);
}

.divider span {
  padding: 0 10px;
  font-size: 14px;
}

/* Botón de Google */
.btn-google {
  width: 100%;
  padding: 14px 20px;
  background: var(--gray-200);
  color: var(--ink);
  border: 1px solid var(--gray-300);
  border-radius: 10px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.btn-google:hover:not(:disabled) {
  background: var(--gray-300);
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0,0,0,0.08);
}

.btn-google:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Mensajes */
.error {
  color: #d65f5f;
  text-align: center;
  margin-top: 15px;
  font-size: 14px;
  padding: 12px;
  background: #fdecec;
  border-radius: 8px;
}

.success {
  color: #76a68a;
  text-align: center;
  margin-top: 15px;
  font-size: 14px;
  padding: 12px;
  background: #e5f3ea;
  border-radius: 8px;
}

.footer {
  margin-top: 30px;
  text-align: center;
  font-size: 12px;
  color: var(--gray-500);
}

.footer p {
  margin: 5px 0;
}

/* Mobile */
@media (max-width: 480px) {
  .login-card {
    padding: 30px 20px;
  }
  
  .logo h1 {
    font-size: 40px;
  }
  
  .form-group input,
  .btn-primary,
  .btn-google {
    font-size: 14px;
  }
}
</style>