/*
 * FleetPro "cinematic dark" design tokens — same values as the web app
 * (frontend/src/index.css @theme and the Badge / metric-card colour maps).
 */
export const colors = {
  abyss: '#070b14', // page background
  deep: '#0b1220', // inputs, secondary background
  sidebar: '#080e19', // tab bar
  surface: '#101b2d', // cards
  elevated: '#152238', // raised / pressed

  accent: '#38bdf8',
  accent2: '#6366f1',

  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',

  ink: '#f8fafc',
  muted: '#94a3b8',
  faint: '#64748b',

  line: 'rgba(148,163,184,0.15)',
  lineStrong: 'rgba(148,163,184,0.28)',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_600SemiBold',
  displayBold: 'SpaceGrotesk_700Bold',
};

// Badge colours (Tailwind 400 = dot/ring, 300 = text), as in web components/ui/Badge.jsx
export const badgeColors = {
  green: { base: '74,222,128', text: '#86efac' },
  red: { base: '248,113,113', text: '#fca5a5' },
  yellow: { base: '251,191,36', text: '#fcd34d' },
  blue: { base: '56,189,248', text: '#7dd3fc' },
  indigo: { base: '129,140,248', text: '#a5b4fc' },
  purple: { base: '167,139,250', text: '#c4b5fd' },
  teal: { base: '45,212,191', text: '#5eead4' },
  gray: { base: '148,163,184', text: '#cbd5e1' },
};

// KPI card accents, as in web components/cinematic/AnimatedMetricCard.jsx
export const accents = {
  sky: { rgb: '56,189,248', text: '#7dd3fc' },
  indigo: { rgb: '99,102,241', text: '#a5b4fc' },
  green: { rgb: '34,197,94', text: '#86efac' },
  amber: { rgb: '245,158,11', text: '#fcd34d' },
  red: { rgb: '239,68,68', text: '#fca5a5' },
  teal: { rgb: '45,212,191', text: '#5eead4' },
};

// Status → label + badge colour (web utils/constants.js)
const TRIP_STATUS_META = {
  Requested: { label: 'Requested', badge: 'gray' },
  'Pending Approval': { label: 'Pending Approval', badge: 'yellow' },
  Assigned: { label: 'Assigned', badge: 'blue' },
  Accepted: { label: 'Accepted', badge: 'indigo' },
  'In Progress': { label: 'In Progress', badge: 'teal' },
  Paused: { label: 'Paused', badge: 'yellow' },
  Completed: { label: 'Completed', badge: 'green' },
  Closed: { label: 'Closed', badge: 'gray' },
  Cancelled: { label: 'Cancelled', badge: 'gray' },
  Rejected: { label: 'Rejected', badge: 'red' },
};
const EXPENSE_STATUS_META = {
  Pending: { label: 'Pending review', badge: 'yellow' },
  Returned: { label: 'Returned', badge: 'purple' },
  Approved: { label: 'Approved', badge: 'blue' },
  Rejected: { label: 'Rejected', badge: 'red' },
  Paid: { label: 'Paid', badge: 'green' },
};

// Live vehicle / driver status (web LIVE_STATUS_META)
const LIVE_STATUS_META = {
  available: { label: 'Available', badge: 'green' },
  assigned: { label: 'Booked', badge: 'indigo' },
  on_trip: { label: 'On trip', badge: 'teal' },
  under_maintenance: { label: 'In workshop', badge: 'yellow' },
  on_leave: { label: 'On leave', badge: 'gray' },
  inactive: { label: 'Inactive', badge: 'red' },
};
export const liveStatusMeta = (s) => LIVE_STATUS_META[s] || { label: s || 'Unknown', badge: 'gray' };

export const tripStatusMeta =(s) => TRIP_STATUS_META[s] || { label: s || 'Unknown', badge: 'gray' };
export const expenseStatusMeta = (s) => EXPENSE_STATUS_META[s] || { label: s || 'Unknown', badge: 'gray' };

export const rgba = (rgb, a) => `rgba(${rgb},${a})`;
