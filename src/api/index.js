import { Platform } from 'react-native';
import { request } from './client';
import { appendGeo, getPosition } from '../location';

/*
 * Every backend endpoint the app uses (driver + dispatcher). Screens never call fetch() directly.
 */

// ---- Auth --------------------------------------------------------------
export const auth = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }), // { data: { token, user, permissions } }
  me: () => request('/auth/me'), // { data: { user, permissions } }
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'PUT', body: { currentPassword, newPassword } }), // { data: { token, user, permissions } }
  logout: () => request('/auth/logout', { method: 'POST' }),
};

// ---- Dashboard ---------------------------------------------------------
export const dashboard = {
  driver: () => request('/dashboard/driver'), // { data: { linked, driver, kpis, activeTrip, pending, upcoming } }
  dispatch: () => request('/dashboard/dispatch'), // { data: { kpis, todaySchedule, unassigned } }
};

// ---- Trip management (dispatcher / manager) -----------------------------
export const tripAdmin = {
  // { trips, pagination: { page, limit, total, pages } } — newest first
  list: (query) => request('/trips', { query }),
  // Trips starting between two times: { trips }
  schedule: (startDate, endDate) => request('/trips/dashboard/schedule', { query: { startDate, endDate } }),
  create: (data) => request('/trips', { method: 'POST', body: data }), // { trip }
  update: (id, data) => request(`/trips/${id}`, { method: 'PUT', body: data }), // { trip }
  // First assignment uses /assign, a change uses /reassign (recorded differently in the history)
  assign: (id, vehicle, driver, isChange) => request(`/trips/${id}/${isChange ? 'reassign' : 'assign'}`, { method: 'PATCH', body: { vehicle, driver } }),
  cancel: (id, reason) => request(`/trips/${id}/cancel`, { method: 'PATCH', body: { reason } }),
  approve: (id) => request(`/trips/${id}/approve`, { method: 'PATCH' }),
  rejectRequest: (id, reason) => request(`/trips/${id}/reject`, { method: 'PATCH', body: { reason } }),
  review: (id, notes) => request(`/trips/${id}/review`, { method: 'PATCH', body: { notes } }),
  // Free for a time window; excludeTripId keeps the trip's own vehicle/driver in the list
  availableVehicles: (startTime, endTime, excludeTripId) => request('/trips/available-vehicles', { query: { startTime, endTime, excludeTripId } }), // { vehicles }
  availableDrivers: (startTime, endTime, excludeTripId) => request('/trips/available-drivers', { query: { startTime, endTime, excludeTripId } }), // { drivers }
};

// ---- Fleet (read-only for dispatchers) ---------------------------------
export const fleet = {
  vehicles: (query) => request('/vehicles', { query }), // { data, meta: { total, summary } }
  vehicle: (id) => request(`/vehicles/${id}`), // { data } incl. recentTrips
  drivers: (query) => request('/drivers', { query }), // { data, meta }
  driver: (id) => request(`/drivers/${id}`), // { data } incl. recentTrips, completedTrips, totalKm
};

// ---- Trips -------------------------------------------------------------
export const trips = {
  mine: (status) => request('/trips/my-trips', { query: { status } }), // { trips }
  get: (id) => request(`/trips/${id}`), // { trip }
  accept: (id) => request(`/trips/${id}/accept`, { method: 'PATCH' }),
  reject: (id, reason) => request(`/trips/${id}/driver-reject`, { method: 'PATCH', body: { reason } }),
  // Start / complete: odometer reading + odometer photo ({ uri, name, type }), both required
  start: async (id, startingOdometer, photo) =>
    request(`/trips/${id}/start`, { method: 'PATCH', body: await odometerForm('startingOdometer', startingOdometer, photo), timeout: 90000 }),
  pause: (id) => request(`/trips/${id}/pause`, { method: 'PATCH' }),
  resume: (id) => request(`/trips/${id}/resume`, { method: 'PATCH' }),
  complete: async (id, endingOdometer, photo) =>
    request(`/trips/${id}/complete`, { method: 'PATCH', body: await odometerForm('endingOdometer', endingOdometer, photo), timeout: 90000 }),
  // eventType: note | location | delay | fuel | issue — the phone's location is attached when available
  addEvent: async (id, event) => request(`/trips/${id}/events`, { method: 'PATCH', body: { ...event, geo: (await getPosition()) || undefined } }),
};

// ---- Expenses ----------------------------------------------------------
export const expenses = {
  list: (query) => request('/expenses', { query }), // { data: [...], meta: { summary, ... } }
  get: (id) => request(`/expenses/${id}`), // { data }
  /**
   * fields: { trip, category, amount, description?, fuelLitres?, expenseDate? }
   * photos: [{ uri, name, type }] from the camera / gallery
   */
  // The phone's location goes with a new expense (required when Settings → Fraud checks → "Require location" is on)
  submit: async (fields, photos = []) => {
    const form = await toForm(fields, photos);
    appendGeo(form, await getPosition());
    return request('/expenses', { method: 'POST', body: form, timeout: 90000 });
  },
  resubmit: async (id, fields, photos = []) =>
    request(`/expenses/${id}`, { method: 'PUT', body: await toForm(fields, photos), timeout: 90000 }),
};

async function appendPhoto(form, field, p) {
  if (Platform.OS === 'web') {
    // Browsers need the actual file data (the picker gives a blob:/data: URL).
    const blob = await (await fetch(p.uri)).blob();
    form.append(field, new Blob([blob], { type: p.type || blob.type }), p.name);
  } else {
    // Phones: React Native's { uri, name, type } file part (sent with XMLHttpRequest, see client.js).
    form.append(field, { uri: p.uri, name: p.name, type: p.type });
  }
}

// Start / complete: reading + odometer photo + the phone's location (fraud checks)
async function odometerForm(field, value, photo) {
  const form = new FormData();
  form.append(field, String(value));
  if (photo) await appendPhoto(form, 'photo', photo);
  appendGeo(form, await getPosition());
  return form;
}

async function toForm(fields, photos) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') form.append(k, String(v));
  });
  for (const p of photos) {
    if (Platform.OS === 'web') {
      // Browsers need the actual file data (the picker gives a blob:/data: URL).
      const blob = await (await fetch(p.uri)).blob();
      form.append('receipts', new Blob([blob], { type: p.type || blob.type }), p.name);
    } else {
      // Phones: React Native's { uri, name, type } file part (sent with XMLHttpRequest, see client.js).
      form.append('receipts', { uri: p.uri, name: p.name, type: p.type });
    }
  }
  return form;
}

// ---- Notifications -----------------------------------------------------
export const notifications = {
  list: (limit = 50) => request('/notifications', { query: { limit } }), // { notifications, unreadCount }
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => request('/notifications/mark-all-read', { method: 'POST' }),
  remove: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),
};

// ---- Settings (expense categories, currency) ---------------------------
export const settings = {
  get: () => request('/settings'), // { data: { expenseCategories, company: { currency } ... } }
};
