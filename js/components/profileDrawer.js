import { getUser, updateProfile, signOut } from '../state.js';
import { initials } from '../format.js';

export function openProfileDrawer(overlayRoot, { onSignedOut }) {
  const user = getUser();
  overlayRoot.innerHTML = `
    <div class="drawer-backdrop"></div>
    <div class="drawer" role="dialog" aria-label="Profile">
      <div class="drawer-head">
        <span class="eyebrow">Profile</span>
        <button class="drawer-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="big-avatar">${initials(user.name)}</div>
      <label for="drawer-name">Full name</label>
      <input id="drawer-name" class="field" value="${escapeAttr(user.name)}" />
      <label for="drawer-email">Email</label>
      <input id="drawer-email" class="field" type="email" value="${escapeAttr(user.email)}" />
      <p class="error-text" id="drawer-error" style="display:none"></p>
      <div class="drawer-footer">
        <button class="btn btn-primary" id="drawer-save" type="button">Save changes</button>
        <button class="btn btn-ghost" id="drawer-signout" type="button">Sign out</button>
      </div>
    </div>
  `;

  const close = () => {
    overlayRoot.innerHTML = '';
  };

  overlayRoot.querySelector('.drawer-backdrop').addEventListener('click', close);
  overlayRoot.querySelector('.drawer-close').addEventListener('click', close);

  overlayRoot.querySelector('#drawer-save').addEventListener('click', () => {
    const name = overlayRoot.querySelector('#drawer-name').value;
    const email = overlayRoot.querySelector('#drawer-email').value;
    const errorEl = overlayRoot.querySelector('#drawer-error');
    try {
      updateProfile({ name, email });
      close();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = 'block';
    }
  });

  overlayRoot.querySelector('#drawer-signout').addEventListener('click', () => {
    signOut();
    close();
    onSignedOut();
  });
}

function escapeAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}
