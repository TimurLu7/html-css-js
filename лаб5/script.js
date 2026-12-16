class Collection {
    constructor(objs) {
        this._objs = objs || []; 
    }

    getObjs(skip = 0, top = 10, filterConfig = {}) {
        let result = this._objs.filter(obj => {
            return Object.keys(filterConfig).every(key => obj[key] === filterConfig[key]);
        });
        result.sort((a, b) => a.id.localeCompare(b.id)); 
        return result.slice(skip, skip + top);
    }

    getObj(id) {
        return this._objs.find(obj => obj.id === id);
    }

    validateObj(obj) {
        return obj.id && typeof obj.id === 'string' &&
            obj.description && obj.description.length < 200 &&
            obj.createdAt instanceof Date &&
            obj.author && typeof obj.author === 'string' &&
            (!obj.photoLink || typeof obj.photoLink === 'string');
    }

    addObj(obj) {
        if (this.validateObj(obj) && !this.getObj(obj.id)) {
            this._objs.push(obj);
            return true;
        }
        return false;
    }

    editObj(id, obj) {
        const existing = this.getObj(id);
        if (!existing) return false;

        if (obj.id !== undefined && obj.id !== existing.id) return false;
        if (obj.author !== undefined && obj.author !== existing.author) return false;
        if (obj.createdAt !== undefined) return false;

        const updated = { ...existing, ...obj };
        if (this.validateObj(updated)) {
            Object.assign(existing, obj);
            return true;
        }
        return false;
    }

    removeObj(id) {
        const index = this._objs.findIndex(obj => obj.id === id);
        if (index !== -1) {
            this._objs.splice(index, 1);
            return true;
        }
        return false;
    }

    addAll(objs) {
        objs.forEach(obj => this.addObj(obj));
        return this._objs;
    }

    clear() {
        this._objs = [];
    }
}

const initialData = Array.from({ length: 20 }, (_, i) => ({
    id: String(i + 1),
    description: `Карта на ${i + 1} поездок`,
    createdAt: new Date(2026, 10, i + 1),
    author: 'Оператор',
    transport: ['Автобус', 'Трамвай', 'Метро'][i % 3],
    capacity: i + 1,
    price: (i + 1) * 10
}));

const model = new Collection(initialData);


var currentUser = 'Admin'; 

class View {
    render(objs) {
        const container = document.getElementById('sales-list');
        if (!container) return;

        container.innerHTML = ''; 
        objs.forEach(obj => {
            const div = document.createElement('div');
            div.className = 'data-row';
            div.style.border = '1px solid #ccc';
            div.style.padding = '5px';
            div.style.marginBottom = '5px';

            const buttons = currentUser ? `
                <button onclick="window.editObj('${obj.id}')">Ред.</button>
                <button onclick="window.removeObj('${obj.id}')">Удал.</button>
            ` : '';

            div.innerHTML = `
                <strong>${obj.description}</strong> (${obj.transport}, ${obj.capacity} поездок) - ${obj.price} ₽
                <br><small>Автор: ${obj.author}</small>
                <div style="margin-top: 5px;">${buttons}</div>
            `;
            container.appendChild(div);
        });
    }
}

const view = new View();

window.renderList = () => view.render(model.getObjs(0, 100));
window.addObj = (obj) => { if (model.addObj(obj)) { renderList(); return true; } return false; };
window.removeObj = (id) => { if (model.removeObj(id)) { renderList(); return true; } return false; };
window.editObj = (id) => {
    if (model.editObj(id, { price: 999, description: 'ИЗМЕНЕНО ИЗ КОНСОЛИ' })) {
        renderList();
        return true;
    }
    return false;
};

document.addEventListener("DOMContentLoaded", () => {
    renderList();
});