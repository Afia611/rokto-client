interface AuthClientErrorShape {
  code?: string;
  message?: string;
  status?: number;
}

/**
 * Maps Better Auth client errors to concise, human-readable copy without
 * leaking whether an email exists (except on explicit sign-up conflicts).
 */
export function describeAuthError(
  error: AuthClientErrorShape,
  context: "sign-in" | "sign-up",
): string {
  const code = error.code ?? "";
  const status = error.status ?? 0;

  if (context === "sign-up" && (code === "USER_ALREADY_EXISTS" || status === 422)) {
    return "An account with this email already exists. Try signing in instead.";
  }

  if (status === 403 || code === "FORBIDDEN") {
    return (
      error.message ||
      "This account has been blocked. Please contact an administrator."
    );
  }

  if (
    context === "sign-in" &&
    (code === "INVALID_EMAIL_OR_PASSWORD" || status === 401)
  ) {
    return "That email and password combination doesn't match our records.";
  }

  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (status === 400 || status === 422) {
    return error.message || "Please review your details and try again.";
  }

  return (
    error.message || "We couldn't complete that request. Please try again."
  );
}
