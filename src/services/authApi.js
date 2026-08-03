import * as SecureStore from 'expo-secure-store';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim();
const SESSION_TOKEN_KEY = 'elixir.session.token';
const SESSION_USER_KEY = 'elixir.session.user';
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
  return SecureStore.setItemAsync(SESSION_TOKEN_KEY, token);
}

export function saveSessionUser(user) {
  return SecureStore.setItemAsync(SESSION_USER_KEY, JSON.stringify(user));
}

export function saveSession(token, user) {
  return Promise.all([saveSessionToken(token), saveSessionUser(user)]);
}

export function loadSessionToken() {
  return SecureStore.getItemAsync(SESSION_TOKEN_KEY);
}

export async function loadSessionUser() {
  const value = await SecureStore.getItemAsync(SESSION_USER_KEY);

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
  const [token, user] = await Promise.all([
    loadSessionToken(),
    loadSessionUser(),
  ]);

  return { token, user };
}

export function clearSessionToken() {
  return SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
}

export function clearSession() {
  return Promise.all([
    SecureStore.deleteItemAsync(SESSION_TOKEN_KEY),
    SecureStore.deleteItemAsync(SESSION_USER_KEY),
  ]);
}

export function isAuthenticationError(error) {
  return error?.status === 401 || error?.status === 403;
}
