import { lang, tr, trServer } from "../i18n";
// Client HTTP unique : session Django (cookie HttpOnly) + jeton CSRF en en-tete.
// Aucun jeton d'authentification n'est accessible au JavaScript.

const BASE = import.meta.env.VITE_API_BASE || "/api";

export class ApiError extends Error {
  constructor(status, detail, errors = {}) {
    super(detail || tr("Une erreur est survenue."));
    this.status = status;
    this.errors = errors;
  }
}

function readCookie(name) {
  const match = document.cookie.split("; ").find((c) => c.startsWith(name + "="));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

let csrfReady = null;
export function ensureCsrf() {
  if (readCookie("csrftoken")) return Promise.resolve();
  if (!csrfReady)
    csrfReady = fetch(`${BASE}/auth/csrf/`, { credentials: "same-origin" }).finally(() => {
      csrfReady = null;
    });
  return csrfReady;
}

async function request(method, path, body) {
  const unsafe = !["GET", "HEAD"].includes(method);
  if (unsafe) await ensureCsrf();

  const headers = { Accept: "application/json", "Accept-Language": lang };
  let payload;
  if (body instanceof FormData) {
    payload = body; // le navigateur fixe le Content-Type multipart
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (unsafe) headers["X-CSRFToken"] = readCookie("csrftoken") || "";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: payload,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, tr("Le serveur ne répond pas. Vérifiez que le backend est lancé."));
  }
  if (res.status === 204) return null;
  const data = trServer(await res.json().catch(() => ({})));
  if (!res.ok) {
    const detail =
      res.status === 429 ? tr("Trop de tentatives. Patientez une minute.") : data.detail;
    throw new ApiError(res.status, detail, data.errors || {});
  }
  return data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body ?? {}),
  patch: (path, body) => request("PATCH", path, body ?? {}),
};

export function qs(params) {
  const s = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== "" && v != null),
  ).toString();
  return s ? `?${s}` : "";
}
