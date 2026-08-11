import { getUser, updateProfile, signOut } from '../state.js';
import { initials } from '../format.js';
import { tickets } from '../data/tickets.js';

export function openProfileDrawer(overlayRoot, { onSignedOut }) {
  const user = getUser();
  const upcoming = tickets.filter((t) => t.status !== 'live');

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop"></div>
    <div class="profile-sheet" role="dialog" aria-label="Profile">
      <div class="sheet-grabber"></div>
      <div class="sheet-head">
        <span class="eyebrow">Profile</span>
        <button class="sheet-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="profile-id">
        <div class="avatar-lg">${initials(user.name)}</div>
        <div>
          <p class="name">${escapeHtml(user.name)}</p>
          <p class="email">${escapeHtml(user.email)}</p>
          <p class="role">Investor</p>
        </div>
      </div>
      <div class="profile-edit">
        <label class="field-label" for="drawer-name">Full name</label>
        <input id="drawer-name" class="field" value="${escapeAttr(user.name)}" />
        <label class="field-label" for="drawer-email">Email</label>
        <input id="drawer-email" class="field" type="email" value="${escapeAttr(user.email)}" />
        <p class="error-text" id="drawer-error" style="display:none"></p>
      </div>
      ${
        upcoming.length
          ? `
      <p class="eyebrow" style="margin-bottom:12px">Upcoming</p>
      ${upcoming
        .map(
          (t) => `
        <div class="upcoming-row" style="margin:0 0 12px">
          <div class="photo photo-mood-night thumb"></div>
          <div class="info">
            <span class="tag">UPCOMING</span>
            <p class="name">${t.name}</p>
            <p class="date">${t.dateLabel}</p>
          </div>
          <div class="ready">${t.readyLabel}</div>
        </div>`
        )
        .join('')}
      `
          : ''
      }
      <div class="sheet-footer">
        <button class="btn btn-primary" id="drawer-save" type="button">Save changes</button>
        <button class="btn btn-ghost" id="drawer-signout" type="button">Sign out</button>
      </div>
    </div>
  `;

  const close = () => {
    overlayRoot.innerHTML = '';
  };

  overlayRoot.querySelector('.sheet-backdrop').addEventListener('click', close);
  overlayRoot.querySelector('.sheet-close').addEventListener('click', close);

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

function escapeHtml(str) {
  return String(str).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
