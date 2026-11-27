export const getToken = () => localStorage.getItem("admin_token");
export const setToken = (t) => (t ? localStorage.setItem("admin_token", t) : localStorage.removeItem("admin_token"));

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || "Request failed"), { status: res.status });
  return json;
}
