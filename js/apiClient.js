// In-memory Bearer session client (never persisted to localStorage/sessionStorage)
let sessionToken = null;

export function setAuthToken(token) {
  sessionToken = token;
}

export function getAuthToken() {
  return sessionToken;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

import {demoRequest} from './demoApi.js';
export async function apiFetch(url, init = {}) { return demoRequest(url, init); }
