import { getUser } from '../state.js';
import { getSession, getCache, getUnseen, clearDavos, alertsOn, setAlerts } from '../davos/store.js';
import { signIn, refresh, enableAlerts } from '../davos/sync.js';
import { esc, dayKey, dayLabel, timeRange, eventTime, ministerLine, clockTime, STATUS_LABEL, EVENT_LABEL } from '../davos/util.js';
import { downloadIcs } from '../davos/ics.js';

let selectedDay = 'all';
let mountSeq = 0;

export function render(container, params, ctx) {
  const mount = ++mountSeq;
  const alive = () => mount === mountSeq && location.hash.replace(/^#/, '') === '/meetings';

  // Everything the schedule's markup depends on. The minute-by-minute poll only
  // rebuilds the page when this changes, so focus and reading position survive.
  let lastKey = null;
  const renderKey = (state) =>
    JSON.stringify([!!getSession(), getCache()?.version, Object.keys(getUnseen()).sort(), !!state.error || navigator.onLine === false, selectedDay]);

  const draw = (state = {}) => {
    if (!alive()) return;
    lastKey = renderKey(state);
    if (!getSession()) drawGate(container, ctx, state.message, draw);
    else drawSchedule(container, ctx, state, draw);
  };

  const onUpdated = (e) => {
    if (!alive()) return cleanup();
    const state = { error: e.detail?.ok === false ? e.detail.error : null };
    if (renderKey(state) === lastKey) {
      const sync = container.querySelector('#davos-sync');
      const cache = getCache();
      if (sync && cache) sync.textContent = syncText(cache);
      return;
    }
    draw(state);
  };
  const onSignedOut = (e) => {
    if (!alive()) return cleanup();
    draw({ message: e.detail?.message });
  };
  function cleanup() {
    window.removeEventListener('davos:updated', onUpdated);
    window.removeEventListener('davos:signedout', onSignedOut);
  }
  window.addEventListener('davos:updated', onUpdated);
  window.addEventListener('davos:signedout', onSignedOut);

  draw({ loading: !getCache() && !!getSession() });
  if (getSession()) refresh().catch(() => {});
}

const syncText = (cache) => `Last updated ${clockTime(cache.fetchedAt)} · refreshes every minute while the app is open`;

function header(subtitle) {
  return `
    <div class="section-title on-grad">
      <h1 class="h1">Davos Meetings</h1>
      <p class="muted" style="margin-top:6px;font-size:0.8125rem">${esc(subtitle)}</p>
    </div>`;
}

function drawGate(container, ctx, message, redraw) {
  const user = getUser();
  container.innerHTML = `
    ${header(EVENT_LABEL)}
    <div class="login-card davos-gate">
      <h2 class="h3" style="margin-bottom:6px">See your meetings</h2>
      <p class="muted" style="font-size:0.8125rem;line-height:1.55;margin-bottom:18px">
        Use the email and access code the AP Globale Davos team sent you. Only meetings you are invited to are shown.
      </p>
      <form id="davos-gate-form" novalidate>
        <label class="field-label" for="davos-email">Email</label>
        <input class="field" id="davos-email" type="email" autocomplete="email" inputmode="email" required aria-describedby="davos-gate-error" value="${esc(user?.email || '')}" />
        <label class="field-label" for="davos-code">Access code</label>
        <input class="field" id="davos-code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required aria-describedby="davos-gate-error" placeholder="e.g. AP-7K2Q9X" />
        <p class="error-text" id="davos-gate-error" role="alert" ${message ? '' : 'hidden'}>${esc(message || '')}</p>
        <button class="btn btn-primary btn-compact" type="submit" id="davos-gate-submit">View my meetings</button>
      </form>
    </div>
    <p class="davos-footnote">Lost your code? Contact the AP Globale Davos team.</p>
  `;

  const form = container.querySelector('#davos-gate-form');
  const errorEl = container.querySelector('#davos-gate-error');
  const submit = container.querySelector('#davos-gate-submit');
  const emailEl = container.querySelector('#davos-email');
  const codeEl = container.querySelector('#davos-code');
  const showError = (text, fields) => {
    errorEl.textContent = text;
    errorEl.hidden = false;
    [emailEl, codeEl].forEach((f) => f.setAttribute('aria-invalid', String(fields.includes(f))));
    (fields[0] || codeEl).focus();
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailEl.value.trim();
    const code = codeEl.value.trim();
    if (!email || !code) {
      showError('Enter your email and access code.', [!email && emailEl, !code && codeEl].filter(Boolean));
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Checking…';
    try {
      await signIn(email, code);
      redraw();
    } catch (err) {
      showError(
        err.status ? err.message : 'Couldn’t reach the server. Check your connection and try again.',
        err.status === 401 ? [codeEl, emailEl] : []
      );
      submit.disabled = false;
      submit.textContent = 'View my meetings';
    }
  });
}

function statusTag(m) {
  return `<span class="mtg-status mtg-status-${esc(m.status)}">${esc(STATUS_LABEL[m.status] || m.status)}</span>`;
}

function changeTag(kind) {
  if (!kind) return '';
  const label = { new: 'New', updated: 'Updated', cancelled: 'Just cancelled' }[kind] || 'Updated';
  return `<span class="mtg-change">${label}</span>`;
}

function nextMeeting(meetings) {
  const now = Date.now();
  return meetings.find((m) => m.status !== 'cancelled' && new Date(m.end).getTime() > now) || null;
}

function drawSchedule(container, ctx, state, redraw) {
  const session = getSession();
  const cache = getCache();
  const meetings = cache?.meetings || [];
  const unseen = getUnseen();
  const requester = session.requester || {};

  if (state.loading) {
    container.innerHTML = `${header(EVENT_LABEL)}<div class="center-msg" style="color:var(--on-grad-2)">Loading your meetings…</div>`;
    return;
  }

  const days = [...new Set(meetings.map((m) => dayKey(m.start)))];
  if (selectedDay !== 'all' && !days.includes(selectedDay)) selectedDay = 'all';
  const shown = selectedDay === 'all' ? meetings : meetings.filter((m) => dayKey(m.start) === selectedDay);
  const groups = days
    .filter((d) => selectedDay === 'all' || d === selectedDay)
    .map((d) => ({ day: d, items: shown.filter((m) => dayKey(m.start) === d) }));

  const active = meetings.filter((m) => m.status !== 'cancelled');
  const next = nextMeeting(meetings);
  const offline = navigator.onLine === false || state.error;
  const notifSupported = 'Notification' in window;
  const notifOn = alertsOn() && notifSupported && Notification.permission === 'granted';

  container.innerHTML = `
    ${header(`${EVENT_LABEL} · ${active.length} meeting${active.length === 1 ? '' : 's'}`)}
    <div class="davos-account">
      <div class="who">
        <span class="name">${esc(requester.name || '')}</span>
        ${requester.organisation ? `<span class="org">${esc(requester.organisation)}</span>` : ''}
      </div>
      <button class="davos-link" id="davos-signout" type="button">Sign out</button>
    </div>
    ${
      offline && cache
        ? `<div class="davos-banner">Offline: showing your schedule as saved at ${esc(clockTime(cache.fetchedAt))}.</div>`
        : ''
    }
    ${
      next
        ? `
    <button class="ticket-hero next-up" data-id="${esc(next.id)}" type="button">
      <div class="head">
        <span class="live-row"><span class="live-dot"></span><span class="status-label">NEXT MEETING</span></span>
        ${statusTag(next)}
      </div>
      <p class="name">${esc(ministerLine(next))}</p>
      <p class="sub">${esc(next.ministers.map((x) => [x.title, x.country].filter(Boolean).join(', ')).join(' · '))}</p>
      <div class="next-grid">
        <div><p class="lbl">WHEN</p><p class="val">${esc(dayLabel(dayKey(next.start)))} · ${esc(timeRange(next).davos)} ${esc(timeRange(next).davosZone)}</p>
          ${timeRange(next).local ? `<p class="detail">${esc(timeRange(next).local)} your time</p>` : ''}</div>
        <div><p class="lbl">WHERE</p><p class="val">${esc(next.venue)}</p>${next.room ? `<p class="detail">${esc(next.room)}</p>` : ''}</div>
      </div>
    </button>`
        : ''
    }
    ${
      days.length > 1
        ? `
    <div class="day-chips" role="group" aria-label="Show meetings for">
      ${[['all', 'All days', 'All'], ...days.map((d) => [d, dayLabel(d, 'long'), dayLabel(d)])]
        .map(
          ([key, full, short]) =>
            `<button class="day-chip${selectedDay === key ? ' active' : ''}" data-day="${key}" type="button" aria-pressed="${selectedDay === key}" aria-label="${esc(full)}">${esc(short)}</button>`
        )
        .join('')}
    </div>`
        : ''
    }
    ${
      meetings.length === 0
        ? `<div class="empty-state"><h2 class="h2">No meetings yet</h2><p>The AP Globale Davos team is still lining up your meetings. They’ll appear here as soon as they’re scheduled.</p></div>`
        : groups
            .map(
              (g) => `
      <h2 class="eyebrow eyebrow-on-grad davos-day">${esc(dayLabel(g.day, 'long'))}</h2>
      <div class="agenda-timeline davos-timeline">
        ${g.items
          .map((m) => {
            const t = timeRange(m);
            return `
          <button class="agenda-item meeting-item${m.status === 'cancelled' ? ' is-cancelled' : ''}" data-id="${esc(m.id)}" type="button">
            <span class="agenda-time-pill">${esc(eventTime(m.start))}<small>CET</small></span>
            <span class="content">
              <span class="title">${esc(ministerLine(m))}</span>
              <span class="desc">${esc(m.ministers.map((x) => [x.title, x.country].filter(Boolean).join(', ')).join(' · '))}</span>
              <span class="desc">${esc([m.venue, m.room].filter(Boolean).join(' · '))}</span>
              ${t.local ? `<span class="desc local-time">${esc(t.local)} your time</span>` : ''}
              <span class="tag-line">${statusTag(m)}${changeTag(unseen[m.id])}</span>
            </span>
          </button>`;
          })
          .join('')}
      </div>`
            )
            .join('')
    }
    <div class="davos-actions">
      ${active.length ? `<button class="btn btn-primary" id="davos-ics-all" type="button">Add all to calendar</button>` : ''}
      ${
        notifSupported
          ? `<button class="btn btn-outline" id="davos-alerts" type="button" aria-pressed="${notifOn}" aria-describedby="davos-alerts-note">${notifOn ? 'Change alerts on · Turn off' : 'Alert me when a meeting changes'}</button>
             <p class="davos-sync" id="davos-alerts-note">${
               state.alertsBlocked
                 ? 'Notifications are blocked for this app. Allow them in your browser or phone settings, then try again.'
                 : 'Alerts arrive while the app is open or running in the background.'
             }</p>`
          : ''
      }
      <p class="davos-sync" id="davos-sync">${cache ? esc(syncText(cache)) : ''}</p>
    </div>
  `;

  // Rebuilding the markup drops focus; put it back on the control that was used.
  const redrawKeeping = (selector, next = {}) => {
    redraw(next);
    container.querySelector(selector)?.focus();
  };

  container.querySelector('#davos-signout').addEventListener('click', () => {
    clearDavos();
    redrawKeeping('#davos-email');
  });
  container.querySelectorAll('[data-id]').forEach((el) =>
    el.addEventListener('click', () => ctx.navigate(`/meetings/${encodeURIComponent(el.dataset.id)}`))
  );
  container.querySelectorAll('[data-day]').forEach((el) =>
    el.addEventListener('click', () => {
      selectedDay = el.dataset.day;
      redrawKeeping(`[data-day="${selectedDay}"]`);
    })
  );
  container.querySelector('#davos-ics-all')?.addEventListener('click', () => downloadIcs(active, 'davos-meetings.ics'));
  container.querySelector('#davos-alerts')?.addEventListener('click', async () => {
    if (notifOn) {
      setAlerts(false);
      return redrawKeeping('#davos-alerts');
    }
    const result = await enableAlerts();
    if (result === 'granted') setAlerts(true);
    redrawKeeping('#davos-alerts', { alertsBlocked: result === 'denied' });
  });
}
