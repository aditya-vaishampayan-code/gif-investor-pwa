import { api } from '../davos/sync.js';
import { esc, dayKey, dayLabel, eventTime, clockTime, STATUS_LABEL, EVENT_LABEL } from '../davos/util.js';

// AP Globale Davos team view. Read-only: the Google Sheet is where meetings are
// edited; this page shows what the app is serving and flags problems.

const TOKEN_KEY = 'davos_admin_token';
const TABS = [['meetings', 'Meetings'], ['requesters', 'Delegates'], ['ministers', 'Ministers']];
const ui = { tab: 'meetings', day: 'all', status: 'all', minister: 'all', requester: 'all', q: '', open: null };

const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const setToken = (t) => {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
};

export function render(container) {
  if (!getToken()) return drawLogin(container);
  load(container);
}

function drawLogin(container, message = '') {
  container.innerHTML = `
    <div class="login-screen">
      <div class="login-hero">
        <p class="eyebrow eyebrow-on-grad">AP Globale Davos team</p>
        <h1 class="h1">Meetings admin</h1>
        <p class="tagline">${esc(EVENT_LABEL)}</p>
      </div>
      <div class="login-card" style="max-width:420px;width:calc(100% - 44px);margin:0 auto">
        <form id="adm-login" novalidate>
          <label class="field-label" for="adm-pass">Admin passcode</label>
          <input class="field" id="adm-pass" type="password" autocomplete="current-password" required aria-describedby="adm-error" />
          <p class="error-text" id="adm-error" role="alert" ${message ? '' : 'hidden'}>${esc(message)}</p>
          <button class="btn btn-primary btn-compact" type="submit">Open admin</button>
        </form>
      </div>
    </div>`;
  container.querySelector('#adm-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = container.querySelector('#adm-error');
    try {
      const { token } = await api.adminLogin(container.querySelector('#adm-pass').value);
      setToken(token);
      load(container);
    } catch (err) {
      errorEl.textContent = err.status ? err.message : 'Couldn’t reach the server. Check your connection and try again.';
      errorEl.hidden = false;
      const pass = container.querySelector('#adm-pass');
      pass.setAttribute('aria-invalid', String(err.status === 401));
      pass.focus();
    }
  });
}

async function load(container) {
  if (!container.querySelector('.adm')) {
    container.innerHTML = '<div class="center-msg" style="color:var(--on-grad-2)">Loading…</div>';
  }
  try {
    const data = await api.admin(getToken());
    if (location.hash.replace(/^#/, '') !== '/davos-admin') return;
    draw(container, data);
  } catch (err) {
    if (err.status === 401) {
      setToken(null);
      return drawLogin(container, 'Your admin session expired. Please sign in again.');
    }
    container.innerHTML = `<div class="center-msg" style="color:var(--white)">${esc(err.message)}</div>`;
  }
}

function filteredMeetings(data) {
  const q = ui.q.trim().toLowerCase();
  const minister = new Map(data.ministers.map((m) => [m.id, m]));
  const requester = new Map(data.requesters.map((r) => [r.id, r]));
  return data.meetings.filter((m) => {
    if (ui.day !== 'all' && dayKey(m.start) !== ui.day) return false;
    if (ui.status !== 'all' && m.status !== ui.status) return false;
    if (ui.minister !== 'all' && !m.ministerIds.includes(ui.minister)) return false;
    if (ui.requester !== 'all' && !m.requesterIds.includes(ui.requester)) return false;
    if (!q) return true;
    const hay = [
      m.id, m.venue, m.room, m.topic,
      ...m.ministerIds.map((id) => minister.get(id)?.name),
      ...m.ministerIds.map((id) => minister.get(id)?.country),
      ...m.requesterIds.map((id) => requester.get(id)?.name),
      ...m.requesterIds.map((id) => requester.get(id)?.organisation),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

function draw(container, data) {
  const ministerById = new Map(data.ministers.map((m) => [m.id, m]));
  const requesterById = new Map(data.requesters.map((r) => [r.id, r]));
  const conflictIds = new Set(data.conflicts.flatMap((c) => c.meetingIds));
  const days = [...new Set(data.meetings.map((m) => dayKey(m.start)))];
  const count = (s) => data.meetings.filter((m) => m.status === s).length;
  const names = (ids, map) => ids.map((id) => map.get(id)?.name || `${id} (unknown)`).join(', ');
  const meetingById = new Map(data.meetings.map((m) => [m.id, m]));
  const brief = (id) => {
    const m = meetingById.get(id);
    return m ? `${id} (${dayLabel(dayKey(m.start))} ${eventTime(m.start)}–${eventTime(m.end)})` : id;
  };

  const meetings = filteredMeetings(data);
  const q = ui.q.trim().toLowerCase();
  const requesters = data.requesters.filter((r) => !q || [r.name, r.email, r.organisation, r.id].join(' ').toLowerCase().includes(q));
  const ministers = data.ministers.filter((m) => !q || [m.name, m.title, m.country, m.id].join(' ').toLowerCase().includes(q));
  const ministerMeetings = (id) => data.meetings.filter((m) => m.ministerIds.includes(id)).length;

  const select = (id, label, value, options) =>
    `<label class="sr-only" for="${id}">${esc(label)}</label><select class="field" id="${id}">${options.map(([v, l]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const search = (label, placeholder) =>
    `<label class="sr-only" for="adm-q">${esc(label)}</label><input class="field" id="adm-q" type="search" placeholder="${esc(placeholder)}" value="${esc(ui.q)}" />`;

  const meetingsTab = `
    <div class="adm-filters">
      ${search('Search meetings', 'Search minister, delegate, organisation, venue…')}
      ${select('adm-day', 'Day', ui.day, [['all', 'All days'], ...days.map((d) => [d, dayLabel(d, 'long')])])}
      ${select('adm-status', 'Status', ui.status, [['all', 'All statuses'], ['confirmed', 'Confirmed'], ['pending', 'Pending'], ['cancelled', 'Cancelled']])}
      ${select('adm-minister', 'Minister', ui.minister, [['all', 'All ministers'], ...data.ministers.map((m) => [m.id, m.name])])}
      ${ui.requester !== 'all' ? `<button class="adm-tool" id="adm-clear-req" type="button">Delegate: ${esc(requesterById.get(ui.requester)?.name || ui.requester)} · Clear</button>` : ''}
    </div>
    <p class="adm-count" role="status">${meetings.length} of ${data.meetings.length} meetings · select a meeting to see its delegation</p>
    <div class="adm-table-wrap"><table class="adm-table">
      <caption class="sr-only">Meetings</caption>
      <thead><tr><th scope="col">When (CET)</th><th scope="col">Minister</th><th scope="col" class="hide-sm">Venue</th><th scope="col">Delegates</th><th scope="col">Status</th></tr></thead>
      <tbody>
        ${meetings
          .map(
            (m) => `
          <tr class="clickable" data-open="${esc(m.id)}">
            <td><button class="adm-row-toggle" type="button" aria-expanded="${ui.open === m.id}" aria-controls="adm-exp-${esc(m.id)}"><strong>${esc(dayLabel(dayKey(m.start)))}</strong> ${esc(eventTime(m.start))}–${esc(eventTime(m.end))}</button><div class="sub">${esc(m.id)}</div></td>
            <td>${esc(names(m.ministerIds, ministerById))}<div class="sub">${esc(m.topic)}</div></td>
            <td class="hide-sm">${esc(m.venue)}<div class="sub">${esc(m.room)}</div></td>
            <td>${m.requesterIds.length}</td>
            <td><span class="mtg-status mtg-status-${esc(m.status)}">${esc(STATUS_LABEL[m.status])}</span>${conflictIds.has(m.id) ? '<span class="adm-flag">Double booking</span>' : ''}</td>
          </tr>
          ${
            ui.open === m.id
              ? `<tr class="expand" id="adm-exp-${esc(m.id)}"><td colspan="5">
                  <div class="adm-people">${m.requesterIds
                    .map((id) => {
                      const r = requesterById.get(id);
                      return `<span class="adm-person">${esc(r ? `${r.name} · ${r.organisation}` : `${id} (unknown)`)}</span>`;
                    })
                    .join('')}</div>
                  ${m.address ? `<div class="sub" style="margin-top:8px">${esc(m.address)}</div>` : ''}
                  ${m.contactName ? `<div class="sub">Contact: ${esc([m.contactName, m.contactPhone, m.contactEmail].filter(Boolean).join(' · '))}</div>` : ''}
                </td></tr>`
              : ''
          }`
          )
          .join('')}
      </tbody>
    </table></div>`;

  const requestersTab = `
    <div class="adm-filters">${search('Search delegates', 'Search name, email, organisation…')}</div>
    <p class="adm-count" role="status">${requesters.length} of ${data.requesters.length} delegates · access codes are what each person signs in with</p>
    <div class="adm-table-wrap"><table class="adm-table">
      <caption class="sr-only">Delegates</caption>
      <thead><tr><th scope="col">Delegate</th><th scope="col" class="hide-sm">Email</th><th scope="col">Access code</th><th scope="col">Meetings</th></tr></thead>
      <tbody>${requesters
        .map(
          (r) => `
        <tr>
          <td>${esc(r.name)}<div class="sub">${esc(r.organisation)} · ${esc(r.id)}</div></td>
          <td class="hide-sm">${esc(r.email)}</td>
          <td class="code">${esc(r.accessCode || '—')}</td>
          <td>${r.meetingCount ? `<button class="adm-link" type="button" data-req="${esc(r.id)}" aria-label="${r.meetingCount} meetings for ${esc(r.name)}">${r.meetingCount}</button>` : '0'}</td>
        </tr>`
        )
        .join('')}</tbody>
    </table></div>`;

  const ministersTab = `
    <div class="adm-filters">${search('Search ministers', 'Search minister or country…')}</div>
    <div class="adm-table-wrap"><table class="adm-table">
      <caption class="sr-only">Ministers</caption>
      <thead><tr><th scope="col">Minister</th><th scope="col" class="hide-sm">Ministry</th><th scope="col">Meetings</th></tr></thead>
      <tbody>${ministers
        .map(
          (m) => `
        <tr>
          <td>${esc(m.name)}<div class="sub">${esc([m.title, m.country].filter(Boolean).join(' · '))} · ${esc(m.id)}</div></td>
          <td class="hide-sm">${esc(m.ministry)}</td>
          <td><button class="adm-link" type="button" data-min="${esc(m.id)}" aria-label="${ministerMeetings(m.id)} meetings with ${esc(m.name)}">${ministerMeetings(m.id)}</button></td>
        </tr>`
        )
        .join('')}</tbody>
    </table></div>`;

  container.innerHTML = `
    <div class="adm">
      <div class="adm-head">
        <div class="row">
          <div>
            <p class="eyebrow eyebrow-on-grad">AP Globale Davos team</p>
            <h1 class="h1">Meetings admin</h1>
            <p class="src">${data.source === 'google-sheet' ? 'Source: Google Sheet' : 'Source: sample data (no sheet connected yet)'} · synced ${esc(clockTime(data.syncedAt))}${data.stale ? ' · sheet unreachable, showing last good copy' : ''}</p>
          </div>
          <div class="tools">
            <button class="adm-tool" id="adm-refresh" type="button">Refresh</button>
            <button class="adm-tool" id="adm-export" type="button">Export CSV</button>
            <button class="adm-tool ghost" id="adm-signout" type="button">Sign out</button>
          </div>
        </div>
        <div class="adm-stats">
          <div class="adm-stat"><div class="num">${data.meetings.length}</div><div class="lbl">Meetings</div></div>
          <div class="adm-stat"><div class="num">${count('confirmed')}</div><div class="lbl">Confirmed</div></div>
          <div class="adm-stat"><div class="num">${count('pending')}</div><div class="lbl">Pending</div></div>
          <div class="adm-stat"><div class="num">${count('cancelled')}</div><div class="lbl">Cancelled</div></div>
          <div class="adm-stat"><div class="num">${data.requesters.length}</div><div class="lbl">Delegates</div></div>
          <div class="adm-stat"><div class="num">${data.ministers.length}</div><div class="lbl">Ministers</div></div>
        </div>
      </div>
      <div class="adm-body">
        ${
          data.conflicts.length
            ? `<div class="adm-alert warn"><strong>${data.conflicts.length} double booking${data.conflicts.length > 1 ? 's' : ''}</strong>
                <ul>${data.conflicts.map((c) => `<li>${esc(c.person)} (${c.kind}): ${c.meetingIds.map((id) => esc(brief(id))).join(' overlaps ')}</li>`).join('')}</ul></div>`
            : ''
        }
        ${
          data.warnings.length
            ? `<div class="adm-alert warn"><strong>Sheet problems</strong><ul>${data.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`
            : ''
        }
        <div class="adm-alert info">To add or change a meeting, edit the Google Sheet. Changes reach delegates’ phones within about a minute and a half.</div>
        <div class="adm-tabs" role="tablist" aria-label="Admin views">
          ${TABS.map(
            ([k, l]) =>
              `<button class="adm-tab${ui.tab === k ? ' active' : ''}" data-tab="${k}" id="adm-tab-${k}" type="button" role="tab" aria-selected="${ui.tab === k}" aria-controls="adm-panel" tabindex="${ui.tab === k ? 0 : -1}">${l}</button>`
          ).join('')}
        </div>
        <div id="adm-panel" role="tabpanel" aria-labelledby="adm-tab-${ui.tab}">
          ${ui.tab === 'meetings' ? meetingsTab : ui.tab === 'requesters' ? requestersTab : ministersTab}
        </div>
      </div>
    </div>`;

  const redraw = () => draw(container, data);
  const on = (sel, ev, fn) => container.querySelector(sel)?.addEventListener(ev, fn);

  on('#adm-refresh', 'click', () => load(container));
  on('#adm-signout', 'click', () => {
    setToken(null);
    drawLogin(container);
  });
  on('#adm-export', 'click', () => exportCsv(data, ministerById, requesterById));
  on('#adm-q', 'input', (e) => {
    ui.q = e.target.value;
    const pos = e.target.selectionStart;
    redraw();
    const input = container.querySelector('#adm-q');
    input.focus();
    input.setSelectionRange(pos, pos);
  });
  // Every change rebuilds the markup; put keyboard focus back where it was.
  const redrawFocus = (selector) => {
    redraw();
    container.querySelector(selector)?.focus();
  };

  [['#adm-day', 'day'], ['#adm-status', 'status'], ['#adm-minister', 'minister']].forEach(([sel, key]) =>
    on(sel, 'change', (e) => {
      ui[key] = e.target.value;
      redrawFocus(sel);
    })
  );
  on('#adm-clear-req', 'click', () => {
    ui.requester = 'all';
    redrawFocus('#adm-q');
  });
  const selectTab = (key) => {
    ui.tab = key;
    ui.q = '';
    redrawFocus(`#adm-tab-${key}`);
  };
  container.querySelectorAll('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => selectTab(el.dataset.tab));
    el.addEventListener('keydown', (e) => {
      const keys = TABS.map(([k]) => k);
      const i = keys.indexOf(el.dataset.tab);
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      selectTab(keys[(next + keys.length) % keys.length]);
    });
  });
  // The whole row is clickable with a mouse; the button in its first cell is
  // the keyboard and screen-reader control (its click bubbles to the row).
  container.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => {
      const id = el.dataset.open;
      ui.open = ui.open === id ? null : id;
      redrawFocus(`[data-open="${CSS.escape(id)}"] .adm-row-toggle`);
    })
  );
  const drill = (patch) => {
    Object.assign(ui, { tab: 'meetings', requester: 'all', minister: 'all', day: 'all', status: 'all', q: '', open: null }, patch);
    redrawFocus('#adm-tab-meetings');
  };
  container.querySelectorAll('[data-req]').forEach((el) => el.addEventListener('click', () => drill({ requester: el.dataset.req })));
  container.querySelectorAll('[data-min]').forEach((el) => el.addEventListener('click', () => drill({ minister: el.dataset.min })));
}

function exportCsv(data, ministerById, requesterById) {
  const cell = (v) => {
    const s = String(v ?? '');
    // Leading = + - @ would be run as a formula by Excel / Sheets.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = [['Meeting ID', 'Date', 'Start (CET)', 'End (CET)', 'Status', 'Ministers', 'Venue', 'Room', 'Address', 'Topic', 'Delegates', 'Delegate organisations', 'Contact']];
  filteredMeetings(data).forEach((m) => {
    const reqs = m.requesterIds.map((id) => requesterById.get(id));
    rows.push([
      m.id, dayKey(m.start), eventTime(m.start), eventTime(m.end), m.status,
      m.ministerIds.map((id) => ministerById.get(id)?.name || id).join('; '),
      m.venue, m.room, m.address, m.topic,
      reqs.map((r) => r?.name || '').join('; '),
      reqs.map((r) => r?.organisation || '').join('; '),
      [m.contactName, m.contactPhone].filter(Boolean).join(' '),
    ]);
  });
  const blob = new Blob([`﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'davos-meetings.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
