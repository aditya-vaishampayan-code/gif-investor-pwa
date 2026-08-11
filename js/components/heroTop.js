import { getUser } from '../state.js';
import { initials } from '../format.js';
import { openProfileDrawer } from './profileDrawer.js';

export function avatarMarkup() {
  const user = getUser();
  return `<button class="avatar-btn" id="hero-avatar" aria-label="Profile" type="button">${initials(user.name)}</button>`;
}

export function wireAvatar(container, ctx) {
  container.querySelector('#hero-avatar')?.addEventListener('click', () => {
    openProfileDrawer(ctx.overlayRoot, { onSignedOut: () => ctx.navigate('/login') });
  });
}
