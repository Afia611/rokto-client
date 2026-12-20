"use client";

import type { PublicDonationShareRecord } from "./api";
import { formatLocalDate } from "./format";

/**
 * Public sharing only ever uses this privacy-minimal projection: blood group,
 * district/upazila, date and the public request URL. Recipient names, hospital
 * details, requester emails and request messages are never included.
 */
export type ShareableRequest = Pick<
  PublicDonationShareRecord,
  "id" | "bloodGroup" | "recipientDistrict" | "recipientUpazila" | "donationDate"
>;

export interface RequestSharePayload {
  title: string;
  text: string;
  url: string;
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

function getOrigin(): string {
  return typeof window !== "undefined" ? window.location.origin : "";
}

/** Builds the exact safe share payload (title, text, public URL). */
export function buildRequestSharePayload(
  request: ShareableRequest,
  origin: string = getOrigin(),
): RequestSharePayload {
  const base = origin.replace(/\/+$/, "");
  const url = `${base}/requests/${encodeURIComponent(request.id)}`;
  const text = `Blood donation needed: ${request.bloodGroup} blood in ${request.recipientUpazila}, ${request.recipientDistrict} on ${formatLocalDate(request.donationDate)}.`;
  return { title: "Blood donation request · Rokto", text, url };
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context: try the legacy fallback below.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Shares a pending request via the native Web Share API when available, and
 * falls back to copying the safe message + public URL to the clipboard.
 */
export async function shareRequest(
  request: ShareableRequest,
): Promise<ShareOutcome> {
  const payload = buildRequestSharePayload(request);

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // NotAllowedError and other failures fall back to the clipboard.
    }
  }

  const copied = await copyTextToClipboard(`${payload.text} ${payload.url}`);
  return copied ? "copied" : "failed";
}
