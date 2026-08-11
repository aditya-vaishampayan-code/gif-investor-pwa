import { startups } from '../data/startups.js';
import { getRatings } from '../state.js';
import { chevronLeft } from '../components/icons.js';

export function render(container, params, ctx) {
  const ratings = getRatings();
  const ratedCount = Object.keys(ratings).length;

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-link" id="back-btn" type="button">${chevronLeft} Back</button>
    </div>
    <div class="section" style="padding-top:0">
      <p class="eyebrow" style="margin-bottom:8px">Live Now</p>
      <p class="h1">Pitch Night Gala</p>
    </div>
    <div class="gala-stats">
      <div class="stat-pill">
        <div class="num">1</div>
        <div class="lbl">Investors</div>
      </div>
      <div class="stat-pill">
        <div class="num">${ratedCount}/10</div>
        <div class="lbl">Your Picks</div>
      </div>
    </div>
    <div class="section-title">
      <p class="eyebrow">Tonight's Startups</p>
    </div>
    <div>
      ${startups
        .map(
          (s) => `
        <button class="startup-row" data-id="${s.id}" type="button">
          <div class="mono mono-sm" style="background:${s.monoBg};color:${s.monoFg}">${s.monogram}</div>
          <div class="info">
            <div class="name">${s.name}</div>
            <div class="sector">${s.sector}</div>
          </div>
          ${ratings[s.id] ? '<div class="rated-check">✓</div>' : ''}
        </button>`
        )
        .join('')}
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/'));
  container.querySelectorAll('[data-id]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/startup/${el.dataset.id}`));
  });
}
