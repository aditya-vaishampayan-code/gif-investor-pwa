import { startups } from '../data/startups.js';
import { getRatings } from '../state.js';
import { arrowLeft } from '../components/icons.js';

export function render(container, params, ctx) {
  const ratings = getRatings();

  const rows = startups
    .map((s) => {
      const mine = ratings[s.id];
      const raterCount = s.seed.raterCount + (mine ? 1 : 0);
      const totalScore = s.seed.avgScore * s.seed.raterCount + (mine ? mine.score : 0);
      const avgScore = Math.round((totalScore / raterCount) * 10) / 10;
      return { ...s, avgScore, raterCount };
    })
    .sort((a, b) => b.avgScore - a.avgScore);

  const totalRaters = Math.max(...startups.map((s) => s.seed.raterCount)) + 1;

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
    </div>
    <div class="section-title on-grad" style="padding-top:0">
      <p class="h1">Live Leaderboard</p>
      <p class="muted" style="margin-top:6px;font-size:13px;color:var(--on-grad-2)">State of the room.</p>
    </div>
    <div class="raters-strip">
      <div class="num">${totalRaters}</div>
      <div class="lbl">Raters</div>
    </div>
    <div>
      ${rows
        .map(
          (s, i) => `
        <div class="lb-row">
          <span class="rank">${i + 1}</span>
          <div class="info">
            <div class="name">${s.name}</div>
            <div class="sector">${s.sector}</div>
          </div>
          <div class="score-box">
            <div class="score">${s.avgScore}</div>
            <div class="raters">${s.raterCount} raters</div>
          </div>
        </div>`
        )
        .join('')}
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/'));
}
