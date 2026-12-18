const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const token = {
  get: () => localStorage.getItem("agentflow_token"),
  set: (value: string | null) => value ? localStorage.setItem("agentflow_token", value) : localStorage.removeItem("agentflow_token")
};
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  const t = token.get();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  const res = await fetch(`${API}/api/v1${path}`, { ...options, headers });
  if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.detail || `HTTP ${res.status}`); }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
