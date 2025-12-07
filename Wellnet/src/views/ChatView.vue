<!-- src/views/ChatView.vue -->
<template>
  <div class="chat-view">
    <nav class="navbar">
      <button @click="$router.back()" class="btn-back">← Volver</button>
      <h1>💬 Chat Global</h1>
      <div class="connection-status" :class="{ connected: isConnected }">
        {{ isConnected ? '● Conectado' : '○ Desconectado' }}
      </div>
    </nav>

    <div class="chat-container">
      <div class="messages-area" ref="messagesArea">
        <div 
          v-for="msg in messages" 
          :key="msg.message_id"
          class="message"
          :class="{ own: msg.user_id === authStore.user?.user_id }"
        >
          <div class="message-header">
            <strong>{{ msg.username || 'Usuario' }}</strong>
            <span class="time">{{ formatTime(msg.timestamp) }}</span>
          </div>
          <div class="message-content">{{ msg.content }}</div>
        </div>
        
        <div v-if="typingUser" class="typing-indicator">
          {{ typingUser }} está escribiendo...
        </div>
      </div>

      <div class="input-area">
        <textarea 
          v-model="messageInput"
          @keydown.enter.exact.prevent="sendMessage"
          @input="handleTyping"
          placeholder="Escribe un mensaje..."
          rows="2"
          :disabled="!isConnected"
        ></textarea>
        <button @click="sendMessage" :disabled="!messageInput.trim() || !isConnected">
          Enviar 📨
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { io } from 'socket.io-client';
import { API_CONFIG } from '@/config';

const authStore = useAuthStore();

const socket = ref(null);
const isConnected = ref(false);
const messages = ref([]);
const messageInput = ref('');
const typingUser = ref('');
const messagesArea = ref(null);

let typingTimeout = null;

const connectWebSocket = () => {
  console.log('🔌 Conectando WebSocket:', API_CONFIG.WS_URL);
  
  socket.value = io(API_CONFIG.WS_URL, {
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
  });

  socket.value.on('connect', () => {
    console.log('✅ WebSocket conectado');
    isConnected.value = true;
    
    // Unirse al chat
    socket.value.emit('join', {
      user_id: authStore.user?.user_id,
      username: authStore.user?.name || 'Usuario'
    });
  });

  socket.value.on('disconnect', () => {
    console.log('❌ WebSocket desconectado');
    isConnected.value = false;
  });

  socket.value.on('new_message', (data) => {
    console.log('📩 Nuevo mensaje:', data);
    messages.value.push({
      ...data.message,
      username: data.username
    });
    scrollToBottom();
  });

  socket.value.on('user_joined', (data) => {
    console.log('👋 Usuario se unió:', data.username);
    messages.value.push({
      message_id: Date.now(),
      content: `${data.username} se unió al chat`,
      timestamp: new Date().toISOString(),
      system: true
    });
    scrollToBottom();
  });

  socket.value.on('user_typing', (data) => {
    if (data.username !== authStore.user?.name) {
      typingUser.value = data.username;
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        typingUser.value = '';
      }, 3000);
    }
  });
};

const sendMessage = () => {
  if (!messageInput.value.trim() || !isConnected.value) return;

  socket.value.emit('send_message', {
    user_id: authStore.user?.user_id,
    username: authStore.user?.name || 'Usuario',
    content: messageInput.value
  });

  messageInput.value = '';
};

const handleTyping = () => {
  if (isConnected.value) {
    socket.value.emit('typing', {
      username: authStore.user?.name || 'Usuario'
    });
  }
};

const formatTime = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleTimeString('es-MX', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesArea.value) {
      messagesArea.value.scrollTop = messagesArea.value.scrollHeight;
    }
  });
};

onMounted(() => {
  authStore.restoreSession();
  connectWebSocket();
});

onUnmounted(() => {
  if (socket.value) {
    socket.value.disconnect();
  }
});
</script>

<style scoped>
.chat-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--gray-50);
  color: var(--ink);
}

.navbar {
  background: rgba(255, 255, 255, 0.92);
  padding: 15px 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  backdrop-filter: blur(6px);
  position: sticky;
  top: 0;
  z-index: 5;
}

.btn-back {
  padding: 10px 16px;
  background: var(--gray-200);
  border: 1px solid rgba(47, 42, 36, 0.15);
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
  font-size: 14px;
  color: var(--ink);
  transition: background 0.2s ease, transform 0.15s ease;
}

.btn-back:hover {
  background: var(--gray-300);
  transform: translateY(-1px);
}

.navbar h1 {
  margin: 0;
  flex: 1;
  color: var(--ink);
  font-size: 22px;
}

.connection-status {
  font-size: 14px;
  color: var(--danger);
  font-weight: 600;
}

.connection-status.connected {
  color: var(--success);
}

.chat-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  max-width: 1000px;
  width: 100%;
  margin: 18px auto;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(47, 42, 36, 0.08);
  border-radius: 18px;
}

.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 26px;
  background: var(--gray-100);
}

.message {
  margin-bottom: 16px;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px rgba(47, 42, 36, 0.06);
  max-width: 68%;
  animation: fadeIn 0.25s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.own {
  margin-left: auto;
  background: var(--primary);
  color: var(--ink);
  box-shadow: inset 0 0 0 1px rgba(47, 42, 36, 0.12);
}

.message.own .time {
  color: var(--ink);
  opacity: 0.7;
}

.message-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--muted);
}

.message-header strong {
  font-weight: 700;
  color: var(--ink);
}

.time {
  color: var(--gray-600);
  font-size: 12px;
}

.message-content {
  word-wrap: break-word;
  line-height: 1.6;
  font-size: 15px;
  color: var(--ink);
}

.typing-indicator {
  font-style: italic;
  color: var(--gray-600);
  font-size: 14px;
  padding: 10px 4px;
}

.input-area {
  background: rgba(255, 255, 255, 0.96);
  padding: 18px 20px;
  display: flex;
  gap: 12px;
  border-top: 1px solid rgba(47, 42, 36, 0.08);
}

.input-area textarea {
  flex: 1;
  padding: 14px 14px;
  border: 2px solid rgba(47, 42, 36, 0.12);
  border-radius: 12px;
  font-family: inherit;
  font-size: 15px;
  resize: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  background: var(--gray-50);
  color: var(--ink);
}

.input-area textarea:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(201, 181, 156, 0.3);
}

.input-area button {
  padding: 0 24px;
  background: var(--primary);
  color: var(--ink);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
  font-size: 15px;
  transition: background 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.08);
}

.input-area button:hover:not(:disabled) {
  background: var(--primary-dark);
  transform: translateY(-1px);
}

.input-area button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

/* Tablet */
@media (max-width: 1024px) {
  .chat-container {
    max-width: 100%;
    margin: 12px;
  }

  .message {
    max-width: 72%;
  }
}

/* Mobile */
@media (max-width: 768px) {
  .navbar {
    padding: 12px 14px;
  }

  .navbar h1 {
    font-size: 18px;
  }

  .btn-back {
    padding: 8px 12px;
    font-size: 13px;
  }

  .messages-area {
    padding: 18px 14px;
  }

  .message {
    max-width: 86%;
    padding: 12px 14px;
  }

  .input-area {
    padding: 14px 12px;
  }

  .input-area button {
    padding: 0 18px;
    font-size: 14px;
  }
}
</style>