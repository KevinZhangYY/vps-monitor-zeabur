import { io } from 'socket.io-client';

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const URL = apiBase.replace(/\/api\/?$/, '');

export const socket = io(URL, {
  autoConnect: false,
});
