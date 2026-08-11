import { initials } from '../format.js';

export function renderTopBar(container, { user, onProfileClick }) {
  container.hidden = false;
  container.innerHTML = `
    <div class="brand">
      <div class="word">GIF II</div>
      <div class="sub">GLOBAL IMPACT FORUM II</div>
    </div>
    <button class="avatar-btn" aria-label="Profile" type="button">${initials(user.name)}</button>
  `;
  container.querySelector('.avatar-btn').addEventListener('click', onProfileClick);
}

export function hideTopBar(container) {
  container.hidden = true;
  container.innerHTML = '';
}
