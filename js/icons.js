function svgIcon(paths, className = 'w-4 h-4') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${paths}</svg>`;
}

export const icons = {
  compass: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/>',
      cls
    ),
  refreshCw: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      cls
    ),
  activity: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
      cls
    ),
  clock: (cls = 'w-4 h-4') =>
    svgIcon('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', cls),
  trees: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/>',
      cls
    ),
  heartPulse: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
      cls
    ),
  shieldAlert: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
      cls
    ),
  externalLink: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
      cls
    ),
  mapPin: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
      cls
    ),
  navigation: (cls = 'w-4 h-4') =>
    svgIcon('<polygon points="3 11 22 2 13 21 11 13 3 11"/>', cls),
  play: (cls = 'w-3.5 h-3.5') => svgIcon('<polygon points="6 3 20 12 6 21 6 3"/>', cls),
  pause: (cls = 'w-3.5 h-3.5') =>
    svgIcon('<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>', cls),
  square: (cls = 'w-3.5 h-3.5') =>
    svgIcon('<rect width="18" height="18" x="3" y="3" rx="2"/>', cls),
  checkCircle2: (cls = 'w-4 h-4') =>
    svgIcon('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', cls),
  route: (cls = 'w-4 h-4') =>
    svgIcon(
      '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
      cls
    ),
  users: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      cls
    ),
  check: (cls = 'w-3.5 h-3.5') => svgIcon('<path d="M20 6 9 17l-5-5"/>', cls),
  copy: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
      cls
    ),
  search: (cls = 'w-4 h-4') =>
    svgIcon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', cls),
  userCheck: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
      cls
    ),
  userPlus: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
      cls
    ),
  x: (cls = 'w-4 h-4') => svgIcon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', cls),
  packageIcon: (cls = 'w-4 h-4') =>
    svgIcon(
      '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
      cls
    ),
  shoppingBag: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
      cls
    ),
  logOut: (cls = 'w-3.5 h-3.5') =>
    svgIcon(
      '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
      cls
    ),
};
