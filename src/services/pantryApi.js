import AsyncStorage from '@react-native-async-storage/async-storage';
import { mapApiDrinkToAppDrink } from './drinksApi';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim()?.replace(/\/+$/, '');
const PANTRY_PREFIX = 'elixir.pantry';
const SHOPPING_PREFIX = 'elixir.shopping';

function request(path, token, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('Defina EXPO_PUBLIC_API_URL para sincronizar sua bancada.');
  }

  return requestJson(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });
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

export function fetchPantry(token) {
  return request('/pantry', token);
}

export function replacePantry(token, ingredientIds) {
  return request('/pantry', token, {
    method: 'PUT',
    body: JSON.stringify({ ingredientIds }),
  });
}

export function loadLocalPantry(userId) {
  return AsyncStorage.getItem(`${PANTRY_PREFIX}.${userId}`).then(parseArray);
}

export function saveLocalPantry(userId, ingredients) {
  return AsyncStorage.setItem(
    `${PANTRY_PREFIX}.${userId}`,
    JSON.stringify(ingredients ?? []),
  );
}

export function fetchShoppingList(token) {
  return request('/shopping-list', token);
}

export function addShoppingListItems(token, ingredientIds) {
  return request('/shopping-list', token, {
    method: 'POST',
    body: JSON.stringify({ ingredientIds }),
  });
}

export function updateShoppingListItem(token, ingredientId, checked) {
  return request(`/shopping-list/${ingredientId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ checked }),
  });
}

export function removeShoppingListItem(token, ingredientId) {
  return request(`/shopping-list/${ingredientId}`, token, {
    method: 'DELETE',
  });
}

export function clearShoppingList(token) {
  return request('/shopping-list', token, {
    method: 'DELETE',
  });
}

export function loadLocalShoppingList(userId) {
  return AsyncStorage.getItem(`${SHOPPING_PREFIX}.${userId}`).then(parseArray);
}

export function saveLocalShoppingList(userId, items) {
  return AsyncStorage.setItem(
    `${SHOPPING_PREFIX}.${userId}`,
    JSON.stringify(items ?? []),
  );
}

export function fetchGroups(token) {
  return request('/groups', token);
}

export function createGroup(token, payload) {
  return request('/groups', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function joinGroup(token, inviteCode) {
  return request('/groups/join', token, {
    method: 'POST',
    body: JSON.stringify({ inviteCode }),
  });
}

const mapRecommendation = (recommendation) => ({
  ...recommendation,
  drink: mapApiDrinkToAppDrink(recommendation.drink),
});

export async function fetchGroupRecommendations(token, groupId) {
  const payload = await request(`/groups/${groupId}/recommendations`, token);
  return {
    ...payload,
    items: (payload.items ?? []).map(mapRecommendation),
    nearMatches: (payload.nearMatches ?? []).map(mapRecommendation),
  };
}
