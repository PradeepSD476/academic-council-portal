import axios from 'axios';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/v1`, withCredentials: true });

export const coursesApi = {
  get: async (id, signal) => (await api.get(`/courses/${id}`, { signal })).data.data,
  // { [resourceType]: count } for one course; types without files are missing.
  resourceCounts: async (id, signal) => (await api.get(`/dashboard/public/resource-count/${id}`, { signal })).data.data ?? {},
  // Newest first. Leave `type` empty for every type.
  resources: async ({ courseId, type, page, limit }, signal) => {
    const params = { courseId, page, limit, ...(type ? { resourceType: type } : {}) };
    return (await api.get('/resources', { params, signal })).data.data ?? [];
  },
};
