import { getStartup } from '../data/startups.js';
import { getRating } from '../state.js';
import { amountForScore, formatShort, initials } from '../format.js';
import { chevronLeft } from '../components/icons.js';

export function render(container, { id }, ctx) {
  const startup = getStartup(id);
  if (!startup) {
    container.innerHTML = '<div class="center-msg">Startup not found.</div>';
    return;
  }
  const rating = getRating(id);

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-link" id="back-btn" type="button">${chevronLeft} Back</button>
    </div>
    <div class="detail-hero">
      <div class="tag-row">
        <span class="tag">${startup.sector}</span>
        <span class="tag">${startup.metrics.stage}</span>
      </div>
      <p class="h1">${startup.name}</p>
      <p class="tagline">${startup.tagline}</p>
    </div>
    <div class="section" style="padding-top:0">
      <div class="detail-meta">
        <span>Tonight, Forum II</span>
        <span class="ask">${startup.metrics.ask} ask</span>
      </div>
      <p class="description">${startup.description}</p>

      <p class="eyebrow" style="margin-bottom:12px">The Lineup</p>
      ${startup.founders
        .map(
          (f) => `
        <div class="founder-row">
          <div class="mono mono-sm" style="background:${startup.monoBg};color:${startup.monoFg}">${initials(f.name)}</div>
          <div class="info">
            <div class="name">${f.name}</div>
            <div class="role">${f.role}</div>
          </div>
        </div>`
        )
        .join('')}

      <p class="eyebrow" style="margin:20px 0 12px">The Numbers</p>
      <div class="numbers-box">
        <p class="traction">${startup.metrics.traction}</p>
        <span class="details-link">Details ↗</span>
      </div>

      ${
        rating
          ? `
        <div class="locked-banner">
          <p class="eyebrow">Interest Locked</p>
          <p class="score">${rating.score}/10</p>
          <p class="amt">${formatShort(amountForScore(rating.score))}</p>
        </div>`
          : `
        <button class="btn btn-primary" id="rate-btn" type="button">Rate this startup →</button>`
      }
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/gala'));
  container.querySelector('#rate-btn')?.addEventListener('click', () => ctx.navigate(`/rate/${startup.id}`));
}
