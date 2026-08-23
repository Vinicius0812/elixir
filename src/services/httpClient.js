const DEFAULT_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'REQUEST_FAILED' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function getResponseMessage(data, fallbackMessage) {
  const message = Array.isArray(data?.message)
    ? data.message.join(' ')
    : data?.message;

  return message || fallbackMessage;
}

export async function requestJson(url, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    ...requestOptions
  } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const isMultipartBody =
    typeof FormData !== 'undefined' && requestOptions.body instanceof FormData;

  try {
    const response = await fetch(url, {
      ...requestOptions,
      signal: controller.signal,
      headers: {
        ...(isMultipartBody ? {} : { 'Content-Type': 'application/json' }),
        ...(headers ?? {}),
      },
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new ApiError(
        getResponseMessage(data, 'Não foi possível concluir a requisição.'),
        { status: response.status },
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error?.name === 'AbortError') {
      throw new ApiError('A conexão demorou demais. Tente novamente.', {
        code: 'TIMEOUT',
      });
    }

    throw new ApiError('Não foi possível conectar à API.', {
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
