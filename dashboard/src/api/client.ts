import axios from "axios";


export const TOKEN_STORAGE_KEY = "insurflow_access_token";
export const USER_STORAGE_KEY = "insurflow_user";

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Array<{
    code?: string;
    details?: string;
    reason?: string;
  }>;
}

const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1",
  timeout: 45000, // 45s — allows Render free-tier cold start (~30s) to complete
  headers: {
    "Content-Type": "application/json",
    ...(import.meta.env.VITE_NGROK_SKIP_WARNING === "true"
      ? { "ngrok-skip-browser-warning": "true" }
      : {}),
  },
});


apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 on the change-password endpoint with INVALID_CREDENTIALS means the
    // CURRENT password was wrong (per the backend contract) — the session is
    // still valid and must NOT be destroyed. Every other 401 destroys it.
    if (error.response?.status === 401) {
      const url = error.config?.url ?? "";
      const isInvalidCurrentPassword =
        url.includes("/auth/change-password") &&
        (error.response.data?.errors ?? []).some(
          (entry: { code?: string }) => entry.code === "INVALID_CREDENTIALS",
        );

      if (!isInvalidCurrentPassword) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);

        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (error.response?.status === 403) {
      return (
        error.response.data?.message ??
        "You do not have permission to perform this action."
      );
    }

    const data = error.response?.data;
    const details = (data?.errors ?? [])
      .map((e) => e.reason ?? e.details ?? e.code)
      .filter((detail): detail is string => Boolean(detail));

    if (details.length) {
      // Avoid "message: message" duplication when the backend repeats the same
      // text in both fields (e.g. 409 EMPLOYEE_CODE_TAKEN).
      const joined = details.join(" | ");
      if (data?.message && joined !== data.message) {
        return `${data.message}: ${joined}`;
      }
      return data?.message ?? joined;
    }

    return (
      data?.message ?? "Unable to connect to the server. Please try again."
    );
  }

  return "Something went wrong. Please try again.";
}

export function getApiErrorCode(error: unknown) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.errors?.[0]?.code ?? null;
  }

  return null;
}

export function getApiErrorReason(error: unknown) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.errors?.[0]?.reason ?? null;
  }
  return null;
}

/**
 * The backend's own `message` field, verbatim, or null when absent.
 * Use when the contract requires the server's exact wording (e.g. closure
 * rejections such as 422 PAYMENT_INCOMPLETE or 409 CLOSE_CONFLICT) instead of
 * getApiErrorMessage, which may append structured `errors[].details`.
 */
export function getApiServerMessage(error: unknown): string | null {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const message = error.response?.data?.message;
    return message ? message : null;
  }
  return null;
}

export default apiClient;
