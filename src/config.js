import Constants from 'expo-constants';

/*
 * Backend API base URL.
 *
 * - If EXPO_PUBLIC_API_URL is set (mobile/.env.local), it is used as is.
 *   Always set it for real builds, e.g. https://your-domain.com/api
 * - In development without it, the app uses the same computer that serves the app
 *   (the Expo dev server's address) on port 5000, so a changed Wi-Fi IP needs no edit.
 */
function devBackendUrl() {
  // Browser preview: the backend is on the same machine the page was opened from.
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:5000/api`;
  }
  const hostUri = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost || '';
  const host = hostUri.split(':')[0];
  // A tunnel address (*.exp.direct) can't reach the backend: fall back to localhost (works on web).
  if (!host || host.endsWith('.exp.direct')) return 'http://localhost:5000/api';
  return `http://${host}:5000/api`;
}

const fromEnv = process.env.EXPO_PUBLIC_API_URL;

export const API_URL = (fromEnv || (__DEV__ ? devBackendUrl() : 'http://localhost:5000/api')).replace(/\/+$/, '');

// Socket.IO connects to the server origin (API_URL without the /api path).
export const SERVER_ORIGIN = API_URL.replace(/\/api$/, '');
