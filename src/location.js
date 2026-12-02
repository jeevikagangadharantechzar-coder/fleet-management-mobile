import { Platform } from 'react-native';
import * as Location from 'expo-location';

/*
 * Phone location for the backend's fraud checks (Settings → Fraud checks → "Require location").
 * Sent with: trip start / complete, expense submit, journey updates.
 *
 * Never throws: resolves to { lat, lng, accuracy } or null (permission denied, GPS off,
 * timed out). When location is required, the server answers with a clear message.
 */
let asked = false;

export async function getPosition({ timeoutMs = 12000 } = {}) {
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !navigator.geolocation) return null;
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && !asked) {
      asked = true; // ask once per app run; afterwards the phone's settings decide
      ({ status } = await Location.requestForegroundPermissionsAsync());
    }
    if (status !== 'granted') return null;

    // A fix from the last minute is good enough and instant
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 60000, requiredAccuracy: 200 }).catch(() => null);
    const pos =
      recent ||
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]));
    if (!pos?.coords) return null;
    const { latitude, longitude, accuracy } = pos.coords;
    return { lat: latitude, lng: longitude, accuracy: accuracy != null ? Math.round(accuracy) : undefined };
  } catch {
    return null;
  }
}

/** Adds lat / lng / accuracy to a multipart form (the backend reads these flat fields). */
export function appendGeo(form, geo) {
  if (!geo) return;
  form.append('lat', String(geo.lat));
  form.append('lng', String(geo.lng));
  if (geo.accuracy !== undefined) form.append('accuracy', String(geo.accuracy));
}
