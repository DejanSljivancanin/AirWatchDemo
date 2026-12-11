import { escapeHtml } from './apiClient.js';
import { computeAdvisory, PROFILE_META } from './airQualityEngine.js';
import { renderAnimatedRunnerFigure } from './animatedRunner.js';
import { icons } from './icons.js';

const PROFILE_TYPES = ['athlete', 'cardio_chronic', 'senior'];

function statusBarIcons() {
  return `
    <span class="inline-flex items-center gap-1.5" aria-hidden="true">
      <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
        <rect x="0" y="6" width="2.2" height="4" rx="0.6"/>
        <rect x="3.5" y="4" width="2.2" height="6" rx="0.6"/>
        <rect x="7" y="2" width="2.2" height="8" rx="0.6"/>
        <rect x="10.5" y="0" width="2.2" height="10" rx="0.6"/>
      </svg>
      <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="0.6" y="1" width="14" height="8" rx="2"/>
        <rect x="2.2" y="2.6" width="10.2" height="4.8" rx="0.8" fill="currentColor" stroke="none"/>
        <path d="M16 3.5v3" stroke-linecap="round"/>
      </svg>
    </span>
  `;
}

function smallRunnerBadgeSvg(advisory) {
  const mode = advisory.runnerMode;
  const color = advisory.hexColor;
  if (mode === 'indoors') {
    return `
      <svg viewBox="0 0 48 48" class="w-11 h-11 shrink-0" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#FEE2E2" />
        <path d="M11 23 L24 12 L37 23" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M15 22 V35 H33 V22" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="24" cy="23" r="3" fill="${color}"/>
        <path d="M21 27 H27 L28 34 H20 Z" fill="${color}"/>
      </svg>
    `;
  }
  const tilt = mode === 'sprint' ? 14 : mode === 'jog' ? 8 : 2;
  return `
    <svg viewBox="0 0 48 48" class="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="${
        advisory.level === 'green'
          ? '#DCFCE7'
          : advisory.level === 'yellow'
          ? '#FEF9C3'
          : '#FFEDD5'
      }" />
      <g transform="rotate(${tilt} 24 24)">
        <circle cx="25" cy="14" r="3.4" fill="${color}"/>
        <path d="M22 19 C22 17.5 27 17.5 27 19 L26 27 H22 Z" fill="${color}"/>
        <path d="M23 27 L18 36 M26 27 L31 35" stroke="${color}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M22 20 L17 24 M27 20 L32 23" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export class MobileDemoController {
  constructor() {
    this.widgetSize = 'medium'; // 'compact' | 'medium' | 'large'
    this.mobileTab = 'today'; // 'today' | 'routes' | 'friends' | 'shop'
    this.mobileRouteId = null;
    this.simRunning = false;
    this.simPaused = false;
    this.simSec = 0;
    this.simKm = 0;
    this.simTimer = null;
    this.container = null;
    this.latestState = null;
    this.handlers = null;
  }

  destroy() {
    if (this.simTimer !== null) {
      window.clearInterval(this.simTimer);
      this.simTimer = null;
    }
    this.simRunning = false;
    this.simPaused = false;
    this.container = null;
  }

  startOrToggleSim(advisory) {
    if (!this.simRunning) {
      this.simRunning = true;
      this.simPaused = false;
      this.simSec = 0;
      this.simKm = 0;
      if (this.simTimer !== null) window.clearInterval(this.simTimer);
      this.simTimer = window.setInterval(() => {
        if (!this.simRunning || this.simPaused) return;
        this.simSec += 1;
        this.simKm = Number((this.simKm + (advisory.canRun ? 0.022 : 0.011)).toFixed(3));
        this.updateMobileSimTelemetry(advisory);
      }, 1000);
    } else {
      this.simPaused = !this.simPaused;
    }
    if (this.container && this.latestState && this.handlers) {
      this.render(this.container, this.latestState, this.handlers);
    }
  }

  resetSim() {
    if (this.simTimer !== null) {
      window.clearInterval(this.simTimer);
      this.simTimer = null;
    }
    this.simRunning = false;
    this.simPaused = false;
    this.simSec = 0;
    this.simKm = 0;
    if (this.container && this.latestState && this.handlers) {
      this.render(this.container, this.latestState, this.handlers);
    }
  }

  updateMobileSimTelemetry(advisory) {
    if (!this.container) return;
    const kmEl = this.container.querySelector('#mob-sim-km');
    const timeEl = this.container.querySelector('#mob-sim-time');
    const ptsEl = this.container.querySelector('#mob-sim-pts');
    if (kmEl) kmEl.textContent = `${this.simKm.toFixed(2)} km`;
    if (timeEl) timeEl.textContent = formatTimer(this.simSec);
    if (ptsEl) ptsEl.textContent = `+${(this.simKm * advisory.pointsMultiplier).toFixed(2)}`;
  }

  renderWidgetHtml(selectedStation, advisory, activeProfileType) {
    const stationName = selectedStation?.name ?? 'Podgorica UB';
    const profileLabel = PROFILE_META[activeProfileType].shortLabel;
    const maxMinsText =
      advisory.maxDurationMinutes > 0 ? `Do ${advisory.maxDurationMinutes} min` : 'Ostati unutra';
    const zoneText = advisory.natureOnlyRecommended
      ? 'Samo priroda i parkovi'
      : 'Slobodno kretanje svuda';

    if (this.widgetSize === 'compact') {
      return `
        <button type="button" data-widget-launch="today" class="aw-widget-card aw-widget-compact">
          <div class="flex items-start justify-between gap-2 w-full">
            <div class="min-w-0">
              <p class="text-[11px] font-medium text-slate-500 truncate">${escapeHtml(stationName)}</p>
              <p class="text-xs font-bold mt-0.5 leading-tight" style="color: ${escapeHtml(advisory.hexColor)}">
                ${escapeHtml(advisory.levelLabel)}
              </p>
            </div>
            ${smallRunnerBadgeSvg(advisory)}
          </div>
          <div class="pt-2 border-t border-slate-100 w-full flex items-end justify-between">
            <div>
              <p class="text-[10px] text-slate-500">Preporuka</p>
              <p class="text-xs font-semibold text-slate-900">${escapeHtml(maxMinsText)}</p>
            </div>
            <div class="text-right">
              <p class="text-[10px] text-slate-500">Poeni</p>
              <p class="text-xs font-bold text-emerald-700 font-mono-tabular">${advisory.pointsMultiplier.toFixed(2)}×</p>
            </div>
          </div>
        </button>
      `;
    }

    if (this.widgetSize === 'medium') {
      return `
        <button type="button" data-widget-launch="today" class="aw-widget-card aw-widget-medium">
          <div class="flex items-center justify-between gap-3 w-full">
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-medium text-slate-500 truncate">
                ${escapeHtml(stationName)} · ${escapeHtml(profileLabel)}
              </p>
              <p class="text-sm font-bold mt-0.5 leading-snug" style="color: ${escapeHtml(advisory.hexColor)}">
                ${escapeHtml(advisory.levelLabel)}
              </p>
              <p class="text-xs font-semibold text-slate-900 mt-1 line-clamp-2">
                ${escapeHtml(advisory.movementHeadline)}
              </p>
            </div>
            ${smallRunnerBadgeSvg(advisory)}
          </div>

          <div class="pt-2.5 mt-2 border-t border-slate-100 w-full flex items-center justify-between text-xs">
            <span class="font-mono-tabular text-slate-700 font-medium">
              ${escapeHtml(maxMinsText)} · ${advisory.pointsMultiplier.toFixed(2)}×
            </span>
            <span class="font-semibold text-emerald-700 whitespace-nowrap">Otvori →</span>
          </div>
        </button>
      `;
    }

    return `
      <div class="aw-widget-card aw-widget-large">
        <div>
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-medium text-slate-500 truncate">
                AirWatch · ${escapeHtml(stationName)} · ${escapeHtml(profileLabel)}
              </p>
              <p class="text-sm font-bold mt-0.5" style="color: ${escapeHtml(advisory.hexColor)}">
                ${escapeHtml(advisory.levelLabel)}
              </p>
              <p class="text-sm font-semibold text-slate-900 mt-1 leading-snug">
                ${escapeHtml(advisory.movementHeadline)}
              </p>
            </div>
            ${smallRunnerBadgeSvg(advisory)}
          </div>

          <div class="mt-3 grid grid-cols-2 gap-2 text-center bg-slate-50 rounded-xl p-2.5 border border-slate-100">
            <div>
              <p class="text-[10px] text-slate-500">Trajanje</p>
              <p class="text-xs font-bold text-slate-900 font-mono-tabular mt-0.5">${escapeHtml(maxMinsText)}</p>
            </div>
            <div>
              <p class="text-[10px] text-slate-500">Poeni</p>
              <p class="text-xs font-bold text-emerald-700 font-mono-tabular mt-0.5">${advisory.pointsMultiplier.toFixed(2)}× / km</p>
            </div>
          </div>

          <div class="mt-3 space-y-1.5 text-xs">
            <p class="font-medium text-slate-800">${escapeHtml(advisory.runAdvice)}</p>
            <p class="text-[11px] text-slate-500">${escapeHtml(zoneText)}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-2.5 mt-2 border-t border-slate-100">
          <button
            type="button"
            data-widget-launch="today"
            class="py-2 px-3 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Detalji
          </button>
          <button
            type="button"
            data-widget-launch="routes"
            class="py-2 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors"
          >
            Rute i GPS
          </button>
        </div>
      </div>
    `;
  }

  renderMobileBodyHtml(state, selectedStation, advisory, activeProfileType) {
    const { routes, stations, userProfile, isSignedIn, acceptedFriendProfiles, shopItems } = state;

    if (this.mobileTab === 'today') {
      const components = selectedStation?.components ?? [];
      const rowsHtml =
        components.length > 0
          ? components
              .map(
                (c) => `
                <div class="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-b-0 text-xs">
                  <div>
                    <p class="font-semibold text-slate-900">${escapeHtml(c.symbol)}</p>
                    <p class="text-[11px] text-slate-500">${escapeHtml(c.name)}</p>
                  </div>
                  <span class="font-mono-tabular font-semibold text-slate-900">${escapeHtml(c.concentration)}</span>
                </div>
              `
              )
              .join('')
          : `<p class="text-xs text-slate-500 py-3">Nema dostupnih mjerenja za ovu stanicu.</p>`;

      return `
        <div class="space-y-3.5">
          <div class="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between text-[11px] text-slate-500">
              <span class="font-semibold text-slate-800">${escapeHtml(selectedStation?.name ?? 'Stanica')}</span>
              <span>${escapeHtml(PROFILE_META[activeProfileType].shortLabel)}</span>
            </div>

            <div class="p-3 rounded-xl border ${advisory.borderClass} ${advisory.bgTintClass}">
              <p class="text-xs font-bold ${advisory.textClass}">${escapeHtml(advisory.levelLabel)}</p>
              <p class="text-sm font-bold text-slate-900 mt-0.5 leading-snug text-balance">
                ${escapeHtml(advisory.movementHeadline)}
              </p>
            </div>

            <div class="aw-mobile-runner-wrap py-1">
              ${renderAnimatedRunnerFigure({
                level: advisory.level,
                runnerMode: advisory.runnerMode,
                hexColor: advisory.hexColor,
                intensityLabel: advisory.intensityLabel,
              })}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div class="bg-white border border-slate-200 rounded-2xl p-3.5">
              <p class="text-[11px] text-slate-500">Maks. trajanje</p>
              <p class="text-base font-bold text-slate-900 font-mono-tabular mt-0.5">
                ${advisory.maxDurationMinutes > 0 ? `${advisory.maxDurationMinutes} min` : '0 min'}
              </p>
            </div>
            <div class="bg-white border border-slate-200 rounded-2xl p-3.5">
              <p class="text-[11px] text-slate-500">Koeficijent</p>
              <p class="text-base font-bold text-emerald-700 font-mono-tabular mt-0.5">
                ${advisory.pointsMultiplier.toFixed(2)}× / km
              </p>
            </div>
          </div>

          <div class="bg-white border border-slate-200 rounded-2xl p-4">
            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 class="text-xs font-semibold text-slate-900">Mjerenja polutanata</h3>
              <span class="text-[11px] font-mono-tabular text-slate-500">CAQI ${escapeHtml(advisory.caqi)}</span>
            </div>
            <div>${rowsHtml}</div>
          </div>
        </div>
      `;
    }

    if (this.mobileTab === 'routes') {
      const currentRoute = routes.find((r) => r.id === this.mobileRouteId) ?? routes[0];
      const st = stations.find((s) => s.id === currentRoute.stationId) ?? selectedStation;
      const rAdv = computeAdvisory(st, activeProfileType);

      return `
        <div class="space-y-3.5">
          <div class="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-[11px] text-slate-500">${escapeHtml(currentRoute.city)} · ${escapeHtml(currentRoute.distanceKm)} km</p>
                <h3 class="text-sm font-bold text-slate-900 mt-0.5">${escapeHtml(currentRoute.name)}</h3>
              </div>
              <span class="text-[11px] font-semibold ${rAdv.textClass} shrink-0">${rAdv.pointsMultiplier.toFixed(2)}×</span>
            </div>

            <div class="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-100 rounded-xl p-2.5">
              <div>
                <p class="text-[10px] text-slate-500">Pređeno</p>
                <p id="mob-sim-km" class="text-xs font-bold text-slate-900 font-mono-tabular mt-0.5">${this.simKm.toFixed(2)} km</p>
              </div>
              <div>
                <p class="text-[10px] text-slate-500">Vrijeme</p>
                <p id="mob-sim-time" class="text-xs font-bold text-slate-900 font-mono-tabular mt-0.5">${formatTimer(this.simSec)}</p>
              </div>
              <div>
                <p class="text-[10px] text-slate-500">Poeni</p>
                <p id="mob-sim-pts" class="text-xs font-bold text-emerald-700 font-mono-tabular mt-0.5">+${(this.simKm * rAdv.pointsMultiplier).toFixed(2)}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button
                id="btn-mob-sim-toggle"
                type="button"
                class="min-h-[44px] px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                ${!this.simRunning || this.simPaused ? icons.play('w-3.5 h-3.5') : icons.pause('w-3.5 h-3.5')}
                ${!this.simRunning ? 'Pokreni rutu' : this.simPaused ? 'Nastavi' : 'Pauza'}
              </button>
              <button
                id="btn-mob-sim-reset"
                type="button"
                class="min-h-[44px] px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                ${icons.square('w-3.5 h-3.5')}
                Resetuj
              </button>
            </div>
          </div>

          <div class="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <h4 class="text-xs font-semibold text-slate-900">Preporučene rute</h4>
            <div class="divide-y divide-slate-100">
              ${routes
                .slice(0, 5)
                .map((r) => {
                  const isCurrent = r.id === currentRoute.id;
                  return `
                    <button
                      type="button"
                      data-mob-route="${escapeHtml(r.id)}"
                      class="w-full min-h-[48px] py-2.5 text-left flex items-center justify-between gap-2 ${
                        isCurrent ? 'text-emerald-800 font-semibold' : 'text-slate-800'
                      }"
                    >
                      <div class="min-w-0">
                        <p class="text-xs truncate">${escapeHtml(r.name)}</p>
                        <p class="text-[11px] text-slate-500">${escapeHtml(r.city)} · ${escapeHtml(r.surface)}</p>
                      </div>
                      <span class="text-xs font-mono-tabular shrink-0">${escapeHtml(r.distanceKm)} km</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (this.mobileTab === 'friends') {
      if (!isSignedIn || !userProfile) {
        return `
          <div class="bg-white border border-slate-200 rounded-2xl p-5 text-center space-y-3 mt-4">
            <p class="text-sm font-bold text-slate-900">Prijatelji na telefonu</p>
            <p class="text-xs text-slate-600 leading-relaxed">
              Prijavite se da vidite kod za prijatelje, dijeljenje lokacije i prijatelje koji trenutno treniraju.
            </p>
            <button
              id="btn-mob-auth"
              type="button"
              class="w-full min-h-[44px] px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              Prijavi se
            </button>
          </div>
        `;
      }

      const friendsList =
        acceptedFriendProfiles.length > 0
          ? acceptedFriendProfiles
              .map(
                (f) => `
                <div class="py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 last:border-b-0">
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(f.displayName)}</p>
                    <p class="text-[11px] text-slate-500">${f.shareLocation ? 'Lokacija aktivna' : 'Lokacija skrivena'}</p>
                  </div>
                  <span class="text-xs font-mono-tabular text-slate-700">${f.totalKm.toFixed(1)} km</span>
                </div>
              `
              )
              .join('')
          : `<p class="text-xs text-slate-500 py-3">Nemate dodatih prijatelja. Dodajte ih u tabu Prijatelji.</p>`;

      return `
        <div class="space-y-3.5">
          <div class="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <p class="text-[11px] text-slate-500">Vaš AirWatch kod</p>
            <p class="text-base font-bold font-mono-tabular text-slate-900">${escapeHtml(userProfile.friendCode)}</p>
            <p class="text-[11px] text-slate-600">
              Lokacija: ${userProfile.shareLocation ? 'Vidljiva' : 'Skrivena'} · Ruta: ${userProfile.shareRoute ? 'Vidljiva' : 'Skrivena'}
            </p>
          </div>
          <div class="bg-white border border-slate-200 rounded-2xl p-4">
            <h3 class="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-100">
              Prijatelji (${acceptedFriendProfiles.length})
            </h3>
            ${friendsList}
          </div>
        </div>
      `;
    }

    // Shop mobile tab
    return `
      <div class="space-y-3">
        <div class="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between">
          <span class="text-xs text-slate-600">Vaši poeni</span>
          <span class="text-sm font-bold text-emerald-700 font-mono-tabular">
            ${userProfile ? `${userProfile.points.toFixed(1)} bod` : '0.0 bod'}
          </span>
        </div>

        <div class="space-y-2.5">
          ${shopItems
            .map(
              (item) => `
              <div class="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3">
                <div class="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                  <img
                    src="${escapeHtml(item.image)}"
                    alt="${escapeHtml(item.name)}"
                    referrerpolicy="no-referrer"
                    class="w-full h-full object-cover"
                    onerror="this.style.display='none'"
                  />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(item.name)}</p>
                  <p class="text-[11px] text-slate-500 truncate">${escapeHtml(item.spec)}</p>
                  <p class="text-xs font-bold text-emerald-700 font-mono-tabular mt-1">${escapeHtml(item.pointsPrice)} bodova</p>
                </div>
                <button
                  type="button"
                  data-mob-open-shop="1"
                  class="min-h-[44px] px-3 text-[11px] font-semibold text-white bg-slate-900 rounded-xl shrink-0"
                >
                  Šop
                </button>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  render(container, state, handlers) {
    this.container = container;
    this.latestState = state;
    this.handlers = handlers;

    const { stations, selectedStation, activeProfileType, advisory, userProfile } = state;

    const profileButtonsHtml = PROFILE_TYPES.map((type) => {
      const isActive = activeProfileType === type;
      return `
        <button
          type="button"
          data-demo-profile="${type}"
          class="px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }"
        >
          ${escapeHtml(PROFILE_META[type].shortLabel)}
        </button>
      `;
    }).join('');

    const widgetButtonsHtml = [
      ['compact', 'Kompaktni (2×2)'],
      ['medium', 'Srednji (4×2)'],
      ['large', 'Prošireni (4×4)'],
    ]
      .map(([key, label]) => {
        const isActive = this.widgetSize === key;
        return `
          <button
            type="button"
            data-widget-size="${key}"
            class="px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }"
          >
            ${label}
          </button>
        `;
      })
      .join('');

    const stationOptionsHtml = stations
      .map(
        (st) =>
          `<option value="${escapeHtml(st.id)}" ${selectedStation?.id === st.id ? 'selected' : ''}>${escapeHtml(st.name)}</option>`
      )
      .join('');

    const mobileTabs = [
      ['today', 'Danas', icons.activity('w-5 h-5')],
      ['routes', 'Rute', icons.route('w-5 h-5')],
      ['friends', 'Prijatelji', icons.users('w-5 h-5')],
      ['shop', 'Šop', icons.shoppingBag('w-5 h-5')],
    ];

    container.innerHTML = `
      <div class="space-y-8">
        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-6">
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-slate-900">
                Demo mobilne aplikacije i widgeta na ekranu
              </h1>
              <p class="mt-1 text-xs text-slate-600 max-w-2xl">
                Lijevo je prikazan AirWatch widget na početnom ekranu telefona, a desno mobilna aplikacija povezana uživo sa podacima izabrane EPA stanice i profila.
              </p>
            </div>

            <div class="flex flex-wrap items-end gap-4">
              <div>
                <p class="text-xs font-medium text-slate-500 mb-1">Profil</p>
                <div class="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
                  ${profileButtonsHtml}
                </div>
              </div>

              <div>
                <label for="demo-station-select" class="block text-xs font-medium text-slate-500 mb-1">Stanica</label>
                <select
                  id="demo-station-select"
                  class="h-10 px-3 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  ${stationOptionsHtml}
                </select>
              </div>

              <div>
                <p class="text-xs font-medium text-slate-500 mb-1">Veličina widgeta</p>
                <div class="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
                  ${widgetButtonsHtml}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="aw-demo-stage">
          <!-- Phone 1: Home Screen & Widget -->
          <div class="aw-phone-column">
            <div class="text-center">
              <h2 class="text-base font-semibold text-slate-900">Početni ekran telefona i Widget</h2>
              <p class="text-xs text-slate-500 mt-0.5">Kliknite na widget ili AirWatch ikonicu da otvorite ekran u aplikaciji</p>
            </div>

            <div class="aw-phone-frame">
              <div class="aw-phone-screen aw-phone-wallpaper">
                <div class="aw-phone-statusbar">
                  <span class="font-mono-tabular">09:41</span>
                  <div class="aw-phone-notch" aria-hidden="true"></div>
                  ${statusBarIcons()}
                </div>

                <div class="aw-home-body">
                  <div>
                    <p class="text-[11px] font-medium text-slate-300 mb-2.5 px-1">
                      AirWatch Widget · ${escapeHtml(selectedStation?.name ?? 'Crna Gora')}
                    </p>
                    ${this.renderWidgetHtml(selectedStation, advisory, activeProfileType)}

                    <div class="aw-home-grid">
                      <button type="button" data-widget-launch="today" class="aw-app-tile">
                        <span class="aw-app-icon aw-app-icon-airwatch">${icons.heartPulse('w-6 h-6')}</span>
                        <span class="aw-app-label">AirWatch</span>
                      </button>
                      <button type="button" data-widget-launch="routes" class="aw-app-tile">
                        <span class="aw-app-icon aw-app-icon-muted">${icons.route('w-6 h-6')}</span>
                        <span class="aw-app-label">Rute</span>
                      </button>
                      <button type="button" data-widget-launch="friends" class="aw-app-tile">
                        <span class="aw-app-icon aw-app-icon-muted">${icons.users('w-6 h-6')}</span>
                        <span class="aw-app-label">Prijatelji</span>
                      </button>
                      <button type="button" data-widget-launch="shop" class="aw-app-tile">
                        <span class="aw-app-icon aw-app-icon-muted">${icons.shoppingBag('w-6 h-6')}</span>
                        <span class="aw-app-label">Šop</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div class="aw-dock">
                      <span class="flex items-center justify-center text-slate-200 h-10">${icons.compass('w-5 h-5')}</span>
                      <span class="flex items-center justify-center text-slate-200 h-10">${icons.mapPin('w-5 h-5')}</span>
                      <span class="flex items-center justify-center text-slate-200 h-10">${icons.clock('w-5 h-5')}</span>
                      <span class="flex items-center justify-center text-slate-200 h-10">${icons.activity('w-5 h-5')}</span>
                    </div>
                    <div class="aw-home-indicator aw-home-indicator-light"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Phone 2: Mobile App View -->
          <div class="aw-phone-column">
            <div class="text-center">
              <h2 class="text-base font-semibold text-slate-900">Mobilna aplikacija</h2>
              <p class="text-xs text-slate-500 mt-0.5">Interaktivna navigacija za palac i praćenje ruta u pokretu</p>
            </div>

            <div id="aw-mobile-app-frame" class="aw-phone-frame">
              <div class="aw-phone-screen">
                <div class="aw-phone-statusbar bg-white text-slate-900">
                  <span class="font-mono-tabular">09:41</span>
                  <div class="aw-phone-notch" aria-hidden="true"></div>
                  ${statusBarIcons()}
                </div>

                <div class="aw-mobile-topbar">
                  <span class="text-base font-bold font-display text-slate-900">AirWatch</span>
                  <button
                    id="btn-mob-profile"
                    type="button"
                    class="min-h-[36px] px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                  >
                    ${userProfile ? escapeHtml(userProfile.displayName.split(' ')[0]) : 'Prijavi se'}
                  </button>
                </div>

                <div class="aw-mobile-scroll">
                  ${this.renderMobileBodyHtml(state, selectedStation, advisory, activeProfileType)}
                </div>

                <nav class="aw-mobile-bottombar" aria-label="Mobilna navigacija">
                  ${mobileTabs
                    .map(
                      ([key, label, iconSvg]) => `
                      <button
                        type="button"
                        data-mob-tab="${key}"
                        class="aw-mobile-tab-btn ${this.mobileTab === key ? 'is-active' : ''}"
                      >
                        ${iconSvg}
                        <span>${label}</span>
                      </button>
                    `
                    )
                    .join('')}
                </nav>
                <div class="bg-white">
                  <div class="aw-home-indicator"></div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    // Control bar listeners
    container.querySelectorAll('[data-demo-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handlers.onChangeProfileType(btn.getAttribute('data-demo-profile'));
      });
    });

    container.querySelector('#demo-station-select')?.addEventListener('change', (e) => {
      handlers.onSelectStation(e.target.value);
    });

    container.querySelectorAll('[data-widget-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.widgetSize = btn.getAttribute('data-widget-size');
        this.render(container, state, handlers);
      });
    });

    // Home screen widget / icon launches right mobile app tab
    container.querySelectorAll('[data-widget-launch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mobileTab = btn.getAttribute('data-widget-launch');
        this.render(container, state, handlers);
      });
    });

    // Mobile bottom tabs
    container.querySelectorAll('[data-mob-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mobileTab = btn.getAttribute('data-mob-tab');
        this.render(container, state, handlers);
      });
    });

    container.querySelector('#btn-mob-profile')?.addEventListener('click', () => {
      if (userProfile) {
        handlers.onOpenProfile();
      } else {
        handlers.onRequireAuth();
      }
    });

    // Mobile Routes tab handlers
    container.querySelector('#btn-mob-sim-toggle')?.addEventListener('click', () => {
      const currentRoute = state.routes.find((r) => r.id === this.mobileRouteId) ?? state.routes[0];
      const st = state.stations.find((s) => s.id === currentRoute.stationId) ?? selectedStation;
      const rAdv = computeAdvisory(st, activeProfileType);
      this.startOrToggleSim(rAdv);
    });

    container.querySelector('#btn-mob-sim-reset')?.addEventListener('click', () => {
      this.resetSim();
    });

    container.querySelectorAll('[data-mob-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mobileRouteId = btn.getAttribute('data-mob-route');
        this.resetSim();
      });
    });

    container.querySelector('#btn-mob-auth')?.addEventListener('click', handlers.onRequireAuth);

    container.querySelectorAll('[data-mob-open-shop]').forEach((btn) => {
      btn.addEventListener('click', handlers.onOpenFullShop);
    });
  }
}
