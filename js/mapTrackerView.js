import { escapeHtml } from './apiClient.js';
import { computeAdvisory, haversineKm } from './airQualityEngine.js';
import { icons } from './icons.js';

const DEFAULT_MONTENEGRO_CENTER = { lat: 42.55, lng: 19.22 };

function levelToPinColor(level) {
  switch (level) {
    case 'green':
      return { bg: '#16A34A', border: '#14532D' };
    case 'yellow':
      return { bg: '#CA8A04', border: '#713F12' };
    case 'orange':
      return { bg: '#EA580C', border: '#7C2D12' };
    case 'red':
    default:
      return { bg: '#DC2626', border: '#7F1D1D' };
  }
}

function buildStationPopupElement(station, adv) {
  const container = document.createElement('div');
  container.className = 'p-0.5 max-w-[220px] font-sans';

  const titleEl = document.createElement('p');
  titleEl.className = 'text-sm font-semibold text-slate-900 m-0';
  titleEl.textContent = station.name;

  const addressEl = document.createElement('p');
  addressEl.className = 'text-xs text-slate-600 mt-0.5 mb-0';
  addressEl.textContent = station.address;

  const statusEl = document.createElement('p');
  statusEl.className = 'text-xs font-semibold text-slate-900 mt-1.5 mb-0';
  statusEl.textContent = adv.levelLabel;

  container.appendChild(titleEl);
  container.appendChild(addressEl);
  container.appendChild(statusEl);
  return container;
}

function buildTextTooltipElement(text, className) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

function formatTimer(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class MapTrackerController {
  constructor() {
    this.mountedRoot = null;
    this.map = null;
    this.routesLayer = null;
    this.stationsLayer = null;
    this.friendsLayer = null;
    this.userLayer = null;

    this.trackingMode = 'idle';
    this.isPaused = false;
    this.distanceKm = 0;
    this.elapsedSec = 0;
    this.trackedPath = [];
    this.gpsMessage = null;
    this.savingActivity = false;
    this.savedNotice = null;

    this.watchId = null;
    this.timerId = null;
    this.simIntervalId = null;
    this.lastGpsPoint = null;
    this.lastSyncTime = 0;
    this.simProgress = 0;

    this.latestState = null;
    this.handlers = null;
  }

  destroy() {
    this.stopTimersAndWatchers();
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.routesLayer = null;
    this.stationsLayer = null;
    this.friendsLayer = null;
    this.userLayer = null;
    this.mountedRoot = null;
  }

  stopTimersAndWatchers() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.simIntervalId !== null) {
      window.clearInterval(this.simIntervalId);
      this.simIntervalId = null;
    }
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  mountOrUpdate(container, state, handlers) {
    this.latestState = state;
    this.handlers = handlers;

    const alreadyMounted = this.mountedRoot === container && this.map !== null;
    if (!alreadyMounted) {
      this.destroy();
      this.mountedRoot = container;
      this.renderScaffold(container);
      this.initMap(container);
    }

    this.updateSidebarAndRoutes();
    this.syncMapLayers();
  }

  getRouteAdvisory() {
    const { stations, selectedStation, selectedRoute, activeProfileType, advisory } = this.latestState;
    const routeStation = stations.find((s) => s.id === selectedRoute.stationId) ?? selectedStation;
    return {
      routeStation,
      routeAdvisory: routeStation ? computeAdvisory(routeStation, activeProfileType) : advisory,
    };
  }

  getVisibleFriends() {
    return this.latestState.friendsProfiles.filter(
      (f) => f.shareLocation && f.currentLat !== 0 && f.currentLng !== 0
    );
  }

  renderScaffold(container) {
    container.innerHTML = `
      <div class="space-y-6">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div class="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div class="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-semibold text-slate-900">
                  Interaktivna mapa stanica, ruta i prijatelja
                </h2>
                <p class="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                  <span class="inline-flex items-center gap-1">
                    <span class="inline-block w-2 h-2 rounded-full bg-emerald-600"></span>
                    <span class="inline-block w-2 h-2 rounded-full bg-amber-500"></span>
                    <span class="inline-block w-2 h-2 rounded-full bg-orange-500"></span>
                    <span class="inline-block w-2 h-2 rounded-full bg-red-600"></span>
                    <span>EPA status stanice</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <span class="inline-block w-3 h-0.5 bg-teal-700"></span>
                    <span>Preporučena ruta</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <span class="inline-block w-3 h-0.5 bg-sky-600"></span>
                    <span>Vaše kretanje</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <span class="inline-block w-3 h-0.5 bg-violet-600"></span>
                    <span>Rute prijatelja</span>
                  </span>
                </p>
              </div>
              <button
                id="btn-focus-route"
                type="button"
                class="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Fokusiraj rutu
              </button>
            </div>

            <div class="w-full h-[520px] relative isolate z-0">
              <div id="airwatch-leaflet-map" class="w-full h-full bg-slate-100"></div>
            </div>
          </div>

          <div class="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div class="space-y-4">
              <div id="tracker-route-header"></div>
              <div id="tracker-advisory-box"></div>

              <div class="grid grid-cols-2 gap-3 pt-1">
                <div class="border border-slate-200 rounded-lg p-3.5">
                  <p class="text-xs text-slate-500">Pređeno</p>
                  <p id="tracker-distance" class="text-xl font-bold text-slate-900 font-mono-tabular mt-1">0.00 km</p>
                </div>
                <div class="border border-slate-200 rounded-lg p-3.5">
                  <p class="text-xs text-slate-500">Vrijeme</p>
                  <p id="tracker-elapsed" class="text-xl font-bold text-slate-900 font-mono-tabular mt-1">00:00</p>
                </div>
                <div class="border border-slate-200 rounded-lg p-3.5">
                  <p class="text-xs text-slate-500">Tempo</p>
                  <p id="tracker-pace" class="text-xl font-bold text-slate-900 font-mono-tabular mt-1">—</p>
                </div>
                <div class="border border-slate-200 rounded-lg p-3.5">
                  <p class="text-xs text-slate-500">Poeni</p>
                  <p id="tracker-points" class="text-xl font-bold text-emerald-700 font-mono-tabular mt-1">+0.00</p>
                </div>
              </div>

              <div id="tracker-messages"></div>
            </div>

            <div class="space-y-2.5 pt-4 border-t border-slate-100">
              <div id="tracker-controls" class="space-y-2.5"></div>
              <div class="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span id="tracker-friends-count" class="inline-flex items-center gap-1.5"></span>
                <span id="tracker-share-status"></span>
              </div>
            </div>
          </div>
        </div>

        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="text-lg font-semibold text-slate-900">Preporučene rute u Crnoj Gori</h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Izaberite rutu za prikaz na mapi i praćenje pređenih kilometara
              </p>
            </div>
          </div>
          <div id="recommended-routes-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"></div>
        </section>
      </div>
    `;

    container.querySelector('#btn-focus-route')?.addEventListener('click', () => {
      const route = this.latestState?.selectedRoute;
      if (route?.path?.length && this.map) {
        this.focusBounds(route.path);
      }
    });
  }

  initMap(container) {
    const L = window.L;
    const mapEl = container.querySelector('#airwatch-leaflet-map');
    if (!L || !mapEl) return;

    const selectedRoute = this.latestState.selectedRoute;
    const initialCenter = selectedRoute.path[0] ?? DEFAULT_MONTENEGRO_CENTER;

    const map = L.map(mapEl, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    this.routesLayer = L.layerGroup().addTo(map);
    this.stationsLayer = L.layerGroup().addTo(map);
    this.friendsLayer = L.layerGroup().addTo(map);
    this.userLayer = L.layerGroup().addTo(map);
    this.map = map;

    if (selectedRoute.path.length > 1) {
      map.fitBounds(
        L.latLngBounds(selectedRoute.path.map((p) => [p.lat, p.lng])),
        { padding: [44, 44], maxZoom: 14 }
      );
    }

    window.setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 100);
  }

  focusBounds(path) {
    const L = window.L;
    if (!this.map || !L || !path || path.length === 0) return;
    if (path.length > 1) {
      const bounds = L.latLngBounds(path.map((p) => [p.lat, p.lng]));
      this.map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: true });
    } else {
      this.map.flyTo([path[0].lat, path[0].lng], 14, { duration: 0.6 });
    }
  }

  flyToPoint(pt, zoom = 14) {
    if (!this.map || !pt) return;
    this.map.flyTo([pt.lat, pt.lng], zoom, { duration: 0.6 });
  }

  syncMapLayers() {
    const L = window.L;
    if (!this.map || !L || !this.latestState) return;
    const { stations, routes, selectedStation, selectedRoute, activeProfileType, userCoords, friendsProfiles } =
      this.latestState;

    // 1. Routes layer
    if (this.routesLayer) {
      this.routesLayer.clearLayers();
      if (selectedRoute.path.length >= 2) {
        L.polyline(
          selectedRoute.path.map((p) => [p.lat, p.lng]),
          { color: '#0F766E', opacity: 0.88, weight: 5 }
        ).addTo(this.routesLayer);
      }

      for (const friend of friendsProfiles) {
        if (!friend.shareRoute || !friend.activeRouteId) continue;
        const found = routes.find((r) => r.id === friend.activeRouteId);
        if (found && found.path.length >= 2) {
          L.polyline(
            found.path.map((p) => [p.lat, p.lng]),
            { color: '#4F46E5', opacity: 0.75, weight: 3.5, dashArray: '6 4' }
          ).addTo(this.routesLayer);
        }
      }

      if (this.trackedPath.length >= 2) {
        L.polyline(
          this.trackedPath.map((p) => [p.lat, p.lng]),
          { color: '#0284C7', opacity: 0.95, weight: 5 }
        ).addTo(this.routesLayer);
      }
    }

    // 2. Stations layer
    if (this.stationsLayer) {
      this.stationsLayer.clearLayers();
      for (const st of stations) {
        const adv = computeAdvisory(st, activeProfileType);
        const colors = levelToPinColor(adv.level);
        const isSelected = selectedStation?.id === st.id;

        const marker = L.circleMarker([st.lat, st.lng], {
          radius: isSelected ? 10 : 8,
          color: isSelected ? '#0F172A' : colors.border,
          weight: isSelected ? 3 : 2,
          fillColor: colors.bg,
          fillOpacity: 0.92,
        });

        marker.bindPopup(buildStationPopupElement(st, adv));
        marker.bindTooltip(
          buildTextTooltipElement(`${st.name} · ${adv.levelLabel}`, 'text-xs font-medium'),
          { direction: 'top', offset: [0, -8] }
        );
        marker.on('click', () => {
          this.handlers.onSelectStation(st.id);
        });
        marker.addTo(this.stationsLayer);
        if (isSelected) {
          marker.bringToFront();
        }
      }
    }

    // 3. User marker
    if (this.userLayer) {
      this.userLayer.clearLayers();
      if (userCoords) {
        const marker = L.circleMarker([userCoords.lat, userCoords.lng], {
          radius: 8,
          color: '#FFFFFF',
          weight: 2.5,
          fillColor: '#0284C7',
          fillOpacity: 1,
        });
        marker.bindTooltip(
          buildTextTooltipElement('Vaša trenutna lokacija', 'text-xs font-semibold'),
          { direction: 'top', offset: [0, -8] }
        );
        marker.addTo(this.userLayer);
        marker.bringToFront();
      }
    }

    // 4. Friends markers
    if (this.friendsLayer) {
      this.friendsLayer.clearLayers();
      for (const friend of this.getVisibleFriends()) {
        const marker = L.circleMarker([friend.currentLat, friend.currentLng], {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: '#4338CA',
          fillOpacity: 1,
        });
        const label = `${friend.displayName}${friend.isMoving ? ' (aktivan)' : ''}`;
        marker.bindTooltip(
          buildTextTooltipElement(label, 'text-[11px] font-semibold text-indigo-900'),
          { permanent: true, direction: 'top', offset: [0, -8] }
        );
        marker.addTo(this.friendsLayer);
      }
    }
  }

  updateTelemetryOnly() {
    if (!this.mountedRoot || !this.latestState) return;
    const { routeAdvisory } = this.getRouteAdvisory();
    const previewPoints = Number((this.distanceKm * routeAdvisory.pointsMultiplier).toFixed(2));
    const paceMinPerKm =
      this.distanceKm > 0.02 ? Number((this.elapsedSec / 60 / this.distanceKm).toFixed(2)) : 0;

    const distEl = this.mountedRoot.querySelector('#tracker-distance');
    const timeEl = this.mountedRoot.querySelector('#tracker-elapsed');
    const paceEl = this.mountedRoot.querySelector('#tracker-pace');
    const ptsEl = this.mountedRoot.querySelector('#tracker-points');

    if (distEl) distEl.textContent = `${this.distanceKm.toFixed(2)} km`;
    if (timeEl) timeEl.textContent = formatTimer(this.elapsedSec);
    if (paceEl) paceEl.textContent = paceMinPerKm > 0 ? `${paceMinPerKm.toFixed(1)} min/km` : '—';
    if (ptsEl) ptsEl.textContent = `+${previewPoints.toFixed(2)}`;
  }

  updateSidebarAndRoutes() {
    if (!this.mountedRoot || !this.latestState) return;
    const { selectedRoute, stations, routes, activeProfileType, isSignedIn, shareLocation } =
      this.latestState;
    const { routeAdvisory } = this.getRouteAdvisory();
    const visibleFriends = this.getVisibleFriends();

    const headerEl = this.mountedRoot.querySelector('#tracker-route-header');
    if (headerEl) {
      headerEl.innerHTML = `
        <span class="text-xs font-medium text-slate-500">Aktivna ruta</span>
        <h3 class="text-lg font-semibold text-slate-900 mt-0.5">${escapeHtml(selectedRoute.name)}</h3>
        <p class="text-xs text-slate-500 mt-1">
          ${escapeHtml(selectedRoute.city)} · ${escapeHtml(selectedRoute.distanceKm)} km · Uspon ${escapeHtml(selectedRoute.elevationGainM)} m
        </p>
      `;
    }

    const advEl = this.mountedRoot.querySelector('#tracker-advisory-box');
    if (advEl) {
      advEl.innerHTML = `
        <div class="p-3.5 rounded-lg border ${routeAdvisory.borderClass} ${routeAdvisory.bgTintClass}">
          <p class="text-xs font-semibold ${routeAdvisory.textClass}">${escapeHtml(routeAdvisory.levelLabel)}</p>
          <p class="text-xs text-slate-700 mt-1">${escapeHtml(routeAdvisory.runAdvice)}</p>
          <p class="text-xs font-mono-tabular font-semibold text-slate-900 mt-1.5">
            Aktivni koeficijent: ${routeAdvisory.pointsMultiplier.toFixed(2)}×
            <span class="font-sans font-normal text-slate-600">
              (${routeAdvisory.pointsMultiplier === 1 ? 'Odnos 1 bod = 1 km' : 'Umanjeno zbog vazduha'})
            </span>
          </p>
        </div>
      `;
    }

    this.updateTelemetryOnly();

    const msgEl = this.mountedRoot.querySelector('#tracker-messages');
    if (msgEl) {
      msgEl.innerHTML = `
        ${
          this.gpsMessage
            ? `<p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">${escapeHtml(this.gpsMessage)}</p>`
            : ''
        }
        ${
          this.savedNotice
            ? `<div class="flex items-start gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                ${icons.checkCircle2('w-4 h-4 text-emerald-700 shrink-0 mt-0.5')}
                <span>${escapeHtml(this.savedNotice)}</span>
              </div>`
            : ''
        }
      `;
    }

    const controlsEl = this.mountedRoot.querySelector('#tracker-controls');
    if (controlsEl) {
      if (this.trackingMode === 'idle') {
        controlsEl.innerHTML = `
          <button
            id="btn-start-gps"
            type="button"
            class="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            ${icons.navigation('w-4 h-4')}
            Pokreni GPS praćenje uživo
          </button>
          <button
            id="btn-start-sim"
            type="button"
            class="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            ${icons.compass('w-4 h-4')}
            Simuliraj kretanje duž rute
          </button>
        `;
        controlsEl.querySelector('#btn-start-gps')?.addEventListener('click', () => this.startGpsTracking());
        controlsEl.querySelector('#btn-start-sim')?.addEventListener('click', () => this.startRouteSimulation());
      } else {
        controlsEl.innerHTML = `
          <div class="grid grid-cols-2 gap-2">
            <button
              id="btn-toggle-pause"
              type="button"
              class="py-2.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              ${this.isPaused ? icons.play('w-3.5 h-3.5') : icons.pause('w-3.5 h-3.5')}
              ${this.isPaused ? 'Nastavi' : 'Pauza'}
            </button>
            <button
              id="btn-reset-track"
              type="button"
              class="py-2.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              ${icons.square('w-3.5 h-3.5')}
              Otkaži
            </button>
          </div>
          <button
            id="btn-finish-save"
            type="button"
            ${this.savingActivity ? 'disabled' : ''}
            class="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-60"
          >
            ${
              this.savingActivity
                ? 'Čuvam aktivnost...'
                : isSignedIn
                ? 'Završi i upiši kilometre'
                : 'Prijavi se i sačuvaj kilometre'
            }
          </button>
        `;
        controlsEl.querySelector('#btn-toggle-pause')?.addEventListener('click', () => this.togglePause());
        controlsEl.querySelector('#btn-reset-track')?.addEventListener('click', () => this.handleReset());
        controlsEl.querySelector('#btn-finish-save')?.addEventListener('click', () => this.handleFinishAndSave());
      }
    }

    const friendsCountEl = this.mountedRoot.querySelector('#tracker-friends-count');
    if (friendsCountEl) {
      friendsCountEl.innerHTML = `${icons.users('w-3.5 h-3.5')} Prijatelja na mapi: ${visibleFriends.length}`;
    }
    const shareStatusEl = this.mountedRoot.querySelector('#tracker-share-status');
    if (shareStatusEl) {
      shareStatusEl.textContent = shareLocation ? 'Lokacija vidljiva' : 'Lokacija skrivena';
    }

    const routesGrid = this.mountedRoot.querySelector('#recommended-routes-grid');
    if (routesGrid) {
      routesGrid.innerHTML = routes
        .map((route) => {
          const st = stations.find((s) => s.id === route.stationId) ?? null;
          const adv = computeAdvisory(st, activeProfileType);
          const active = selectedRoute.id === route.id;
          const levelText =
            adv.level === 'green'
              ? 'Preporučeno'
              : adv.level === 'yellow'
              ? 'Priroda / oprez'
              : adv.level === 'orange'
              ? 'Ograničeno'
              : 'Odložiti';

          return `
            <button
              type="button"
              data-route-id="${escapeHtml(route.id)}"
              class="text-left p-4 rounded-xl border transition-colors flex flex-col justify-between ${
                active ? 'border-emerald-600 bg-emerald-50/40' : 'border-slate-200 hover:border-slate-300 bg-white'
              }"
            >
              <div>
                <div class="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>${escapeHtml(route.city)}</span>
                  <span class="font-mono-tabular">${escapeHtml(route.distanceKm)} km</span>
                </div>
                <h3 class="mt-1.5 text-sm font-semibold text-slate-900 inline-flex items-start gap-1.5">
                  ${icons.route('w-4 h-4 text-slate-500 shrink-0 mt-0.5')}
                  <span>${escapeHtml(route.name)}</span>
                </h3>
                <p class="mt-1.5 text-xs text-slate-600 line-clamp-2">${escapeHtml(route.description)}</p>
              </div>
              <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span class="font-semibold ${adv.textClass}">${escapeHtml(levelText)}</span>
                <span class="font-mono-tabular text-slate-500">Aktivni koeficijent: ${adv.pointsMultiplier.toFixed(2)}×</span>
              </div>
            </button>
          `;
        })
        .join('');

      routesGrid.querySelectorAll('[data-route-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-route-id');
          const found = routes.find((r) => r.id === rid);
          if (!found) return;
          this.handlers.onSelectRoute(found);
          this.handlers.onSelectStation(found.stationId);
          if (found.path.length) {
            this.focusBounds(found.path);
          }
        });
      });
    }
  }

  startElapsedTimer() {
    if (this.timerId !== null) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => {
      if (this.trackingMode === 'idle' || this.isPaused) return;
      this.elapsedSec += 1;
      this.updateTelemetryOnly();
    }, 1000);
  }

  startGpsTracking() {
    this.stopTimersAndWatchers();
    this.savedNotice = null;
    this.gpsMessage = null;
    this.distanceKm = 0;
    this.elapsedSec = 0;
    this.trackedPath = [];
    this.lastGpsPoint = null;
    this.isPaused = false;
    this.trackingMode = 'gps';

    if (this.latestState.selectedRoute.path[0]) {
      this.flyToPoint(this.latestState.selectedRoute.path[0], 14);
    }

    this.beginGpsWatch();
    this.startElapsedTimer();
    this.updateSidebarAndRoutes();
    this.syncMapLayers();
  }

  beginGpsWatch() {
    if (!navigator.geolocation) {
      this.gpsMessage = 'Vaš pretraživač ne podržava GPS praćenje — koristite simulaciju rute.';
      this.trackingMode = 'idle';
      this.stopTimersAndWatchers();
      this.updateSidebarAndRoutes();
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPoint = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.handlers.onUpdateUserCoords(nextPoint);
        this.gpsMessage = null;

        if (this.lastGpsPoint) {
          const delta = haversineKm(this.lastGpsPoint, nextPoint);
          if (delta >= 0.005 && delta < 0.5) {
            this.distanceKm = Number((this.distanceKm + delta).toFixed(3));
            this.trackedPath = [...this.trackedPath, nextPoint];
            this.lastGpsPoint = nextPoint;
          }
        } else {
          this.lastGpsPoint = nextPoint;
          this.trackedPath = [nextPoint];
        }

        const now = Date.now();
        const { isSignedIn, shareLocation, shareRoute, selectedRoute } = this.latestState;
        if (isSignedIn && (shareLocation || shareRoute) && now - this.lastSyncTime >= 5000) {
          this.lastSyncTime = now;
          this.handlers.onSyncLivePosition(nextPoint, selectedRoute.id, selectedRoute.name, true);
        }

        this.updateTelemetryOnly();
        this.syncMapLayers();
      },
      (err) => {
        this.gpsMessage = `GPS nije dostupan (${err.message}). Možete pokrenuti simulaciju kretanja.`;
        this.updateSidebarAndRoutes();
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  }

  startRouteSimulation() {
    this.stopTimersAndWatchers();
    this.savedNotice = null;
    this.gpsMessage = null;
    this.distanceKm = 0;
    this.elapsedSec = 0;
    this.simProgress = 0;
    const startPt = this.latestState.selectedRoute.path[0] ?? DEFAULT_MONTENEGRO_CENTER;
    this.trackedPath = [startPt];
    this.handlers.onUpdateUserCoords(startPt);
    this.flyToPoint(startPt, 14);
    this.isPaused = false;
    this.trackingMode = 'sim';

    this.beginSimLoop();
    this.startElapsedTimer();
    this.updateSidebarAndRoutes();
    this.syncMapLayers();
  }

  beginSimLoop() {
    if (this.simIntervalId !== null) window.clearInterval(this.simIntervalId);
    this.simIntervalId = window.setInterval(() => {
      if (this.trackingMode !== 'sim' || this.isPaused || !this.latestState) return;
      const { selectedRoute, activeProfileType, isSignedIn, shareLocation, shareRoute } = this.latestState;
      const path = selectedRoute.path;
      if (path.length < 2) return;

      const stepSpeedKmPerTick = activeProfileType === 'athlete' ? 0.025 : 0.012;
      const segCount = path.length - 1;
      this.simProgress = (this.simProgress + 0.06) % segCount;
      const segIdx = Math.floor(this.simProgress);
      const t = this.simProgress - segIdx;
      const a = path[segIdx];
      const b = path[Math.min(segIdx + 1, segCount)];
      const pt = {
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      };

      this.handlers.onUpdateUserCoords(pt);
      this.trackedPath = [...this.trackedPath.slice(-120), pt];
      this.distanceKm = Number((this.distanceKm + stepSpeedKmPerTick).toFixed(3));

      const now = Date.now();
      if (isSignedIn && (shareLocation || shareRoute) && now - this.lastSyncTime >= 4000) {
        this.lastSyncTime = now;
        this.handlers.onSyncLivePosition(pt, selectedRoute.id, selectedRoute.name, true);
      }

      this.updateTelemetryOnly();
      this.syncMapLayers();
    }, 1000);
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      if (this.watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(this.watchId);
        this.watchId = null;
      }
    } else if (this.trackingMode === 'gps') {
      this.beginGpsWatch();
    }
    this.updateSidebarAndRoutes();
  }

  handleReset() {
    this.stopTimersAndWatchers();
    this.trackingMode = 'idle';
    this.isPaused = false;
    this.distanceKm = 0;
    this.elapsedSec = 0;
    this.trackedPath = [];
    const { isSignedIn, shareLocation, shareRoute, userCoords } = this.latestState;
    if (isSignedIn && (shareLocation || shareRoute) && userCoords) {
      this.handlers.onSyncLivePosition(userCoords, '', '', false);
    }
    this.updateSidebarAndRoutes();
    this.syncMapLayers();
  }

  async handleFinishAndSave() {
    const { isSignedIn, selectedRoute, stations, shareLocation, shareRoute, userCoords } = this.latestState;
    if (!isSignedIn) {
      this.handlers.onRequireAuth();
      return;
    }

    const finalDist = Math.max(this.distanceKm, 0.05);
    const finalDuration = Math.max(this.elapsedSec, 10);
    const { routeStation, routeAdvisory } = this.getRouteAdvisory();
    const stationToUse = routeStation ?? stations[0];
    if (!stationToUse) return;

    this.savingActivity = true;
    this.updateSidebarAndRoutes();
    try {
      await this.handlers.onSaveCompletedActivity({
        route: selectedRoute,
        station: stationToUse,
        advisory: routeAdvisory,
        distanceKm: Number(finalDist.toFixed(2)),
        durationSec: finalDuration,
      });

      if (shareLocation || shareRoute) {
        this.handlers.onSyncLivePosition(
          userCoords ?? selectedRoute.path[0],
          selectedRoute.id,
          selectedRoute.name,
          false
        );
      }

      const pts = Number((finalDist * routeAdvisory.pointsMultiplier).toFixed(2));
      this.savedNotice = `Sačuvano ${finalDist.toFixed(2)} km na ruti "${selectedRoute.name}" · +${pts} poena!`;
      this.stopTimersAndWatchers();
      this.trackingMode = 'idle';
      this.isPaused = false;
      this.distanceKm = 0;
      this.elapsedSec = 0;
      this.trackedPath = [];
    } finally {
      this.savingActivity = false;
      this.updateSidebarAndRoutes();
      this.syncMapLayers();
    }
  }
}
