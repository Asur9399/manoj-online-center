(function () {
  if (window.__MOC_NOTIFY_INIT__) return;
  window.__MOC_NOTIFY_INIT__ = true;

  let audioCtx = null;
  let initialized = false;
  const seenOrders = new Set();
  const seenPrints = new Set();
  const seenForms = new Set();

  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch {}
  }

  function requestNotifPerm() {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    } catch {}
  }

  document.addEventListener("click", () => { unlockAudio(); requestNotifPerm(); }, { once: true });
  document.addEventListener("touchstart", () => { unlockAudio(); requestNotifPerm(); }, { once: true });

  function playMocBell() {
    try {
      unlockAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const tones = [
        { freq: 880, start: 0, dur: 0.18 },
        { freq: 1174.66, start: 0.16, dur: 0.25 },
        { freq: 1396.91, start: 0.36, dur: 0.35 }
      ];
      tones.forEach(t => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(t.freq, now + t.start);
        gain.gain.setValueAtTime(0.001, now + t.start);
        gain.gain.exponentialRampToValueAtTime(0.35, now + t.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t.start + t.dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + t.start);
        osc.stop(now + t.start + t.dur + 0.02);
      });
    } catch {}
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 300]); } catch {}
  }

  function showBanner(title, body) {
    let wrap = document.getElementById("moc-live-alert-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "moc-live-alert-wrap";
      wrap.style.cssText = "position:fixed;top:12px;right:12px;z-index:99999;display:flex;flex-direction:column;gap:8px;max-width:340px;width:calc(100vw - 24px);";
      document.body.appendChild(wrap);
    }
    const card = document.createElement("div");
    card.style.cssText = "background:linear-gradient(135deg,#0B1F4B,#1D4ED8);color:#fff;border:2px solid #F59E0B;border-radius:14px;padding:12px 14px;box-shadow:0 12px 28px rgba(0,0,0,0.35);font-family:system-ui,sans-serif;cursor:pointer;";
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong style="font-size:13px;color:#FDE047;">${title}</strong><span style="font-size:11px;opacity:.85;">✕</span></div><div style="font-size:12px;margin-top:4px;line-height:1.35;">${body}</div>`;
    card.addEventListener("click", () => card.remove());
    wrap.prepend(card);
    setTimeout(() => { try { card.remove(); } catch {} }, 12000);
  }

  function fireNotification(title, body) {
    playMocBell();
    showBanner(title, body);
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        const n = new Notification(title, { body, requireInteraction: false });
        n.onclick = () => { try { window.focus(); n.close(); } catch {} };
      }
    } catch {}
  }

  window.playMocBell = playMocBell;
  window.mocCheckAlerts = function ({ orders = [], prints = [], counterForms = [] } = {}) {
    if (!initialized) {
      orders.forEach(o => { const id = o.token || o.id; if (id) seenOrders.add(String(id)); });
      prints.forEach(p => { if (p.id) seenPrints.add(String(p.id)); });
      counterForms.forEach(f => { if (f.id) seenForms.add(String(f.id)); });
      initialized = true;
      return;
    }
    orders.forEach(o => {
      const id = String(o.token || o.id || "");
      if (id && !seenOrders.has(id)) {
        seenOrders.add(id);
        fireNotification("🔔 Naya Customer Order!", `${o.name || "Customer"} — ${o.service || "Service"} (${id})`);
      }
    });
    prints.forEach(p => {
      const id = String(p.id || "");
      if (id && !seenPrints.has(id)) {
        seenPrints.add(id);
        fireNotification("🖨️ Naya Print Request!", `${p.name || "Customer"} — ${p.fileName || "File"} (${p.copies || 1} copies)`);
      }
    });
    counterForms.forEach(f => {
      const id = String(f.id || "");
      if (id && !seenForms.has(id)) {
        seenForms.add(id);
        fireNotification("📝 Naya Counter Form Aaya!", `${f.fullName || "Customer"} — ${f.service || "Form"} (${f.mobile || ""})`);
      }
    });
  };
})();
