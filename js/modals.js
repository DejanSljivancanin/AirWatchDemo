import { apiFetch, escapeHtml } from './apiClient.js';
import { PROFILE_META } from './airQualityEngine.js';
import { icons } from './icons.js';

export class AuthModalController {
  constructor() {
    this.mode = 'login';
    this.displayName = '';
    this.email = '';
    this.password = '';
    this.profileType = 'athlete';
    this.busy = false;
    this.errorMsg = null;
    this.wasOpen = false;
  }

  render(container, { isOpen, defaultProfileType, defaultStationId }, handlers) {
    if (!isOpen) {
      this.wasOpen = false;
      container.innerHTML = '';
      return;
    }

    if (!this.wasOpen) {
      this.profileType = defaultProfileType;
      this.errorMsg = null;
      this.wasOpen = true;
    }

    const profileButtons = ['athlete', 'cardio_chronic', 'senior']
      .map(
        (pt) => `
        <button
          type="button"
          data-auth-pt="${pt}"
          class="py-2 px-2 text-xs font-semibold rounded-lg border transition-colors ${
            this.profileType === pt
              ? 'border-emerald-600 bg-emerald-50/60 text-emerald-950'
              : 'border-slate-200 text-slate-700 hover:border-slate-300'
          }"
        >
          ${escapeHtml(PROFILE_META[pt].shortLabel)}
        </button>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-xl font-bold text-slate-900">
                ${this.mode === 'login' ? 'Prijava na AirWatch' : 'Kreiraj AirWatch nalog'}
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Sačuvajte kilometre, poene, prijatelje i porudžbine direktno na svom nalogu.
              </p>
            </div>
            <button
              id="btn-auth-close"
              type="button"
              class="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Zatvori"
            >
              ${icons.x('w-4 h-4')}
            </button>
          </div>

          <div class="grid grid-cols-2 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              type="button"
              data-auth-mode="login"
              class="py-2 rounded-md transition-colors ${
                this.mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }"
            >
              Prijava
            </button>
            <button
              type="button"
              data-auth-mode="register"
              class="py-2 rounded-md transition-colors ${
                this.mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }"
            >
              Novi nalog
            </button>
          </div>

          <form id="auth-form" class="space-y-4">
            ${
              this.mode === 'register'
                ? `<div>
                    <label for="auth-name" class="block text-xs font-medium text-slate-700 mb-1">Ime i prezime / Nadimak</label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      maxlength="60"
                      value="${escapeHtml(this.displayName)}"
                      placeholder="Npr. Marko Marković"
                      class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    />
                  </div>`
                : ''
            }

            <div>
              <label for="auth-email" class="block text-xs font-medium text-slate-700 mb-1">Email adresa</label>
              <input
                id="auth-email"
                type="email"
                required
                maxlength="160"
                value="${escapeHtml(this.email)}"
                placeholder="ime@primjer.me"
                class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>

            <div>
              <label for="auth-password" class="block text-xs font-medium text-slate-700 mb-1">
                Lozinka ${this.mode === 'register' ? '(min. 6 karaktera)' : ''}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minlength="6"
                maxlength="128"
                value="${escapeHtml(this.password)}"
                placeholder="••••••••"
                class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>

            ${
              this.mode === 'register'
                ? `<div>
                    <label class="block text-xs font-medium text-slate-700 mb-1.5">Profil osjetljivosti</label>
                    <div class="grid grid-cols-3 gap-2">${profileButtons}</div>
                  </div>`
                : ''
            }

            <div id="auth-error-box">
              ${
                this.errorMsg
                  ? `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`
                  : ''
              }
            </div>

            <button
              id="btn-auth-submit"
              type="submit"
              ${this.busy ? 'disabled' : ''}
              class="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-60"
            >
              ${this.busy ? 'Obrada...' : this.mode === 'login' ? 'Prijavi se' : 'Registruj se'}
            </button>
          </form>
        </div>
      </div>
    `;

    container.querySelector('#btn-auth-close')?.addEventListener('click', handlers.onClose);

    container.querySelectorAll('[data-auth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mode = btn.getAttribute('data-auth-mode');
        this.errorMsg = null;
        this.render(container, { isOpen, defaultProfileType, defaultStationId }, handlers);
      });
    });

    container.querySelector('#auth-name')?.addEventListener('input', (e) => {
      this.displayName = e.target.value;
    });
    container.querySelector('#auth-email')?.addEventListener('input', (e) => {
      this.email = e.target.value;
    });
    container.querySelector('#auth-password')?.addEventListener('input', (e) => {
      this.password = e.target.value;
    });

    container.querySelectorAll('[data-auth-pt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.profileType = btn.getAttribute('data-auth-pt');
        this.render(container, { isOpen, defaultProfileType, defaultStationId }, handlers);
      });
    });

    container.querySelector('#auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.busy = true;
      this.errorMsg = null;
      const submitBtn = container.querySelector('#btn-auth-submit');
      const errBox = container.querySelector('#auth-error-box');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Obrada...';
      }
      if (errBox) errBox.innerHTML = '';

      try {
        if (this.mode === 'register') {
          const res = await apiFetch('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
              displayName: this.displayName.trim(),
              email: this.email.trim(),
              password: this.password,
              profileType: this.profileType,
              preferredStationId: defaultStationId || '10',
            }),
          });
          this.password = '';
          handlers.onSuccess(res.token, res.profile, true);
          handlers.onClose();
        } else {
          const res = await apiFetch('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({
              email: this.email.trim(),
              password: this.password,
            }),
          });
          this.password = '';
          handlers.onSuccess(res.token, res.profile, false);
          handlers.onClose();
        }
      } catch (err) {
        this.errorMsg = err instanceof Error ? err.message : 'Prijava nije uspjela.';
        if (errBox) {
          errBox.innerHTML = `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`;
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = this.mode === 'login' ? 'Prijavi se' : 'Registruj se';
        }
      } finally {
        this.busy = false;
      }
    });
  }
}

export class ProfilePanelModalController {
  constructor() {
    this.displayName = '';
    this.profileType = 'athlete';
    this.preferredStationId = '10';
    this.shareLocation = false;
    this.shareRoute = false;
    this.saving = false;
    this.activities = [];
    this.wasOpen = false;
  }

  render(container, { isOpen, userProfile, stations }, handlers) {
    if (!isOpen || !userProfile) {
      this.wasOpen = false;
      container.innerHTML = '';
      return;
    }

    if (!this.wasOpen) {
      this.displayName = userProfile.displayName;
      this.profileType = userProfile.profileType;
      this.preferredStationId = userProfile.preferredStationId;
      this.shareLocation = userProfile.shareLocation;
      this.shareRoute = userProfile.shareRoute;
      this.wasOpen = true;
      void this.loadActivities(container);
    }

    const stationOptions = stations
      .map(
        (st) =>
          `<option value="${escapeHtml(st.id)}" ${this.preferredStationId === st.id ? 'selected' : ''}>${escapeHtml(st.name)}</option>`
      )
      .join('');

    const profileCards = ['athlete', 'cardio_chronic', 'senior']
      .map(
        (pt) => `
        <button
          type="button"
          data-profile-pt="${pt}"
          class="p-3 text-left rounded-lg border transition-colors ${
            this.profileType === pt
              ? 'border-emerald-600 bg-emerald-50/50'
              : 'border-slate-200 hover:border-slate-300'
          }"
        >
          <p class="text-xs font-semibold text-slate-900">${escapeHtml(PROFILE_META[pt].shortLabel)}</p>
          <p class="text-[11px] text-slate-600 mt-1 line-clamp-2">${escapeHtml(PROFILE_META[pt].description)}</p>
        </button>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8 space-y-6">
          <div class="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 class="text-xl font-bold text-slate-900">Moj AirWatch Profil</h2>
              <p class="text-xs text-slate-500 mt-0.5">
                ${escapeHtml(userProfile.email)} · Kod za prijatelje:
                <span class="font-mono-tabular font-semibold text-slate-800">${escapeHtml(userProfile.friendCode)}</span>
              </p>
            </div>
            <button
              id="btn-profile-close"
              type="button"
              class="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Zatvori"
            >
              ${icons.x('w-4 h-4')}
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <p class="text-xs font-medium text-slate-500">Raspoloživi poeni</p>
              <p class="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">${userProfile.points.toFixed(1)}</p>
              <p class="mt-0.5 text-[11px] text-slate-500">Za fitnes šop i suplemente</p>
            </div>
            <div class="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <p class="text-xs font-medium text-slate-500">Pređeni kilometri</p>
              <p class="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">${userProfile.totalKm.toFixed(2)} km</p>
              <p class="mt-0.5 text-[11px] text-slate-500">${userProfile.activitiesCount} zabilježenih aktivnosti</p>
            </div>
            <div class="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <p class="text-xs font-medium text-slate-500">Poštovanje preporuka</p>
              <p class="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">${Math.round(userProfile.complianceScore)}%</p>
              <p class="mt-0.5 text-[11px] text-slate-500">Usklađenost sa kvalitetom vazduha</p>
            </div>
          </div>

          <form id="profile-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="profile-name" class="block text-xs font-medium text-slate-700 mb-1">Ime i prezime / Nadimak</label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxlength="60"
                  value="${escapeHtml(this.displayName)}"
                  class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>

              <div>
                <label for="profile-station" class="block text-xs font-medium text-slate-700 mb-1">Podrazumijevana EPA stanica</label>
                <select
                  id="profile-station"
                  class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  ${stationOptions}
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1.5">
                Tip profila (određuje personalizovane preporuke za kretanje)
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">${profileCards}</div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label class="flex items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <span class="text-xs font-medium text-slate-800">Prijatelji vide moju lokaciju</span>
                <input
                  id="profile-share-loc"
                  type="checkbox"
                  ${this.shareLocation ? 'checked' : ''}
                  class="h-4 w-4 accent-emerald-700"
                />
              </label>
              <label class="flex items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <span class="text-xs font-medium text-slate-800">Prijatelji vide moju rutu</span>
                <input
                  id="profile-share-route"
                  type="checkbox"
                  ${this.shareRoute ? 'checked' : ''}
                  class="h-4 w-4 accent-emerald-700"
                />
              </label>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                id="btn-profile-logout"
                type="button"
                class="px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center gap-1.5"
              >
                ${icons.logOut('w-3.5 h-3.5')}
                Odjavi se
              </button>

              <div class="flex items-center gap-2">
                <button id="btn-profile-cancel" type="button" class="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                  Otkaži
                </button>
                <button
                  id="btn-profile-save"
                  type="submit"
                  ${this.saving ? 'disabled' : ''}
                  class="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                >
                  ${this.saving ? 'Čuvam...' : 'Sačuvaj profil'}
                </button>
              </div>
            </div>
          </form>

          <div class="pt-4 border-t border-slate-100">
            <h3 class="text-sm font-semibold text-slate-900 mb-2">Posljednje zabilježene aktivnosti</h3>
            <div id="profile-activities-list"></div>
          </div>
        </div>
      </div>
    `;

    this.renderActivitiesList(container);

    container.querySelector('#btn-profile-close')?.addEventListener('click', handlers.onClose);
    container.querySelector('#btn-profile-cancel')?.addEventListener('click', handlers.onClose);
    container.querySelector('#btn-profile-logout')?.addEventListener('click', () => {
      handlers.onLogout();
      handlers.onClose();
    });

    container.querySelector('#profile-name')?.addEventListener('input', (e) => {
      this.displayName = e.target.value;
    });
    container.querySelector('#profile-station')?.addEventListener('change', (e) => {
      this.preferredStationId = e.target.value;
    });
    container.querySelector('#profile-share-loc')?.addEventListener('change', (e) => {
      this.shareLocation = e.target.checked;
    });
    container.querySelector('#profile-share-route')?.addEventListener('change', (e) => {
      this.shareRoute = e.target.checked;
    });

    container.querySelectorAll('[data-profile-pt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.profileType = btn.getAttribute('data-profile-pt');
        this.render(container, { isOpen, userProfile, stations }, handlers);
      });
    });

    container.querySelector('#profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.saving = true;
      const saveBtn = container.querySelector('#btn-profile-save');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Čuvam...';
      }
      try {
        await handlers.onSaveProfile({
          displayName: this.displayName.trim().slice(0, 60) || userProfile.displayName,
          profileType: this.profileType,
          preferredStationId: this.preferredStationId,
          shareLocation: this.shareLocation,
          shareRoute: this.shareRoute,
        });
        handlers.onClose();
      } finally {
        this.saving = false;
      }
    });
  }

  async loadActivities(container) {
    try {
      const res = await apiFetch('/api/activities');
      this.activities = res.activities ?? [];
    } catch {
      this.activities = [];
    }
    this.renderActivitiesList(container);
  }

  renderActivitiesList(container) {
    const el = container.querySelector('#profile-activities-list');
    if (!el) return;
    if (this.activities.length === 0) {
      el.innerHTML = `<p class="text-xs text-slate-500">Još nemate zabilježenih aktivnosti.</p>`;
      return;
    }
    el.innerHTML = `<div class="divide-y divide-slate-100 max-h-44 overflow-y-auto">
      ${this.activities
        .map(
          (act) => `
          <div class="py-2 flex items-center justify-between gap-3 text-xs">
            <div>
              <p class="font-medium text-slate-900">${escapeHtml(act.routeName)}</p>
              <p class="text-slate-500">${escapeHtml(act.stationName)}</p>
            </div>
            <div class="text-right font-mono-tabular">
              <p class="font-semibold text-slate-900">${Number(act.distanceKm).toFixed(2)} km</p>
              <p class="text-emerald-700">+${Number(act.pointsEarned).toFixed(2)} bod</p>
            </div>
          </div>
        `
        )
        .join('')}
    </div>`;
  }
}
