import { apiFetch, escapeHtml } from './apiClient.js';
import { PROFILE_META } from './airQualityEngine.js';
import { icons } from './icons.js';

export class FriendsViewController {
  constructor() {
    this.searchQuery = '';
    this.copiedCode = false;
    this.busyId = null;
    this.feedback = null;
  }

  render(container, state, handlers) {
    const { isSignedIn, userProfile, allPublicProfiles, friendships } = state;

    if (!isSignedIn || !userProfile) {
      container.innerHTML = `
        <section class="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h1 class="text-2xl font-bold text-slate-900">Prijatelji i dijeljenje lokacije</h1>
          <p class="text-sm text-slate-600 max-w-md mx-auto">
            Prijavite se da dodate prijatelje, pratite njihove pređene kilometre i vidite njihovu lokaciju i rutu na mapi kada to odobre.
          </p>
          <button
            id="btn-friends-auth"
            type="button"
            class="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Prijavi se ili napravi nalog
          </button>
        </section>
      `;
      container.querySelector('#btn-friends-auth')?.addEventListener('click', handlers.onRequireAuth);
      return;
    }

    const currentUid = userProfile.uid;
    const profileByUid = {};
    for (const p of allPublicProfiles) {
      profileByUid[p.uid] = p;
    }

    const friendshipByOtherUid = {};
    for (const f of friendships) {
      const other = f.users.find((u) => u !== currentUid);
      if (other) friendshipByOtherUid[other] = f;
    }

    const acceptedFriends = friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const otherUid = f.users.find((u) => u !== currentUid) ?? '';
        return { friendship: f, profile: profileByUid[otherUid] };
      })
      .filter((item) => Boolean(item.profile));

    const incomingRequests = friendships
      .filter((f) => f.status === 'pending' && f.recipientId === currentUid)
      .map((f) => ({ friendship: f, profile: profileByUid[f.requesterId] }));

    const incomingHtml =
      incomingRequests.length > 0
        ? `
          <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 class="text-base font-semibold text-slate-900">
              Zahtjevi za prijateljstvo (${incomingRequests.length})
            </h2>
            <div class="divide-y divide-slate-100">
              ${incomingRequests
                .map(
                  ({ friendship, profile }) => `
                  <div class="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p class="text-sm font-semibold text-slate-900">${escapeHtml(profile?.displayName ?? 'Korisnik')}</p>
                      <p class="text-xs text-slate-500">
                        ${profile ? escapeHtml(PROFILE_META[profile.profileType].shortLabel) : ''} · Kod ${escapeHtml(profile?.friendCode ?? '')}
                      </p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        data-accept-fid="${escapeHtml(friendship.id)}"
                        ${this.busyId === friendship.id ? 'disabled' : ''}
                        class="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1"
                      >
                        ${icons.userCheck('w-3.5 h-3.5')}
                        Prihvati
                      </button>
                      <button
                        type="button"
                        data-remove-fid="${escapeHtml(friendship.id)}"
                        ${this.busyId === friendship.id ? 'disabled' : ''}
                        class="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1"
                      >
                        ${icons.x('w-3.5 h-3.5')}
                        Odbij
                      </button>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const acceptedHtml =
      acceptedFriends.length === 0
        ? `<p class="py-8 text-sm text-slate-500 text-center">Još nemate dodatih prijatelja. Pronađite korisnike desno putem imena ili koda.</p>`
        : `<div class="divide-y divide-slate-100">
            ${acceptedFriends
              .map(({ friendship, profile }) => {
                const statusText = profile.shareLocation
                  ? profile.isMoving
                    ? `Aktivan uživo (${profile.currentLat.toFixed(3)}, ${profile.currentLng.toFixed(3)})`
                    : 'Lokacija vidljiva na mapi'
                  : 'Lokacija skrivena';
                const routeSuffix =
                  profile.shareRoute && profile.activeRouteName
                    ? ` · Ruta: ${profile.activeRouteName}`
                    : '';
                return `
                  <div class="py-3.5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p class="text-sm font-semibold text-slate-900">${escapeHtml(profile.displayName)}</p>
                      <p class="text-xs text-slate-500 mt-0.5">
                        ${escapeHtml(PROFILE_META[profile.profileType].shortLabel)} ·
                        <span class="font-mono-tabular">${profile.totalKm.toFixed(1)} km</span> ·
                        <span class="font-mono-tabular">Poštovanje ${Math.round(profile.complianceScore)}%</span>
                      </p>
                      <p class="text-xs text-slate-600 mt-1">${escapeHtml(statusText + routeSuffix)}</p>
                    </div>
                    <button
                      type="button"
                      data-remove-fid="${escapeHtml(friendship.id)}"
                      ${this.busyId === friendship.id ? 'disabled' : ''}
                      class="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg"
                    >
                      Ukloni
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>`;

    container.innerHTML = `
      <div class="space-y-6">
        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div class="lg:col-span-6 space-y-2">
              <h1 class="text-2xl font-bold text-slate-900">Prijatelji i vidljivost na mapi</h1>
              <p class="text-sm text-slate-600">
                Prijatelji mogu pratiti Vaše aktivnosti, trenutnu lokaciju i aktivnu rutu isključivo ako uključite ove opcije.
              </p>
              <div class="pt-2 flex flex-wrap items-center gap-3">
                <div class="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <span class="text-slate-500">Vaš kod za prijatelje: </span>
                  <span class="font-mono-tabular font-bold text-slate-900">${escapeHtml(userProfile.friendCode)}</span>
                </div>
                <button
                  id="btn-copy-code"
                  type="button"
                  class="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
                >
                  ${this.copiedCode ? icons.check('w-3.5 h-3.5 text-emerald-700') : icons.copy('w-3.5 h-3.5')}
                  ${this.copiedCode ? 'Kopirano' : 'Kopiraj kod'}
                </button>
              </div>
            </div>

            <div class="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label class="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70">
                <div>
                  <p class="text-sm font-semibold text-slate-900">Dijeli trenutnu lokaciju</p>
                  <p class="text-xs text-slate-500 mt-1">Prikazuje Vaš marker prijateljima dok ste aktivni na mapi</p>
                </div>
                <input
                  id="chk-share-location"
                  type="checkbox"
                  ${userProfile.shareLocation ? 'checked' : ''}
                  class="mt-1 h-4 w-4 accent-emerald-700"
                />
              </label>

              <label class="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70">
                <div>
                  <p class="text-sm font-semibold text-slate-900">Dijeli izabranu rutu</p>
                  <p class="text-xs text-slate-500 mt-1">Prikazuje Vašu aktivnu rutu prijateljima u realnom vremenu</p>
                </div>
                <input
                  id="chk-share-route"
                  type="checkbox"
                  ${userProfile.shareRoute ? 'checked' : ''}
                  class="mt-1 h-4 w-4 accent-emerald-700"
                />
              </label>
            </div>
          </div>
        </section>

        ${incomingHtml}

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section class="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 class="text-base font-semibold text-slate-900">Moji prijatelji (${acceptedFriends.length})</h2>
              <button
                id="btn-view-friends-map"
                type="button"
                class="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
              >
                ${icons.mapPin('w-3.5 h-3.5')}
                Prikaži na mapi
              </button>
            </div>
            ${acceptedHtml}
          </section>

          <section class="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 class="text-base font-semibold text-slate-900">Pronađi korisnike</h2>
              <p class="text-xs text-slate-500 mt-0.5">Pretražite po imenu ili AirWatch kodu</p>
            </div>

            <div class="relative">
              ${icons.search('w-4 h-4 text-slate-400 absolute left-3 top-3')}
              <input
                id="friends-search-input"
                type="text"
                value="${escapeHtml(this.searchQuery)}"
                placeholder="Ime ili kod (npr. AW-4821)..."
                class="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>

            <div id="friends-feedback-box"></div>
            <div id="friends-discover-list" class="divide-y divide-slate-100 max-h-[340px] overflow-y-auto"></div>
          </section>
        </div>
      </div>
    `;

    this.renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers);

    container.querySelector('#btn-copy-code')?.addEventListener('click', () => {
      if (!userProfile.friendCode) return;
      navigator.clipboard?.writeText(userProfile.friendCode);
      this.copiedCode = true;
      this.render(container, state, handlers);
      window.setTimeout(() => {
        this.copiedCode = false;
        this.render(container, state, handlers);
      }, 2000);
    });

    container.querySelector('#chk-share-location')?.addEventListener('change', (e) => {
      handlers.onToggleShareLocation(e.target.checked);
    });
    container.querySelector('#chk-share-route')?.addEventListener('change', (e) => {
      handlers.onToggleShareRoute(e.target.checked);
    });
    container.querySelector('#btn-view-friends-map')?.addEventListener('click', handlers.onViewFriendsOnMap);

    container.querySelector('#friends-search-input')?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers);
    });

    container.querySelectorAll('[data-accept-fid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const fid = btn.getAttribute('data-accept-fid');
        this.busyId = fid;
        try {
          await apiFetch(`/api/friends/${encodeURIComponent(fid)}/accept`, { method: 'POST' });
          await handlers.onRefreshFriends();
        } catch (err) {
          this.feedback = err instanceof Error ? err.message : 'Greška pri prihvatanju zahtjeva.';
          this.renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers);
        } finally {
          this.busyId = null;
        }
      });
    });

    container.querySelectorAll('[data-remove-fid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const fid = btn.getAttribute('data-remove-fid');
        this.busyId = fid;
        try {
          await apiFetch(`/api/friends/${encodeURIComponent(fid)}`, { method: 'DELETE' });
          await handlers.onRefreshFriends();
        } catch (err) {
          this.feedback = err instanceof Error ? err.message : 'Greška pri uklanjanju prijatelja.';
          this.renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers);
        } finally {
          this.busyId = null;
        }
      });
    });
  }

  renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers) {
    const feedbackBox = container.querySelector('#friends-feedback-box');
    if (feedbackBox) {
      feedbackBox.innerHTML = this.feedback
        ? `<p class="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">${escapeHtml(this.feedback)}</p>`
        : '';
    }

    const q = this.searchQuery.trim().toLowerCase();
    const discoverResults = allPublicProfiles
      .filter((p) => p.uid !== currentUid)
      .filter((p) => {
        if (!q) return true;
        return p.displayName.toLowerCase().includes(q) || p.friendCode.toLowerCase().includes(q);
      })
      .slice(0, 12);

    const listEl = container.querySelector('#friends-discover-list');
    if (!listEl) return;

    if (discoverResults.length === 0) {
      listEl.innerHTML = `<p class="py-6 text-xs text-slate-500 text-center">Nema pronađenih korisnika.</p>`;
      return;
    }

    listEl.innerHTML = discoverResults
      .map((person) => {
        const existing = friendshipByOtherUid[person.uid];
        return `
          <div class="py-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-medium text-slate-900 truncate">${escapeHtml(person.displayName)}</p>
              <p class="text-xs text-slate-500 font-mono-tabular">
                ${escapeHtml(person.friendCode)} · ${escapeHtml(PROFILE_META[person.profileType].shortLabel)}
              </p>
            </div>
            ${
              existing
                ? `<span class="text-xs font-medium text-slate-500 whitespace-nowrap">
                    ${existing.status === 'accepted' ? 'Prijatelji' : 'Na čekanju'}
                  </span>`
                : `<button
                    type="button"
                    data-add-uid="${escapeHtml(person.uid)}"
                    ${this.busyId === person.uid ? 'disabled' : ''}
                    class="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    ${icons.userPlus('w-3.5 h-3.5')}
                    Dodaj
                  </button>`
            }
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-add-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetUid = btn.getAttribute('data-add-uid');
        if (!currentUid || !targetUid) return;
        this.busyId = targetUid;
        this.feedback = null;
        try {
          await apiFetch('/api/friends/request', {
            method: 'POST',
            body: JSON.stringify({ targetUid }),
          });
          this.feedback = 'Zahtjev za prijateljstvo je poslat.';
          await handlers.onRefreshFriends();
        } catch (err) {
          this.feedback = err instanceof Error ? err.message : 'Greška pri slanju zahtjeva.';
          this.renderFeedbackAndDiscover(container, currentUid, allPublicProfiles, friendshipByOtherUid, handlers);
        } finally {
          this.busyId = null;
        }
      });
    });
  }
}
