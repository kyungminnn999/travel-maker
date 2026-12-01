import { getCurrentIdToken } from "./firebase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, code = "API_ERROR", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseJsonSafely(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function executeFetch(url, { method, body, token, signal }) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });
}

export async function apiRequest(path, { method = "GET", body, auth = true, signal } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError("백엔드 API URL(VITE_API_BASE_URL)이 설정되지 않았습니다.", {
      status: 0,
      code: "MISSING_API_BASE_URL",
    });
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  let token = null;
  if (auth) {
    token = await getCurrentIdToken(false);
    if (!token) {
      throw new ApiError("로그인이 필요합니다.", {
        status: 401,
        code: "UNAUTHENTICATED",
      });
    }
  }

  let response = await executeFetch(url, { method, body, token, signal });

  if (response.status === 401 && auth) {
    const refreshedToken = await getCurrentIdToken(true);
    if (refreshedToken && refreshedToken !== token) {
      response = await executeFetch(url, { method, body, token: refreshedToken, signal });
    }
  }

  const payload = await parseJsonSafely(response);
  if (!response.ok || payload?.success === false) {
    const errorInfo = payload?.error;
    const message = errorInfo?.message || `요청 처리 중 오류가 발생했습니다. (${response.status})`;
    throw new ApiError(message, {
      status: response.status,
      code: errorInfo?.code ?? `HTTP_${response.status}`,
      details: errorInfo?.details ?? null,
    });
  }

  return payload?.data ?? null;
}
