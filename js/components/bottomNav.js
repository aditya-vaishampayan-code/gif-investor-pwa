import { icons } from './icons.js';

const TABS = [
  { key: 'tonight', label: 'Tonight', href: '#/', icon: icons.tonight },
  { key: 'agenda', label: 'Agenda', href: '#/agenda', icon: icons.agenda },
  { key: 'tickets', label: 'Tickets', href: '#/tickets', icon: icons.tickets },
];

export function renderBottomNav(container, { active }) {
  container.hidden = false;
  container.innerHTML = TABS.map(
    (tab) => `
    <button class="nav-tab${tab.key === active ? ' active' : ''}" data-href="${tab.href}" type="button">
      <span class="nav-icon">${tab.icon}</span>
      <span>${tab.label}</span>
    </button>`
  ).join('');
  container.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      location.hash = btn.dataset.href;
    });
  });
}

export function hideBottomNav(container) {
  container.hidden = true;
  container.innerHTML = '';
}
