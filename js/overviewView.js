import { escapeHtml } from './apiClient.js';
import { PROFILE_META } from './airQualityEngine.js';
import { renderAnimatedRunnerFigure } from './animatedRunner.js';
import { icons } from './icons.js';

const PROFILE_TYPES = ['athlete', 'cardio_chronic', 'senior'];

function epaColorBadgeStyle(epaColor) {
  switch (epaColor) {
    case 'zelena':
      return 'text-emerald-700';
    case 'svzelena':
      return 'text-lime-700';
    case 'zuta':
      return 'text-amber-700';
    case 'narancasta':
      return 'text-orange-700';
    case 'crvena':
    case 'tamnocrvena':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
}

function epaQualityLevelName(epaColor) {
  switch (epaColor) {
    case 'zelena':
      return 'Veoma visok';
    case 'svzelena':
      return 'Visok';
    case 'zuta':
      return 'Umjeren';
    case 'narancasta':
      return 'Nizak';
    case 'crvena':
      return 'Veoma nizak';
    case 'tamnocrvena':
      return 'Kritično nizak';
    default:
      return 'Nema podataka';
  }
}

export function renderOverviewDashboard(container, state, handlers) {
  const {
    stations,
    selectedStation,
    nearestDistanceKm,
    locating,
    refreshingEpa,
    fetchedAt,
    activeProfileType,
    advisory,
  } = state;

  const profileMeta = PROFILE_META[activeProfileType];

  const profileButtonsHtml = PROFILE_TYPES.map((type) => {
    const isActive = activeProfileType === type;
    return `
      <button
        type="button"
        data-profile-type="${type}"
        class="px-3.5 py-2 text-xs font-semibold rounded-md transition-colors text-left ${
          isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
        }"
      >
        ${escapeHtml(PROFILE_META[type].shortLabel)}
      </button>
    `;
  }).join('');

  const stationOptionsHtml = stations
    .map((st) => {
      const selected = selectedStation?.id === st.id ? 'selected' : '';
      return `<option value="${escapeHtml(st.id)}" ${selected}>${escapeHtml(st.name)}</option>`;
    })
    .join('');

  const guidanceHtml = advisory.guidanceMessages
    .map((msg, idx) => {
      const iconHtml =
        idx === 0
          ? icons.trees('w-4 h-4')
          : idx === 1
          ? icons.heartPulse('w-4 h-4')
          : icons.shieldAlert('w-4 h-4');
      return `
        <div class="py-3.5 first:pt-0 last:pb-0">
          <div class="flex items-start gap-3">
            <span class="mt-0.5 text-slate-700 shrink-0">${iconHtml}</span>
            <div>
              <h3 class="text-sm font-semibold text-slate-900">${escapeHtml(msg.title)}</h3>
              <p class="mt-1 text-xs text-slate-600 leading-relaxed">${escapeHtml(msg.detail)}</p>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const componentsHtml =
    selectedStation && selectedStation.components.length > 0
      ? `
        <div class="overflow-x-auto mt-3">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th class="py-2.5 pr-4">Komponenta</th>
                <th class="py-2.5 pr-4">Oznaka</th>
                <th class="py-2.5 pr-4 text-right">Koncentracija</th>
                <th class="py-2.5 text-right">Nivo kvaliteta</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              ${selectedStation.components
                .map(
                  (comp) => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-2.5 pr-4 font-medium text-slate-900">${escapeHtml(comp.name)}</td>
                    <td class="py-2.5 pr-4 font-mono-tabular text-xs text-slate-600">${escapeHtml(comp.symbol)}</td>
                    <td class="py-2.5 pr-4 text-right font-mono-tabular text-slate-800">${escapeHtml(comp.concentration)}</td>
                    <td class="py-2.5 text-right text-xs font-semibold ${epaColorBadgeStyle(comp.epaColor)}">
                      ${escapeHtml(epaQualityLevelName(comp.epaColor))}
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `
      : `<div class="py-8 text-center text-sm text-slate-500">Trenutno nema dostupnih mjernih komponenti za ovu stanicu.</div>`;

  const stationsGridHtml = stations
    .map((st) => {
      const isSelected = selectedStation?.id === st.id;
      return `
        <button
          type="button"
          data-station-card="${escapeHtml(st.id)}"
          class="text-left p-4 rounded-xl border transition-colors ${
            isSelected
              ? 'border-emerald-600 bg-emerald-50/40'
              : 'border-slate-200 hover:border-slate-300 bg-white'
          }"
        >
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
              ${icons.mapPin('w-3.5 h-3.5 text-slate-500 shrink-0')}
              ${escapeHtml(st.name)}
            </span>
          </div>
          <p class="mt-1 text-xs text-slate-500 truncate">${escapeHtml(st.address)}</p>
          <div class="mt-2.5 flex items-center justify-between text-xs">
            <span class="text-slate-500">Nivo kvaliteta</span>
            <span class="font-semibold ${epaColorBadgeStyle(st.epaColor)}">
              ${escapeHtml(epaQualityLevelName(st.epaColor))}
            </span>
          </div>
        </button>
      `;
    })
    .join('');

  const fetchedLabel = fetchedAt
    ? ` · Ažurirano ${new Date(fetchedAt).toLocaleTimeString('sr-Latn-ME', { hour: '2-digit', minute: '2-digit' })}`
    : '';

  container.innerHTML = `
    <div class="space-y-8">
      <section class="bg-white border border-slate-200 rounded-xl p-6">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p class="text-xs font-medium text-slate-500">Profili osjetljivosti:</p>
            <div class="mt-2 inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
              ${profileButtonsHtml}
            </div>
            <p class="mt-2 text-xs text-slate-600 max-w-2xl">${escapeHtml(profileMeta.sensitivityNote)}</p>
          </div>

          <div class="flex flex-wrap items-center gap-3 shrink-0">
            <div class="flex flex-col">
              <label for="station-select" class="text-xs font-medium text-slate-500 mb-1">EPA Mjerna stanica</label>
              <select
                id="station-select"
                class="h-10 px-3 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                ${stationOptionsHtml}
              </select>
            </div>

            <div class="flex items-end gap-2 pt-5">
              <button
                id="btn-locate-me"
                type="button"
                ${locating ? 'disabled' : ''}
                class="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                ${icons.compass('w-4 h-4')}
                ${locating ? 'Lociram...' : 'Najbliža stanica'}
              </button>

              <button
                id="btn-refresh-epa"
                type="button"
                ${refreshingEpa ? 'disabled' : ''}
                class="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                ${icons.refreshCw(`w-3.5 h-3.5 ${refreshingEpa ? 'animate-spin' : ''}`)}
                Osvježi EPA
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-7 space-y-5">
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span class="font-semibold text-slate-900">${escapeHtml(selectedStation?.name ?? 'Stanica')}</span>
              <span aria-hidden="true">·</span>
              <span>${escapeHtml(selectedStation?.address ?? '')}</span>
              ${
                nearestDistanceKm !== null
                  ? `<span aria-hidden="true">·</span><span class="font-mono-tabular">Udaljenost ${escapeHtml(nearestDistanceKm)} km</span>`
                  : ''
              }
              ${
                selectedStation?.measuredAt
                  ? `<span aria-hidden="true">·</span><span>Mjerenje ${escapeHtml(selectedStation.measuredAt)}</span>`
                  : ''
              }
            </div>

            <div class="p-4 rounded-xl border ${advisory.borderClass} ${advisory.bgTintClass}">
              <p class="text-lg sm:text-xl font-bold tracking-tight ${advisory.textClass}">
                ${escapeHtml(advisory.levelLabel)}
              </p>
              <h1 class="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                ${escapeHtml(advisory.movementHeadline)}
              </h1>
              <p class="mt-2 text-sm text-slate-700 leading-relaxed">
                ${escapeHtml(advisory.movementSummary)}
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div class="border border-slate-200 rounded-lg p-4">
                <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
                  ${icons.activity('w-4 h-4 text-slate-700')}
                  <span>Trčanje i intenzitet</span>
                </div>
                <p class="mt-1.5 text-sm font-semibold text-slate-900">
                  ${advisory.canRun ? 'Trčanje dozvoljeno' : 'Bez intenzivnog trčanja'}
                </p>
                <p class="mt-1 text-xs text-slate-600">${escapeHtml(advisory.runAdvice)}</p>
              </div>

              <div class="border border-slate-200 rounded-lg p-4">
                <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
                  ${icons.clock('w-4 h-4 text-slate-700')}
                  <span>Trajanje i zona kretanja</span>
                </div>
                <p class="mt-1.5 text-sm font-semibold text-slate-900 font-mono-tabular">
                  ${
                    advisory.maxDurationMinutes > 0
                      ? `Maksimalno ${advisory.maxDurationMinutes} min`
                      : '0 min vani (ostati unutra)'
                  }
                </p>
                <p class="mt-1 text-xs text-slate-600">
                  ${
                    advisory.natureOnlyRecommended
                      ? 'Preporučeno kretanje samo u prirodi i parkovima'
                      : 'Slobodno kretanje na svim gradskim i prirodnim rutama'
                  }
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div class="text-xs text-slate-700">
                <span class="font-semibold text-slate-900">Aktivni koeficijent: </span>
                <span class="font-mono-tabular font-semibold text-slate-900">${advisory.pointsMultiplier.toFixed(2)}×</span>
                <span class="text-slate-500 ml-1.5">
                  (${advisory.pointsMultiplier === 1 ? 'Odnos 1 bod = 1 km' : 'Umanjeno zbog vazduha'})
                </span>
              </div>

              <button
                id="btn-start-route"
                type="button"
                class="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Započni kretanje na mapi
              </button>
            </div>
          </div>

          <div class="lg:col-span-5 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">
            ${renderAnimatedRunnerFigure({
              level: advisory.level,
              runnerMode: advisory.runnerMode,
              hexColor: advisory.hexColor,
              intensityLabel: advisory.intensityLabel,
            })}
          </div>
        </div>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">Istražene zdravstvene preporuke</h2>
            <p class="mt-1 text-xs text-slate-600 leading-relaxed">${escapeHtml(advisory.pollutantEffectNote)}</p>
          </div>
          <div class="divide-y divide-slate-100">
            ${guidanceHtml}
          </div>
        </div>

        <div class="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 class="text-lg font-semibold text-slate-900">
                Mjerenja polutanata — ${escapeHtml(selectedStation?.name ?? '')}
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Podaci preuzeti putem Python scrapera sa epa.org.me${escapeHtml(fetchedLabel)}
              </p>
            </div>
            ${
              selectedStation
                ? `<a
                    href="${escapeHtml(selectedStation.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                  >
                    Otvori EPA stanicu
                    ${icons.externalLink('w-3.5 h-3.5')}
                  </a>`
                : ''
            }
          </div>
          ${componentsHtml}
        </div>
      </section>

      <section class="bg-white border border-slate-200 rounded-xl p-6">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">Svih 9 EPA mjernih stanica u Crnoj Gori</h2>
            <p class="text-xs text-slate-500 mt-0.5">
              Kliknite na bilo koju stanicu da provjerite preporuke kretanja za Vaš profil na toj lokaciji
            </p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${stationsGridHtml}
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-profile-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.onChangeProfileType(btn.getAttribute('data-profile-type'));
    });
  });

  const selectEl = container.querySelector('#station-select');
  if (selectEl) {
    selectEl.addEventListener('change', (e) => {
      handlers.onSelectStation(e.target.value);
    });
  }

  container.querySelector('#btn-locate-me')?.addEventListener('click', handlers.onLocateMe);
  container.querySelector('#btn-refresh-epa')?.addEventListener('click', handlers.onRefreshEpa);
  container.querySelector('#btn-start-route')?.addEventListener('click', handlers.onStartRouteClick);

  container.querySelectorAll('[data-station-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.onSelectStation(btn.getAttribute('data-station-card'));
    });
  });
}
