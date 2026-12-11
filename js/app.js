import {demoProfile} from './demoApi.js';
import { apiFetch, escapeHtml, setAuthToken } from './apiClient.js';
import { computeAdvisory, findNearestStation } from './airQualityEngine.js';
import { FriendsViewController } from './friendsView.js';
import { MapTrackerController } from './mapTrackerView.js';
import { MobileDemoController } from './mobileDemoView.js';
import { AuthModalController, ProfilePanelModalController } from './modals.js';
import { renderOverviewDashboard } from './overviewView.js';
import { RECOMMENDED_ROUTES, SHOP_ITEMS } from './routesAndShop.js';
import { ShopViewController } from './shopView.js';

const state = {
  activeTab: 'overview',
  userProfile: demoProfile(),
  authModalOpen: false,
  profileModalOpen: false,
  airPayload: null,
  epaLoading: true,
  epaRefreshing: false,
  epaError: null,
  previewProfileType: 'athlete',
  selectedStationId: '10',
  selectedRoute: RECOMMENDED_ROUTES[0],
  userCoords: null,
  locating: false,
  allPublicProfiles: [],
  friendships: [],
};

const mapTracker = new MapTrackerController();
const mobileDemo = new MobileDemoController();
const friendsController = new FriendsViewController();
const shopController = new ShopViewController();
const authModalController = new AuthModalController();
const profileModalController = new ProfilePanelModalController();

let friendsPollTimer = null;

function getDerived() {
  const stations = state.airPayload?.stations ?? [];
  const selectedStation =
    stations.find((s) => s.id === state.selectedStationId) ?? stations[0] ?? null;

  const nearestInfo =
    state.userCoords && stations.length > 0
      ? findNearestStation(state.userCoords, stations)
      : { station: null, distanceKm: null };

  const activeProfileType = state.userProfile?.profileType ?? state.previewProfileType;
  const advisory = computeAdvisory(selectedStation, activeProfileType);

  let acceptedFriendProfiles = [];
  if (state.userProfile) {
    const friendUids = new Set();
    for (const f of state.friendships) {
      if (f.status !== 'accepted') continue;
      const other = f.users.find((u) => u !== state.userProfile.uid);
      if (other) friendUids.add(other);
    }
    acceptedFriendProfiles = state.allPublicProfiles.filter((p) => friendUids.has(p.uid));
  }

  return {
    stations,
    selectedStation,
    nearestInfo,
    activeProfileType,
    advisory,
    acceptedFriendProfiles,
  };
}

function syncFriendsPolling() {
  if (friendsPollTimer !== null) {
    window.clearInterval(friendsPollTimer);
    friendsPollTimer = null;
  }
  if (!state.userProfile) return;
  if (state.activeTab === 'map' || state.activeTab === 'friends') {
    friendsPollTimer = window.setInterval(() => {
      void fetchFriendsData();
    }, 15000);
  }
}

async function fetchAirQuality(forceRefresh = false) {
  if (forceRefresh) {
    state.epaRefreshing = true;
  } else {
    state.epaLoading = true;
  }
  state.epaError = null;
  renderApp();

  try {
    state.airPayload = await apiFetch('/api/air-quality');
  } catch (err) {
    state.epaError =
      err instanceof Error
        ? `Greška pri učitavanju EPA stanica: ${err.message}`
        : 'Greška pri učitavanju EPA podataka.';
  } finally {
    state.epaLoading = false;
    state.epaRefreshing = false;
    renderApp();
  }
}

async function fetchFriendsData() {
  if (!state.userProfile) {
    state.allPublicProfiles = [];
    state.friendships = [];
    return;
  }
  try {
    const res = await apiFetch('/api/friends');
    state.allPublicProfiles = res.publicProfiles ?? [];
    state.friendships = res.friendships ?? [];
    if (state.activeTab === 'map' || state.activeTab === 'friends') {
      renderApp();
    }
  } catch {
    // Ignore transient refresh failure
  }
}

function setActiveTab(tab) {
  if (state.activeTab !== tab) {
    if (state.activeTab === 'map') {
      mapTracker.destroy();
    }
    if (state.activeTab === 'mobile') {
      mobileDemo.destroy();
    }
    state.activeTab = tab;
    syncFriendsPolling();
    renderApp();
  }
}

function handleLocateMe() {
  if (!navigator.geolocation) return;
  state.locating = true;
  renderApp();

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      state.userCoords = coords;
      const stations = state.airPayload?.stations ?? [];
      const nearest = findNearestStation(coords, stations);
      if (nearest.station) {
        state.selectedStationId = nearest.station.id;
      }
      state.locating = false;
      renderApp();
    },
    () => {
      state.locating = false;
      renderApp();
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function handleChangeProfileType(type) {
  state.previewProfileType = type;
  renderApp();
  if (state.userProfile) {
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ profileType: type }),
      });
      state.userProfile = res.profile;
      renderApp();
    } catch {
      // Keep optimistic preview type
    }
  }
}

async function handleSaveFullProfile(updates) {
  if (!state.userProfile) return;
  const res = await apiFetch('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  state.userProfile = res.profile;
  state.previewProfileType = res.profile.profileType;
  if (res.profile.preferredStationId) {
    state.selectedStationId = res.profile.preferredStationId;
  }
  renderApp();
}

async function handleToggleShareLocation(enabled) {
  if (!state.userProfile) return;
  const res = await apiFetch('/api/profile/live', {
    method: 'PATCH',
    body: JSON.stringify({
      shareLocation: enabled,
      currentLat: enabled && state.userCoords ? state.userCoords.lat : 0,
      currentLng: enabled && state.userCoords ? state.userCoords.lng : 0,
      isMoving: enabled,
    }),
  });
  state.userProfile = res.profile;
  renderApp();
}

async function handleToggleShareRoute(enabled) {
  if (!state.userProfile) return;
  const res = await apiFetch('/api/profile/live', {
    method: 'PATCH',
    body: JSON.stringify({
      shareRoute: enabled,
      activeRouteId: enabled ? state.selectedRoute.id : '',
      activeRouteName: enabled ? state.selectedRoute.name : '',
    }),
  });
  state.userProfile = res.profile;
  renderApp();
}

async function handleSyncLivePosition(coords, routeId, routeName, isMoving) {
  if (!state.userProfile) return;
  try {
    await apiFetch('/api/profile/live', {
      method: 'PATCH',
      body: JSON.stringify({
        currentLat: state.userProfile.shareLocation ? coords.lat : 0,
        currentLng: state.userProfile.shareLocation ? coords.lng : 0,
        activeRouteId: state.userProfile.shareRoute ? routeId : '',
        activeRouteName: state.userProfile.shareRoute ? routeName : '',
        isMoving: state.userProfile.shareLocation ? isMoving : false,
      }),
    });
  } catch {
    // Non-blocking live ping
  }
}

async function handleSaveCompletedActivity({ route, station, advisory, distanceKm, durationSec }) {
  if (!state.userProfile) return;
  const paceMinPerKm = Number((durationSec / 60 / Math.max(distanceKm, 0.01)).toFixed(2));
  const wasRecommended = advisory.level === 'green' || advisory.level === 'yellow';
  const durationOk =
    advisory.maxDurationMinutes === 0 ? false : durationSec / 60 <= advisory.maxDurationMinutes + 5;
  const intensityOk = advisory.canRun || paceMinPerKm >= 7.0;
  const adherenceScore =
    advisory.level === 'green'
      ? 100
      : advisory.level === 'yellow' && durationOk && intensityOk
      ? 90
      : advisory.level === 'yellow'
      ? 55
      : advisory.level === 'orange' && durationOk && intensityOk
      ? 50
      : 15;

  const res = await apiFetch('/api/activities', {
    method: 'POST',
    body: JSON.stringify({
      routeId: route.id,
      routeName: route.name,
      stationId: station.id,
      stationName: station.name,
      caqiAtStart: station.overallCaqi,
      airLevel: advisory.level,
      distanceKm,
      durationSec,
      pointsMultiplier: advisory.pointsMultiplier,
      wasRecommended,
      adherenceScore,
    }),
  });
  state.userProfile = res.profile;
  renderApp();
}

function renderHeaderAndErrors() {
  const navTabs = [
    ['overview', 'Pregled'],
    ['map', 'Mapa i Rute'],
    ['friends', 'Prijatelji'],
    ['shop', 'Šop'],
  ];

  const navHtml = navTabs
    .map(
      ([tabKey, label]) => `
      <button
        type="button"
        data-nav-tab="${tabKey}"
        class="py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
          state.activeTab === tabKey
            ? 'border-emerald-700 text-slate-900 font-semibold'
            : 'border-transparent hover:text-slate-900'
        }"
      >
        ${label}
      </button>
    `
    )
    .join('');

  const headerNavEl = document.getElementById('header-nav');
  if (headerNavEl) {
    headerNavEl.innerHTML = navHtml;
    headerNavEl.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveTab(btn.getAttribute('data-nav-tab'));
      });
    });
  }

  const authBtnContainer = document.getElementById('header-auth-btn');
  if (authBtnContainer) {
    if (state.userProfile) {
      authBtnContainer.innerHTML = `
        <button
          id="btn-open-profile"
          type="button"
          class="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Moj Profil
        </button>
      `;
      authBtnContainer.querySelector('#btn-open-profile')?.addEventListener('click', () => {
        state.profileModalOpen = true;
        renderModals();
      });
    } else {
      authBtnContainer.innerHTML = `
        <button
          id="btn-open-auth"
          type="button"
          class="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Prijavi se
        </button>
      `;
      authBtnContainer.querySelector('#btn-open-auth')?.addEventListener('click', () => {
        state.authModalOpen = true;
        renderModals();
      });
    }
  }

  const errorBannerEl = document.getElementById('epa-error-banner');
  if (errorBannerEl) {
    if (state.epaError) {
      errorBannerEl.innerHTML = `
        <div class="mb-6 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-xs flex items-center justify-between gap-4">
          <span>${escapeHtml(state.epaError)}</span>
          <button
            id="btn-retry-epa"
            type="button"
            class="px-3 py-1.5 font-semibold bg-white border border-amber-300 rounded-lg"
          >
            Pokušaj ponovo
          </button>
        </div>
      `;
      errorBannerEl.querySelector('#btn-retry-epa')?.addEventListener('click', () => {
        void fetchAirQuality(true);
      });
    } else {
      errorBannerEl.innerHTML = '';
    }
  }
}

function renderModals() {
  const { stations } = getDerived();
  const authRoot = document.getElementById('auth-modal-root');
  if (authRoot) {
    authModalController.render(
      authRoot,
      {
        isOpen: state.authModalOpen,
        defaultProfileType: state.previewProfileType,
        defaultStationId: state.selectedStationId,
      },
      {
        onClose: () => {
          state.authModalOpen = false;
          renderModals();
        },
        onSuccess: (token, profile) => {
          setAuthToken(token);
          state.userProfile = profile;
          state.previewProfileType = profile.profileType;
          if (profile.preferredStationId) {
            state.selectedStationId = profile.preferredStationId;
          }
          syncFriendsPolling();
          void fetchFriendsData();
          renderApp();
        },
      }
    );
  }

  const profileRoot = document.getElementById('profile-modal-root');
  if (profileRoot) {
    profileModalController.render(
      profileRoot,
      {
        isOpen: state.profileModalOpen,
        userProfile: state.userProfile,
        stations,
      },
      {
        onClose: () => {
          state.profileModalOpen = false;
          renderModals();
        },
        onSaveProfile: handleSaveFullProfile,
        onLogout: () => {
          setAuthToken(null);
          state.userProfile = null;
          state.allPublicProfiles = [];
          state.friendships = [];
          syncFriendsPolling();
          renderApp();
        },
      }
    );
  }
}

function renderApp() {
  renderHeaderAndErrors();

  const mainContentEl = document.getElementById('main-tab-content');
  if (!mainContentEl) return;

  if (state.epaLoading && !state.airPayload) {
    if (state.activeTab === 'map') mapTracker.destroy();
    mainContentEl.innerHTML = `
      <div class="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
        <p class="text-base font-semibold text-slate-900">
          Učitavanje mjerenja sa EPA stanica Crne Gore...
        </p>
        <p class="text-xs text-slate-500">
          Python scraper preuzima aktuelne podatke o kvalitetu vazduha i polutantima sa svih 9 stanica.
        </p>
      </div>
    `;
    renderModals();
    return;
  }

  const {
    stations,
    selectedStation,
    nearestInfo,
    activeProfileType,
    advisory,
    acceptedFriendProfiles,
  } = getDerived();

  if (state.activeTab === 'overview') {
    renderOverviewDashboard(
      mainContentEl,
      {
        stations,
        selectedStation,
        nearestDistanceKm:
          nearestInfo.station?.id === selectedStation?.id ? nearestInfo.distanceKm : null,
        locating: state.locating,
        refreshingEpa: state.epaRefreshing,
        fetchedAt: state.airPayload?.fetchedAt ?? null,
        activeProfileType,
        advisory,
      },
      {
        onSelectStation: (id) => {
          state.selectedStationId = id;
          renderApp();
        },
        onLocateMe: handleLocateMe,
        onRefreshEpa: () => void fetchAirQuality(true),
        onChangeProfileType: (type) => void handleChangeProfileType(type),
        onStartRouteClick: () => setActiveTab('map'),
      }
    );
  } else if (state.activeTab === 'map') {
    mapTracker.mountOrUpdate(
      mainContentEl,
      {
        stations,
        routes: RECOMMENDED_ROUTES,
        selectedStation,
        selectedRoute: state.selectedRoute,
        activeProfileType,
        advisory,
        userCoords: state.userCoords,
        friendsProfiles: acceptedFriendProfiles,
        isSignedIn: Boolean(state.userProfile),
        shareLocation: state.userProfile?.shareLocation ?? false,
        shareRoute: state.userProfile?.shareRoute ?? false,
      },
      {
        onSelectStation: (id) => {
          state.selectedStationId = id;
          renderApp();
        },
        onSelectRoute: (route) => {
          state.selectedRoute = route;
          renderApp();
        },
        onUpdateUserCoords: (coords) => {
          state.userCoords = coords;
        },
        onSyncLivePosition: (coords, routeId, routeName, isMoving) => {
          void handleSyncLivePosition(coords, routeId, routeName, isMoving);
        },
        onSaveCompletedActivity: handleSaveCompletedActivity,
        onRequireAuth: () => {
          state.authModalOpen = true;
          renderModals();
        },
      }
    );
  } else if (state.activeTab === 'friends') {
    friendsController.render(
      mainContentEl,
      {
        isSignedIn: Boolean(state.userProfile),
        userProfile: state.userProfile,
        allPublicProfiles: state.allPublicProfiles,
        friendships: state.friendships,
      },
      {
        onToggleShareLocation: handleToggleShareLocation,
        onToggleShareRoute: handleToggleShareRoute,
        onRefreshFriends: fetchFriendsData,
        onRequireAuth: () => {
          state.authModalOpen = true;
          renderModals();
        },
        onViewFriendsOnMap: () => setActiveTab('map'),
      }
    );
  } else if (state.activeTab === 'shop') {
    shopController.render(
      mainContentEl,
      {
        items: SHOP_ITEMS,
        userProfile: state.userProfile,
        isSignedIn: Boolean(state.userProfile),
      },
      {
        onProfileUpdated: (profile) => {
          state.userProfile = profile;
          renderApp();
        },
        onRequireAuth: () => {
          state.authModalOpen = true;
          renderModals();
        },
      }
    );
  } else if (state.activeTab === 'mobile') {
    mobileDemo.render(
      mainContentEl,
      {
        stations,
        routes: RECOMMENDED_ROUTES,
        selectedStation,
        activeProfileType,
        advisory,
        userProfile: state.userProfile,
        isSignedIn: Boolean(state.userProfile),
        acceptedFriendProfiles,
        shopItems: SHOP_ITEMS,
      },
      {
        onSelectStation: (id) => {
          state.selectedStationId = id;
          renderApp();
        },
        onChangeProfileType: (type) => void handleChangeProfileType(type),
        onOpenProfile: () => {
          state.profileModalOpen = true;
          renderModals();
        },
        onRequireAuth: () => {
          state.authModalOpen = true;
          renderModals();
        },
        onOpenFullShop: () => setActiveTab('shop'),
      }
    );
  }

  renderModals();
}

document.getElementById('brand-home-btn')?.addEventListener('click', () => {
  setActiveTab('overview');
});

renderApp();
void fetchAirQuality(false);
void fetchFriendsData();
