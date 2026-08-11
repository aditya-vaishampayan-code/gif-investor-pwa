import { getStartup } from '../data/startups.js';
import { getRating, lockRating } from '../state.js';
import { amountForScore, formatShort, formatFull, noteId } from '../format.js';
import { openConfirmModal } from '../components/confirmModal.js';
import { chevronLeft } from '../components/icons.js';

export function render(container, { id }, ctx) {
  const startup = getStartup(id);
  if (!startup) {
    container.innerHTML = '<div class="center-msg">Startup not found.</div>';
    return;
  }
  if (getRating(id)) {
    ctx.navigate(`/startup/${id}`);
    return;
  }

  let score = 5;

  container.innerHTML = `
    <div class="rate-screen">
      <div class="rate-top">
        <button class="back-link" id="back-btn" type="button">${chevronLeft} Back</button>
      </div>
      <p class="rate-name">${startup.name}</p>
      <div class="rate-score">
        <span class="num" id="score-num"></span><span class="of10">/10</span>
      </div>
      <p class="rate-amount" id="amount-label"></p>
      <div class="note-stack" id="note-stack"></div>
      <div class="rate-controls">
        <div class="slider-row">
          <input type="range" class="score-slider" id="score-slider" min="1" max="10" step="1" value="5" aria-label="Investment interest from 1 to 10" />
        </div>
        <div class="quick-row">
          <button class="quick-btn" id="pass-btn" type="button">Pass</button>
          <button class="quick-btn" id="allin-btn" type="button">All in</button>
        </div>
        <button class="btn btn-primary" id="lock-btn" type="button">Lock it in</button>
      </div>
    </div>
  `;

  const scoreNumEl = container.querySelector('#score-num');
  const amountLabelEl = container.querySelector('#amount-label');
  const stackEl = container.querySelector('#note-stack');
  const sliderEl = container.querySelector('#score-slider');

  function updateUI() {
    scoreNumEl.textContent = score;
    amountLabelEl.textContent = formatShort(amountForScore(score));
    sliderEl.value = score;

    let cards = '';
    for (let i = 1; i <= score; i++) {
      const amt = amountForScore(i);
      cards += `
        <div class="note-card">
          <div class="row1">
            <span class="dollar">$</span>
            <span class="amt-num">${amt}</span>
            <span class="amt-full">${formatFull(amt)}</span>
          </div>
          <div class="note-meta">
            <span>Forum Note · Series II</span>
            <span>${noteId(i - 1)}</span>
          </div>
          <div class="note-meta">
            <span></span>
            <span>GIF · ${i}</span>
          </div>
        </div>`;
    }
    stackEl.innerHTML = cards;
  }

  sliderEl.addEventListener('input', () => {
    score = Number(sliderEl.value);
    updateUI();
  });

  container.querySelector('#pass-btn').addEventListener('click', () => {
    score = 1;
    updateUI();
  });
  container.querySelector('#allin-btn').addEventListener('click', () => {
    score = 10;
    updateUI();
  });

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate(`/startup/${id}`));

  container.querySelector('#lock-btn').addEventListener('click', () => {
    openConfirmModal(ctx.overlayRoot, {
      name: startup.name,
      score,
      amountLabel: formatShort(amountForScore(score)),
      onConfirm: () => {
        lockRating(id, score);
        ctx.navigate(`/startup/${id}`);
      },
    });
  });

  updateUI();
}
