// Payments Bank ON/OFF (sirf owner) + alag Staff Management tab
function applyBank() {
  document.querySelectorAll('[data-idx-cat^="Banking"], option[value^="Banking"]:not([value*="&"])').forEach(e => { e.hidden = !state.bankOn; e.style.display = state.bankOn ? "" : "none"; });
  const b = document.getElementById('bank-toggle');
  if (b) b.textContent = '🏦 Customer ko Bank: ' + (state.bankOn ? 'ON' : 'OFF');
  renderAll();
}
(function () {
  const setup = document.querySelector('[data-owner-tab="setup"]');
  if (!setup) return;
  const bar = setup.parentElement, mk = (text) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.className = 'pro-btn px-3.5 py-2 text-xs border border-slate-300 bg-white';
    bar.insertBefore(b, setup); return b;
  };
  const card = document.getElementById('owner-staff-mgmt-card'), pro = document.getElementById('owner-tab-bizpro');
  if (card && pro) {
    const panel = document.createElement('div');
    panel.id = 'owner-tab-staff'; panel.className = 'hidden space-y-5';
    pro.after(panel);
    const attCard = document.getElementById('owner-staff-attendance-list')?.closest('.pro-card');
    const autoSal = document.getElementById('owner-auto-salary-box');
    const salary = [...pro.querySelectorAll('h3')].find(h => h.textContent.includes('सैलरी व कमीशन'));
    panel.append(card);
    if (attCard && attCard !== card) panel.append(attCard);
    if (autoSal && autoSal !== card) panel.append(autoSal);
    if (salary && !card.contains(salary)) panel.append(salary.closest('.pro-card'));
    const tab = mk('👥 Staff Management');
    tab.className += ' owner-tab-btn'; tab.dataset.ownerTab = 'staff';
    bar.addEventListener('click', e => {
      const t = e.target.closest('.owner-tab-btn');
      if (t) setTimeout(() => panel.classList.toggle('hidden', t.dataset.ownerTab !== 'staff'));
    });
  }
  const bank = mk(''); bank.id = 'bank-toggle';
  bank.addEventListener('click', async () => {
    state.bankOn = !state.bankOn;
    localStorage.setItem('moc_bank', state.bankOn ? '1' : '');
    applyBank();
    if (state.webhookUrl && ownerKey) {
      const live = JSON.stringify({ ticker: state.ticker, status: Object.fromEntries(state.services.map(s => [s.id, s.status])), bank: state.bankOn, prices: state.prices });
      const r = await api({ action: 'live', key: ownerKey, live });
      if (!r.ok) showToast('Online save nahi hua: ' + r.error, 'error');
    }
  });
})();
// purane phone par saved naam bhi badlo
state.services.forEach(s => {
  if (/^Banking/.test(s.cat)) s.cat = 'Banking';
  if (s.id === 'S17') { s.name = 'Airtel / Jio Payments Bank व PNB Mini Bank'; s.portal = 'Airtel / Jio / PNB BC Point'; s.kw = 'airtel jio pnb payments mini bank account cash deposit withdrawal बैंकिंग'; }
});
state.bankOn = !!localStorage.getItem('moc_bank');
applyBank();

// Price Control (owner)
function applyPrices() {
  state.services.forEach(s => { const p = (state.prices || {})[s.id]; if (p) { s.govtFee = p[0]; s.centerFee = p[1]; } });
}
(function () {
  const tab = document.getElementById('owner-tab-controls');
  if (!tab) return;
  const box = document.createElement('div');
  box.className = 'pro-card p-4 space-y-2';
  box.innerHTML = '<h3 class="font-bold">💰 Price Control</h3><select id="pc-svc" class="w-full border rounded-lg p-2 text-xs"></select>' +
    '<input id="pc-govt" class="w-full border rounded-lg p-2 text-xs" placeholder="Govt Fee"><input id="pc-center" class="w-full border rounded-lg p-2 text-xs" placeholder="Center Fee">' +
    '<button type="button" id="pc-save" class="pro-btn bg-blue-600 text-white px-4 py-2 text-xs">Price Save Karein</button>';
  tab.prepend(box);
  const sel = box.querySelector('#pc-svc'), g = box.querySelector('#pc-govt'), c = box.querySelector('#pc-center');
  state.services.forEach(s => sel.add(new Option(s.name, s.id)));
  const fill = () => { const s = state.services.find(x => x.id === sel.value); if (s) { g.value = s.govtFee; c.value = s.centerFee; } };
  sel.addEventListener('change', fill); sel.addEventListener('focus', () => { if (!g.value) fill(); }); fill();
  box.querySelector('#pc-save').addEventListener('click', async () => {
    state.prices = Object.assign({}, state.prices, { [sel.value]: [g.value.trim(), c.value.trim()] });
    localStorage.setItem('moc_prices', JSON.stringify(state.prices));
    applyPrices(); renderAll();
    if (state.webhookUrl && ownerKey) {
      const live = JSON.stringify({ ticker: state.ticker, status: Object.fromEntries(state.services.map(s => [s.id, s.status])), bank: !!state.bankOn, prices: state.prices });
      const r = await api({ action: 'live', key: ownerKey, live });
      showToast(r.ok ? 'Price sab customers ke liye save ho gaya' : 'Save nahi hua: ' + r.error, r.ok ? 'success' : 'error');
    } else showToast('Price sirf is phone par save hua (API URL set nahi hai)', 'error');
  });
})();
try { state.prices = JSON.parse(localStorage.getItem('moc_prices') || '{}'); } catch (e) { state.prices = {}; }
applyPrices(); renderAll();
