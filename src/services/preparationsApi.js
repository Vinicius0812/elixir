import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim()?.replace(/\/+$/, '');
const HISTORY_PREFIX = 'elixir.preparation-history';

function request(path, token, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('Defina EXPO_PUBLIC_API_URL para sincronizar o histórico.');
  }
  return requestJson(`${API_BASE_URL}${path}`, {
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
