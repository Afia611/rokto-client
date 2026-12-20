"use client";

import type { AccountStatus, BloodGroup, UserRole } from "./blood";
import type { DonationRequestStatus } from "./donation";

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  bloodGroup: BloodGroup | null;
  district: string | null;
  upazila: string | null;
  availableForDonation: boolean;
  directoryConsent: boolean;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MeResponse {
  user: ApiUser;
}

export interface UsersListResponse {
  users: ApiUser[];
  pagination: Pagination;
}

export interface DonationRequestRecord {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donorId: string | null;
  donorName: string | null;
  donorEmail: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DonationRequestResponse {
  request: DonationRequestRecord;
}

export interface DonationRequestsListResponse {
  requests: DonationRequestRecord[];
  pagination: Pagination;
}

export interface DonationMatchingResponse {
  requests: DonationRequestRecord[];
}

/**
 * Read-only projection of an accepted commitment (API allowlist). Never
 * contains requester contact details, request messages or donor fields.
 */
export interface DonationCommitmentRecord {
  id: string;
  bloodGroup: BloodGroup;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  donationDate: string;
  donationTime: string;
  status: DonationRequestStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DonationCommitmentsListResponse {
  commitments: DonationCommitmentRecord[];
  pagination: Pagination;
}

/** Privacy-minimal projection returned by the public share endpoint. */
export interface PublicDonationShareRecord {
  id: string;
  bloodGroup: BloodGroup;
  recipientDistrict: string;
  recipientUpazila: string;
  donationDate: string;
}

export interface PublicDonationShareResponse {
  request: PublicDonationShareRecord;
}

export interface DeleteDonationRequestResponse {
  deleted: boolean;
  id: string;
}

export interface DashboardStats {
  totalDonors: number;
  totalFunding: number;
  currency: string;
  totalRequests: number;
}

export interface DashboardStatsResponse {
  stats: DashboardStats;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    message: string,
    options: { status: number; code?: string; details?: ApiErrorDetail[] },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readErrorPayload(payload: unknown): {
  message?: string;
  code?: string;
  details?: ApiErrorDetail[];
} {
  if (!isRecord(payload)) return {};
  const nested = isRecord(payload.error) ? payload.error : payload;
  const message =
    typeof nested.message === "string" ? nested.message : undefined;
  const code = typeof nested.code === "string" ? nested.code : undefined;
  const details = Array.isArray(nested.details)
    ? nested.details
        .filter(isRecord)
        .map((item) => ({
          field: typeof item.field === "string" ? item.field : "",
          message: typeof item.message === "string" ? item.message : "",
        }))
        .filter((item) => item.message.length > 0)
    : undefined;
  return { message, code, details };
}

function fallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return "Some of the submitted details are invalid.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested record could not be found.";
    case 409:
      return "That change conflicts with the current state of the account.";
    default:
      return "Something went wrong while talking to the server. Please try again.";
  }
}

function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new ApiError(
      "The API URL is not configured. Set NEXT_PUBLIC_API_URL and rebuild the app.",
      { status: 0, code: "CONFIG_ERROR" },
    );
  }
  return raw.replace(/\/+$/, "");
}

/**
 * Requests a brand-new short-lived JWT from Better Auth. The JWT endpoint is
 * same-origin, authenticated by the httpOnly session cookie, and never cached
 * in browser storage.
 */
async function getFreshJwt(): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch("/api/auth/token", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      "Unable to reach the authentication service. Check your connection and try again.",
      { status: 0, code: "NETWORK_ERROR" },
    );
  }

  if (response.status === 401 || response.status === 403) {
    return null;
  }

  if (!response.ok) {
    throw new ApiError(
      "Could not establish a secure session with the API. Please try again.",
      { status: response.status, code: "TOKEN_REQUEST_FAILED" },
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("The authentication service returned an invalid response.", {
      status: response.status,
      code: "TOKEN_RESPONSE_INVALID",
    });
  }

  if (!isRecord(payload) || typeof payload.token !== "string" || !payload.token) {
    return null;
  }
  return payload.token;
}

interface ApiFetchOptions extends Omit<RequestInit, "body" | "headers"> {
  /** Plain JSON body; serialized automatically. */
  body?: unknown;
  headers?: HeadersInit;
}

/**
 * Authenticated fetch helper for blood-donation-server.
 * - obtains a fresh Better Auth JWT for every call
 * - sends it as `Authorization: Bearer <token>`
 * - normalizes errors into ApiError
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const token = await getFreshJwt();
  if (!token) {
    throw new ApiError("Your session has expired. Please sign in again.", {
      status: 401,
      code: "UNAUTHENTICATED",
    });
  }

  const baseUrl = getApiBaseUrl();
  const { body, headers, ...init } = options;
  const hasBody = body !== undefined;

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  requestHeaders.set("Authorization", `Bearer ${token}`);
  if (hasBody) requestHeaders.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: requestHeaders,
      body: hasBody ? JSON.stringify(body) : undefined,
      cache: "no-store",
      credentials: "omit",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      "Unable to reach the server. Check your connection and try again.",
      { status: 0, code: "NETWORK_ERROR" },
    );
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text.length > 0) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const parsed = readErrorPayload(payload);
    throw new ApiError(parsed.message ?? fallbackMessage(response.status), {
      status: response.status,
      code: parsed.code,
      details: parsed.details,
    });
  }

  if (payload === null) {
    throw new ApiError("The server returned an empty response.", {
      status: response.status,
      code: "EMPTY_RESPONSE",
    });
  }

  return payload as T;
}

export interface ApiDownload {
  blob: Blob;
  filename: string;
}

function readDownloadFilename(
  header: string | null,
  fallback: string,
): string {
  if (!header) return fallback;
  const quoted = /filename="([^"]+)"/i.exec(header)?.[1];
  const plain = /filename=([^;]+)/i.exec(header)?.[1]?.trim();
  const candidate = (quoted ?? plain ?? "").replace(/[\\/:*?"<>|]/g, "");
  return candidate.length > 0 ? candidate : fallback;
}

/**
 * Authenticated binary download helper (used for `.ics` calendar files).
 * Uses the same short-lived JWT pattern as `apiFetch`, never sends cookies,
 * and still surfaces server error envelopes as `ApiError`.
 */
export async function apiDownload(
  path: string,
  fallbackFilename: string,
): Promise<ApiDownload> {
  const token = await getFreshJwt();
  if (!token) {
    throw new ApiError("Your session has expired. Please sign in again.", {
      status: 401,
      code: "UNAUTHENTICATED",
    });
  }

  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: "GET",
      headers: {
        Accept: "text/calendar, application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      credentials: "omit",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Check your connection and try again.",
      { status: 0, code: "NETWORK_ERROR" },
    );
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      const text = await response.text();
      payload = text.length > 0 ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
    const parsed = readErrorPayload(payload);
    throw new ApiError(parsed.message ?? fallbackMessage(response.status), {
      status: response.status,
      code: parsed.code,
      details: parsed.details,
    });
  }

  const blob = await response.blob();
  return {
    blob,
    filename: readDownloadFilename(
      response.headers.get("content-disposition"),
      fallbackFilename,
    ),
  };
}

interface PublicFetchOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

/**
 * Unauthenticated fetch helper for public endpoints (for example the Rokto
 * Guide chat). Never requests a JWT, never sends cookies, and enforces an
 * optional client-side timeout so a slow response falls back gracefully.
 */
export async function publicApiFetch<T>(
  path: string,
  options: PublicFetchOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const hasBody = options.body !== undefined;
  const controller = new AbortController();
  let timedOut = false;
  const handleExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", handleExternalAbort, { once: true });
  }
  const timer =
    options.timeoutMs !== undefined
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, options.timeoutMs)
      : undefined;

  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers: {
          Accept: "application/json",
          ...(hasBody ? { "Content-Type": "application/json" } : {}),
        },
        body: hasBody ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (timedOut) {
          throw new ApiError(
            "The request took too long. Please try again.",
            { status: 0, code: "TIMEOUT" },
          );
        }
        throw error;
      }
      throw new ApiError(
        "Unable to reach the server. Check your connection and try again.",
        { status: 0, code: "NETWORK_ERROR" },
      );
    }

    let payload: unknown = null;
    const text = await response.text();
    if (text.length > 0) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const parsed = readErrorPayload(payload);
      throw new ApiError(parsed.message ?? fallbackMessage(response.status), {
        status: response.status,
        code: parsed.code,
        details: parsed.details,
      });
    }

    if (payload === null) {
      throw new ApiError("The server returned an empty response.", {
        status: response.status,
        code: "EMPTY_RESPONSE",
      });
    }

    return payload as T;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    options.signal?.removeEventListener("abort", handleExternalAbort);
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
