import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim();

function getApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error('Defina EXPO_PUBLIC_API_URL para usar a administração.');
  }

  return API_BASE_URL.replace(/\/+$/, '');
}

function request(path, token, options = {}) {
  return requestJson(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
}

export function fetchAdminDrinks(token, { page = 1, limit = 20 } = {}) {
  return request(`/admin/drinks?page=${page}&limit=${limit}`, token);
}

export function createAdminDrink(token, payload) {
  return request('/admin/drinks', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminDrink(token, drinkId, payload) {
  return request(`/admin/drinks/${drinkId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function archiveAdminDrink(token, drinkId) {
  return request(`/admin/drinks/${drinkId}`, token, {
    method: 'DELETE',
  });
}

export function fetchCategories() {
  return requestJson(`${getApiBaseUrl()}/categories`);
}

export function createAdminCategory(token, payload) {
  return request('/categories', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
