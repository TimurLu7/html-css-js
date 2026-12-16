(function () {
    'use strict';

    const STORAGE_KEY = 'kiosk_objs_v1';
    const USER_KEY = 'kiosk_user_v1';
    const initialData = Array.from({ length: 20 }, (_, i) => ({
        id: String(i + 1),
        description: `Карта на ${i + 1} поездок`,
        createdAt: new Date(2026, 10, i + 1),
        author: 'Оператор',
        transport: ['Автобус', 'Трамвай', 'Троллейбус', 'Метро'][i % 4],
        capacity: i + 1,
        price: (i + 1) * 10
    }));

    class Collection {
        constructor(objs = []) {
            this._objs = objs;
        }

        save() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this._objs));
        }

        restore() {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                this._objs = initialData.map(o => ({ ...o, createdAt: new Date(o.createdAt) }));
                this.save();
                return;
            }
            try {
                const parsed = JSON.parse(raw);
                this._objs = Array.isArray(parsed)
                    ? parsed.map(o => ({ ...o, createdAt: new Date(o.createdAt) }))
                    : [];
            } catch {
                this._objs = [];
            }
        }

        getObjs(skip = 0, top = 10, filter = {}) {
            const q = (filter.search || '').trim().toLowerCase();
            const list = this._objs.filter(o =>
                (!filter.transport || o.transport === filter.transport) &&
                (!q || o.description.toLowerCase().includes(q))
            );
            if (filter.sortBy === 'priceAsc') list.sort((a, b) => a.price - b.price);
            else if (filter.sortBy === 'priceDesc') list.sort((a, b) => b.price - a.price);
            else if (filter.sortBy === 'id') list.sort((a, b) => Number(a.id) - Number(b.id));
            else list.sort((a, b) => b.createdAt - a.createdAt);
            return { items: list.slice(skip, skip + top), total: list.length };
        }

        getObj(id) {
            return this._objs.find(o => o.id === id);
        }

        validateObj(o) {
            return Boolean(
                o && typeof o.id === 'string' && o.id &&
                typeof o.description === 'string' && o.description.trim() && o.description.length < 200 &&
                o.createdAt instanceof Date && !isNaN(o.createdAt) &&
                typeof o.author === 'string' && o.author.trim() &&
                typeof o.capacity === 'number' && o.capacity > 0 &&
                typeof o.price === 'number' && o.price >= 0
            );
        }

        addObj(o) {
            if (!this.validateObj(o) || this.getObj(o.id)) return false;
            this._objs.push(o);
            this.save();
            return true;
        }

        editObj(id, patch) {
            const item = this.getObj(id);
            if (!item || patch.id !== undefined || patch.author !== undefined || patch.createdAt !== undefined) {
                return false;
            }
            const updated = { ...item, ...patch };
            if (!this.validateObj(updated)) return false;
            Object.assign(item, patch);
            this.save();
            return true;
        }

        removeObj(id) {
            const idx = this._objs.findIndex(o => o.id === id);
            if (idx === -1) return false;
            this._objs.splice(idx, 1);
            this.save();
            return true;
        }

        addAll(objs) {
            objs.forEach(o => this.addObj(o));
            return this._objs;
        }

        clear() {
            this._objs = [];
            this.save();
        }

        getTotalSum() {
            return this._objs.reduce((sum, o) => sum + Number(o.price || 0), 0);
        }
    }

    // ==========================================
    // ПРЕДСТАВЛЕНИЕ (View)
    // ==========================================
    const esc = s => String(s).replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

    class View {
        render(objs, user) {
            const box = document.getElementById('sales-list');
            box.innerHTML = objs.length ? objs.map(o => `
                <div class="data-row">
                    <strong>${esc(o.description)}</strong> (${esc(o.transport)}, ${o.capacity} поездок) — ${o.price} ₽
                    <br><small>ID: ${esc(o.id)} · Автор: ${esc(o.author)} · ${o.createdAt.toLocaleDateString('ru-RU')}</small>
                    ${user ? `<div class="data-row-actions">
                        <button type="button" data-action="edit" data-id="${esc(o.id)}">Редактировать</button>
                        <button type="button" data-action="remove" data-id="${esc(o.id)}">Удалить</button>
                    </div>` : ''}
                </div>`).join('') : '<p>Записи не найдены.</p>';
        }
    }

    const model = new Collection();
    const view = new View();
    const $ = id => document.getElementById(id);

    let currentUser = localStorage.getItem(USER_KEY) || null;
    let visibleCount = 10;
    let filter = {};
    let balance = 0;

    const showScreen = id => { $(id).checked = true; };

    function renderAll() {
        const { items, total } = model.getObjs(0, visibleCount, filter);
        view.render(items, currentUser);

        $('user-status').textContent = currentUser || 'Гость';
        $('logout-btn').hidden = !currentUser;
        $('add-action-bar').hidden = !currentUser;
        $('admin-add-wrap').hidden = !currentUser;

        $('pagination-info').textContent = `Показано ${items.length} из ${total}`;
        $('load-more-btn').hidden = items.length >= total;
        $('total-sum').textContent = model.getTotalSum();
        $('admin-summary').textContent = `Записей: ${model._objs.length} · Сумма: ${model.getTotalSum()} ₽`;
    }

    function updateKiosk(msg) {
        const opt = $('capacity-select').selectedOptions[0];
        $('kiosk-balance').textContent = balance;
        $('kiosk-price').textContent = opt.dataset.price;
        if (msg) $('kiosk-msg').textContent = msg;
    }

    document.addEventListener('DOMContentLoaded', () => {
        model.restore(); 
        updateKiosk('«Введите деньги»');
        renderAll();

        $('auth-form').addEventListener('submit', e => {
            e.preventDefault();
            const f = e.target;
            if (f.login.value.trim() === 'Admin' && f.password.value === '1234') {
                currentUser = 'Admin';
                localStorage.setItem(USER_KEY, currentUser);
                $('auth-msg').textContent = '';
                f.reset();
                renderAll();
                showScreen('s-search');
            } else {
                $('auth-msg').textContent = 'Неверный логин или пароль (Admin / 1234).';
            }
        });

        $('logout-btn').addEventListener('click', () => {
            currentUser = null;
            localStorage.removeItem(USER_KEY);
            renderAll();
        });

        $('filter-form').addEventListener('submit', e => {
            e.preventDefault();
            const f = e.target;
            filter = { search: f.search.value, transport: f.transport.value, sortBy: f.sortBy.value };
            visibleCount = 10;
            renderAll();
        });

        $('reset-filter-btn').addEventListener('click', () => {
            $('filter-form').reset();
            filter = {};
            visibleCount = 10;
            renderAll();
        });

        $('load-more-btn').addEventListener('click', () => {
            visibleCount += 10;
            renderAll();
        });

        $('add-form').addEventListener('submit', e => {
            e.preventDefault();
            if (!currentUser) return showScreen('s-auth');
            const f = e.target;
            model.addObj({
                id: String(Date.now()),
                description: f.description.value.trim(),
                transport: f.transport.value,
                capacity: Number(f.capacity.value),
                price: Number(f.price.value),
                createdAt: new Date(),
                author: currentUser
            });
            f.reset();
            renderAll();
            showScreen('s-search');
        });

        $('edit-form').addEventListener('submit', e => {
            e.preventDefault();
            if (!currentUser) return showScreen('s-auth');
            const f = e.target;
            model.editObj(f.id.value, {
                description: f.description.value.trim(),
                transport: f.transport.value,
                capacity: Number(f.capacity.value),
                price: Number(f.price.value)
            });
            renderAll();
            showScreen('s-search');
        });

        $('sales-list').addEventListener('click', e => {
            const btn = e.target.closest('button[data-action]');
            if (!btn || !currentUser) return;
            const { action, id } = btn.dataset;
            if (action === 'remove') {
                model.removeObj(id);
                renderAll();
            } else if (action === 'edit') {
                const obj = model.getObj(id);
                const f = $('edit-form');
                if (!obj) return;
                f.id.value = obj.id;
                f.description.value = obj.description;
                f.transport.value = obj.transport;
                f.capacity.value = obj.capacity;
                f.price.value = obj.price;
                showScreen('s-edit');
            }
        });

        $('money-controls').addEventListener('click', e => {
            const btn = e.target.closest('button');
            if (!btn) return;
            if (btn.dataset.addMoney) {
                balance += Number(btn.dataset.addMoney);
                updateKiosk('«Деньги внесены»');
            } else if (btn.dataset.action === 'refund') {
                const back = balance;
                balance = 0;
                updateKiosk(`«Возврат: ${back} ₽. Введите деньги»`);
            }
        });

        $('capacity-select').addEventListener('change', () => updateKiosk());
        $('cap-up').addEventListener('click', () => {
            const s = $('capacity-select');
            if (s.selectedIndex > 0) { s.selectedIndex--; updateKiosk(); }
        });
        $('cap-down').addEventListener('click', () => {
            const s = $('capacity-select');
            if (s.selectedIndex < s.options.length - 1) { s.selectedIndex++; updateKiosk(); }
        });

        $('pay-btn').addEventListener('click', () => {
            const opt = $('capacity-select').selectedOptions[0];
            const price = Number(opt.dataset.price);
            const transport = document.querySelector('input[name="tr"]:checked').value;
            if (balance < price) {
                $('err-text').textContent = `Введённой суммы недостаточно. Не хватает ${price - balance} ₽.`;
                return showScreen('s-err');
            }
            model.addObj({
                id: String(Date.now()),
                description: `Карта: ${opt.textContent.split(' (')[0]}`,
                createdAt: new Date(),
                author: currentUser || 'Киоск',
                transport,
                capacity: Number(opt.value),
                price
            });
            const change = balance - price;
            balance = 0;
            updateKiosk(`«Карта выдана! Сдача: ${change} ₽»`);
            renderAll();
        });

        $('err-refund-btn').addEventListener('click', () => {
            balance = 0;
            updateKiosk('«Возврат денег выполнен»');
            showScreen('s-home');
        });

        $('reset-storage-btn').addEventListener('click', () => {
            localStorage.removeItem(STORAGE_KEY);
            model.restore();
            visibleCount = 10;
            renderAll();
            showScreen('s-search');
        });
    });
})();