import axios from 'axios';

const BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 300000,
  headers: { 'Content-Type': 'application/json' },
});

export async function sendChat(question) {
  const res = await api.post('/chat', { question });
  return res.data; // { answer: string, sources: [...] }
}

export async function checkHealth() {
  const res = await api.get('/health');
  return res.data; // { status: "ok" }
}
