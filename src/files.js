import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_URL } from './config';
import { getToken } from './api/client';

/*
 * Uploaded files are only served to signed-in users (Authorization header),
 * so they can't be opened with a plain link.
 */

// which = 'start' | 'end'
export const odometerPhotoUrl = (tripId, which) => `${API_URL}/trips/${tripId}/odometer-photo/${which}`;
export const expenseFileUrl = (expenseId, attId) => `${API_URL}/expenses/${expenseId}/attachments/${attId}`;
export const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });
export const isImage = (mimeType = '') => mimeType.startsWith('image/');

/** Error for a file that could not be fetched; `status` 404 = missing on the server. */
export class FileFetchError extends Error {
  constructor(status) {
    super(status === 404 ? 'File is missing on the server.' : status === 401 || status === 403 ? 'Not allowed to view this file.' : `Could not load the file (${status || 'network error'}).`);
    this.status = status;
  }
}

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
const pending = new Map(); // cache key -> Promise<local uri> (thumbnail + viewer share one download)

/**
 * Phone: downloads a server file once (with the login token) into the app cache and
 * returns its local file:// URI. Images are then shown from the local copy, which is
 * more reliable than asking the image component to send auth headers.
 */
export function cachedServerFile(url, key, mimeType) {
  const name = `att-${String(key).replace(/[^\w-]/g, '')}.${EXT[mimeType] || 'bin'}`;
  if (pending.has(name)) return pending.get(name);
  const job = (async () => {
    const dest = new File(Paths.cache, name);
    if (dest.exists && dest.size > 0) return dest.uri;
    let res;
    try {
      res = await fetch(url, { headers: authHeaders() });
    } catch {
      throw new FileFetchError(0);
    }
    if (!res.ok) throw new FileFetchError(res.status);
    const bytes = new Uint8Array(await res.arrayBuffer());
    dest.create({ overwrite: true });
    await dest.write(bytes);
    return dest.uri;
  })();
  pending.set(name, job);
  job.catch(() => pending.delete(name)); // allow a retry after a failure
  return job;
}

// Browser: fetch the file with the token and return a temporary blob: URL.
export async function fetchBlobUrl(url) {
  let res;
  try {
    res = await fetch(url, { headers: authHeaders() });
  } catch {
    throw new FileFetchError(0);
  }
  if (!res.ok) throw new FileFetchError(res.status);
  return URL.createObjectURL(await res.blob());
}

/**
 * Opens a server file in the phone's own viewer (PDF reader, gallery, ...).
 * Phone: downloads it to the app cache, then shows the system "Open with / Share" sheet.
 * Browser: opens it in a new tab.
 */
export async function openServerFile(url, { name = 'file', mimeType } = {}) {
  if (Platform.OS === 'web') {
    window.open(await fetchBlobUrl(url), '_blank');
    return;
  }
  const safeName = String(name).replace(/[^\w.\-]+/g, '_') || 'file';
  const dest = new File(Paths.cache, `${Date.now()}-${safeName}`);
  if (dest.exists) dest.delete();
  const task = File.createDownloadTask(url, dest, { headers: authHeaders() });
  const file = await task.downloadAsync();
  if (!file) throw new Error('Download was interrupted.');
  if (!(await Sharing.isAvailableAsync())) throw new Error('This device cannot open files from the app.');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name, UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined });
}
