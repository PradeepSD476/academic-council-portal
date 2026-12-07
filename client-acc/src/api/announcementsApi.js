import axios from 'axios';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/v1`, withCredentials: true });

export const announcementsApi = {
  // Most recently updated first; each item may carry `fileURL` for its attachment.
  list: async ({ page, limit }, signal) => (await api.get('/announcements', { params: { page, limit }, signal })).data.data ?? [],
};
