const MAX_REDIRECT_LENGTH = 2048;

export function authLink(
  path: "/sign-in" | "/sign-up" | "/sign-up/check-email",
  next: unknown,
) {
  const target = workspaceTarget(next, "");
  const route =
    path !== "/sign-up/check-email" && isBusinessTarget(target)
      ? "/provider" + path
      : path;
  return target ? `${route}?next=${encodeURIComponent(target)}` : route;
}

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

export function workspaceTarget(value: unknown, fallback = "/account") {
  const safe = getSafeInternalRedirectPath(value, fallback);
  if (!safe) return "";
  const url = new URL(safe, "https://local.invalid");
  if (url.pathname === "/account/provider-claims" || url.pathname === "/claim")
    url.pathname = "/provider/claims";
  const route = url.pathname + url.search + url.hash;
  if (/^\/(provider\/)?sign-(in|up)(\/|$)/.test(url.pathname)) return fallback;
  return getSafeInternalRedirectPath(route, fallback);
}
export function isBusinessTarget(value: unknown) {
  return /^\/(?:provider|invitations)(?:[/?#]|$)/.test(
    workspaceTarget(value, ""),
  );
}
export function businessTarget(value: unknown) {
  return isBusinessTarget(value) ? workspaceTarget(value) : "/provider";
}

export function signInPath(next: unknown, requestPath = "/account") {
  return authLink("/sign-in", workspaceTarget(requestPath));
}
