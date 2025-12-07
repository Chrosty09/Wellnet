// src/config.js
// Detección automática de servidor (Tailscale vs LAN)

const currentHost = window.location.hostname;
const isTailscale = currentHost.includes('.ts.net');

export const API_CONFIG = {
  // URL base del servidor
  BASE_URL: isTailscale 
    ? `https://${currentHost}` 
    : `http://${currentHost}:5000`,
  
  // WebSocket URL
  WS_URL: isTailscale
    ? `https://${currentHost}`
    : `http://${currentHost}:5000`,
    
  // Endpoints
  ENDPOINTS: {
    LOGIN: '/auth/google/login',
    USERS: '/api/users',
    POSTS: '/api/posts',
    CHAT: '/api/chat/messages',
    SPOTIFY_SEARCH: '/api/spotify/search',
    SPOTIFY_SHARE: '/api/spotify/share',
    TWITTER_FEED: '/api/twitter/feed',
    TWITTER_FEED_LOCAL: '/api/twitter/feed/local'
  }
};

console.log('🌐 Configuración API:', API_CONFIG.BASE_URL);