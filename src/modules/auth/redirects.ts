const MAX_REDIRECT_LENGTH = 2048;

export function getSafeInternalRedirectPath(
  value: unknown,
  fallback = "/account",
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_REDIRECT_LENGTH
  ) {
    return fallback;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback;
  }

  if (/^[a-z][a-z\d+.-]*:/i.test(value) || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }

  return value;
}

export function signInPath(next: unknown, requestPath = "/account") {
  const target = getSafeInternalRedirectPath(requestPath, "/account");
  const url = new URL("/sign-in", "http://elumi360.local");
  url.searchParams.set("next", target);
  return `${url.pathname}${url.search}`;
}
