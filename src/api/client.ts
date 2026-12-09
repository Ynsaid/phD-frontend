
const configuredBaseUrl =
  import.meta.env.VITE_API_BASE_URL;

if (!configuredBaseUrl) {
  throw new Error('VITE_API_BASE_URL is missing');
}

export const API_BASE_URL =
  configuredBaseUrl.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiRequestOptions = Omit<
  RequestInit,
  'body' | 'credentials'
> & {
  body?: unknown;
  timeout?: number;
};

function getErrorMessage(
  payload: unknown,
  status: number,
): string {
  if (
    payload &&
    typeof payload === 'object' &&
    'message' in payload
  ) {
    const message = payload.message;

    if (typeof message === 'string') {
      return message;
    }

    if (Array.isArray(message)) {
      return message
        .filter(
          (item): item is string =>
            typeof item === 'string',
        )
        .join(', ');
    }
  }

  return `Request failed with status ${status}`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('\\')
  ) {
    throw new Error('Invalid API path');
  }

  const {
    body,
    timeout = 15000,
    signal,
    headers: customHeaders,
    ...requestOptions
  } = options;

  const controller = new AbortController();

  const abortRequest = () => {
    controller.abort();
  };

  if (signal?.aborted) {
    controller.abort();
  } else {
    signal?.addEventListener(
      'abort',
      abortRequest,
      { once: true },
    );
  }

  const timer = setTimeout(
    abortRequest,
    timeout,
  );

  try {
    const headers = new Headers(customHeaders);

    headers.set('Accept', 'application/json');

    let requestBody: BodyInit | undefined;

    if (body instanceof FormData) {
      headers.delete('Content-Type');
      requestBody = body;
    } else if (body !== undefined) {
      headers.set(
        'Content-Type',
        'application/json',
      );

      requestBody = JSON.stringify(body);
    }

    const response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...requestOptions,

        headers,
        body: requestBody,

        credentials: 'include',

        signal: controller.signal,

        redirect: 'error',
      },
    );

    const contentType =
      response.headers.get('content-type') ?? '';

    const payload: unknown =
      response.status === 204
        ? undefined
        : contentType.includes('application/json')
          ? await response.json()
          : await response.text();

    if (!response.ok) {
      throw new ApiError(
        response.status,
        getErrorMessage(
          payload,
          response.status,
        ),
        payload,
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (signal?.aborted) {
      throw new DOMException(
        'Request cancelled',
        'AbortError',
      );
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        0,
        'Request timed out',
      );
    }

    throw new ApiError(
      0,
      'Unable to connect to the server',
    );
  } finally {
    clearTimeout(timer);

    signal?.removeEventListener(
      'abort',
      abortRequest,
    );
  }
}

export const api = {
  get<T>(
    path: string,
    options?: ApiRequestOptions,
  ) {
    return apiRequest<T>(path, {
      ...options,
      method: 'GET',
    });
  },

  post<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return apiRequest<T>(path, {
      ...options,
      method: 'POST',
      body,
    });
  },

  put<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return apiRequest<T>(path, {
      ...options,
      method: 'PUT',
      body,
    });
  },

  patch<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return apiRequest<T>(path, {
      ...options,
      method: 'PATCH',
      body,
    });
  },

  delete<T>(
    path: string,
    options?: ApiRequestOptions,
  ) {
    return apiRequest<T>(path, {
      ...options,
      method: 'DELETE',
    });
  },
};
