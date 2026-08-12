import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim();
const SESSION_TOKEN_KEY = 'elixir.session.token';
const SESSION_REFRESH_TOKEN_KEY = 'elixir.session.refresh-token';
const SESSION_USER_KEY = 'elixir.session.user';
const webSessionFallback = new Map();
export const REGISTER_PASSWORD_RULE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

function getApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error(
      'Defina EXPO_PUBLIC_API_URL para habilitar login e cadastro no app.',
    );
  }

  return API_BASE_URL.replace(/\/+$/, '');
}

function getWebSessionStorage() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

async function setSessionItem(key, value) {
  if (Platform.OS !== 'web') {
    return SecureStore.setItemAsync(key, value);
  }

  const storage = getWebSessionStorage();
  if (storage) {
    storage.setItem(key, value);
  } else {
    webSessionFallback.set(key, value);
  }
}

async function getSessionItem(key) {
  if (Platform.OS !== 'web') {
    return SecureStore.getItemAsync(key);
  }

  return getWebSessionStorage()?.getItem(key) ?? webSessionFallback.get(key) ?? null;
}

async function deleteSessionItem(key) {
  if (Platform.OS !== 'web') {
    return SecureStore.deleteItemAsync(key);
  }

  getWebSessionStorage()?.removeItem(key);
  webSessionFallback.delete(key);
}

async function request(path, options = {}) {
  return requestJson(`${getApiBaseUrl()}${path}`, options);
}

export async function registerAccount(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAccount(payload) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function refreshAccount(refreshToken) {
  return request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export async function logoutAccount(refreshToken) {
  return request('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export async function requestEmailVerification(email) {
  return request('/auth/email/request-verification', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function verifyEmail(token) {
  return request('/auth/email/verify', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function requestPasswordReset(email) {
  return request('/auth/password/forgot', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token, password) {
  return request('/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}

export async function fetchCurrentUser(token) {
  return request('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function isAuthApiConfigured() {
  return Boolean(API_BASE_URL);
}

export function getAuthConfigurationMessage() {
  if (isAuthApiConfigured()) {
    return '';
  }

  return 'A URL da API não está configurada. Reinicie o Expo depois de ajustar EXPO_PUBLIC_API_URL.';
}

export function isStrongPassword(password) {
  return REGISTER_PASSWORD_RULE.test(password);
}

export function saveSessionToken(token) {
  return setSessionItem(SESSION_TOKEN_KEY, token);
}

export function saveSessionUser(user) {
  return setSessionItem(SESSION_USER_KEY, JSON.stringify(user));
}

export function saveRefreshToken(refreshToken) {
  return setSessionItem(SESSION_REFRESH_TOKEN_KEY, refreshToken);
}

export function saveSession(token, refreshToken, user) {
  return Promise.all([
    saveSessionToken(token),
    saveRefreshToken(refreshToken),
    saveSessionUser(user),
  ]);
}

export function loadSessionToken() {
  return getSessionItem(SESSION_TOKEN_KEY);
}

export function loadRefreshToken() {
  return getSessionItem(SESSION_REFRESH_TOKEN_KEY);
}

export async function loadSessionUser() {
  const value = await getSessionItem(SESSION_USER_KEY);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function loadSession() {
  const [token, refreshToken, user] = await Promise.all([
    loadSessionToken(),
    loadRefreshToken(),
    loadSessionUser(),
  ]);

  return { token, refreshToken, user };
}

export function clearSessionToken() {
  return deleteSessionItem(SESSION_TOKEN_KEY);
}

export function clearSession() {
  return Promise.all([
    deleteSessionItem(SESSION_TOKEN_KEY),
    deleteSessionItem(SESSION_REFRESH_TOKEN_KEY),
    deleteSessionItem(SESSION_USER_KEY),
  ]);
}

export function isAuthenticationError(error) {
  return error?.status === 401 || error?.status === 403;
}
