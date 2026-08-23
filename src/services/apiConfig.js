const rawApiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE_URL = rawApiBaseUrl?.replace(/\/+$/, '') ?? '';

export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

export function getApiBaseUrl(feature = 'usar os recursos online') {
  if (!API_BASE_URL) {
    throw new Error(
      `Defina EXPO_PUBLIC_API_URL para ${feature}. Reinicie o Expo após alterar a configuração.`,
    );
  }

  return API_BASE_URL;
}

export function buildApiUrl(path, feature) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl(feature)}${normalizedPath}`;
}

export function getApiEndpointLabel() {
  if (!API_BASE_URL) {
    return 'API não configurada';
  }

  try {
    const url = new URL(API_BASE_URL);
    return `${url.hostname}:${url.port || (url.protocol === 'https:' ? '443' : '80')}`;
  } catch {
    return 'Endereço da API inválido';
  }
}
