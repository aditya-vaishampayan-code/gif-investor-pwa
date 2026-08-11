import { startups } from '../data/startups.js';
import { getRatings } from '../state.js';
import { amountForScore, formatShort, moodForSector, galaSlot } from '../format.js';
import { arrowLeft } from '../components/icons.js';
import { avatarMarkup, wireAvatar } from '../components/heroTop.js';

export function render(container, params, ctx) {
  const ratings = getRatings();
  const ratedCount = Object.keys(ratings).length;
  const picks = Object.entries(ratings)
    .map(([id, r]) => ({ startup: startups.find((s) => s.id === id), ...r }))
    .filter((p) => p.startup);
  const total = picks.reduce((sum, p) => sum + amountForScore(p.score), 0);

  container.innerHTML = `
    <div class="gala-hero">
      <div class="photo photo-mood-hall"></div>
      <div class="gala-hero-top">
        <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
        ${avatarMarkup()}
      </div>
      <div class="gala-hero-bottom">
        <span class="live-tag"><span class="dot"></span>LIVE NOW</span>
        <p class="h1">Pitch Night Gala</p>
      </div>
    </div>
    <div class="gala-stats">
      <div class="stat-pill"><div class="num">1</div><div class="lbl">Investors</div></div>
      <div class="stat-pill"><div class="num">${ratedCount}/10</div><div class="lbl">Your Picks</div></div>
    </div>
    ${
      picks.length
        ? `
    <div class="portfolio-summary">
      <div class="head"><span>Your Portfolio</span><span>${formatShort(total)}</span></div>
      ${picks
        .map((p) => `<div class="row"><span>${p.startup.name}</span><span>${p.score}/10</span></div>`)
        .join('')}
    </div>`
        : ''
    }
    <div class="startups-title">
      <p class="eyebrow eyebrow-on-grad">Tonight's Startups</p>
    </div>
    <div>
      ${startups
        .map(
          (s, i) => `
        <button class="startup-card" data-id="${s.id}" type="button">
          <div class="photo ${moodForSector(s.sector)}">
            <span class="time-badge">${galaSlot(i)}</span>
            ${ratings[s.id] ? '<span class="rated-check">✓</span>' : ''}
            <div class="caption">
              <div class="name">${s.name}</div>
              <div class="sector">${s.sector}</div>
            </div>
          </div>
        </button>`
        )
        .join('')}
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/'));
  container.querySelectorAll('[data-id]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/startup/${el.dataset.id}`));
  });
  wireAvatar(container, ctx);
}
