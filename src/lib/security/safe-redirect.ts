// Where to send someone after sign-in or an email link.
// Only addresses on VendorHub are allowed (they must start with a single "/"),
// so a crafted link can't send people to another website.
// Safe to use in browser and server code.

export function safeRedirect(value: string | null | undefined, fallback: string, blockedPrefixes: string[] = []): string {
  if (!value) return fallback;
  const v = value.trim();
  if (!v.startsWith("/")) return fallback;
  if (v.startsWith("//") || v.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(v)) return fallback;
  if (blockedPrefixes.some((p) => v === p || v.startsWith(p + "/") || v.startsWith(p + "?"))) return fallback;
  try {
    const decoded = decodeURIComponent(v.split(/[?#]/)[0]);
    if (/[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.startsWith("//")) return fallback;
    const url = new URL(v, "https://vendorhub.invalid");
    const normal = new URL(decoded, "https://vendorhub.invalid");
    if (url.origin !== "https://vendorhub.invalid" || normal.origin !== url.origin) return fallback;
    if (blockedPrefixes.some(p => normal.pathname === p || normal.pathname.startsWith(p + "/"))) return fallback;
    if (url.pathname.startsWith("//")) return fallback;
  } catch { return fallback; }
  return v;
}
