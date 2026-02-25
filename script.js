let data = JSON.parse(localStorage.getItem('raizaData')) || {
    todayIn: 0, todayOut: 0,
    cotizaciones: [], citasPendientes: [], historialServicios: [], gastos: []
};

function persistir() {
    localStorage.setItem('raizaData', JSON.stringify(data));
    renderDashboard();
}

window.onload = () => {
    const hoy = new Date();
    document.getElementById('display-date').innerText = hoy.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    if(document.getElementById('exp-date-input')) document.getElementById('exp-date-input').valueAsDate = hoy;
    if(document.getElementById('schedule-date')) document.getElementById('schedule-date').valueAsDate = hoy;
    renderDashboard();
};

function switchPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(id);
    if(target) {
        target.classList.add('active');
        window.scrollTo(0,0);
    }
    if(id === 'view-citas-list') renderCitas();
}

function closeViews() { switchPage('view-dashboard'); }

function saveQuote() {
    const name = document.getElementById('client-name').value;
    const baseVal = parseFloat(document.getElementById('base').value);
    if(!name || baseVal === 0) return alert("Completa el nombre y técnica ✨");

    const deco = (parseInt(document.getElementById('v-espejo').value)*0.2) + 
                 (parseInt(document.getElementById('v-aurora').value)*0.2) +
                 (parseInt(document.getElementById('v-spider').value)*0.15) + 
                 (parseInt(document.getElementById('v-french').value)*0.25);

    const total = baseVal + deco;
    data.cotizaciones.push({ 
        id: Date.now(), name, total, 
        detalle: [{desc: "Base Técnica", price: baseVal}, {desc: "Decoraciones", price: deco}] 
    });
    persistir();
    showNotif("Cotización guardada! 📝");
    closeViews();
}

function agendarCita(id) {
    document.getElementById('temp-quote-id').value = id;
    switchPage('view-schedule-picker');
}

function confirmarAgendadoFinal() {
    const id = parseInt(document.getElementById('temp-quote-id').value);
    const f = document.getElementById('schedule-date').value;
    const h = document.getElementById('schedule-time').value;
    if(!f || !h) return alert("Falta fecha u hora ⏰");

    const idx = data.cotizaciones.findIndex(c => c.id === id);
    const item = data.cotizaciones.splice(idx, 1)[0];
    item.fechaCita = f; item.horaCita = h;
    data.citasPendientes.push(item);
    persistir();
    showNotif("Cita agendada! ✅");
    closeViews();
}

function finalizarServicio(id) {
    const idx = data.citasPendientes.findIndex(c => c.id === id);
    const item = data.citasPendientes.splice(idx, 1)[0];
    data.todayIn += item.total;
    item.fechaFin = new Date().toLocaleDateString();
    data.historialServicios.push(item);
    persistir();
    renderCitas();
    showNotif("¡Cobrado con éxito! 💰");
}

function saveExpense() {
    const desc = document.getElementById('exp-desc').value;
    const mount = parseFloat(document.getElementById('exp-amount').value);
    const date = document.getElementById('exp-date-input').value;
    if(!desc || !mount) return alert("Faltan datos del gasto 💸");

    data.gastos.push({ id: Date.now(), name: desc, total: mount, date: date });
    data.todayOut += mount;
    persistir();
    showNotif("Gasto registrado! 💸");
    closeViews();
}

function eliminarRegistro(id, tipo) {
    if(!confirm("¿Segura que quieres eliminar este registro?")) return;
    if(tipo === 'servicio') {
        const idx = data.historialServicios.findIndex(x => x.id === id);
        data.todayIn -= data.historialServicios[idx].total;
        data.historialServicios.splice(idx, 1);
    } else {
        const idx = data.gastos.findIndex(x => x.id === id);
        data.todayOut -= data.gastos[idx].total;
        data.gastos.splice(idx, 1);
    }
    persistir();
    openMonthly();
    showNotif("Registro eliminado 🗑️");
}

function renderDashboard() {
    document.getElementById('today-in').innerText = `$${data.todayIn.toFixed(2)}`;
    document.getElementById('today-out').innerText = `$${data.todayOut.toFixed(2)}`;
    document.getElementById('today-net').innerText = `$${(data.todayIn - data.todayOut).toFixed(2)}`;
    document.getElementById('count-cotiz').innerText = data.cotizaciones.length;
    document.getElementById('count-citas').innerText = data.citasPendientes.length;

    const log = document.getElementById('history-log');
    log.innerHTML = data.cotizaciones.map(c => `
        <div class="card" style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${c.name}</strong><br><small style="color:var(--neon-pink)">$${c.total.toFixed(2)}</small></div>
            <div style="display:flex; gap:8px;">
                <button onclick="verTicket(${c.id}, 'cotiz')" style="border:none; background:#f0f0f0; padding:10px; border-radius:10px;">👁️</button>
                <button onclick="agendarCita(${c.id})" style="border:none; background:var(--purple); color:white; padding:10px 15px; border-radius:10px;">📅</button>
            </div>
        </div>
    `).reverse().join('') || '<p style="text-align:center;color:#ccc">Sin pendientes</p>';
}

function renderCitas() {
    const log = document.getElementById('citas-log');
    log.innerHTML = data.citasPendientes.map(c => `
        <div class="card" style="border-left:5px solid #4caf50;">
            <div style="display:flex; justify-content:space-between;">
                <strong>${c.name}</strong><strong style="color:var(--purple)">$${c.total.toFixed(2)}</strong>
            </div>
            <small>⏰ ${c.horaCita} | 📅 ${c.fechaCita}</small>
            <div style="display:flex; gap:10px; margin-top:10px;">
                <button onclick="verTicket(${c.id}, 'cita')" style="flex:1; border:none; background:#eee; padding:10px; border-radius:10px;">👁️ Ver</button>
                <button onclick="finalizarServicio(${c.id})" style="flex:2; border:none; background:var(--gradient-main); color:white; padding:10px; border-radius:10px; font-weight:600;">FINALIZAR</button>
            </div>
        </div>
    `).join('') || '<p style="text-align:center;">No hay citas agendadas</p>';
}

function openMonthly() {
    switchPage('view-monthly');
    showTab('tab-stats');
    document.getElementById('stats-container').innerHTML = `
        <div class="card" style="background:var(--gradient-main); color:white; text-align:center; padding:30px;">
            <small>BALANCE NETO</small>
            <h1 style="font-size:2.5rem; margin:10px 0;">$${(data.todayIn - data.todayOut).toFixed(2)}</h1>
        </div>`;

    document.getElementById('db-citas-list').innerHTML = data.historialServicios.map(h => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #eee;">
            <span style="font-size:0.85rem;">${h.name} (${h.fechaFin})</span>
            <div style="display:flex; align-items:center; gap:10px;">
                <strong>$${h.total.toFixed(2)}</strong>
                <button onclick="eliminarRegistro(${h.id}, 'servicio')" style="background:none; border:none; cursor:pointer;">🗑️</button>
            </div>
        </div>`).reverse().join('') || 'Sin registros';

    document.getElementById('db-gastos-list').innerHTML = data.gastos.map(g => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #eee;">
            <span style="font-size:0.85rem;">${g.name} (${g.date})</span>
            <div style="display:flex; align-items:center; gap:10px;">
                <strong style="color:red">-$${g.total.toFixed(2)}</strong>
                <button onclick="eliminarRegistro(${g.id}, 'gasto')" style="background:none; border:none; cursor:pointer;">🗑️</button>
            </div>
        </div>`).reverse().join('') || 'Sin gastos';
}

function showTab(id) {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    document.getElementById(id === 'tab-stats' ? 'btn-stats' : 'btn-history').classList.add('active');
}

function reiniciarTodo() {
    if(confirm("¿Borrar TODO?")) {
        data.todayIn = 0; data.todayOut = 0;
        data.historialServicios = []; data.gastos = [];
        persistir(); openMonthly();
    }
}

function verTicket(id, tipo) {
    let item = [...data.cotizaciones, ...data.citasPendientes, ...data.historialServicios].find(x => x.id === id);
    if(!item) return;
    document.getElementById('inv-client').innerText = item.name.toUpperCase();
    document.getElementById('inv-total').innerText = `$${item.total.toFixed(2)}`;
    document.getElementById('inv-date').innerText = item.fechaFin || item.fechaCita || "COTIZACIÓN";
    document.getElementById('inv-details-list').innerHTML = item.detalle ? item.detalle.map(d => `
        <div class="invoice-row item">
            <span>${d.desc}</span>
            <span>$${d.price.toFixed(2)}</span>
        </div>`).join('') : "";
    switchPage('view-invoice');
}

function showNotif(msg) {
    const n = document.getElementById('notification');
    n.innerText = msg; n.classList.add('show');
    setTimeout(() => n.classList.remove('show'), 2000);
}

function addEmoji(e, id) { document.getElementById(id).value += e; }