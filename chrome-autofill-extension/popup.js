let activeData = null;

function renderCustomerBox(d) {
  const box = document.getElementById("cust-box");
  if (!d) {
    box.innerHTML = "⚠️ Koi customer loaded nahi hai.<br/>Dashboard me <strong>Open Portal</strong> ya <strong>CSC Portal</strong> dabayein.";
    return;
  }
  box.innerHTML = `✅ <strong>${d.fullName || "Customer"}</strong> (${d.mobile || ""})<br/>📌 ${d.service || "Form"} • Saved (CSC login ke baad bhi safe rahega)`;
}

async function syncFromClipboard(silent) {
  const st = document.getElementById("status");
  try {
    const clip = await navigator.clipboard.readText();
    if (clip && clip.includes("MOC_AUTOFILL")) {
      const parsed = JSON.parse(clip);
      activeData = parsed;
      await chrome.storage.local.set({ mocActiveCustomer: parsed });
      renderCustomerBox(activeData);
      if (!silent) {
        st.style.color = "#059669";
        st.textContent = "✅ Naya customer data load & save ho gaya!";
      }
      return true;
    }
  } catch {}
  if (!silent) {
    st.style.color = "#DC2626";
    st.textContent = "⚠️ Clipboard me naya customer data nahi mila — pehle Dashboard par click karein.";
  }
  return false;
}

(async function init() {
  const loaded = await syncFromClipboard(true);
  if (!loaded) {
    const saved = await chrome.storage.local.get("mocActiveCustomer");
    activeData = saved.mocActiveCustomer || null;
    renderCustomerBox(activeData);
  }
})();

document.getElementById("load-btn").addEventListener("click", () => syncFromClipboard(false));

document.getElementById("fill-btn").addEventListener("click", async () => {
  const st = document.getElementById("status");
  st.style.color = "#0B1F4B";
  st.textContent = "Filling form fields...";
  try {
    await syncFromClipboard(true);
    if (!activeData) {
      const saved = await chrome.storage.local.get("mocActiveCustomer");
      activeData = saved.mocActiveCustomer || null;
    }
    if (!activeData) {
      st.style.color = "#DC2626";
      st.textContent = "Pehle Owner/Staff Dashboard me 'Open Portal' ya 'CSC Portal' dabayein!";
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: (d) => {
        const parts = String(d.fullName || "").trim().split(/\s+/);
        const firstName = parts[0] || "";
        const lastName = parts.length > 1 ? parts[parts.length - 1] : "";
        const middleName = parts.length > 2 ? parts.slice(1, -1).join(" ") : "";
        const setNativeVal = (el, val) => {
          const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const desc = Object.getOwnPropertyDescriptor(proto, "value");
          if (desc && desc.set) desc.set.call(el, val);
          else el.value = val;
        };
        const setVal = (el, val) => {
          if (!val || el.disabled || el.readOnly) return false;
          if (el.tagName === "SELECT") {
            const vLow = String(val).toLowerCase();
            const opt = [...el.options].find(o => o.text.toLowerCase().includes(vLow) || o.value.toLowerCase() === vLow);
            if (opt) { el.value = opt.value; el.dispatchEvent(new Event("change", { bubbles: true })); el.style.outline = "2px solid #10B981"; return true; }
            return false;
          }
          el.focus();
          setNativeVal(el, val);
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          el.dispatchEvent(new Event("blur", { bubbles: true }));
          el.style.outline = "2px solid #10B981";
          return true;
        };
        const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=file]):not([type=checkbox]):not([type=radio]), textarea, select")];
        let count = 0;
        fields.forEach(el => {
          const lbl = el.id ? (document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.innerText || "") : "";
          const key = `${el.name || ""} ${el.id || ""} ${el.placeholder || ""} ${el.getAttribute("aria-label") || ""} ${lbl}`.toLowerCase();
          if (/captcha|otp|password|passwd|login|username|user.?id|csc.?id|vle|wallet|mpin|tpin/.test(key)) return;
          let ok = false;
          if (/father|pita|fname_father/.test(key)) ok = setVal(el, d.fatherName);
          else if (/mother|mata/.test(key)) ok = setVal(el, d.motherName);
          else if (/first.?name|given.?name|fname/.test(key)) ok = setVal(el, firstName);
          else if (/middle.?name|mname/.test(key)) ok = setVal(el, middleName);
          else if (/last.?name|sur.?name|lname/.test(key)) ok = setVal(el, lastName);
          else if (/full.?name|applicant.?name|candidate.?name|beneficiary.?name|name/.test(key) && !/user|bank|school|college|org|company|shop|vle/.test(key)) ok = setVal(el, d.fullName);
          else if (/dob|birth.?date|date.?of.?birth/.test(key)) ok = setVal(el, d.dob);
          else if (/gender|sex/.test(key)) ok = setVal(el, d.gender);
          else if (/mobile|phone|contact|mob/.test(key)) ok = setVal(el, d.mobile);
          else if (/email|e-mail|mail/.test(key)) ok = setVal(el, d.email);
          else if (/pin.?code|postal|zip/.test(key)) ok = setVal(el, d.pinCode);
          else if (/district|dist|jila/.test(key)) ok = setVal(el, d.district);
          else if (/state|rajya/.test(key)) ok = setVal(el, d.state);
          else if (/address|addr|pata|village|house|street|locality/.test(key)) ok = setVal(el, d.address);
          if (ok) count++;
        });
        return count;
      },
      args: [activeData]
    });
    const filled = res.reduce((s, r) => s + (Number(r.result) || 0), 0);
    st.style.color = "#059669";
    st.textContent = filled > 0
      ? `✅ ${filled} boxes auto-fill ho gaye! Check karke Captcha/OTP daalein aur Submit karein.`
      : "⚠️ Is page par matching boxes nahi mile (CSC/Govt ke andar wala form khol kar dobara dabayein).";
  } catch (e) {
    st.style.color = "#DC2626";
    st.textContent = "Error: " + e.message;
  }
});
