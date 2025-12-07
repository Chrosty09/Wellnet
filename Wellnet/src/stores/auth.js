// src/stores/auth.js
import { defineStore } from 'pinia';
import axios from 'axios';
import { API_CONFIG } from '@/config';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    loading: false,
    error: null
  }),

  getters: {
    currentUser: (state) => state.user,
    isLoggedIn: (state) => state.isAuthenticated,
  },

  actions: {
    // Login con Google
    async loginWithGoogle() {
      this.loading = true;
      this.error = null;
      
      try {
        const response = await axios.get(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGIN}`
        );
        
        // Redirigir a Google Auth
        if (response.data.success && response.data.auth_url) {
          window.location.href = response.data.auth_url;
        }
      } catch (error) {
        this.error = error.message;
        console.error('Login error:', error);
      } finally {
        this.loading = false;
      }
    },

    // Guardar token después de login/callback
    setAuth(user, token) {
      this.user = user;
      this.accessToken = token;
      this.isAuthenticated = true;
      
      // Guardar en localStorage
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
    },

    // Restaurar sesión desde localStorage
    restoreSession() {
      const user = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      
      if (user && token) {
        this.user = JSON.parse(user);
        this.accessToken = token;
        this.isAuthenticated = true;
        return true;
      }
      return false;
    },

    // Logout
    logout() {
      this.user = null;
      this.accessToken = null;
      this.isAuthenticated = false;
      
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
  }
});