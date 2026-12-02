import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config';

const TOKEN_KEY = 'fleetpro.token';
let token = null;
let onUnauthorized = null;

// Phones keep the token in secure storage; the browser (web preview) has no such store, so it uses localStorage.
const store =
  Platform.OS === 'web'
    ? {
        get: async () => globalThis.localStorage?.getItem(TOKEN_KEY) ?? null,
        set: async (v) => globalThis.localStorage?.setItem(TOKEN_KEY, v),
        remove: async () => globalThis.localStorage?.removeItem(TOKEN_KEY),
      }
    : {
        get: () => SecureStore.getItemAsync(TOKEN_KEY),
        set: (v) => SecureStore.setItemAsync(TOKEN_KEY, v),
        remove: () => SecureStore.deleteItemAsync(TOKEN_KEY),
      };

export async function loadToken() {
  token = await store.get();
  return token;
}
export async function saveToken(value) {
  token = value;
  if (value) await store.set(value);
  else await store.remove();
}
export const getToken = () => token;

/** Called once by AuthProvider: signs the user out when the API answers 401. */
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Calls the backend. `body` may be a plain object (sent as JSON) or FormData (multipart upload).
 * Resolves with the parsed JSON response; rejects with ApiError carrying the server's message.
 */
export async function request(path, { method = 'GET', body, query, timeout = 20000 } = {}) {
  let url = `${API_URL}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  // File uploads on phones go through XMLHttpRequest: Expo SDK 58 replaces `fetch` with
  // expo/fetch, which cannot send React Native's { uri, name, type } file parts.
  const { status, data } =
    isForm && Platform.OS !== 'web'
      ? await sendWithXhr(url, method, headers, body, timeout)
      : await sendWithFetch(url, method, headers, body ? (isForm ? body : JSON.stringify(body)) : undefined, timeout);

  if (status < 200 || status >= 300) {
    const fieldMsg = data?.errors?.map?.((e) => e.message).join('\n');
    const message = fieldMsg || data?.message || `Request failed (${status})`;
    if (status === 401 && token && onUnauthorized) onUnauthorized(data?.message);
    throw new ApiError(message, status, data?.errors);
  }
  return data;
}

const unreachable = () => new ApiError(`Cannot reach the server at ${API_URL}. Check your connection.`, 0);
const tooSlow = () => new ApiError('The server took too long to respond.', 0);

async function sendWithFetch(url, method, headers, body, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(url, { method, headers, body, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') throw tooSlow();
    // A network failure is a TypeError; anything else is a bug in the request itself.
    if (err instanceof TypeError || /network/i.test(err.message)) throw unreachable();
    throw new ApiError(err.message || 'Request failed.', 0);
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON response (e.g. proxy error page)
  }
  return { status: res.status, data };
}

function sendWithXhr(url, method, headers, form, timeout) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.timeout = timeout;
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // non-JSON response
      }
      resolve({ status: xhr.status, data });
    };
    xhr.onerror = () => reject(unreachable());
    xhr.ontimeout = () => reject(tooSlow());
    xhr.send(form);
  });
}
