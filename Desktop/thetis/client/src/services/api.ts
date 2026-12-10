const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, message: string, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessTokenMemory: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onSessionExpiredCallback: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function registerSessionExpiredHandler(cb: () => void) {
  onSessionExpiredCallback = cb;
}

async function attemptRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!res.ok) {
          accessTokenMemory = null;
          return null;
        }
        const json = await res.json();
        const token = json?.data?.accessToken || null;
        accessTokenMemory = token;
        return token;
      } catch {
        accessTokenMemory = null;
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {}
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, body, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessTokenMemory) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      body,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      0,
      `Unable to reach the server (${API_BASE}). Please verify the backend is running and CORS allows this origin.`,
      'NETWORK_ERROR'
    );
  }

  if (response.status === 401 && !skipAuthRefresh && !path.startsWith('/auth/')) {
    const newToken = await attemptRefresh();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      const retryRes = await fetch(`${API_BASE}${path}`, {
        ...rest,
        body,
        headers,
        credentials: 'include',
      });
      return parseResponse<T>(retryRes);
    }
    onSessionExpiredCallback?.();
  }

  return parseResponse<T>(response);
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiError(response.status, 'Request failed');
    }
    return undefined as T;
  }

  const json = await response.json();
  if (!response.ok || json.success === false) {
    throw new ApiError(
      response.status,
      json?.error?.message || 'Something went wrong',
      json?.error?.code || 'API_ERROR',
      json?.error?.details
    );
  }
  return json.data as T;
}

export async function apiDownload(path: string, filename: string, inline = false): Promise<void> {
  const headers = new Headers();
  if (accessTokenMemory) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`);
  }
  let res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers });
  if (res.status === 401) {
    const token = await attemptRefresh();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
      res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers });
    }
  }
  if (!res.ok) {
    throw new ApiError(res.status, 'Failed to download file');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  if (inline) {
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    return;
  }
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
