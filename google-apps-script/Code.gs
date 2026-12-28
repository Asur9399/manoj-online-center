
// Optional: Instant Lock-Screen Telegram Alert (even when phone app/browser is closed)
const TELEGRAM_BOT_TOKEN = ""; // @BotFather se token daalein (optional)
const TELEGRAM_CHAT_ID = "";   // Owner/Staff group ya personal chat ID daalein (optional)
function sendTelegramAlert_(text) {
  try {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
    UrlFetchApp.fetch("https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: "🔔 MANOJ ONLINE CENTER\n" + text })
    });
  } catch (e) {}
}

// MANOJ ONLINE CENTER — Upgraded Unified Backend (v16 — Unified Master + Auto Attendance Salary Payroll + 10m GPS Lock + CRM + Auto-Sync + Multi-Staff Portal + A4/ZIP Print Queue + QR + Hiring + Private Drive)
// Includes: Private Drive Document Upload, Customer Login/Loyalty, Complaints, Refunds, Salary, Multi-Branch, POS, Attendance, Expenses, AI & 2-Way Sync
// Design by Rudra: @asur9399

var EMAIL = 'sahanimanoj3@gmail.com';
var PRIVATE_DOCS_FOLDER = 'MANOJ_ONLINE_PRIVATE_DOCS';

var TABS = {
  Orders_Requests: ['Token', 'Date', 'Name', 'Mobile', 'Area', 'Category', 'Service', 'Urgency', 'Status', 'SRN', 'Fee', 'Paid', 'Due', 'Remarks', 'Branch', 'DocLink', 'HandledBy'],
  Visitor_Analytics: ['Date', 'Visitors', 'Queries'],
  Feedback_Support: ['Date', 'Name', 'Mobile', 'Channel', 'Rating', 'Message'],
  Complaints: ['ComplaintID', 'Date', 'Name', 'Mobile', 'Token', 'Issue', 'Status'],
  Refunds: ['RefundID', 'Date', 'Token', 'Customer', 'Amount', 'Reason', 'Status'],
  Salary_Commission: ['ID', 'Month', 'Employee', 'BaseSalary', 'Commission', 'Paid', 'Status'],
  Branches: ['BranchID', 'Name', 'Address', 'Phone', 'Manager'],
  Documents_Log: ['Date', 'Token', 'Customer', 'FileName', 'MimeType', 'PrivateDriveURL'],
  Custom_Services: ['JSON'],
  AI_Data: ['Keywords (comma)', 'Answer'],
  AI_Questions: ['Date', 'Question', 'Answered'],
  Customers: ['Mobile', 'Name', 'Area', 'LastService', 'LastVisit', 'PinHash', 'Points', 'ReferralCode'],
  POS_Bills: ['Token', 'Date', 'Name', 'Mobile', 'Items', 'Total', 'Paid', 'PaymentMode', 'HandledBy'],
  Attendance: ['ID', 'Time', 'In/Out'],
  Expenses: ['ID', 'Date', 'Title', 'Amount'],
  Inventory: ['Item', 'Detail 1', 'Detail 2', 'Detail 3', 'Detail 4'],
  Services_List: ['ID', 'Service', 'Category', 'Govt Fee', 'Center Fee', 'Status', 'Documents'],
  Job_Applications: ['JobID', 'Date', 'Name', 'Mobile', 'Area', 'Role', 'Qualification', 'Experience', 'Note', 'Status', 'ResumeLink'],
  Rates: ['ServiceID', 'GovtFee', 'CenterFee', 'UpdatedAt'],
  Print_Queue: ['PrintID', 'Date', 'Name', 'Mobile', 'FileName', 'PaperSize', 'Mode', 'Copies', 'Side', 'Note', 'Status', 'DriveURL', 'HandledBy'],
  Staff_Users: ['StaffID', 'Name', 'Mobile', 'Role', 'PinHash', 'Status', 'CreatedAt', 'MonthlySalary'],
  CRM_Leads: ['LeadID', 'Date', 'Name', 'Mobile', 'Area', 'Service', 'Stage', 'FollowUpDate', 'AssignedTo', 'Notes'],
  Counter_Forms: ['FormID', 'Date', 'Service', 'PortalURL', 'FullName', 'FatherName', 'MotherName', 'DOB', 'Gender', 'Mobile', 'Email', 'Address', 'District', 'State', 'PinCode', 'Notes', 'Status', 'HandledBy']
};

function tab(n) {
  var s = SpreadsheetApp.getActiveSpreadsheet();
  var t = s.getSheetByName(n) || s.insertSheet(n);
  if (!t.getLastRow()) t.appendRow(TABS[n]);
  return t;
}

function getPrivateFolder() {
  var it = DriveApp.getFoldersByName(PRIVATE_DOCS_FOLDER);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(PRIVATE_DOCS_FOLDER);
  // Ensure strictly private (Owner only)
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}

function setup() {
  Object.keys(TABS).forEach(tab);
  var a = tab('AI_Data');
  if (a.getLastRow() < 2) {
    a.appendRow(['address,pata,location,kahan', 'Manoj Online Center, Hata Bazar, Gorakhpur']);
    a.appendRow(['contact,mobile,number,phone', 'Call / WhatsApp: 9793059441']);
  }
  var b = tab('Branches');
  if (b.getLastRow() < 2) {
    b.appendRow(['BR-01', 'Main Branch - Hata Bazar', 'Hata Bazar, Gorakhpur, UP', '9793059441', 'Manoj Sahani']);
  }
  getPrivateFolder();
  if (!ScriptApp.getProjectTriggers().some(function(t) { return t.getHandlerFunction() === 'dailyBackup'; })) {
    ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(23).create();
  }
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid().slice(0, 8));
  Logger.log('Owner password: ' + p.getProperty('KEY'));
  MailApp.getRemainingDailyQuota();
}

function clean(v) {
  v = String(v == null ? '' : v).slice(0, 500);
  v = v.replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function hashPin(mobile, pin) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(mobile) + ':' + String(pin) + ':MOC_SALT');
  return raw.map(function(b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('').slice(0, 24);
}

// 5 galat PIN ke baad 10 minute lock
function pinLocked(m) { return Number(CacheService.getScriptCache().get('pin_' + m) || 0) >= 5; }
function pinFail(m) { var c = CacheService.getScriptCache(); c.put('pin_' + m, String(Number(c.get('pin_' + m) || 0) + 1), 600); }

// Roz raat Sheet ki backup copy (sirf aakhri 14 rakhta hai)
function dailyBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var it = DriveApp.getFoldersByName('MANOJ_ONLINE_BACKUPS');
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder('MANOJ_ONLINE_BACKUPS');
  DriveApp.getFileById(ss.getId()).makeCopy('Backup ' + now('yyyy-MM-dd'), folder);
  var files = [], f = folder.getFiles();
  while (f.hasNext()) files.push(f.next());
  files.sort(function(a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(14).forEach(function(x) { x.setTrashed(true); });
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  var R = 6371000;
  var toRad = function(d) { return d * Math.PI / 180; };
  var dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function now(f) { return Utilities.formatDate(new Date(), 'Asia/Kolkata', f || 'yyyy-MM-dd HH:mm'); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows(n) { return tab(n).getDataRange().getDisplayValues(); }

function upsert(n, list) {
  var t = tab(n), ids = t.getDataRange().getDisplayValues().map(function(r) { return r[0]; });
  list.forEach(function(row) {
    row = row.map(clean);
    var i = ids.indexOf(String(row[0]));
    if (i < 0) { i = ids.length; ids.push(String(row[0])); }
    t.getRange(i + 1, 1, 1, row.length).setValues([row]);
  });
}

function count(col) {
  var t = tab('Visitor_Analytics'), d = now('yyyy-MM-dd'), r = rows('Visitor_Analytics');
  for (var i = 1; i < r.length; i++) {
    if (r[i][0] === d) { t.getRange(i + 1, col).setValue(Number(r[i][col - 1]) + 1); return; }
  }
  t.appendRow(["'" + d, col == 2 ? 1 : 0, col == 3 ? 1 : 0]);
}

function mail(s, b) { if (MailApp.getRemainingDailyQuota() > 0) MailApp.sendEmail(EMAIL, s, b); }

function doGet() { return out({ ok: true, msg: 'Manoj Online v16 backend chal raha hai' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return out(handle(e.parameter || {})); }
  catch (x) { return out({ ok: false, error: String(x) }); }
  finally { lock.releaseLock(); }
}

function handle(p) {
  var P = PropertiesService.getScriptProperties(), a = p.action;

  if (a === 'config') {
    return {
      ok: true,
      ai: rows('AI_Data').slice(1),
      custom: rows('Custom_Services').slice(1).map(function(r) { return r[0]; }),
      branches: rows('Branches').slice(1),
      live: P.getProperty('LIVE') || '{}',
      hiringOpen: P.getProperty('HIRING_OPEN') !== 'false'
    };
  }

  if (a === 'visitor') {
    count(2);
    if (MailApp.getRemainingDailyQuota() > 40) mail('Naya visitor - Manoj Online', now());
    return { ok: true };
  }

  if (a === 'ask') {
    tab('AI_Questions').appendRow([now(), clean(p.q), clean(p.hit)]);
    return { ok: true };
  }

  if (a === 'cust_register') {
    if (!/^[6-9]\d{9}$/.test(p.mobile) || !/^\d{4}$/.test(p.pin)) return { ok: false, error: 'Sahi 10 ank ka mobile aur 4 ank ka PIN daalein' };
    if (rows('Customers').some(function(r) { return r[0] === p.mobile && r[5]; })) return { ok: false, error: 'Ye number pehle se register hai, Login karein' };
    var ref = 'MOC-' + String(p.mobile).slice(-4);
    upsert('Customers', [[p.mobile, p.name || 'Customer', p.area || 'Gorakhpur', 'Registered', now(), hashPin(p.mobile, p.pin), 20, ref]]);
    return { ok: true, name: p.name || 'Customer', mobile: p.mobile, points: 20, referral: ref };
  }

  if (a === 'cust_login') {
    if (pinLocked(p.mobile)) return { ok: false, error: 'Bahut galat koshish, 10 minute baad try karein' };
    var cr = rows('Customers');
    var h = hashPin(p.mobile, p.pin);
    for (var i = 1; i < cr.length; i++) {
      if (cr[i][0] === p.mobile && cr[i][5] === h) {
        var myOrders = rows('Orders_Requests').slice(1).filter(function(r) { return r[3] === p.mobile; });
        return { ok: true, customer: { mobile: cr[i][0], name: cr[i][1], area: cr[i][2], points: Number(cr[i][6] || 0), referral: cr[i][7] || ('MOC-' + p.mobile.slice(-4)) }, orders: myOrders };
      }
    }
    pinFail(p.mobile);
    return { ok: false, error: 'Galat mobile ya PIN (Naye hain to Register karein)' };
  }

  if (a === 'upload_doc') {
    if (!p.fileData || !p.fileName) return { ok: false, error: 'File data missing' };
    if (String(p.fileData).length > 3200000) return { ok: false, error: 'File 2MB se chhoti honi chahiye' };
    var folder = getPrivateFolder();
    var bytes = Utilities.base64Decode(p.fileData);
    var safeName = clean(p.token || 'DOC') + '_' + String(p.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    var blob = Utilities.newBlob(bytes, p.mimeType || 'application/octet-stream', safeName);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    var url = file.getUrl();
    tab('Documents_Log').appendRow([now(), clean(p.token), clean(p.name), safeName, clean(p.mimeType), url]);
    // Attach link to matching order row if present
    var orows = rows('Orders_Requests');
    for (var j = 1; j < orows.length; j++) {
      if (orows[j][0] === p.token) { tab('Orders_Requests').getRange(j + 1, 16).setValue(url); break; }
    }
    if (String(p.token || '').indexOf('JOB-') === 0) {
      var jrows = rows('Job_Applications');
      for (var jr = 1; jr < jrows.length; jr++) {
        if (jrows[jr][0] === p.token) { tab('Job_Applications').getRange(jr + 1, 11).setValue(url); break; }
      }
    }
    return { ok: true, fileName: safeName };
  }

  if (a === 'order') {
    if (!/^[6-9]\d{9}$/.test(p.mobile)) return { ok: false, error: 'Sahi 10 ank ka mobile daalein' };
    var t = tab('Orders_Requests'), n = t.getLastRow() + 1;
    t.appendRow([clean(p.token), now(), clean(p.name), p.mobile, clean(p.area), clean(p.category), clean(p.service), clean(p.urgency), 'Received', '', 0, 0, '=K' + n + '-L' + n, clean(p.remarks), clean(p.branch || 'Main Branch - Hata Bazar'), '']);
    count(3);
    mail('Nayi query ' + p.token, p.name + '\n' + p.mobile + '\n' + p.service + '\n' + (p.remarks || ''));
    return { ok: true };
  }

  if (a === 'feedback') {
    tab('Feedback_Support').appendRow([now(), clean(p.name), clean(p.mobile), clean(p.channel), clean(p.rating), clean(p.message)]);
    return { ok: true };
  }

  if (a === 'complaint') {
    var cid = p.id || ('CMP-' + Math.floor(1000 + Math.random() * 9000));
    tab('Complaints').appendRow([cid, now(), clean(p.name), clean(p.mobile), clean(p.token || ''), clean(p.issue), 'Open']);
    mail('Nayi Complaint ' + cid, p.name + ' (' + p.mobile + '): ' + p.issue);
    return { ok: true, id: cid };
  }

  if (a === 'job_apply') {
    if (!/^[6-9]\d{9}$/.test(p.mobile)) return { ok: false, error: 'Sahi 10 ank ka mobile daalein' };
    var jid = p.id || ('JOB-' + Math.floor(1000 + Math.random() * 9000));
    tab('Job_Applications').appendRow([jid, now(), clean(p.name), p.mobile, clean(p.area), clean(p.role), clean(p.qualification), clean(p.experience), clean(p.note), 'New', '']);
    mail('Naya Job Application ' + jid, p.name + ' (' + p.mobile + ')\nRole: ' + p.role + '\nQual: ' + p.qualification + '\nExp: ' + p.experience);
    return { ok: true, id: jid };
  }

  if (a === 'print_upload') {
    if (!p.fileData || !p.fileName) return { ok: false, error: 'Print file missing' };
    if (String(p.fileData).length > 14000000) return { ok: false, error: 'File 10MB se chhoti honi chahiye' };
    var pid = p.id || ('PRT-' + Math.floor(1000 + Math.random() * 9000));
    var folder = getPrivateFolder();
    var bytes = Utilities.base64Decode(p.fileData);
    var safeName = pid + '_' + String(p.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    var blob = Utilities.newBlob(bytes, p.mimeType || 'application/octet-stream', safeName);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    var url = file.getUrl();
    tab('Print_Queue').appendRow([pid, now(), clean(p.name), clean(p.mobile), safeName, clean(p.paper || 'A4 Sheet'), clean(p.mode || 'B&W'), clean(p.copies || '1'), clean(p.side || 'Single Side'), clean(p.note || ''), 'Pending', url]);
    mail('Naya Print Job ' + pid, (p.name || 'Walk-in') + ' (' + (p.mobile || '-') + ')\nFile: ' + safeName + '\nPaper: ' + (p.paper || 'A4') + ' | ' + (p.mode || 'B&W') + ' x' + (p.copies || 1) + '\nDrive: ' + url);
    return { ok: true, id: pid, fileName: safeName, url: url };
  }

  if (a === 'counter_form_submit') {
    if (!/^[6-9]\d{9}$/.test(p.mobile || '')) return { ok: false, error: 'Sahi 10 ank ka mobile daalein' };
    var fid = clean(p.id || ('FRM-' + Math.floor(1000 + Math.random() * 9000)));
    tab('Counter_Forms').appendRow([fid, now(), clean(p.service), clean(p.portalUrl), clean(p.fullName), clean(p.fatherName), clean(p.motherName), clean(p.dob), clean(p.gender), p.mobile, clean(p.email), clean(p.address), clean(p.district), clean(p.state), clean(p.pinCode), clean(p.notes), 'Pending', '']);
    return { ok: true, id: fid };
  }

  if (a === 'staff_login') {
    if (pinLocked(p.mobile)) return { ok: false, error: 'Bahut galat koshish, 10 minute baad try karein' };
    var sr = rows('Staff_Users'), sh = hashPin(p.mobile, p.pin);
    for (var si = 1; si < sr.length; si++) {
      if (sr[si][2] === p.mobile && sr[si][4] === sh && sr[si][5] === 'Active') {
        return {
          ok: true,
          staff: { id: sr[si][0], name: sr[si][1], mobile: sr[si][2], role: sr[si][3] },
          orders: rows('Orders_Requests'),
          prints: rows('Print_Queue'),
          crm: rows('CRM_Leads'),
          attendance: rows('Attendance'),
          counterForms: rows('Counter_Forms'),
          shopGeo: { lat: P.getProperty('SHOP_LAT') || '', lng: P.getProperty('SHOP_LNG') || '', radius: Number(P.getProperty('SHOP_RADIUS') || 10) }, shopUpi: P.getProperty('SHOP_UPI') || '9793059441@upi'
        };
      }
    }
    pinFail(p.mobile);
    return { ok: false, error: 'Galat Staff Mobile/PIN ya account disabled hai' };
  }

  if (a === 'staff_action') {
    if (pinLocked(p.mobile)) return { ok: false, error: 'Bahut galat koshish, 10 minute baad try karein' };
    var sr2 = rows('Staff_Users'), sh2 = hashPin(p.mobile, p.pin), stf = null;
    for (var s2 = 1; s2 < sr2.length; s2++) {
      if (sr2[s2][2] === p.mobile && sr2[s2][4] === sh2 && sr2[s2][5] === 'Active') { stf = sr2[s2]; break; }
    }
    if (!stf) { pinFail(p.mobile); return { ok: false, error: 'Staff auth failed' }; }
    if (p.op === 'order_update') {
      var or = rows('Orders_Requests'), ocol = { status: 9, srn: 10 }[p.field];
      for (var oi = 1; oi < or.length; oi++) {
        if (or[oi][0] === p.token && ocol) { var ot = tab('Orders_Requests'); ot.getRange(oi + 1, ocol).setValue(clean(p.value)); ot.getRange(oi + 1, 17).setValue(clean('Staff: ' + stf[1] + ' (' + stf[0] + ') • ' + now())); return { ok: true }; }
      }
      return { ok: false, error: 'Token nahi mila' };
    }
    if (p.op === 'print_status') {
      var pr2 = rows('Print_Queue');
      for (var p2 = 1; p2 < pr2.length; p2++) {
        if (pr2[p2][0] === p.id) { var pt = tab('Print_Queue'); pt.getRange(p2 + 1, 11).setValue(clean(p.status)); pt.getRange(p2 + 1, 13).setValue(clean('Staff: ' + stf[1] + ' (' + stf[0] + ') • ' + now())); return { ok: true }; }
      }
      return { ok: false, error: 'Print ID nahi mila' };
    }
    if (p.op === 'attendance') {
      var sLat = Number(P.getProperty('SHOP_LAT') || 0);
      var sLng = Number(P.getProperty('SHOP_LNG') || 0);
      var radius = Number(P.getProperty('SHOP_RADIUS') || 10);
      var distNote = '';
      if (sLat && sLng) {
        var uLat = Number(p.lat), uLng = Number(p.lng);
        if (!uLat || !uLng) return { ok: false, error: 'GPS Location zaroori hai! Phone/PC ka Location ON karein.' };
        var dist = haversineMeters(sLat, sLng, uLat, uLng);
        if (dist > radius) {
          return { ok: false, error: 'Aap dukaan se ' + Math.round(dist) + 'm door hain! Attendance sirf ' + radius + 'm range ke andar lagegi.' };
        }
        distNote = ' [GPS: ' + Math.round(dist) + 'm]';
      }
      tab('Attendance').appendRow([stf[0] + ' (' + stf[1] + ')', now(), clean((p.punchType || 'Punch In') + distNote)]);
      return { ok: true, distNote: distNote };
    }
    if (p.op === 'pos_bill') {
      tab('POS_Bills').appendRow([clean(p.token), now(), clean(p.custName), clean(p.custMobile), clean(p.items), Number(p.total) || 0, Number(p.paid) || 0, clean(p.payMode || 'Cash'), clean('Staff: ' + stf[1] + ' (' + stf[0] + ')')]);
      return { ok: true };
    }
    if (p.op === 'counter_form_status') {
      var cfr = rows('Counter_Forms');
      for (var ci = 1; ci < cfr.length; ci++) {
        if (cfr[ci][0] === p.id) {
          var cft = tab('Counter_Forms');
          cft.getRange(ci + 1, 17).setValue(clean(p.status || 'Completed'));
          cft.getRange(ci + 1, 18).setValue(clean('Staff: ' + stf[1] + ' (' + stf[0] + ') • ' + now()));
          return { ok: true };
        }
      }
      return { ok: false, error: 'Form ID nahi mila' };
    }
    if (p.op === 'crm_save') {
      var lid = p.id || ('CRM-' + Math.floor(1000 + Math.random() * 9000));
      upsert('CRM_Leads', [[lid, p.date || now(), p.name || '', p.mobile || '', p.area || '', p.service || '', p.stage || 'New Lead', p.followup || '', p.assigned || stf[1], p.notes || '']]);
      return { ok: true, id: lid };
    }
    return { ok: false, error: 'Unsupported staff op' };
  }

  if (a === 'track') {
    var f = rows('Orders_Requests').filter(function(r) { return r[0] === p.token && r[3] === p.mobile; })[0];
    return { ok: true, order: f ? { token: f[0], service: f[6], status: f[8], srn: f[9] } : null };
  }

  // ===== PIN badalna / bhool gaye =====
  if (a === 'owner_forgot') {
    var oc = CacheService.getScriptCache();
    if (oc.get('otp_wait')) return { ok: false, error: '2 minute baad dobara try karein' };
    var otp = String(parseInt(Utilities.getUuid().slice(0, 8), 16) % 900000 + 100000);
    oc.put('otp', otp, 600); oc.put('otp_wait', '1', 120); oc.put('otp_bad', '0', 600);
    mail('Owner password reset code', 'Code: ' + otp + '\n10 minute tak valid. Aapne nahi manga to ignore karein.');
    return { ok: true };
  }
  if (a === 'owner_reset') {
    var rc = CacheService.getScriptCache(), tries = Number(rc.get('otp_bad') || 0), np = String(p.newKey || '').trim();
    if (!rc.get('otp') || tries >= 5) return { ok: false, error: 'Code expire ho gaya, naya code mangayein' };
    if (String(p.otp) !== rc.get('otp')) { rc.put('otp_bad', String(tries + 1), 600); return { ok: false, error: 'Galat code' }; }
    if (np.length < 4 || np.length > 32) return { ok: false, error: 'Password 4 se 32 characters ka rakhein' };
    P.setProperty('KEY', np); rc.remove('otp'); rc.remove('bad');
    return { ok: true };
  }
  if (a === 'staff_change_pin') {
    if (pinLocked(p.mobile)) return { ok: false, error: '10 minute baad try karein' };
    if (!/^\d{4}$/.test(p.newPin)) return { ok: false, error: 'Naya PIN 4 ank ka hona chahiye' };
    var su = rows('Staff_Users');
    for (var q = 1; q < su.length; q++) {
      if (su[q][2] === p.mobile && su[q][4] === hashPin(p.mobile, p.pin) && su[q][5] === 'Active') {
        tab('Staff_Users').getRange(q + 1, 5).setValue(hashPin(p.mobile, p.newPin));
        return { ok: true };
      }
    }
    pinFail(p.mobile);
    return { ok: false, error: 'Mobile ya purana PIN galat hai' };
  }
  if (a === 'staff_forgot') {
    var fc = CacheService.getScriptCache();
    if (!/^[6-9]\d{9}$/.test(p.mobile)) return { ok: false, error: 'Sahi mobile daalein' };
    if (!fc.get('sf_' + p.mobile)) { fc.put('sf_' + p.mobile, '1', 3600); mail('Staff PIN bhool gaya', 'Mobile: ' + p.mobile + '\nStaff Management mein naya PIN set karein.'); }
    return { ok: true };
  }

  // ===== OWNER PASSWORD PROTECTED ACTIONS =====
  var c = CacheService.getScriptCache(), bad = Number(c.get('bad') || 0);
  if (bad >= 10) return { ok: false, error: 'Bahut galat koshish, 10 minute baad try karein' };
  if (p.key !== P.getProperty('KEY')) { c.put('bad', String(bad + 1), 600); return { ok: false, error: 'Galat owner password' }; }

  if (a === 'backup') {
    var d = JSON.parse(p.data || '{}');
    ['POS_Bills', 'Attendance', 'Expenses', 'Inventory', 'Services_List', 'Refunds', 'Salary_Commission', 'Branches'].forEach(function(n) {
      if (Array.isArray(d[n]) && d[n].length) upsert(n, d[n]);
    });
    return { ok: true };
  }

  if (a === 'sync') {
    return {
      ok: true,
      orders: rows('Orders_Requests'),
      visitors: rows('Visitor_Analytics'),
      feedback: rows('Feedback_Support'),
      complaints: rows('Complaints'),
      refunds: rows('Refunds'),
      salary: rows('Salary_Commission'),
      branches: rows('Branches'),
      documents: rows('Documents_Log'),
      jobs: rows('Job_Applications'),
      hiringOpen: P.getProperty('HIRING_OPEN') !== 'false',
      prints: rows('Print_Queue'),
      attendance: rows('Attendance'),
      crm: rows('CRM_Leads'),
      counterForms: rows('Counter_Forms'),
      shopGeo: { lat: P.getProperty('SHOP_LAT') || '', lng: P.getProperty('SHOP_LNG') || '', radius: Number(P.getProperty('SHOP_RADIUS') || 10) }, shopUpi: P.getProperty('SHOP_UPI') || '9793059441@upi',
      staffList: rows('Staff_Users').slice(1).map(function(r){ return [r[0], r[1], r[2], r[3], r[5], Number(r[7] || 0)]; })
    };
  }

  if (a === 'update') {
    var r = rows('Orders_Requests'), col = { status: 9, srn: 10, fee: 11, paid: 12 }[p.field];
    for (var i = 1; i < r.length; i++) {
      if (r[i][0] === p.token && col) {
        var ot2 = tab('Orders_Requests'); ot2.getRange(i + 1, col).setValue(clean(p.value)); ot2.getRange(i + 1, 17).setValue(clean('Owner (Manoj) • ' + now()));
        return { ok: true };
      }
    }
    return { ok: false, error: 'Token nahi mila' };
  }

  if (a === 'complaint_status') {
    var cr2 = rows('Complaints');
    for (var k = 1; k < cr2.length; k++) {
      if (cr2[k][0] === p.id) { tab('Complaints').getRange(k + 1, 7).setValue(clean(p.status)); return { ok: true }; }
    }
    return { ok: false, error: 'Complaint ID nahi mila' };
  }

  if (a === 'change_owner_key') {
    var nk = String(p.newKey || '').trim();
    if (nk.length < 4 || nk.length > 32) return { ok: false, error: 'Naya password 4 se 32 characters ka hona chahiye' };
    P.setProperty('KEY', nk);
    return { ok: true };
  }
  if (a === 'hiring_toggle') {
    P.setProperty('HIRING_OPEN', String(p.open === 'true'));
    return { ok: true, hiringOpen: p.open === 'true' };
  }
  if (a === 'staff_save') {
    if (!/^[6-9]\d{9}$/.test(p.mobile)) return { ok: false, error: '10 ank ka sahi mobile daalein' };
    var sid = p.id || ('STF-' + Math.floor(100 + Math.random() * 900));
    var existing = rows('Staff_Users'), pinHash = p.pin ? hashPin(p.mobile, p.pin) : '';
    var sal = Number(p.monthlySalary || 0);
    for (var k = 1; k < existing.length; k++) {
      if (existing[k][0] === sid || existing[k][2] === p.mobile) {
        if (!pinHash) pinHash = existing[k][4];
        if (!p.monthlySalary && existing[k][7]) sal = Number(existing[k][7] || 0);
        tab('Staff_Users').getRange(k + 1, 1, 1, 8).setValues([[existing[k][0] || sid, clean(p.name), p.mobile, clean(p.role || 'Counter Operator'), pinHash, clean(p.status || 'Active'), existing[k][6] || now(), sal]]);
        return { ok: true, id: existing[k][0] || sid };
      }
    }
    if (!/^\d{4}$/.test(p.pin || '')) return { ok: false, error: 'Naye staff ke liye 4 ank ka PIN zaroori hai' };
    tab('Staff_Users').appendRow([sid, clean(p.name), p.mobile, clean(p.role || 'Counter Operator'), hashPin(p.mobile, p.pin), clean(p.status || 'Active'), now(), sal]);
    return { ok: true, id: sid };
  }
  if (a === 'print_status') {
    var pr = rows('Print_Queue');
    for (var pi = 1; pi < pr.length; pi++) {
      if (pr[pi][0] === p.id) { var pt2 = tab('Print_Queue'); pt2.getRange(pi + 1, 11).setValue(clean(p.status)); pt2.getRange(pi + 1, 13).setValue(clean('Owner (Manoj) • ' + now())); return { ok: true }; }
    }
    return { ok: false, error: 'Print ID nahi mila' };
  }
  if (a === 'job_status') {
    var jb = rows('Job_Applications');
    for (var m = 1; m < jb.length; m++) {
      if (jb[m][0] === p.id) { tab('Job_Applications').getRange(m + 1, 10).setValue(clean(p.status)); return { ok: true }; }
    }
    return { ok: false, error: 'Job ID nahi mila' };
  }
  if (a === 'set_shop_geo') {
    var glat = Number(p.lat), glng = Number(p.lng), grad = Number(p.radius || 10);
    if (!glat || !glng) return { ok: false, error: 'Sahi Latitude aur Longitude daalein' };
    if (grad < 5) grad = 5;
    P.setProperty('SHOP_LAT', String(glat));
    P.setProperty('SHOP_LNG', String(glng));
    P.setProperty('SHOP_RADIUS', String(grad));
    return { ok: true, shopGeo: { lat: String(glat), lng: String(glng), radius: grad } };
  }
  if (a === 'owner_attendance') {
    var who = clean(p.staffLabel || 'Staff');
    var dt = clean(p.dateTime || now());
    var typ = clean((p.punchType || 'Punch In') + ' [Owner Added' + (p.note ? ': ' + p.note : '') + ']');
    tab('Attendance').appendRow([who, dt, typ]);
    return { ok: true };
  }
  if (a === 'salary_pay') {
    var payId = clean(p.id || ('SAL-' + Date.now().toString().slice(-5)));
    upsert('Salary_Commission', [[payId, clean(p.month), clean(p.employee), Number(p.baseSalary) || 0, Number(p.bonus) || 0, Number(p.finalPaid) || 0, clean(p.status || 'Paid')]]);
    return { ok: true, id: payId };
  }
  if (a === 'counter_form_status') {
    var cfr2 = rows('Counter_Forms');
    for (var ci2 = 1; ci2 < cfr2.length; ci2++) {
      if (cfr2[ci2][0] === p.id) {
        var cft2 = tab('Counter_Forms');
        cft2.getRange(ci2 + 1, 17).setValue(clean(p.status || 'Completed'));
        cft2.getRange(ci2 + 1, 18).setValue(clean('Owner (Manoj) • ' + now()));
        return { ok: true };
      }
    }
    return { ok: false, error: 'Form ID nahi mila' };
  }
  if (a === 'crm_save') {
    var lid2 = p.id || ('CRM-' + Math.floor(1000 + Math.random() * 9000));
    upsert('CRM_Leads', [[lid2, p.date || now(), p.name || '', p.mobile || '', p.area || '', p.service || '', p.stage || 'New Lead', p.followup || '', p.assigned || 'Owner', p.notes || '']]);
    return { ok: true, id: lid2 };
  }
  if (a === 'rate') {
    upsert('Rates', [[clean(p.id), clean(p.govtFee), clean(p.centerFee), now()]]);
    return { ok: true };
  }
  if (a === 'set_shop_upi') { P.setProperty('SHOP_UPI', clean(p.upi || '')); return { ok: true }; }
  if (a === 'live') { P.setProperty('LIVE', p.live); return { ok: true }; }
  if (a === 'add_service') { tab('Custom_Services').appendRow([p.json]); return { ok: true }; }

  return { ok: false, error: 'Unknown action' };
}
