/*
 * Which part of the app a user sees, decided by permissions — the same way the
 * web sidebar shows items (frontend/src/utils/navigation.js).
 *
 *  'dispatch' – can see all trips (dispatcher, fleet manager, admins)
 *  'driver'   – sees only their own trips
 */
export function appMode(can) {
  if (can('trips.viewAll') || can('trips.view') || can('dashboard.dispatch')) return 'dispatch';
  return 'driver';
}

export const homeFor = (can) => (appMode(can) === 'dispatch' ? '/(dispatch)' : '/(tabs)');
