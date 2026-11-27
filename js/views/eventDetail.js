import { events } from '../data/events.js';
import { initials } from '../format.js';
import { arrowLeft } from '../components/icons.js';
import { avatarMarkup, wireAvatar } from '../components/heroTop.js';

export function render(container, { slug }, ctx) {
  const event = events[slug];
  if (!event) {
    container.innerHTML = '<div class="center-msg">Event not found.</div>';
    return;
  }

  container.innerHTML = `
    <div class="detail-hero-photo">
      <div class="photo photo-mood-night" style="height:260px"></div>
      <div class="gala-hero-top">
        <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
        ${avatarMarkup()}
      </div>
      <div class="event-badges">
        <span class="event-badge">Coming Soon</span>
        <span class="event-badge">${event.dateLabel}</span>
      </div>
      <div class="titles">
        <p class="h1">${event.titleLines.join(' ')}</p>
      </div>
    </div>
    <div class="detail-body">
      <div class="section" style="padding-top:20px">
        <p class="description">${event.description}</p>

        <div class="info-card-pair">
          <div class="info-card">
            <p class="lbl">Venue</p>
            <p class="val">${event.venue.name}</p>
            <p class="detail">${event.venue.detail}</p>
          </div>
          <div class="info-card">
            <p class="lbl">Format</p>
            <p class="val">${event.format.name}</p>
            <p class="detail">${event.format.detail}</p>
          </div>
        </div>

        ${
          event.lineup.length
            ? `
        <p class="eyebrow" style="margin:22px 0 4px">Confirmed Lineup</p>
        ${event.lineup
          .map(
            (l, i) => `
          <div class="lineup-row">
            <div class="mono mono-sm" style="background:${i % 2 === 0 ? 'var(--orange-text)' : 'var(--ink)'};color:#fff">${initials(l.name)}</div>
            <div class="info">
              <div class="name">${l.name}</div>
              <div class="stage">${l.stage}</div>
            </div>
          </div>`
          )
          .join('')}
      `
            : ''
        }

        <div class="ready-box">
          <p class="msg">${event.readyMessage}</p>
          <p class="code">${event.gateCode}</p>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => history.back());
  wireAvatar(container, ctx);
}
