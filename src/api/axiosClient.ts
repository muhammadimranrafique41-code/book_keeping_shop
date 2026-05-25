"use client";

import axios, { AxiosError, type AxiosRequestConfig } from "axios";

const STORAGE_KEY = "bks.session";

/**
 * Single Axios instance used by the typed API wrappers.
 *
 * Reads the JWT from the AuthProvider's session in localStorage. On a 401
 * response it clears the session and broadcasts a `bks:auth-expired` event
 * that the toast provider listens for so the user gets a clear "please sign
 * in again" notice instead of a silent failure.
 */
export const apiClient = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1",
  timeout: 15_000,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const session = JSON.parse(raw) as { accessToken?: string };
        if (session.accessToken) {
          config.headers.Authorization = `Bearer ${session.accessToken}`;
        }
      }
    } catch {
      // ignore corrupt storage
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      !error.config?.url?.includes("/auth/login")
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent("bks:auth-expired", {
          detail: { message: "Your session expired. Please sign in again." },
        }),
      );
      // Hard redirect so the auth context resets cleanly.
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  message?: string;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: unknown };
}

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export async function unwrap<T>(
  promise: Promise<{ data: ApiEnvelope<T> }>,
): Promise<{ data: T; meta?: ApiSuccess<T>["meta"] }> {
  try {
    const res = await promise;
    if (!res.data.success) {
      throw new Error(res.data.error.message);
    }
    return { data: res.data.data, meta: res.data.meta };
  } catch (err) {
    if (err instanceof AxiosError) {
      const data = err.response?.data as ApiFailure | undefined;
      if (data?.error?.message) {
        throw new Error(data.error.message);
      }
      if (err.code === "ERR_NETWORK") {
        throw new Error(
          "Cannot reach the API. Make sure the backend is running and CORS is configured.",
        );
      }
    }
    throw err;
  }
}

export type RequestOptions = AxiosRequestConfig;
