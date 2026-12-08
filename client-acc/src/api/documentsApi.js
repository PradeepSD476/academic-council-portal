import axios from 'axios';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/v1`, withCredentials: true });

// Important Documents. `list` returns { data, pagination: { page, limit, total } }; each row may carry
// `fileURL` (uploaded file) or `externalUrl` (a link to the official copy).
export const documentsApi = {
  list: async (params, signal) => (await api.get('/documents', { params, signal })).data,
  create: async (body) => (await api.post('/documents', body)).data,
  update: async (id, body) => (await api.patch(`/documents/${id}`, body)).data,
  remove: async (id) => (await api.delete(`/documents/${id}`)).data,
};
