import api from './api';

// POST /chatbot/message — { message ≤1000 } → { reply, available }
export async function sendChatMessage(message, { signal } = {}) {
  const { data } = await api.post('/chatbot/message', { message }, { signal });
  return data;
}
