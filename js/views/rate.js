import { getStartup } from '../data/startups.js';
import { getRating, lockRating } from '../state.js';
import { amountForScore, formatShort, noteId } from '../format.js';
import { openConfirmModal } from '../components/confirmModal.js';
import { arrowLeft } from '../components/icons.js';
import { avatarMarkup, wireAvatar } from '../components/heroTop.js';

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
        <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
        ${avatarMarkup()}
      </div>
      <p class="rate-name">${startup.name}</p>
      <div class="rate-score">
        <span class="num" id="score-num"></span><span class="of10">/10</span>
      </div>
      <span class="rate-amount-pill" id="amount-label"></span>
      <div class="cash-stack" id="cash-stack"></div>
      <div class="rate-controls">
        <div class="slider-row">
          <span class="end-label">Pass</span>
          <input type="range" class="score-slider" id="score-slider" min="1" max="10" step="1" value="5" aria-label="Investment interest from 1 to 10" />
          <span class="end-label">All In</span>
        </div>
        <button class="btn btn-primary" id="lock-btn" type="button">Lock it in</button>
      </div>
    </div>
  `;

  const scoreNumEl = container.querySelector('#score-num');
  const amountLabelEl = container.querySelector('#amount-label');
  const stackEl = container.querySelector('#cash-stack');
  const sliderEl = container.querySelector('#score-slider');

  function updateUI() {
    scoreNumEl.textContent = score;
    amountLabelEl.textContent = formatShort(amountForScore(score));
    sliderEl.value = score;

    const amt = amountForScore(score);
    stackEl.innerHTML = `
      <div class="cash-note">
        <div class="row1">
          <span class="amt-sm">${formatShort(amt)}</span>
          <span class="label">Forum Note · Series II</span>
        </div>
        <div class="amt-big"><span class="sym">$</span><span class="num">${amt}</span></div>
        <div class="foot">
          <span>${noteId(score - 1)}</span>
          <span>GIF · ${score}</span>
        </div>
      </div>`;
  }

  sliderEl.addEventListener('input', () => {
    score = Number(sliderEl.value);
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
        container.innerHTML = `
          <div class="invested-screen">
            <span class="invested-dot"></span>
            <p class="eyebrow eyebrow-on-grad">Invested</p>
            <div class="invested-score">
              <span class="num">${score}</span><span class="of10">/10</span>
            </div>
            <p class="invested-amt">${formatShort(amountForScore(score))}</p>
          </div>
        `;
        setTimeout(() => ctx.navigate(`/startup/${id}`), 1400);
      },
    });
  });

  wireAvatar(container, ctx);
  updateUI();
}
