import { requestJson } from './httpClient';
import { buildApiUrl } from './apiConfig';

function request(path, token, options = {}) {
  return requestJson(buildApiUrl(path, 'usar a administração'), {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
}

export function fetchAdminDrinks(
  token,
  { page = 1, limit = 20, search = '', status = '' } = {},
) {
  const query = [
    `page=${encodeURIComponent(page)}`,
    `limit=${encodeURIComponent(limit)}`,
    search ? `search=${encodeURIComponent(search)}` : '',
    status ? `status=${encodeURIComponent(status)}` : '',
  ]
    .filter(Boolean)
    .join('&');

  return request(`/admin/drinks?${query}`, token);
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

export function uploadAdminDrinkImage(token, asset) {
  const body = new FormData();
  if (asset.file) {
    body.append('image', asset.file);
  } else {
    body.append('image', {
      uri: asset.uri,
      name: asset.fileName || `drink-${Date.now()}.jpg`,
      type: asset.mimeType || 'image/jpeg',
    });
  }

  return request('/admin/uploads/drink-image', token, {
    body,
    method: 'POST',
    timeoutMs: 30000,
  });
}

export function fetchCategories() {
  return requestJson(buildApiUrl('/categories', 'carregar as categorias'));
}

export function createAdminCategory(token, payload) {
  return request('/categories', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function checkApiHealth() {
  return requestJson(buildApiUrl('/health/ready', 'verificar a conexão'), {
    timeoutMs: 5000,
  });
}
