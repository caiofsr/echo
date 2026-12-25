const destinations = ["/", "/hours", "/invoices", "/clients", "/settings"];
const base = "https://echo.invalid";

/** Where to go after signing in: only a known page of Echo, never another site. */
export function safeDestination(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    !URL.canParse(value, base)
  )
    return "/";
  const url = new URL(value, base);
  return url.origin === base && destinations.includes(url.pathname)
    ? `${url.pathname}${url.search}${url.hash}`
    : "/";
}
