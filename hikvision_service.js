const https = require('node:https');
const http = require('node:http');
const net = require('node:net');
const dgram = require('node:dgram');
const os = require('node:os');
const crypto = require('node:crypto');
const ExcelJS = require('exceljs');

function sanitizeDeviceIp(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^https?:\/\//i, '');
  s = s.split('/')[0].trim();
  // Strip :port suffix (e.g. 192.168.0.151:443 -> 192.168.0.151)
  if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(s)) {
    s = s.split(':')[0];
  }
  return s;
}

function getHikConfig(db) {
  const keys = ['hik_ip', 'hik_user', 'hik_pass', 'hik_shift_start', 'hik_shift_end', 'hik_sun_start', 'hik_sun_end', 'hik_grace_mins', 'hik_last_sync'];
  const cfg = {
    ip: '192.168.1.151',
    user: 'admin',
    pass: '',
    shiftStart: '08:00',
    shiftEnd: '19:00',
    sunStart: '12:00',
    sunEnd: '17:00',
    graceMins: 10,
    lastSync: ''
  };
  try {
    const rows = db.prepare(`SELECT key, value FROM settings WHERE key IN (${keys.map(() => '?').join(',')})`).all(...keys);
    for (const r of rows) {
      if (r.key === 'hik_ip' && r.value) cfg.ip = sanitizeDeviceIp(r.value);
      if (r.key === 'hik_user' && r.value) cfg.user = String(r.value).trim();
      if (r.key === 'hik_pass' && r.value !== undefined) cfg.pass = String(r.value);
      if (r.key === 'hik_shift_start' && r.value) cfg.shiftStart = String(r.value).trim();
      if (r.key === 'hik_shift_end' && r.value) cfg.shiftEnd = String(r.value).trim();
      if (r.key === 'hik_sun_start' && r.value) cfg.sunStart = String(r.value).trim();
      if (r.key === 'hik_sun_end' && r.value) cfg.sunEnd = String(r.value).trim();
      if (r.key === 'hik_grace_mins' && r.value !== undefined) cfg.graceMins = Math.max(0, parseInt(r.value, 10) || 0);
      if (r.key === 'hik_last_sync' && r.value) cfg.lastSync = String(r.value).trim();
    }
  } catch (_) {}
  return cfg;
}

function saveHikConfig(db, data = {}) {
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  if (data.ip !== undefined) upsert.run('hik_ip', sanitizeDeviceIp(data.ip));
  if (data.user !== undefined) upsert.run('hik_user', String(data.user).trim() || 'admin');
  if (data.pass !== undefined && String(data.pass).trim() !== '' && data.pass !== '********') {
    upsert.run('hik_pass', String(data.pass));
  }
  if (data.shiftStart !== undefined) upsert.run('hik_shift_start', String(data.shiftStart).trim() || '08:00');
  if (data.shiftEnd !== undefined) upsert.run('hik_shift_end', String(data.shiftEnd).trim() || '19:00');
  if (data.sunStart !== undefined) upsert.run('hik_sun_start', String(data.sunStart).trim() || '12:00');
  if (data.sunEnd !== undefined) upsert.run('hik_sun_end', String(data.sunEnd).trim() || '17:00');
  if (data.graceMins !== undefined) upsert.run('hik_grace_mins', String(Math.max(0, parseInt(data.graceMins, 10) || 0)));
  return getHikConfig(db);
}

function reqDigestOnce(cfg, method, reqPath, body = null, contentType = 'application/json', timeoutMs = 7000, useHttp = false) {
  return new Promise((resolve, reject) => {
    const ip = sanitizeDeviceIp(cfg && cfg.ip);
    const user = String((cfg && cfg.user) || 'admin').trim();
    const pass = String((cfg && cfg.pass) || '');
    if (!ip) return reject(new Error('Biometric device IP address is not configured.'));

    const client = useHttp ? http : https;
    const port = useHttp ? (cfg.httpPort || 80) : (cfg.port || 443);
    const opts = {
      host: ip,
      port,
      path: reqPath,
      method,
      timeout: timeoutMs
    };
    if (!useHttp) opts.rejectUnauthorized = false;

    const r1 = client.request(opts, (res1) => {
      res1.resume();
      const authHdr = res1.headers['www-authenticate'];
      if (res1.statusCode !== 401 || !authHdr) {
        return resolve({ status: res1.statusCode, body: '' });
      }
      const map = {};
      authHdr.replace(/(\w+)=(?:"([^"]*)"|([^\s,]+))/g, (_, k, v1, v2) => {
        map[k.toLowerCase()] = v1 !== undefined ? v1 : v2;
      });
      const algoRaw = String(map.algorithm || 'MD5').toUpperCase();
      const hashAlg = algoRaw.includes('SHA-256') ? 'sha256' : 'md5';
      const digestHex = (s) => crypto.createHash(hashAlg).update(s).digest('hex');

      const ha1 = digestHex(`${user}:${map.realm || ''}:${pass}`);
      const ha2 = digestHex(`${method}:${reqPath}`);
      const nc = '00000001';
      const cnonce = crypto.randomBytes(8).toString('hex');
      const qop = (map.qop || 'auth').split(',')[0].trim();
      const resp = digestHex(`${ha1}:${map.nonce}:${nc}:${cnonce}:${qop}:${ha2}`);
      const algoPart = map.algorithm ? `, algorithm=${algoRaw.includes('SHA-256') ? 'SHA-256' : 'MD5'}` : '';
      const hdr = `Digest username="${user}", realm="${map.realm || ''}", nonce="${map.nonce}", uri="${reqPath}", qop=${qop}, nc=${nc}, cnonce="${cnonce}", response="${resp}"${algoPart}`;

      const payload = body ? (typeof body === 'string' ? body : JSON.stringify(body)) : '';
      const headers = { Authorization: hdr };
      if (payload) {
        headers['Content-Type'] = contentType;
        headers['Content-Length'] = Buffer.byteLength(payload);
      }

      const r2 = client.request({ ...opts, headers }, (res2) => {
        let d = '';
        res2.on('data', (c) => { d += c; });
        res2.on('end', () => resolve({ status: res2.statusCode, body: d }));
      });
      r2.on('timeout', () => { r2.destroy(new Error('Device request timed out')); });
      r2.on('error', reject);
      if (payload) r2.write(payload);
      r2.end();
    });
    r1.on('timeout', () => { r1.destroy(new Error('Device connection timed out')); });
    r1.on('error', reject);
    r1.end();
  });
}

async function reqDigest(cfg, method, reqPath, body = null, contentType = 'application/json', timeoutMs = 7000) {
  try {
    return await reqDigestOnce(cfg, method, reqPath, body, contentType, timeoutMs, false);
  } catch (err) {
    // Fallback to HTTP (port 80) for older Hikvision models that do not expose HTTPS
    return await reqDigestOnce(cfg, method, reqPath, body, contentType, timeoutMs, true);
  }
}

function parseXmlTag(xml, tag) {
  const m = String(xml || '').match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'i'));
  return m ? m[1].trim() : '';
}

async function testConnection(cfg) {
  const infoRes = await reqDigest(cfg, 'GET', '/ISAPI/System/deviceInfo');
  if (infoRes.status === 401) {
    throw new Error('Authentication failed (401). Please check username and password.');
  }
  if (infoRes.status !== 200) {
    throw new Error(`Device responded with HTTP ${infoRes.status}`);
  }
  let counts = { userNumber: 0, bindFaceUserNumber: 0, bindFingerprintUserNumber: 0 };
  try {
    const cntRes = await reqDigest(cfg, 'GET', '/ISAPI/AccessControl/UserInfo/Count?format=json');
    if (cntRes.status === 200) {
      const parsed = JSON.parse(cntRes.body);
      if (parsed && parsed.UserInfoCount) counts = parsed.UserInfoCount;
    }
  } catch (_) {}

  let deviceTime = '';
  try {
    const tRes = await reqDigest(cfg, 'GET', '/ISAPI/System/time');
    if (tRes.status === 200) deviceTime = parseXmlTag(tRes.body, 'localTime');
  } catch (_) {}

  return {
    ok: true,
    model: parseXmlTag(infoRes.body, 'model') || 'Biometric Terminal',
    serialNumber: parseXmlTag(infoRes.body, 'serialNumber'),
    firmwareVersion: parseXmlTag(infoRes.body, 'firmwareVersion'),
    macAddress: parseXmlTag(infoRes.body, 'macAddress'),
    deviceTime,
    userCount: counts.userNumber || 0,
    fingerprintCount: counts.bindFingerprintUserNumber || 0,
    faceCount: counts.bindFaceUserNumber || 0
  };
}

// Sync device clock & timezone to PC's local time (+01:00 Nigeria WAT)
async function syncDeviceTime(cfg) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const localIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}+01:00`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Time version="2.0" xmlns="http://www.isapi.org/ver20/XMLSchema">
  <timeMode>manual</timeMode>
  <localTime>${localIso}</localTime>
  <timeZone>CST-1:00:00</timeZone>
</Time>`;
  const r = await reqDigest(cfg, 'PUT', '/ISAPI/System/time', xml, 'application/xml');
  if (r.status !== 200) {
    throw new Error(`Time sync failed (HTTP ${r.status})`);
  }
  return { ok: true, localTime: localIso };
}

async function fetchDeviceUsers(cfg) {
  const all = [];
  let pos = 0;
  for (let page = 0; page < 20; page++) {
    const r = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/UserInfo/Search?format=json', {
      UserInfoSearchCond: { searchID: '1', searchResultPosition: pos, maxResults: 30 }
    });
    if (r.status !== 200) throw new Error(`User search failed (HTTP ${r.status})`);
    const parsed = JSON.parse(r.body);
    const list = (parsed.UserInfoSearch && parsed.UserInfoSearch.UserInfo) || [];
    all.push(...list);
    const total = (parsed.UserInfoSearch && parsed.UserInfoSearch.totalMatches) || 0;
    pos += list.length;
    if (pos >= total || list.length === 0) break;
  }
  return all;
}

async function ensureGroupsOnDevice(cfg) {
  try {
    const sr = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/LocalAttendance/GroupSearch?format=json', {
      GroupSearchCond: { searchID: '1', searchResultPosition: 0, maxResults: 30, searchType: 'all' }
    });
    if (sr.status !== 200) return;
    const parsed = JSON.parse(sr.body);
    const existing = new Set(((parsed.GroupSearchResult && parsed.GroupSearchResult.GroupInfo) || []).map(g => Number(g.groupId)));
    const needed = [
      { groupId: 8, groupName: 'Installation' },
      { groupId: 9, groupName: 'Cleaning' },
      { groupId: 10, groupName: 'Floor Control' }
    ];
    for (const g of needed) {
      if (!existing.has(g.groupId)) {
        await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/LocalAttendance/Group?format=json', { Group: g }).catch(() => {});
      }
    }
  } catch (_) {}
}

async function pushStaffToDevice(cfg, db) {
  await ensureGroupsOnDevice(cfg);
  const activeStaff = db.prepare('SELECT id, name, role, hik_employee_no FROM staff WHERE active = 1 ORDER BY id ASC').all();
  const deviceUsers = await fetchDeviceUsers(cfg).catch(() => []);
  const byName = new Map(deviceUsers.map(u => [String(u.name || '').trim().toUpperCase(), u]));
  const usedNos = new Set(deviceUsers.map(u => String(u.employeeNo || '').trim()));

  let maxNo = 0;
  for (const n of usedNos) {
    const num = parseInt(n, 10);
    if (Number.isFinite(num) && num > maxNo) maxNo = num;
  }

  let synced = 0;
  let skipped = 0;
  const errors = [];
  for (const st of activeStaff) {
    let empNo = String(st.hik_employee_no || '').trim();
    if (!empNo) {
      const matched = byName.get(String(st.name || '').trim().toUpperCase());
      if (matched && matched.employeeNo) {
        empNo = String(matched.employeeNo).trim();
      } else {
        let candidate = String(st.id);
        while (usedNos.has(candidate)) {
          maxNo += 1;
          candidate = String(maxNo);
        }
        empNo = candidate;
      }
      db.prepare('UPDATE staff SET hik_employee_no = ? WHERE id = ?').run(empNo, st.id);
    }

    // Skip Admin (empNo '1'); for other existing users, update department (groupId) if mismatched without touching biometrics
    const existingDev = deviceUsers.find(u => String(u.employeeNo) === empNo);
    const targetGroupId = roleToGroupId(st.role);
    if (existingDev) {
      if (empNo !== '1' && Number(existingDev.groupId) !== targetGroupId) {
        try {
          const mr = await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Modify?format=json', {
            UserInfo: { employeeNo: empNo, groupId: targetGroupId }
          });
          if (mr.status === 200) synced += 1;
          else errors.push(`${st.name}: Modify HTTP ${mr.status}`);
        } catch (e) {
          errors.push(`${st.name}: ${e.message}`);
        }
      } else {
        skipped += 1;
      }
      continue;
    }

    usedNos.add(empNo);
    const groupId = targetGroupId;
    const payload = {
      UserInfo: {
        employeeNo: empNo,
        name: String(st.name || '').trim().toUpperCase().slice(0, 32),
        userType: 'normal',
        Valid: {
          enable: true,
          beginTime: '2026-01-01T00:00:00',
          endTime: '2036-12-31T23:59:59',
          timeType: 'local'
        },
        groupId,
        doorRight: '1',
        RightPlan: [{ doorNo: 1, planTemplateNo: '1' }],
        localUIRight: false
      }
    };

    try {
      const r = await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/SetUp?format=json', payload);
      if (r.status === 200) {
        if (groupId !== 1) {
          await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Modify?format=json', {
            UserInfo: { employeeNo: empNo, groupId }
          }).catch(() => {});
        }
        synced += 1;
      } else {
        errors.push(`${st.name}: HTTP ${r.status}`);
      }
    } catch (e) {
      errors.push(`${st.name}: ${e.message}`);
    }
  }

  // Also remove any inactive staff members still present on the device
  const inactiveStaff = db.prepare("SELECT id, name, hik_employee_no FROM staff WHERE active = 0 AND TRIM(COALESCE(hik_employee_no, '')) != ''").all();
  let removed = 0;
  for (const st of inactiveStaff) {
    const empNo = String(st.hik_employee_no || '').trim();
    if (!empNo || empNo === '1') continue;
    const onDevice = deviceUsers.some(u => String(u.employeeNo) === empNo);
    if (!onDevice) continue;
    try {
      await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Delete?format=json', {
        UserInfoDelCond: { EmployeeNoList: [{ employeeNo: empNo }] }
      });
      removed += 1;
    } catch (e) {
      errors.push(`${st.name} (remove): ${e.message}`);
    }
  }

  return { ok: true, totalStaff: activeStaff.length, synced, skipped, removed, errors };
}

// Convert ISO timestamp (even if device clock was +08:00) into PC local YYYY-MM-DD HH:MM:SS
function normalizeDeviceTimestamp(isoStr) {
  const s = String(isoStr || '').trim();
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    return { punchDate: date, punchTime: `${date} ${time}` };
  }
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  if (m) return { punchDate: m[1], punchTime: `${m[1]} ${m[2]}` };
  return null;
}

let _lastAutoHealAt = 0;

function isNetworkFailure(err) {
  const msg = String((err && err.message) || err || '').toLowerCase();
  const code = String((err && err.code) || '').toUpperCase();
  return ['ETIMEDOUT', 'EHOSTUNREACH', 'ECONNREFUSED', 'ENETUNREACH', 'ECONNRESET'].includes(code)
    || msg.includes('timed out')
    || msg.includes('timeout')
    || msg.includes('econnrefused')
    || msg.includes('ehostunreach');
}

async function autoHealDeviceIp(db, cfg, force = false) {
  if (!cfg || !cfg.pass) return null;
  const nowMs = Date.now();
  if (!force && (nowMs - _lastAutoHealAt) < 120000) return null;
  _lastAutoHealAt = nowMs;
  try {
    const devices = await discoverNetworkDevices(cfg.ip);
    const currentIp = sanitizeDeviceIp(cfg.ip);
    for (const dev of devices) {
      if (!dev.supported || !dev.ip || dev.ip === currentIp) continue;
      try {
        await testConnection({ ...cfg, ip: dev.ip });
        saveHikConfig(db, { ip: dev.ip });
        console.log(`[Hikvision] Auto-healed device IP: ${currentIp || '(none)'} -> ${dev.ip}`);
        return dev.ip;
      } catch (_) {}
    }
  } catch (_) {}
  return null;
}

async function pullAttendanceEvents(cfg, db, daysBack = 31, _retried = false) {
  const now = new Date();
  const start = new Date(now.getTime() - daysBack * 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  const fmtOff = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}+01:00`;

  const staffRows = db.prepare('SELECT id, name, hik_employee_no FROM staff').all();
  const staffByEmpNo = new Map();
  const staffByName = new Map();
  for (const s of staffRows) {
    if (s.hik_employee_no) staffByEmpNo.set(String(s.hik_employee_no).trim(), s);
    if (s.name) staffByName.set(String(s.name).trim().toUpperCase(), s);
  }

  // Also fetch device users to map employeeNo -> name cleanly
  let devUsers = [];
  try {
    devUsers = await fetchDeviceUsers(cfg);
  } catch (err) {
    if (!_retried && isNetworkFailure(err)) {
      const healedIp = await autoHealDeviceIp(db, cfg);
      if (healedIp) {
        return pullAttendanceEvents({ ...cfg, ip: healedIp }, db, daysBack, true);
      }
    }
  }
  const devNameMap = new Map(devUsers.map(u => [String(u.employeeNo || '').trim(), String(u.name || '').trim()]));

  const ins = db.prepare(`
    INSERT OR IGNORE INTO attendance_logs
      (employee_no, employee_name, staff_id, punch_time, punch_date, verify_mode, source, device_serial)
    VALUES (?, ?, ?, ?, ?, ?, 'HIKVISION', ?)
  `);

  let pos = 0;
  let fetched = 0;
  let inserted = 0;
  for (let page = 0; page < 40; page++) {
    try {
      const r = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/AcsEvent?format=json', {
        AcsEventCond: {
          searchID: '1',
          searchResultPosition: pos,
          maxResults: 30,
          major: 5,
          minor: 0,
          startTime: fmtOff(start),
          endTime: fmtOff(new Date(now.getTime() + 86400000))
        }
      });
      if (r.status !== 200) throw new Error(`Event sync failed (HTTP ${r.status})`);
      var parsed = JSON.parse(r.body);
    } catch (err) {
      if (page === 0 && !_retried && isNetworkFailure(err)) {
        const healedIp = await autoHealDeviceIp(db, cfg);
        if (healedIp) {
          return pullAttendanceEvents({ ...cfg, ip: healedIp }, db, daysBack, true);
        }
      }
      throw err;
    }
    const acs = parsed.AcsEvent || {};
    const list = Array.isArray(acs.InfoList) ? acs.InfoList : [];
    const total = acs.totalMatches || 0;

    for (const ev of list) {
      const empNo = String(ev.employeeNoString || ev.employeeNo || '').trim();
      if (!empNo) continue; // Ignore failed/unrecognized scans without an employee ID
      const norm = normalizeDeviceTimestamp(ev.time);
      if (!norm) continue;
      fetched += 1;

      const devName = devNameMap.get(empNo) || String(ev.name || '').trim();
      const matchedStaff = staffByEmpNo.get(empNo) || (devName ? staffByName.get(devName.toUpperCase()) : null);
      const finalName = (matchedStaff && matchedStaff.name) || devName || `Employee #${empNo}`;
      const staffId = matchedStaff ? matchedStaff.id : null;
      const vMode = String(ev.currentVerifyMode || 'fingerprint');

      const res = ins.run(empNo, finalName, staffId, norm.punchTime, norm.punchDate, vMode, parseInt(ev.serialNo, 10) || 0);
      if (res && res.changes > 0) inserted += 1;
    }

    pos += list.length;
    if (pos >= total || list.length === 0) break;
  }

  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  try {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run('hik_last_sync', stamp);
  } catch (_) {}

  return { ok: true, fetched, inserted, lastSync: stamp };
}

function parseTimeToMins(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function enumerateDates(startIso, endIso) {
  const out = [];
  const d = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  if (isNaN(d.getTime()) || isNaN(end.getTime())) return out;
  for (let cur = new Date(d); cur <= end && out.length < 93; cur.setDate(cur.getDate() + 1)) {
    const pad = (n) => String(n).padStart(2, '0');
    out.push(`${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`);
  }
  return out;
}

function getIsoWeekKey(dStr) {
  const d = new Date(`${dStr}T12:00:00`);
  if (isNaN(d.getTime())) return dStr;
  const day = d.getDay() || 7; // Mon=1 .. Sun=7
  d.setDate(d.getDate() + 4 - day);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function buildAttendanceReport(db, startIso, endIso, cfg) {
  const shiftStartMins = parseTimeToMins(cfg.shiftStart) ?? 480; // 08:00 (Mon-Sat)
  const sunStartMins = parseTimeToMins(cfg.sunStart) ?? 720;     // 12:00 (Sunday)
  const graceMins = Number.isFinite(cfg.graceMins) ? cfg.graceMins : 10;

  const staffRows = db.prepare('SELECT id, name, role, avatar, hik_employee_no, off_day, active FROM staff WHERE active = 1 ORDER BY id ASC').all();
  const inactiveRows = db.prepare('SELECT id, name, hik_employee_no FROM staff WHERE active = 0').all();
  const inactiveStaffIds = new Set(inactiveRows.map(s => Number(s.id)).filter(Boolean));
  const inactiveEmpNos = new Set(inactiveRows.map(s => String(s.hik_employee_no || '').trim()).filter(Boolean));
  const inactiveNames = new Set(inactiveRows.map(s => String(s.name || '').trim().toUpperCase()).filter(Boolean));
  const lbDate = new Date(`${startIso}T12:00:00`);
  lbDate.setDate(lbDate.getDate() - 7);
  const pad2 = (n) => String(n).padStart(2, '0');
  const lookbackStartIso = !isNaN(lbDate.getTime())
    ? `${lbDate.getFullYear()}-${pad2(lbDate.getMonth() + 1)}-${pad2(lbDate.getDate())}`
    : startIso;
  const allLogs = db.prepare(`
    SELECT * FROM attendance_logs
    WHERE punch_date >= ? AND punch_date <= ?
    ORDER BY punch_time ASC
  `).all(lookbackStartIso, endIso);
  const rawLogs = allLogs.filter(l => l.punch_date >= startIso);

  // Build unified employee directory (all active staff + any extra employee_no seen in logs)
  const empList = [];
  const empByKey = new Map();
  for (const s of staffRows) {
    const key = s.hik_employee_no ? `EMP:${s.hik_employee_no}` : `STAFF:${s.id}`;
    const entry = {
      key,
      staffId: s.id,
      empNo: s.hik_employee_no || String(s.id),
      name: s.name,
      role: s.role || '',
      avatar: s.avatar || '',
      offDay: (s.off_day !== null && s.off_day !== undefined && s.off_day !== '') ? Number(s.off_day) : null
    };
    empList.push(entry);
    empByKey.set(key, entry);
    if (s.hik_employee_no) empByKey.set(`EMP:${s.hik_employee_no}`, entry);
    empByKey.set(`NAME:${String(s.name || '').trim().toUpperCase()}`, entry);
  }

  for (const log of rawLogs) {
    if (
      (log.staff_id && inactiveStaffIds.has(Number(log.staff_id))) ||
      (log.employee_no && inactiveEmpNos.has(String(log.employee_no).trim())) ||
      (log.employee_name && inactiveNames.has(String(log.employee_name).trim().toUpperCase()))
    ) {
      continue;
    }
    const k1 = `EMP:${log.employee_no}`;
    const k2 = `NAME:${String(log.employee_name || '').trim().toUpperCase()}`;
    if (!empByKey.has(k1) && !empByKey.has(k2)) {
      const entry = {
        key: k1,
        staffId: log.staff_id || null,
        empNo: log.employee_no,
        name: log.employee_name || `Employee #${log.employee_no}`,
        role: ''
      };
      empList.push(entry);
      empByKey.set(k1, entry);
      if (log.employee_name) empByKey.set(k2, entry);
    }
  }

  // Group punches by (empKey, punch_date)
  const punchMap = new Map();
  for (const log of rawLogs) {
    const emp = empByKey.get(`EMP:${log.employee_no}`) || empByKey.get(`NAME:${String(log.employee_name || '').trim().toUpperCase()}`);
    if (!emp) continue;
    const pk = `${emp.key}|${log.punch_date}`;
    if (!punchMap.has(pk)) punchMap.set(pk, []);
    punchMap.get(pk).push(log);
  }

  const dates = enumerateDates(startIso, endIso);
  const todayIso = new Date().toISOString().slice(0, 10);
  const effectiveDates = dates.filter(d => d <= todayIso);

  // Auto-detect weekly 10:00 rotational shift across full ISO weeks (even when viewing a single day)
  const lateShiftWeeks = new Set();
  const weekCounts = new Map();
  if (effectiveDates.length > 0) {
    const firstD = new Date(`${effectiveDates[0]}T12:00:00`);
    firstD.setDate(firstD.getDate() - 6);
    const lastD = new Date(`${effectiveDates[effectiveDates.length - 1]}T12:00:00`);
    lastD.setDate(lastD.getDate() + 6);
    const pad2 = (n) => String(n).padStart(2, '0');
    const fmtIso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const scanStart = fmtIso(firstD);
    const scanEndRaw = fmtIso(lastD);
    const scanEnd = scanEndRaw > todayIso ? todayIso : scanEndRaw;

    const weekLogs = db.prepare(`
      SELECT staff_id, employee_no, employee_name, punch_date, punch_time
      FROM attendance_logs
      WHERE punch_date >= ? AND punch_date <= ?
      ORDER BY punch_date ASC, punch_time ASC
    `).all(scanStart, scanEnd);

    const firstPunchByEmpDay = new Map();
    for (const log of weekLogs) {
      const emp = (log.staff_id && empByKey.get(`ST:${log.staff_id}`))
        || empByKey.get(`EMP:${log.employee_no}`)
        || empByKey.get(`NAME:${String(log.employee_name || '').trim().toUpperCase()}`);
      if (!emp) continue;
      const pk = `${emp.key}|${log.punch_date}`;
      if (!firstPunchByEmpDay.has(pk)) {
        firstPunchByEmpDay.set(pk, { emp, dStr: log.punch_date, punchTime: log.punch_time });
      }
    }

    const weekTotalDays = new Map();
    const weekFirstDayInMins = new Map();
    for (const item of firstPunchByEmpDay.values()) {
      const dow = new Date(`${item.dStr}T12:00:00`).getDay();
      if (dow === 0) continue; // Sunday uses sunStartMins
      const inM = parseTimeToMins(String(item.punchTime || '').slice(11, 16));
      if (inM === null) continue;
      const wk = getIsoWeekKey(item.dStr);
      const k = `${item.emp.key}|${wk}`;
      weekTotalDays.set(k, (weekTotalDays.get(k) || 0) + 1);
      if (!weekFirstDayInMins.has(k)) weekFirstDayInMins.set(k, inM);
      if (inM >= 570 && inM <= 630) { // 09:30 - 10:30
        const cnt = (weekCounts.get(k) || 0) + 1;
        weekCounts.set(k, cnt);
        if (cnt >= 2) lateShiftWeeks.add(k);
      }
    }
    // Single-day week (e.g. Monday morning): if only 1 workday logged so far and arrival is 09:40-10:15, treat as 10:00 shift until next workday proves otherwise
    for (const [k, total] of weekTotalDays.entries()) {
      if (total === 1 && !lateShiftWeeks.has(k)) {
        const m = weekFirstDayInMins.get(k);
        if (m >= 580 && m <= 615) lateShiftWeeks.add(k);
      }
    }
  }

  const daily = [];
  const exceptions = [];
  const summaryMap = new Map(empList.map(e => [e.key, {
    staffId: e.staffId,
    empNo: e.empNo,
    name: e.name,
    role: e.role,
    avatar: e.avatar || '',
    offDay: e.offDay,
    workDays: effectiveDates.length,
    presentDays: 0,
    onTimeDays: 0,
    lateDays: 0,
    lateMins: 0,
    absentDays: 0,
    offDays: 0,
    totalHours: 0
  }]));

  // Track which staff worked on each Sunday (for rotational weekday off-day eligibility)
  const sundayWorkedSet = new Set();
  for (const log of allLogs) {
    const dObj = new Date(`${log.punch_date}T12:00:00`);
    if (dObj.getDay() !== 0) continue;
    const emp = empByKey.get(`EMP:${log.employee_no}`) || empByKey.get(`NAME:${String(log.employee_name || '').trim().toUpperCase()}`);
    if (emp) sundayWorkedSet.add(`${emp.key}|${log.punch_date}`);
  }

  // Load manual manager-authorized attendance overrides for the period
  const overrideMap = new Map();
  try {
    const ovRows = db.prepare(`
      SELECT * FROM attendance_overrides
      WHERE override_date >= ? AND override_date <= ?
    `).all(startIso, endIso);
    for (const ov of ovRows) {
      if (ov.emp_no) overrideMap.set(`EMP:${String(ov.emp_no).trim()}|${ov.override_date}`, ov);
      if (ov.staff_id) overrideMap.set(`STAFF:${ov.staff_id}|${ov.override_date}`, ov);
    }
  } catch (_) {}

  // Load company-wide special days / public holidays for the period
  const specialDayMap = new Map();
  try {
    const spRows = db.prepare(`
      SELECT * FROM attendance_special_days
      WHERE special_date >= ? AND special_date <= ?
    `).all(startIso, endIso);
    for (const sp of spRows) {
      if (sp.special_date) specialDayMap.set(String(sp.special_date).trim(), sp);
    }
  } catch (_) {}

  for (const dStr of effectiveDates) {
    const dObj = new Date(`${dStr}T12:00:00`);
    const dow = dObj.getDay();
    const isSunday = dow === 0;
    const spDay = specialDayMap.get(dStr) || null;
    const wk = getIsoWeekKey(dStr);
    let prevSunStr = '';
    if (!isSunday) {
      const sunObj = new Date(dObj);
      sunObj.setDate(sunObj.getDate() - dow);
      prevSunStr = `${sunObj.getFullYear()}-${pad2(sunObj.getMonth() + 1)}-${pad2(sunObj.getDate())}`;
    }
    for (const emp of empList) {
      const punches = punchMap.get(`${emp.key}|${dStr}`) || [];
      const sum = summaryMap.get(emp.key);
      const ov = overrideMap.get(`EMP:${emp.empNo}|${dStr}`) || (emp.staffId ? overrideMap.get(`STAFF:${emp.staffId}|${dStr}`) : null);

      if (ov && ['DAY_OFF', 'HOLIDAY', 'ANNUAL_LEAVE', 'SICK_LEAVE'].includes(ov.status)) {
        sum.offDays += 1;
        daily.push({
          date: dStr,
          empNo: emp.empNo,
          staffId: emp.staffId,
          name: emp.name,
          role: emp.role,
          avatar: emp.avatar || '',
          firstIn: '-',
          lastOut: '-',
          workHours: 0,
          lateMins: 0,
          punchCount: punches.length,
          status: ov.status,
          overrideNote: ov.note || '',
          authorizedBy: ov.authorized_by || ''
        });
        continue;
      }

      if (punches.length === 0) {
        if (ov && (ov.status === 'OFFICIAL_DUTY' || ov.status === 'EXCUSED')) {
          sum.presentDays += 1;
          sum.onTimeDays += 1;
          daily.push({
            date: dStr,
            empNo: emp.empNo,
            staffId: emp.staffId,
            name: emp.name,
            role: emp.role,
            avatar: emp.avatar || '',
            firstIn: '-',
            lastOut: '-',
            workHours: 0,
            lateMins: 0,
            punchCount: 0,
            status: ov.status,
            overrideNote: ov.note || '',
            authorizedBy: ov.authorized_by || ''
          });
          continue;
        }
        if (spDay) {
          sum.offDays += 1;
          daily.push({
            date: dStr,
            empNo: emp.empNo,
            staffId: emp.staffId,
            name: emp.name,
            role: emp.role,
            avatar: emp.avatar || '',
            firstIn: '-',
            lastOut: '-',
            workHours: 0,
            lateMins: 0,
            punchCount: 0,
            status: 'HOLIDAY',
            overrideNote: spDay.note || 'Public Holiday'
          });
          continue;
        }
        const isSundayRest = isSunday;
        const isEarnedWeekdayOff = !isSunday && emp.offDay !== null && emp.offDay === dow && sundayWorkedSet.has(`${emp.key}|${prevSunStr}`);
        if (isSundayRest || isEarnedWeekdayOff) {
          sum.offDays += 1;
          daily.push({
            date: dStr,
            empNo: emp.empNo,
            staffId: emp.staffId,
            name: emp.name,
            role: emp.role,
            avatar: emp.avatar || '',
            firstIn: '-',
            lastOut: '-',
            workHours: 0,
            lateMins: 0,
            punchCount: 0,
            status: 'DAY_OFF'
          });
          continue;
        }
        sum.absentDays += 1;
        const row = {
          date: dStr,
          empNo: emp.empNo,
          staffId: emp.staffId,
          name: emp.name,
          role: emp.role,
          avatar: emp.avatar || '',
          firstIn: '-',
          lastOut: '-',
          workHours: 0,
          lateMins: 0,
          punchCount: 0,
          status: 'ABSENT'
        };
        daily.push(row);
        exceptions.push(row);
        continue;
      }

      const spShiftStartMins = (spDay && spDay.day_type === 'HOLIDAY_SHIFT')
        ? (parseTimeToMins(spDay.shift_start) ?? sunStartMins)
        : null;
      const dayStartMins = spShiftStartMins !== null
        ? spShiftStartMins
        : (isSunday
          ? sunStartMins
          : (lateShiftWeeks.has(`${emp.key}|${wk}`) ? 600 : shiftStartMins));
      const dayGraceMins = (spDay && spDay.day_type === 'HOLIDAY_SHIFT' && spDay.grace_mins !== null && spDay.grace_mins !== undefined && spDay.grace_mins !== '')
        ? Math.max(0, Number(spDay.grace_mins) || 0)
        : graceMins;

      sum.presentDays += 1;
      const firstTime = punches[0].punch_time.slice(11, 16);
      const rawLastTime = punches.length > 1 ? punches[punches.length - 1].punch_time.slice(11, 16) : '-';
      const inMins = parseTimeToMins(firstTime);
      const rawOutMins = rawLastTime !== '-' ? parseTimeToMins(rawLastTime) : null;
      // Ignore accidental duplicate morning punches (< 30 mins apart) as a check-out
      let hasValidOut = (inMins !== null && rawOutMins !== null && (rawOutMins - inMins) >= 30);
      let lastTime = hasValidOut ? rawLastTime : '-';
      let outMins = hasValidOut ? rawOutMins : null;

      // Manager-authorized manual check-out time when staff forgot to scan on exit
      const manualOutTime = ov && /^\d{2}:\d{2}$/.test(String(ov.manual_out_time || '').trim())
        ? String(ov.manual_out_time).trim()
        : '';
      let usedManualOut = false;
      if (!hasValidOut && manualOutTime) {
        const manOutMins = parseTimeToMins(manualOutTime);
        if (manOutMins !== null && (inMins === null || manOutMins > inMins)) {
          hasValidOut = true;
          lastTime = manualOutTime;
          outMins = manOutMins;
          usedManualOut = true;
        }
      }

      const workHours = hasValidOut
        ? Math.round(((outMins - inMins) / 60) * 100) / 100
        : 0;
      sum.totalHours = Math.round((sum.totalHours + workHours) * 100) / 100;

      let lateMins = 0;
      const isExcusedPunch = Boolean(ov && (ov.status === 'OFFICIAL_DUTY' || ov.status === 'EXCUSED'));
      const isFullHolidayPunch = Boolean(spDay && spDay.day_type === 'FULL_HOLIDAY');
      if (!isExcusedPunch && !isFullHolidayPunch && inMins !== null && inMins > (dayStartMins + dayGraceMins)) {
        lateMins = inMins - (dayStartMins + dayGraceMins);
        sum.lateDays += 1;
        sum.lateMins += lateMins;
      } else {
        sum.onTimeDays += 1;
      }

      const status = isExcusedPunch
        ? ov.status
        : (lateMins > 0 ? 'LATE' : (usedManualOut ? 'MANUAL_OUT' : (lastTime === '-' ? 'NO_OUT' : 'ON_TIME')));
      const rowNote = (ov && ov.note)
        ? ov.note
        : (spDay && spDay.note ? `${spDay.note}${spDay.day_type === 'HOLIDAY_SHIFT' && spDay.shift_start ? ` (${spDay.shift_start}${spDay.shift_end ? '-' + spDay.shift_end : ''})` : ''}` : '');
      const row = {
        date: dStr,
        empNo: emp.empNo,
        staffId: emp.staffId,
        name: emp.name,
        role: emp.role,
        avatar: emp.avatar || '',
        firstIn: firstTime,
        lastOut: lastTime,
        workHours,
        lateMins,
        punchCount: punches.length,
        status,
        manualOutTime: manualOutTime,
        overrideNote: rowNote,
        authorizedBy: ov ? (ov.authorized_by || '') : ''
      };
      daily.push(row);
      if (status === 'LATE' || status === 'NO_OUT') exceptions.push(row);
    }
  }

  // Sort daily & exceptions newest date first
  daily.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  exceptions.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  const rawDesc = [...rawLogs].reverse();

  // Today's KPIs
  const todayRows = daily.filter(r => r.date === todayIso);
  const kpis = {
    totalStaff: empList.length,
    presentToday: todayRows.filter(r => !['ABSENT', 'DAY_OFF', 'HOLIDAY', 'ANNUAL_LEAVE', 'SICK_LEAVE'].includes(r.status)).length,
    lateToday: todayRows.filter(r => r.status === 'LATE').length,
    absentToday: todayRows.filter(r => r.status === 'ABSENT').length
  };

  return {
    startIso,
    endIso,
    kpis,
    summary: Array.from(summaryMap.values()),
    daily,
    exceptions,
    raw: rawDesc
  };
}

function styleHeader(row, bg = 'FF1E3A8A') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
  });
}

function styleRow(row, idx) {
  row.height = 20;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { name: 'Calibri', size: 10 };
    cell.alignment = { vertical: 'middle' };
    if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
    };
  });
}

async function generateAttendanceExcel(db, startIso, endIso, cfg, lang = 'en') {
  const isTr = lang === 'tr';
  const rep = buildAttendanceReport(db, startIso, endIso, cfg);
  const wb = new ExcelJS.Workbook();
  wb.created = new Date();

  const statusLabel = (st) => {
    if (st === 'ON_TIME') return isTr ? 'Zamanında' : 'On Time';
    if (st === 'LATE') return isTr ? 'Geç Kaldı' : 'Late';
    if (st === 'NO_OUT') return isTr ? 'Çıkış Yok' : 'No Check-Out';
    if (st === 'DAY_OFF') return isTr ? 'İzinli' : 'Day Off';
    if (st === 'HOLIDAY') return isTr ? 'Resmi Tatil' : 'Public Holiday';
    if (st === 'OFFICIAL_DUTY') return isTr ? 'Dış Görev' : 'Official Duty';
    if (st === 'ANNUAL_LEAVE') return isTr ? 'Yıllık İzin' : 'Annual Leave';
    if (st === 'SICK_LEAVE') return isTr ? 'Raporlu' : 'Sick Leave';
    if (st === 'EXCUSED') return isTr ? 'Mazeretli' : 'Excused';
    if (st === 'MANUAL_OUT') return isTr ? 'Çıkış Tamamlandı' : 'Check-Out Fixed';
    return isTr ? 'Gelmedi' : 'Absent';
  };
  const markOffDayCells = (row, col) => {
    const cell = row.getCell(col);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0369A1' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  };
  const markLateCells = (row, cols) => {
    cols.forEach((c) => {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    });
  };
  const avatarMap = new Map();
  try {
    db.prepare("SELECT id, avatar FROM staff WHERE COALESCE(avatar, '') != ''").all().forEach((st) => {
      avatarMap.set(st.id, String(st.avatar));
    });
  } catch (_) {}

  const minUnit = isTr ? 'dk' : 'min';
  const hrUnit = isTr ? 's' : 'h';
  const minFmt = `#,##0" ${minUnit}"`;
  const hrFmt = `0.0" ${hrUnit}"`;

  // 1. Monthly Summary
  const ws1 = wb.addWorksheet(isTr ? 'Aylik Ozet' : 'Monthly Summary', { views: [{ state: 'frozen', ySplit: 2 }] });
  ws1.columns = [{ width: 10 }, { width: 22 }, { width: 15 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 15 }];
  ws1.mergeCells('A1:J1');
  ws1.getCell('A1').value = `${isTr ? 'PERSONEL DEVAM ÖZETİ' : 'STAFF ATTENDANCE SUMMARY'} (${startIso} → ${endIso})`;
  ws1.getCell('A1').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF1E3A8A' } };
  ws1.getRow(1).height = 24;
  const h1 = ws1.getRow(2);
  (isTr
    ? ['ID', 'PERSONEL ADI', 'GÖREV', 'İŞ GÜNÜ', 'GELDİĞİ GÜN', 'ZAMANINDA', 'GEÇ KALMA', 'GEÇ (DK)', 'GELMEDİĞİ', 'TOPLAM SAAT']
    : ['EMP ID', 'STAFF NAME', 'ROLE', 'WORK DAYS', 'PRESENT', 'ON TIME', 'LATE DAYS', 'LATE (MIN)', 'ABSENT', 'TOTAL HOURS']
  ).forEach((t, i) => { h1.getCell(i + 1).value = t; });
  styleHeader(h1);
  rep.summary.forEach((s, idx) => {
    const r = ws1.addRow([s.empNo, s.name, s.role, s.workDays, s.presentDays, s.onTimeDays, s.lateDays, s.lateMins, s.absentDays, s.totalHours]);
    styleRow(r, idx);
    r.getCell(8).numFmt = minFmt;
    r.getCell(10).numFmt = hrFmt;
  });

  // 2. Daily Attendance
  const ws2 = wb.addWorksheet(isTr ? 'Gunluk Giris Cikis' : 'Daily Attendance', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws2.columns = [{ width: 13 }, { width: 10 }, { width: 22 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 12 }, { width: 16 }, { width: 32 }];
  const h2 = ws2.getRow(1);
  (isTr
    ? ['TARİH', 'ID', 'PERSONEL', 'İLK GİRİŞ', 'SON ÇIKIŞ', 'ÇALIŞMA (SAAT)', 'GEÇ (DK)', 'DURUM', 'NOT / AÇIKLAMA']
    : ['DATE', 'EMP ID', 'STAFF NAME', 'FIRST IN', 'LAST OUT', 'HOURS', 'LATE (MIN)', 'STATUS', 'NOTE / REASON']
  ).forEach((t, i) => { h2.getCell(i + 1).value = t; });
  styleHeader(h2);
  rep.daily.forEach((d, idx) => {
    const r = ws2.addRow([d.date, d.empNo, d.name, d.firstIn, d.lastOut, d.workHours, d.lateMins, statusLabel(d.status), d.overrideNote || '']);
    styleRow(r, idx);
    r.getCell(6).numFmt = hrFmt;
    r.getCell(7).numFmt = minFmt;
    if (d.status === 'LATE') markLateCells(r, [4, 7, 8]);
    else if (d.status === 'DAY_OFF' || d.status === 'HOLIDAY') markOffDayCells(r, 8);
  });

  // 3. Late & Absent
  const ws3 = wb.addWorksheet(isTr ? 'Gec ve Devamsizlik' : 'Late & Absent', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws3.columns = ws2.columns;
  const h3 = ws3.getRow(1);
  (isTr
    ? ['TARİH', 'ID', 'PERSONEL', 'İLK GİRİŞ', 'SON ÇIKIŞ', 'ÇALIŞMA (SAAT)', 'GEÇ (DK)', 'DURUM', 'NOT / AÇIKLAMA']
    : ['DATE', 'EMP ID', 'STAFF NAME', 'FIRST IN', 'LAST OUT', 'HOURS', 'LATE (MIN)', 'STATUS', 'NOTE / REASON']
  ).forEach((t, i) => { h3.getCell(i + 1).value = t; });
  styleHeader(h3, 'FFDC2626');
  rep.exceptions.forEach((d, idx) => {
    const r = ws3.addRow([d.date, d.empNo, d.name, d.firstIn, d.lastOut, d.workHours, d.lateMins, statusLabel(d.status), d.overrideNote || '']);
    styleRow(r, idx);
    r.getCell(6).numFmt = hrFmt;
    r.getCell(7).numFmt = minFmt;
    if (d.status === 'LATE') markLateCells(r, [4, 7, 8]);
    else if (d.status === 'DAY_OFF' || d.status === 'HOLIDAY') markOffDayCells(r, 8);
  });

  // 4+. Individual numbered staff sheets (1 - SHOLA, 2 - FAITH, ...) with clean HR profile header
  for (let sIdx = 0; sIdx < rep.summary.length; sIdx++) {
    const emp = rep.summary[sIdx];
    const safeName = String(emp.name || 'Staff').replace(/[\\/*?:[\]]/g, '').trim().slice(0, 22);
    const sheetTitle = `${sIdx + 1} - ${safeName}`.slice(0, 31);
    const wsInd = wb.addWorksheet(sheetTitle, { views: [{ state: 'frozen', ySplit: 5, activeCell: 'A6' }] });
    wsInd.columns = [{ width: 15 }, { width: 13 }, { width: 13 }, { width: 14 }, { width: 13 }, { width: 17 }, { width: 32 }];

    // Profile card header rows 1..4
    for (let hr = 1; hr <= 4; hr++) {
      wsInd.getRow(hr).height = 20;
      for (let hc = 1; hc <= 7; hc++) {
        const c = wsInd.getRow(hr).getCell(hc);
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        if (hr === 4) {
          c.border = { bottom: { style: 'medium', color: { argb: 'FF1E3A8A' } } };
        }
      }
    }
    wsInd.mergeCells('A1:A4');
    wsInd.mergeCells('B1:G1');
    wsInd.mergeCells('B2:G2');
    wsInd.mergeCells('B3:G3');
    wsInd.mergeCells('B4:G4');

    const cName = wsInd.getCell('B1');
    cName.value = String(emp.name || '').toUpperCase();
    cName.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
    cName.alignment = { vertical: 'middle', horizontal: 'left' };

    const cRole = wsInd.getCell('B2');
    cRole.value = `${emp.role || (isTr ? 'Personel' : 'Staff')}   |   ID: ${emp.empNo}`;
    cRole.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF3B82F6' } };
    cRole.alignment = { vertical: 'middle', horizontal: 'left' };

    const cPeriod = wsInd.getCell('B3');
    cPeriod.value = `${isTr ? 'Dönem' : 'Period'}: ${startIso} → ${endIso}`;
    cPeriod.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
    cPeriod.alignment = { vertical: 'middle', horizontal: 'left' };

    const cSum = wsInd.getCell('B4');
    cSum.value = isTr
      ? `Geldi: ${emp.presentDays}   |   Zamanında: ${emp.onTimeDays}   |   Geç: ${emp.lateDays} (${emp.lateMins} ${minUnit})   |   Gelmedi: ${emp.absentDays}   |   Süre: ${emp.totalHours} ${hrUnit}`
      : `Present: ${emp.presentDays}   |   On Time: ${emp.onTimeDays}   |   Late: ${emp.lateDays} (${emp.lateMins} ${minUnit})   |   Absent: ${emp.absentDays}   |   Hours: ${emp.totalHours} ${hrUnit}`;
    cSum.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF334155' } };
    cSum.alignment = { vertical: 'middle', horizontal: 'left' };

    const rawAvatar = emp.staffId ? avatarMap.get(emp.staffId) : '';
    const mImg = rawAvatar && rawAvatar.match(/^data:image\/(png|jpe?g);base64,(.+)$/i);
    if (mImg) {
      try {
        const ext = mImg[1].toLowerCase() === 'png' ? 'png' : 'jpeg';
        const imgId = wb.addImage({ base64: mImg[2], extension: ext });
        wsInd.addImage(imgId, { tl: { col: 0.05, row: 0.08 }, ext: { width: 98, height: 98 } });
      } catch (_) {}
    } else {
      const cInit = wsInd.getCell('A1');
      cInit.value = (String(emp.name || '?').trim()[0] || '?').toUpperCase();
      cInit.font = { name: 'Calibri', size: 22, bold: true, color: { argb: 'FF1E3A8A' } };
      cInit.alignment = { vertical: 'middle', horizontal: 'center' };
    }

    const hi = wsInd.getRow(5);
    (isTr
      ? ['TARİH', 'İLK GİRİŞ', 'SON ÇIKIŞ', 'ÇALIŞMA (SAAT)', 'GEÇ (DK)', 'DURUM', 'NOT / AÇIKLAMA']
      : ['DATE', 'FIRST IN', 'LAST OUT', 'HOURS', 'LATE (MIN)', 'STATUS', 'NOTE / REASON']
    ).forEach((t, i) => { hi.getCell(i + 1).value = t; });
    styleHeader(hi, 'FF334155');
    const empRows = rep.daily.filter(d => d.empNo === emp.empNo && d.name === emp.name);
    empRows.forEach((d, idx) => {
      const r = wsInd.addRow([d.date, d.firstIn, d.lastOut, d.workHours, d.lateMins, statusLabel(d.status), d.overrideNote || '']);
      styleRow(r, idx);
      r.getCell(4).numFmt = hrFmt;
      r.getCell(5).numFmt = minFmt;
      if (d.status === 'LATE') markLateCells(r, [2, 5, 6]);
      else if (d.status === 'DAY_OFF' || d.status === 'HOLIDAY') markOffDayCells(r, 6);
      r.eachCell({ includeEmpty: true }, (c) => { c.protection = { locked: false }; });
    });
    // Lock only header & profile photo objects; data rows remain directly editable
    await wsInd.protect('', {
      selectLockedCells: false,
      selectUnlockedCells: true,
      objects: false,
      formatCells: true,
      formatColumns: true,
      formatRows: true,
      sort: true,
      autoFilter: true
    });
  }

  return wb.xlsx.writeBuffer();
}

function roleToGroupId(role) {
  const r = String(role || '').trim().toUpperCase();
  if (r.includes('ASSISTANT') || r.includes('ASISTANT')) return 10; // Floor Control
  if (r.includes('SALES') || r.includes('SUPERVISOR')) return 3; // Sales Dept.
  if (r.includes('INSTALL')) return 8; // Installation
  if (r.includes('CLEAN')) return 9; // Cleaning
  if (r === 'MANAGER' || r === 'ADMIN') return 2; // Admin. Dept.
  return 1; // Company
}

async function syncSingleStaffToDevice(cfg, db, staffId, forceDeleteEmpNo = null, _retried = false) {
  if (!cfg || !cfg.ip || !cfg.pass) return { skipped: true };
  try {
    if (forceDeleteEmpNo) {
      const empNo = String(forceDeleteEmpNo).trim();
      if (!empNo || empNo === '1') return { skipped: true, reason: 'protected_admin' };
      await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Delete?format=json', {
        UserInfoDelCond: { EmployeeNoList: [{ employeeNo: empNo }] }
      });
      return { ok: true, deleted: empNo };
    }

    const st = db.prepare('SELECT id, name, role, active, hik_employee_no FROM staff WHERE id = ?').get(Number(staffId));
    if (!st) return { skipped: true };
    const empNo = String(st.hik_employee_no || '').trim();
    if (empNo === '1') return { skipped: true, reason: 'protected_admin' };

    if (!st.active) {
      if (empNo) {
        await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Delete?format=json', {
          UserInfoDelCond: { EmployeeNoList: [{ employeeNo: empNo }] }
        });
        return { ok: true, deleted: empNo };
      }
      return { skipped: true };
    }

    const deviceUsers = await fetchDeviceUsers(cfg);
    const existingDev = empNo ? deviceUsers.find(u => String(u.employeeNo) === empNo) : null;
    if (existingDev) {
      const modPayload = {
        UserInfo: {
          employeeNo: empNo,
          name: String(st.name || '').trim().toUpperCase().slice(0, 32),
          groupId: roleToGroupId(st.role)
        }
      };
      const res = await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Modify?format=json', modPayload);
      return { ok: res.status === 200, modified: empNo, groupId: roleToGroupId(st.role) };
    }
    return await ensureStaffOnDevice(cfg, db, staffId);
  } catch (err) {
    if (!_retried && isNetworkFailure(err)) {
      const healedIp = await autoHealDeviceIp(cfg, db).catch(() => null);
      if (healedIp) {
        return syncSingleStaffToDevice({ ...cfg, ip: healedIp }, db, staffId, forceDeleteEmpNo, true);
      }
    }
    throw err;
  }
}

async function ensureStaffOnDevice(cfg, db, staffId) {
  const st = db.prepare('SELECT id, name, role, hik_employee_no FROM staff WHERE id = ?').get(Number(staffId));
  if (!st) throw new Error('Staff record not found.');

  const deviceUsers = await fetchDeviceUsers(cfg);
  const usedNos = new Set(deviceUsers.map(u => String(u.employeeNo)));
  const byName = new Map();
  let maxNo = 1;
  deviceUsers.forEach(u => {
    const n = parseInt(u.employeeNo, 10);
    if (!Number.isNaN(n) && n >= maxNo) maxNo = n + 1;
    if (u.name) byName.set(String(u.name).trim().toUpperCase(), u);
  });

  let empNo = String(st.hik_employee_no || '').trim();
  if (!empNo) {
    const matched = byName.get(String(st.name || '').trim().toUpperCase());
    if (matched && matched.employeeNo) {
      empNo = String(matched.employeeNo).trim();
    } else {
      let candidate = String(st.id);
      while (usedNos.has(candidate)) {
        maxNo += 1;
        candidate = String(maxNo);
      }
      empNo = candidate;
    }
    db.prepare('UPDATE staff SET hik_employee_no = ? WHERE id = ?').run(empNo, st.id);
  }

  const existingDev = deviceUsers.find(u => String(u.employeeNo) === empNo);
  if (!existingDev) {
    const targetGroupId = roleToGroupId(st.role);
    const payload = {
      UserInfo: {
        employeeNo: empNo,
        name: String(st.name || '').trim().toUpperCase().slice(0, 32),
        userType: 'normal',
        Valid: {
          enable: true,
          beginTime: '2026-01-01T00:00:00',
          endTime: '2036-12-31T23:59:59',
          timeType: 'local'
        },
        groupId: targetGroupId,
        doorRight: '1',
        RightPlan: [{ doorNo: 1, planTemplateNo: '1' }],
        localUIRight: false
      }
    };
    const res = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/UserInfo/Record?format=json', payload);
    if (res.status !== 200) {
      throw new Error(`Could not register ${st.name} on device (HTTP ${res.status}): ${res.body}`);
    }
    if (targetGroupId !== 1) {
      await reqDigest(cfg, 'PUT', '/ISAPI/AccessControl/UserInfo/Modify?format=json', {
        UserInfo: { employeeNo: empNo, groupId: targetGroupId }
      }).catch(() => {});
    }
  }
  return { employeeNo: empNo, staffName: st.name, groupId: roleToGroupId(st.role) };
}

async function captureAndEnrollFingerprint(cfg, db, staffId, fingerNo = 1) {
  const fNo = Math.min(10, Math.max(1, parseInt(fingerNo, 10) || 1));
  const { employeeNo, staffName } = await ensureStaffOnDevice(cfg, db, staffId);

  const capXml = `<?xml version="1.0" encoding="UTF-8"?><CaptureFingerPrintCond version="2.0" xmlns="http://www.isapi.org/ver20/XMLSchema"><fingerNo>${fNo}</fingerNo></CaptureFingerPrintCond>`;
  const capRes = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/CaptureFingerPrint', capXml, 'application/xml', 45000);
  if (capRes.status !== 200) {
    throw new Error(`Fingerprint capture failed (HTTP ${capRes.status}). Make sure the finger is placed on the sensor.`);
  }
  const fingerData = parseXmlTag(capRes.body, 'fingerData');
  const quality = parseInt(parseXmlTag(capRes.body, 'fingerPrintQuality'), 10) || null;
  if (!fingerData) {
    throw new Error('Device did not return fingerprint data. Please try scanning the finger again.');
  }

  const setupPayload = {
    FingerPrintCfg: {
      employeeNo,
      enableCardReader: [1],
      fingerPrintID: fNo,
      fingerType: 'normalFP',
      fingerData
    }
  };
  const setRes = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/FingerPrint/SetUp?format=json', setupPayload, 'application/json', 10000);
  if (setRes.status !== 200) {
    throw new Error(`Failed to save fingerprint to ${staffName} (HTTP ${setRes.status}): ${setRes.body}`);
  }
  return { ok: true, employeeNo, staffName, fingerNo: fNo, quality };
}

async function captureAndEnrollFace(cfg, db, staffId) {
  const { employeeNo, staffName } = await ensureStaffOnDevice(cfg, db, staffId);

  const capXml = `<?xml version="1.0" encoding="UTF-8"?><CaptureFaceDataCond version="2.0" xmlns="http://www.isapi.org/ver20/XMLSchema"><captureInfrared>false</captureInfrared><dataType>url</dataType></CaptureFaceDataCond>`;
  const capRes = await reqDigest(cfg, 'POST', '/ISAPI/AccessControl/CaptureFaceData', capXml, 'application/xml', 45000);
  if (capRes.status !== 200) {
    throw new Error(`Face capture failed (HTTP ${capRes.status}). Look at the terminal camera and try again.`);
  }

  const faceDataUrl = parseXmlTag(capRes.body, 'faceDataUrl');
  if (!faceDataUrl) {
    throw new Error('Device did not return a face capture URL. Please stand in front of the terminal camera and retry.');
  }

  const setupPayload = {
    faceLibType: 'blackFD',
    FDID: '1',
    FPID: employeeNo,
    faceURL: faceDataUrl
  };
  const setRes = await reqDigest(cfg, 'POST', '/ISAPI/Intelligent/FDLib/FDSetUp?format=json', setupPayload, 'application/json', 10000);
  if (setRes.status !== 200) {
    throw new Error(`Failed to save face data for ${staffName} (HTTP ${setRes.status}): ${setRes.body}`);
  }
  return { ok: true, employeeNo, staffName };
}

function checkTcpPort(ip, port, timeoutMs = 350) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let done = false;
    const finish = (open) => {
      if (done) return;
      done = true;
      sock.destroy();
      resolve(open);
    };
    sock.setTimeout(timeoutMs);
    sock.once('connect', () => finish(true));
    sock.once('timeout', () => finish(false));
    sock.once('error', () => finish(false));
    sock.connect(port, ip);
  });
}

function probeHttpBanner(ip, port, isHttps) {
  return new Promise((resolve) => {
    const client = isHttps ? https : http;
    const opts = { host: ip, port, path: '/ISAPI/System/deviceInfo', method: 'GET', timeout: 1500 };
    if (isHttps) opts.rejectUnauthorized = false;
    const req = client.request(opts, (res) => {
      let body = '';
      res.on('data', c => { if (body.length < 1024) body += c; });
      res.on('end', () => {
        const hdrs = JSON.stringify(res.headers || {}).toLowerCase();
        const txt = (body + ' ' + hdrs).toLowerCase();
        const isHik = txt.includes('hikvision') || txt.includes('isapi') || txt.includes('app-webs') || (res.headers['www-authenticate'] || '').includes('Digest');
        resolve({ isHik, status: res.statusCode });
      });
    });
    req.on('timeout', () => { req.destroy(); resolve({ isHik: false }); });
    req.on('error', () => resolve({ isHik: false }));
    req.end();
  });
}

function discoverSadpDevices(timeoutMs = 1800) {
  return new Promise((resolve) => {
    const found = [];
    const seen = new Set();
    const uuid = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
    const probeXml = Buffer.from(
      `<?xml version="1.0" encoding="utf-8"?><Probe><Uuid>${uuid}</Uuid><Types>inquiry</Types></Probe>`,
      'utf8'
    );
    const sockets = [];
    const ifaces = os.networkInterfaces();
    const bindIps = ['0.0.0.0'];
    for (const list of Object.values(ifaces)) {
      for (const info of (list || [])) {
        if (info.family === 'IPv4' && !info.internal && info.address) bindIps.push(info.address);
      }
    }

    for (const bindIp of bindIps) {
      try {
        const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
        sockets.push(sock);
        sock.on('error', () => {});
        sock.on('message', (msg) => {
          const xml = msg.toString('utf8');
          if (!/<ProbeMatch>/i.test(xml)) return;
          const ip = parseXmlTag(xml, 'IPv4Address');
          const sn = parseXmlTag(xml, 'DeviceSN');
          const key = sn || ip;
          if (!ip || seen.has(key)) return;
          seen.add(key);
          const model = parseXmlTag(xml, 'DeviceDescription') || 'Biometric Terminal';
          const dhcp = parseXmlTag(xml, 'DHCP').toLowerCase() === 'true';
          const activated = parseXmlTag(xml, 'Activated').toLowerCase() !== 'false';
          const httpPort = parseXmlTag(xml, 'HttpPort') || '80';
          found.push({
            ip,
            brand: `${model} (SADP)`,
            protocol: `SADP / HTTP:${httpPort}`,
            supported: true,
            sadp: true,
            dhcp,
            activated,
            serialNumber: sn
          });
        });
        sock.bind(0, bindIp, () => {
          try {
            sock.setBroadcast(true);
            sock.setMulticastTTL(4);
            sock.send(probeXml, 0, probeXml.length, 37020, '239.255.255.250');
          } catch (_) {}
        });
      } catch (_) {}
    }

    setTimeout(() => {
      for (const s of sockets) {
        try { s.close(); } catch (_) {}
      }
      resolve(found);
    }, timeoutMs);
  });
}

async function discoverNetworkDevices(knownIp = '') {
  const ifaces = os.networkInterfaces();
  const prefixes = new Set();
  for (const list of Object.values(ifaces)) {
    for (const info of (list || [])) {
      if (info.family === 'IPv4' && !info.internal && info.address) {
        const parts = info.address.split('.');
        if (parts.length === 4) prefixes.add(`${parts[0]}.${parts[1]}.${parts[2]}`);
      }
    }
  }
  const foundMap = new Map();
  const sadpPromise = discoverSadpDevices(1800);
  const inspectIp = async (ip, timeoutMs = 1100) => {
    const [p443, p80, p4370] = await Promise.all([
      checkTcpPort(ip, 443, timeoutMs),
      checkTcpPort(ip, 80, timeoutMs),
      checkTcpPort(ip, 4370, Math.min(800, timeoutMs))
    ]);
    if (p443 || p80) {
      const probe = await probeHttpBanner(ip, p443 ? 443 : 80, p443);
      if (probe.isHik) {
        foundMap.set(`${ip}:hik`, {
          ip,
          brand: 'Biometric Terminal (ISAPI)',
          protocol: p443 ? 'HTTPS:443' : 'HTTP:80',
          supported: true
        });
      }
    }
    if (p4370) {
      foundMap.set(`${ip}:zk`, {
        ip,
        brand: 'ZKTeco / Compatible (Port 4370)',
        protocol: 'TCP:4370',
        supported: false
      });
    }
  };

  const cleanKnown = sanitizeDeviceIp(knownIp);
  if (cleanKnown && /^\d+\.\d+\.\d+\.\d+$/.test(cleanKnown)) {
    await inspectIp(cleanKnown, 1800);
  }

  for (const prefix of prefixes) {
    const ips = [];
    for (let i = 1; i <= 254; i++) ips.push(`${prefix}.${i}`);
    const batchSize = 64;
    for (let i = 0; i < ips.length; i += batchSize) {
      const chunk = ips.slice(i, i + batchSize);
      await Promise.all(chunk.map((ip) => inspectIp(ip, 1100)));
    }
  }

  const sadpList = await sadpPromise;
  for (const sd of sadpList) {
    const key = `${sd.ip}:hik`;
    const existing = foundMap.get(key);
    if (existing) {
      foundMap.set(key, { ...existing, brand: sd.brand, dhcp: sd.dhcp, activated: sd.activated, sadp: true, serialNumber: sd.serialNumber });
    } else {
      foundMap.set(key, sd);
    }
  }
  return Array.from(foundMap.values());
}

function normalizeImportedDate(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const pad = n => String(n).padStart(2, '0');
    return `${val.getFullYear()}-${pad(val.getMonth() + 1)}-${pad(val.getDate())}`;
  }
  const s = String(val).trim();
  const iso = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const dmy = s.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return '';
}

function normalizeImportedTime(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const pad = n => String(n).padStart(2, '0');
    return `${pad(val.getHours())}:${pad(val.getMinutes())}:${pad(val.getSeconds())}`;
  }
  const s = String(val).trim();
  if (!s || s === '-') return '';
  const m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}:${(m[3] || '00').padStart(2, '0')}`;
  return '';
}

async function importAttendanceFile(db, buffer, fileName = '') {
  const wb = new ExcelJS.Workbook();
  const lower = String(fileName || '').toLowerCase();
  if (lower.endsWith('.csv')) {
    const { Readable } = require('node:stream');
    await wb.csv.read(Readable.from(buffer));
  } else {
    await wb.xlsx.load(buffer);
  }

  const staffRows = db.prepare('SELECT id, name, hik_employee_no FROM staff').all();
  const staffByEmpNo = new Map();
  const staffByName = new Map();
  for (const s of staffRows) {
    if (s.hik_employee_no) staffByEmpNo.set(String(s.hik_employee_no).trim(), s);
    if (s.name) staffByName.set(String(s.name).trim().toUpperCase(), s);
  }

  const insertStmt = db.prepare(`
    INSERT INTO attendance_logs (staff_id, employee_no, employee_name, punch_time, punch_date, verify_mode, device_serial)
    VALUES (?, ?, ?, ?, ?, 'excel', 'IMPORT')
    ON CONFLICT(device_serial, punch_time, employee_no) DO NOTHING
  `);

  let imported = 0;
  let skipped = 0;
  let totalRows = 0;

  for (const ws of wb.worksheets) {
    let headerIdx = -1;
    let colMap = {};
    for (let r = 1; r <= Math.min(8, ws.rowCount); r++) {
      const row = ws.getRow(r);
      const map = {};
      row.eachCell((cell, colNum) => {
        const h = String(cell.value || '').trim().toUpperCase();
        if (!h) return;
        if (h === 'ID' || h.includes('EMP') || h.includes('SİCİL')) map.empNo = colNum;
        else if (h.includes('NAME') || h.includes('PERSONEL') || h.includes('STAFF') || h.includes('AD')) map.name = colNum;
        else if (h.includes('ZAMAN') || h.includes('DATETIME') || h.includes('PUNCH TIME') || h.includes('TIMESTAMP')) map.dateTime = colNum;
        else if (h.includes('TARİH') || h.includes('TARIH') || h === 'DATE') map.date = colNum;
        else if (h.includes('FIRST IN') || h.includes('İLK GİRİŞ') || h.includes('GİRİŞ') || h.includes('CHECK IN') || h === 'IN') map.inTime = colNum;
        else if (h.includes('LAST OUT') || h.includes('SON ÇIKIŞ') || h.includes('ÇIKIŞ') || h.includes('CHECK OUT') || h === 'OUT') map.outTime = colNum;
        else if (h.includes('SAAT') || h === 'TIME') map.time = colNum;
      });
      if ((map.name || map.empNo) && (map.dateTime || map.date)) {
        headerIdx = r;
        colMap = map;
        break;
      }
    }
    if (headerIdx === -1) continue;

    for (let r = headerIdx + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const rawName = colMap.name ? String(row.getCell(colMap.name).value || '').trim() : '';
      const rawEmpNo = colMap.empNo ? String(row.getCell(colMap.empNo).value || '').trim() : '';
      if (!rawName && !rawEmpNo) continue;
      totalRows += 1;

      const matched = (rawEmpNo && staffByEmpNo.get(rawEmpNo)) || (rawName && staffByName.get(rawName.toUpperCase())) || null;
      const empNo = rawEmpNo || (matched && (matched.hik_employee_no || String(matched.id))) || rawName.toUpperCase().slice(0, 16);
      const empName = (matched && matched.name) || rawName || `Employee #${empNo}`;
      const staffId = matched ? matched.id : null;

      const punchesToInsert = [];
      if (colMap.dateTime) {
        const dtVal = row.getCell(colMap.dateTime).value;
        const dStr = normalizeImportedDate(dtVal);
        const tStr = normalizeImportedTime(dtVal);
        if (dStr && tStr) punchesToInsert.push({ date: dStr, time: `${dStr} ${tStr}` });
      } else if (colMap.date) {
        const dStr = normalizeImportedDate(row.getCell(colMap.date).value);
        if (dStr) {
          const tIn = colMap.inTime ? normalizeImportedTime(row.getCell(colMap.inTime).value) : (colMap.time ? normalizeImportedTime(row.getCell(colMap.time).value) : '');
          const tOut = colMap.outTime ? normalizeImportedTime(row.getCell(colMap.outTime).value) : '';
          if (tIn) punchesToInsert.push({ date: dStr, time: `${dStr} ${tIn}` });
          if (tOut && tOut !== tIn) punchesToInsert.push({ date: dStr, time: `${dStr} ${tOut}` });
        }
      }

      if (punchesToInsert.length === 0) {
        skipped += 1;
        continue;
      }
      for (const p of punchesToInsert) {
        const res = insertStmt.run(staffId, empNo, empName, p.time, p.date);
        if (res.changes > 0) imported += 1;
      }
    }
  }

  return { ok: true, imported, skipped, totalRows };
}

async function fetchDeviceCredentialsMap(cfg) {
  const map = new Map();
  if (!cfg || !cfg.ip || !cfg.pass) return map;
  try {
    const users = await fetchDeviceUsers(cfg);
    for (const u of users) {
      map.set(String(u.employeeNo || '').trim(), {
        fpCount: Number(u.numOfFP || 0),
        faceCount: Number(u.numOfFace || 0)
      });
    }
  } catch (_) {}
  return map;
}

module.exports = {
  getHikConfig,
  saveHikConfig,
  testConnection,
  syncDeviceTime,
  fetchDeviceUsers,
  pushStaffToDevice,
  pullAttendanceEvents,
  buildAttendanceReport,
  generateAttendanceExcel,
  roleToGroupId,
  syncSingleStaffToDevice,
  ensureStaffOnDevice,
  captureAndEnrollFingerprint,
  captureAndEnrollFace,
  discoverNetworkDevices,
  importAttendanceFile,
  fetchDeviceCredentialsMap,
  sanitizeDeviceIp,
  autoHealDeviceIp
};
