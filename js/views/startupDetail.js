import { getStartup } from '../data/startups.js';
import { getRating } from '../state.js';
import { amountForScore, formatShort, initials, moodForSector } from '../format.js';
import { arrowLeft } from '../components/icons.js';
import { avatarMarkup, wireAvatar } from '../components/heroTop.js';

export function render(container, { id }, ctx) {
  const startup = getStartup(id);
  if (!startup) {
    container.innerHTML = '<div class="center-msg">Startup not found.</div>';
    return;
  }
  const rating = getRating(id);

  container.innerHTML = `
    <div class="detail-hero-photo">
      <div class="photo ${moodForSector(startup.sector)}" style="height:260px"></div>
      <div class="gala-hero-top">
        <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
        ${avatarMarkup()}
      </div>
      <div class="tag-row">
        <span class="tag">${startup.sector}</span>
        <span class="tag">${startup.metrics.stage}</span>
      </div>
      <div class="titles">
        <p class="h1">${startup.name}</p>
        <p class="tagline">${startup.tagline}</p>
      </div>
    </div>
    <div class="detail-body">
      <div class="detail-meta">
        <span><span class="dot"></span>Tonight, Forum II</span>
        <span><span class="ring"></span>${startup.metrics.ask} ask</span>
      </div>
      <div class="section">
        <p class="description">${startup.description}</p>

        <p class="eyebrow" style="margin:20px 0 12px">The Lineup</p>
        ${startup.founders
          .map(
            (f, i) => `
          <div class="founder-row">
            <div class="mono mono-sm" style="background:${i % 2 === 0 ? 'var(--orange-text)' : 'var(--ink)'};color:#fff">${initials(f.name)}</div>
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
            <p class="fine">Ratings are final.</p>
          </div>`
            : `
          <button class="btn btn-primary" id="rate-btn" type="button">Rate this startup →</button>`
        }
      </div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/gala'));
  container.querySelector('#rate-btn')?.addEventListener('click', () => ctx.navigate(`/rate/${startup.id}`));
  wireAvatar(container, ctx);
}
