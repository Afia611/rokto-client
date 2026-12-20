import "server-only";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const MAX_BODY_SIZE = MAX_IMAGE_SIZE + 32 * 1024;
const LIMIT_WINDOW = 60_000;
let windowStarted = 0;
let uploads = 0;

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

function matchesImage(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mime === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  if (mime === "image/webp") return Buffer.from(bytes.subarray(0, 4)).toString() === "RIFF" && Buffer.from(bytes.subarray(8, 12)).toString() === "WEBP";
  return false;
}

export async function POST(request: Request) {
  const key = process.env.IMGBB_API_KEY?.trim();
  if (!key) return fail("Photo upload is not configured.", 503);

  // Browser requests are same-origin. Reject foreign sites before reading the body.
  const allowedOrigin = process.env.BETTER_AUTH_URL?.replace(/\/+$/, "");
  if (!allowedOrigin || request.headers.get("origin") !== allowedOrigin) {
    return fail("Invalid upload origin.", 403);
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    return fail("Select an image file.", 415);
  }
  const size = Number(request.headers.get("content-length"));
  if (!Number.isFinite(size) || size <= 0 || size > MAX_BODY_SIZE) {
    return fail("Upload must be smaller than 2 MB.", 413);
  }

  // Lightweight per-instance quota guard for this pre-registration endpoint.
  const now = Date.now();
  if (now - windowStarted >= LIMIT_WINDOW) {
    uploads = 0;
    windowStarted = now;
  }
  if (uploads >= 15) return fail("Too many uploads. Try again in a minute.", 429);
  uploads++;

  try {
    const image = (await request.formData()).get("image");
    if (!(image instanceof File) || !image.size || image.size > MAX_IMAGE_SIZE) {
      return fail("Select a photo up to 2 MB.", 400);
    }
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!matchesImage(bytes, image.type)) {
      return fail("Choose a valid JPEG, PNG or WebP photo.", 400);
    }

    const body = new FormData();
    body.append("key", key);
    body.append("image", image, "avatar");
    const response = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const result = await response.json() as { success?: boolean; data?: { url?: string } };
    if (!response.ok || !result.success || !result.data?.url) {
      return fail("Photo upload failed. Please try again.", 502);
    }
    const url = new URL(result.data.url);
    if (url.protocol !== "https:" || url.hostname !== "i.ibb.co") {
      return fail("Photo host returned an unexpected URL.", 502);
    }
    return Response.json({ url: url.href });
  } catch {
    return fail("Could not upload your photo. Please try again.", 502);
  }
}
