export function getApiBaseUrl() {
  if (typeof window === "undefined") {
    return (
      process.env.INTERNAL_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      "http://localhost:4000/api/v1"
    );
  }
  // Use same-origin proxy path so CORS, CSP, localhost vs 127.0.0.1, and cookies always work cleanly
  return "/api/v1";
}

export async function apiFetch(path, init) {
  const base = getApiBaseUrl();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (init?.token) {
    headers.set("Authorization", `Bearer ${init.token}`);
  }
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    credentials: "include",
    next: init?.revalidate !== undefined ? { revalidate: init.revalidate } : undefined,
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `API error ${res.status}`;
    throw new Error(msg);
  }
  return await res.json();
}
