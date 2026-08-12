import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { mapApiDrinkToAppDrink } from './drinksApi';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim();
const FAVORITES_STORAGE_PREFIX = 'elixir.favorites.v2';
const LEGACY_FAVORITES_STORAGE_PREFIX = 'elixir.favorites';
const FAVORITES_QUEUE_PREFIX = 'elixir.favorites.queue';

function getApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error('Defina EXPO_PUBLIC_API_URL para usar favoritos no app.');
  }

  return API_BASE_URL.replace(/\/+$/, '');
}

async function request(path, token, options = {}) {
  return requestJson(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
}

export async function fetchFavorites(token, { page = 1, limit = 20 } = {}) {
  const data = await request(
    `/favorites?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
    token,
  );

  return {
    items: Array.isArray(data.items)
      ? data.items.map((item) => ({
          ...item,
          drink: mapApiDrinkToAppDrink(item.drink),
        }))
      : [],
    meta: data.meta ?? {
      page,
      limit,
      total: data.items?.length ?? 0,
      totalPages: 1,
    },
  };
}

export function addFavorite(token, drinkId) {
  return request(`/favorites/${drinkId}`, token, {
    method: 'POST',
  });
}

export function removeFavorite(token, drinkId) {
  return request(`/favorites/${drinkId}`, token, {
    method: 'DELETE',
  });
}

function getFavoritesStorageKey(userId) {
  return `${FAVORITES_STORAGE_PREFIX}.${userId}`;
}

function getLegacyFavoritesStorageKey(userId) {
  return `${LEGACY_FAVORITES_STORAGE_PREFIX}.${userId}`;
}

function getQueueStorageKey(userId) {
  return `${FAVORITES_QUEUE_PREFIX}.${userId}`;
}

function parseArray(value) {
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

export async function loadLocalFavorites(userId) {
  if (!userId) {
    return [];
  }

  const key = getFavoritesStorageKey(userId);
  const currentValue = await AsyncStorage.getItem(key);
  if (currentValue) {
    return parseArray(currentValue);
  }

  const legacyKey = getLegacyFavoritesStorageKey(userId);
  const legacyValue = await SecureStore.getItemAsync(legacyKey);
  const migrated = parseArray(legacyValue);

  if (migrated.length > 0) {
    await AsyncStorage.setItem(key, JSON.stringify(migrated));
    await SecureStore.deleteItemAsync(legacyKey);
  }

  return migrated;
}

export function saveLocalFavorites(userId, drinks) {
  if (!userId) {
    return Promise.resolve();
  }

  return AsyncStorage.setItem(
    getFavoritesStorageKey(userId),
    JSON.stringify(drinks ?? []),
  );
}

export async function enqueueFavoriteOperation(userId, drinkId, action) {
  if (!userId || !drinkId) {
    return;
  }

  const key = getQueueStorageKey(userId);
  const operations = parseArray(await AsyncStorage.getItem(key));
  const next = operations.filter((operation) => operation.drinkId !== drinkId);
  next.push({
    drinkId,
    action,
    queuedAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(key, JSON.stringify(next));
}

export async function syncFavoriteOperations(userId, token) {
  if (!userId || !token) {
    return { syncedCount: 0, pendingCount: 0 };
  }

  const key = getQueueStorageKey(userId);
  const operations = parseArray(await AsyncStorage.getItem(key));
  const pending = [];
  let syncedCount = 0;

  for (const operation of operations) {
    try {
      if (operation.action === 'add') {
        await addFavorite(token, operation.drinkId);
      } else {
        await removeFavorite(token, operation.drinkId);
      }
      syncedCount += 1;
    } catch (error) {
      const alreadyApplied =
        (operation.action === 'add' && error?.status === 409) ||
        (operation.action === 'remove' && error?.status === 404);

      if (alreadyApplied) {
        syncedCount += 1;
      } else {
        pending.push(operation);
      }
    }
  }

  if (pending.length > 0) {
    await AsyncStorage.setItem(key, JSON.stringify(pending));
  } else {
    await AsyncStorage.removeItem(key);
  }

  return { syncedCount, pendingCount: pending.length };
}
