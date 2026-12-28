// PIN badlein / bhool gaye (owner + staff)
(function () {
  const url = () => (typeof state !== 'undefined' && state.webhookUrl) || (typeof API_URL !== 'undefined' && API_URL) || '';
  const isPc = !!document.getElementById('pc-staff-form');
  const staff = !!document.getElementById('l-pin');
  const host = isPc ? document.getElementById('pc-msg') : (staff ? document.getElementById('l-pin').closest('form') : document.getElementById('owner-pin-gate'));
  if (!host) return;
  const box = document.createElement('div');
  box.style.cssText = 'margin-top:12px;text-align:center;font-size:13px';
  host.after(box);
  if (!staff && !isPc) host.append(box);
  const field = (ph, type) => '<input type="' + type + '" placeholder="' + ph + '" style="display:block;width:100%;margin:6px 0;padding:8px;border:1px solid #cbd5e1;border-radius:8px;color:#0f172a;background:#fff">';
  const link = (t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'margin:4px 8px;text-decoration:underline'; box.append(b); return b; };
  const panel = document.createElement('div');
  async function send(data) {
    if (!url()) return { ok: false, error: 'API URL set nahi hai' };
    try { return await (await fetch(url(), { method: 'POST', body: new URLSearchParams(data) })).json(); }
    catch (e) { return { ok: false, error: 'Internet / server problem' }; }
  }
  function form(fields, label, run) {
    panel.innerHTML = fields.map(f => field(f[0], f[1])).join('') + '<button type="button" style="padding:8px 16px;border-radius:8px;background:#2563eb;color:#fff">' + label + '</button><p></p>';
    const msg = panel.querySelector('p');
    panel.querySelector('button').onclick = async () => { msg.textContent = 'Ruko...'; msg.textContent = await run([...panel.querySelectorAll('input')].map(i => i.value.trim())); };
  }
  if (staff || isPc) {
    link('PIN badlein').onclick = () => form([['Mobile', 'tel'], ['Purana PIN', 'password'], ['Naya 4 ank PIN', 'password']], 'PIN badlein', async v => {
      const r = await send({ action: 'staff_change_pin', mobile: v[0], pin: v[1], newPin: v[2] });
      return r.ok ? 'PIN badal gaya, ab login karein' : r.error;
    });
    link('PIN bhool gaye?').onclick = () => form([['Mobile', 'tel']], 'Owner ko batayein', async v => {
      const r = await send({ action: 'staff_forgot', mobile: v[0] });
      return r.ok ? 'Owner ko email gaya. Wo naya PIN denge.' : r.error;
    });
  }
  if (!staff || isPc) {
    link('Owner Password bhool gaye?').onclick = () => form([], 'Email par code bhejein', async () => {
      const r = await send({ action: 'owner_forgot' });
      if (!r.ok) return r.error;
      form([['6 ank ka code', 'tel'], ['Naya password', 'password']], 'Password reset karein', async v => {
        const x = await send({ action: 'owner_reset', otp: v[0], newKey: v[1] });
        return x.ok ? 'Password badal gaya, ab login karein' : x.error;
      });
      return '';
    });
  }
  box.append(panel);
})();
