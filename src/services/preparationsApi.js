import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildApiUrl } from './apiConfig';
import { requestJson } from './httpClient';

const HISTORY_PREFIX = 'elixir.preparation-history';

function request(path, token, options = {}) {
  return requestJson(buildApiUrl(path, 'sincronizar o histórico'), {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
}

export function startPreparation(token, drinkId) {
  return request('/preparations', token, {
    method: 'POST',
    body: JSON.stringify({ drinkId }),
  });
}

export function completePreparation(token, sessionId, payload) {
  return request(`/preparations/${sessionId}/complete`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchPreparationHistory(token, { page = 1, limit = 20 } = {}) {
  return request(`/preparations?page=${page}&limit=${limit}`, token);
}

function historyKey(userId) {
  return `${HISTORY_PREFIX}.${userId}`;
}

export async function loadLocalPreparationHistory(userId) {
  const value = await AsyncStorage.getItem(historyKey(userId));
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
}

export function saveLocalPreparationHistory(userId, items) {
  return AsyncStorage.setItem(historyKey(userId), JSON.stringify(items ?? []));
}

export async function addLocalPreparation(userId, drink, rating, notes) {
  const items = await loadLocalPreparationHistory(userId);
  const next = [
    {
      id: `local:${Date.now()}`,
      drink: {
        id: drink.idDrink,
        name: drink.strDrink,
        imageUrl: drink.strDrinkThumb,
      },
      rating,
      notes: notes || null,
      completedAt: new Date().toISOString(),
    },
    ...items,
  ];
  await saveLocalPreparationHistory(userId, next);
  return next;
}
