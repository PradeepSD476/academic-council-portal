import axios from 'axios';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/v1`, withCredentials: true });

// Student-facing Finance Vault: scholarships, fee waivers, loans and other financial support.
export const financeVaultApi = {
  // { data, total, totalPages }
  list: async (params, signal) => (await api.get('/finance-vault', { params, signal })).data,
  get: async (id, signal) => (await api.get(`/finance-vault/${id}`, { signal })).data.data,
};
