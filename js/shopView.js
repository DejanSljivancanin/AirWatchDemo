import { apiFetch, escapeHtml } from './apiClient.js';
import { icons } from './icons.js';

export class ShopViewController {
  constructor() {
    this.category = 'all';
    this.selectedItem = null;
    this.quantity = 1;
    this.shippingAddress = '';
    this.purchasing = false;
    this.errorMsg = null;
    this.confirmedOrder = null;
    this.orders = [];
    this.loadedOrdersForUid = null;
  }

  async ensureOrdersLoaded(isSignedIn, userProfile, container, items, handlers) {
    if (!isSignedIn || !userProfile) {
      this.orders = [];
      this.loadedOrdersForUid = null;
      return;
    }
    if (this.loadedOrdersForUid === userProfile.uid) return;
    this.loadedOrdersForUid = userProfile.uid;
    try {
      const res = await apiFetch('/api/orders');
      this.orders = res.orders ?? [];
      this.renderOrdersOnly(container);
    } catch {
      this.orders = [];
    }
  }

  renderOrdersOnly(container) {
    const el = container.querySelector('#shop-orders-body');
    if (!el) return;
    if (this.orders.length === 0) {
      el.innerHTML = `<p class="py-6 text-sm text-slate-500">Još niste poručili nijedan proizvod. Sakupite kilometre na otvorenom i zamijenite ih za opremu ili suplemente.</p>`;
      return;
    }
    el.innerHTML = `<div class="divide-y divide-slate-100">
      ${this.orders
        .map(
          (ord) => `
          <div class="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <p class="font-semibold text-slate-900">${escapeHtml(ord.itemName)} × ${escapeHtml(ord.quantity)}</p>
              <p class="text-xs text-slate-500">${escapeHtml(ord.shippingAddress)}</p>
            </div>
            <div class="text-right">
              <p class="font-mono-tabular font-semibold text-slate-900">−${escapeHtml(ord.pointsCost)} bodova</p>
              <p class="text-xs text-emerald-700 font-medium">Potvrđeno</p>
            </div>
          </div>
        `
        )
        .join('')}
    </div>`;
  }

  render(container, state, handlers) {
    const { items, userProfile, isSignedIn } = state;

    const filteredItems =
      this.category === 'all' ? items : items.filter((item) => item.category === this.category);

    const catButtons = [
      ['all', 'Sve'],
      ['supplements', 'Suplementi'],
      ['equipment', 'Fitnes oprema'],
    ]
      .map(
        ([key, label]) => `
        <button
          type="button"
          data-shop-cat="${key}"
          class="px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            this.category === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }"
        >
          ${label}
        </button>
      `
      )
      .join('');

    const confirmedHtml = this.confirmedOrder
      ? `
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start justify-between gap-4">
          <div class="flex items-start gap-3">
            ${icons.checkCircle2('w-5 h-5 text-emerald-700 shrink-0 mt-0.5')}
            <div>
              <h3 class="text-sm font-semibold text-emerald-950">
                Narudžbina potvrđena — ${escapeHtml(this.confirmedOrder.itemName)} (×${escapeHtml(this.confirmedOrder.quantity)})
              </h3>
              <p class="text-xs text-emerald-900 mt-1">
                Iskorišćeno <span class="font-mono-tabular font-semibold">${escapeHtml(this.confirmedOrder.pointsCost)}</span> bodova ·
                Dostava na adresu: ${escapeHtml(this.confirmedOrder.shippingAddress)}
              </p>
            </div>
          </div>
          <button id="btn-close-confirmed" type="button" class="text-xs font-medium text-emerald-800 hover:underline">
            Zatvori
          </button>
        </div>
      `
      : '';

    const itemsHtml = filteredItems
      .map((item) => {
        const canAfford = (userProfile?.points ?? 0) >= item.pointsPrice;
        return `
          <article class="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
            <div>
              <div class="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden">
                <img
                  src="${escapeHtml(item.image)}"
                  alt="${escapeHtml(item.name)}"
                  referrerpolicy="no-referrer"
                  class="w-full h-full object-cover"
                  onerror="this.style.display='none'"
                />
              </div>
              <div class="p-5">
                <p class="text-xs text-slate-500">${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.spec)}</p>
                <h2 class="mt-1 text-base font-semibold text-slate-900">${escapeHtml(item.name)}</h2>
                <p class="mt-2 text-xs text-slate-600 leading-relaxed">${escapeHtml(item.description)}</p>
              </div>
            </div>

            <div class="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <span class="text-base font-bold text-slate-900 font-mono-tabular">${escapeHtml(item.pointsPrice)} bodova</span>
              <button
                type="button"
                data-buy-item="${escapeHtml(item.id)}"
                class="px-4 py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  canAfford || !isSignedIn
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }"
              >
                ${icons.shoppingBag('w-3.5 h-3.5')}
                Kupi poenima
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    const modalHtml = this.selectedItem
      ? `
        <div class="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div class="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <div>
              <p class="text-xs text-slate-500">${escapeHtml(this.selectedItem.categoryLabel)}</p>
              <h3 class="text-lg font-bold text-slate-900 mt-0.5">${escapeHtml(this.selectedItem.name)}</h3>
            </div>

            <form id="shop-checkout-form" class="space-y-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Količina</label>
                <div class="flex items-center gap-3">
                  <button id="btn-qty-minus" type="button" class="w-9 h-9 border border-slate-300 rounded-lg text-sm font-semibold">−</button>
                  <span id="checkout-qty" class="font-mono-tabular text-sm font-semibold w-8 text-center">${this.quantity}</span>
                  <button id="btn-qty-plus" type="button" class="w-9 h-9 border border-slate-300 rounded-lg text-sm font-semibold">+</button>
                  <span id="checkout-total" class="ml-auto text-sm font-bold text-slate-900 font-mono-tabular">
                    Ukupno: ${this.selectedItem.pointsPrice * this.quantity} bodova
                  </span>
                </div>
              </div>

              <div>
                <label for="shipping-address" class="block text-xs font-medium text-slate-700 mb-1">Adresa dostave (Crna Gora)</label>
                <input
                  id="shipping-address"
                  type="text"
                  required
                  maxlength="200"
                  value="${escapeHtml(this.shippingAddress)}"
                  placeholder="Npr. Bulevar Svetog Petra Cetinjskog 45, Podgorica"
                  class="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>

              <div id="checkout-error-box">
                ${
                  this.errorMsg
                    ? `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`
                    : ''
                }
              </div>

              <div class="flex items-center justify-end gap-2 pt-2">
                <button id="btn-checkout-cancel" type="button" class="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                  Otkaži
                </button>
                <button
                  id="btn-checkout-submit"
                  type="submit"
                  ${this.purchasing ? 'disabled' : ''}
                  class="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60"
                >
                  ${this.purchasing ? 'Obrađujem...' : 'Potvrdi narudžbinu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      `
      : '';

    const ordersHtml = isSignedIn
      ? `
        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex items-center gap-2 pb-4 border-b border-slate-100">
            ${icons.packageIcon('w-4 h-4 text-slate-700')}
            <h2 class="text-base font-semibold text-slate-900">Moje narudžbine</h2>
          </div>
          <div id="shop-orders-body"></div>
        </section>
      `
      : '';

    container.innerHTML = `
      <div class="space-y-8">
        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 class="text-2xl font-bold text-slate-900">AirWatch Fitnes &amp; Suplement Šop</h1>
              <p class="text-sm text-slate-600 mt-1">
                Zamijenite poene zarađene kretanjem na otvorenom za suplemente i zaštitnu sportsku opremu.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-4">
              <div class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg">
                <span class="text-xs text-slate-500">Vaše stanje: </span>
                <span class="text-sm font-bold text-emerald-700 font-mono-tabular">
                  ${userProfile ? `${userProfile.points.toFixed(1)} bodova` : '0.0 bodova'}
                </span>
              </div>

              <div class="inline-flex p-1 bg-slate-100 rounded-lg">
                ${catButtons}
              </div>
            </div>
          </div>
        </section>

        ${confirmedHtml}

        <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${itemsHtml}
        </section>

        ${modalHtml}
        ${ordersHtml}
      </div>
    `;

    this.renderOrdersOnly(container);
    void this.ensureOrdersLoaded(isSignedIn, userProfile, container, items, handlers);

    container.querySelectorAll('[data-shop-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.category = btn.getAttribute('data-shop-cat');
        this.render(container, state, handlers);
      });
    });

    container.querySelector('#btn-close-confirmed')?.addEventListener('click', () => {
      this.confirmedOrder = null;
      this.render(container, state, handlers);
    });

    container.querySelectorAll('[data-buy-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isSignedIn) {
          handlers.onRequireAuth();
          return;
        }
        const itemId = btn.getAttribute('data-buy-item');
        const found = items.find((i) => i.id === itemId);
        if (!found) return;
        this.errorMsg = null;
        this.quantity = 1;
        this.selectedItem = found;
        this.render(container, state, handlers);
      });
    });

    if (this.selectedItem) {
      const qtySpan = container.querySelector('#checkout-qty');
      const totalSpan = container.querySelector('#checkout-total');
      const errBox = container.querySelector('#checkout-error-box');
      const addrInput = container.querySelector('#shipping-address');

      addrInput?.addEventListener('input', (e) => {
        this.shippingAddress = e.target.value;
      });

      container.querySelector('#btn-qty-minus')?.addEventListener('click', () => {
        this.quantity = Math.max(1, this.quantity - 1);
        if (qtySpan) qtySpan.textContent = String(this.quantity);
        if (totalSpan) totalSpan.textContent = `Ukupno: ${this.selectedItem.pointsPrice * this.quantity} bodova`;
      });

      container.querySelector('#btn-qty-plus')?.addEventListener('click', () => {
        this.quantity = Math.min(10, this.quantity + 1);
        if (qtySpan) qtySpan.textContent = String(this.quantity);
        if (totalSpan) totalSpan.textContent = `Ukupno: ${this.selectedItem.pointsPrice * this.quantity} bodova`;
      });

      container.querySelector('#btn-checkout-cancel')?.addEventListener('click', () => {
        this.selectedItem = null;
        this.render(container, state, handlers);
      });

      container.querySelector('#shop-checkout-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!this.selectedItem) return;
        if (!isSignedIn || !userProfile) {
          handlers.onRequireAuth();
          return;
        }

        const cleanAddress = this.shippingAddress.trim().slice(0, 200);
        if (cleanAddress.length < 3) {
          this.errorMsg = 'Unesite adresu dostave (minimum 3 karaktera).';
          if (errBox) {
            errBox.innerHTML = `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`;
          }
          return;
        }

        const totalCost = this.selectedItem.pointsPrice * this.quantity;
        if (userProfile.points < totalCost) {
          this.errorMsg = `Nedovoljno poena. Potrebno ${totalCost} bodova, a trenutno imate ${userProfile.points.toFixed(1)}.`;
          if (errBox) {
            errBox.innerHTML = `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`;
          }
          return;
        }

        this.purchasing = true;
        this.errorMsg = null;
        const submitBtn = container.querySelector('#btn-checkout-submit');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Obrađujem...';
        }

        try {
          const res = await apiFetch('/api/orders', {
            method: 'POST',
            body: JSON.stringify({
              itemId: this.selectedItem.id,
              quantity: this.quantity,
              shippingAddress: cleanAddress,
            }),
          });
          this.confirmedOrder = res.order;
          this.orders = [res.order, ...this.orders];
          this.selectedItem = null;
          this.quantity = 1;
          this.shippingAddress = '';
          handlers.onProfileUpdated(res.profile);
        } catch (err) {
          this.errorMsg = err instanceof Error ? err.message : String(err);
          if (errBox) {
            errBox.innerHTML = `<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">${escapeHtml(this.errorMsg)}</p>`;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Potvrdi narudžbinu';
          }
        } finally {
          this.purchasing = false;
        }
      });
    }
  }
}
