import { getUser } from './state.js';
import { renderTopBar, hideTopBar } from './components/topBar.js';
import { renderBottomNav, hideBottomNav } from './components/bottomNav.js';
import { openProfileDrawer } from './components/profileDrawer.js';

import { render as loginView } from './views/login.js';
import { render as tonightView } from './views/tonight.js';
import { render as galaView } from './views/gala.js';
import { render as startupDetailView } from './views/startupDetail.js';
import { render as rateView } from './views/rate.js';
import { render as portfolioView } from './views/portfolio.js';
import { render as agendaView } from './views/agenda.js';
import { render as ticketsView } from './views/tickets.js';
import { render as eventDetailView } from './views/eventDetail.js';
import { render as adminView } from './views/admin.js';
import { render as meetingsView } from './views/meetings.js';
import { render as meetingDetailView } from './views/meetingDetail.js';
import { render as davosAdminView } from './views/davosAdmin.js';
import { startPolling } from './davos/sync.js';

const routes = [
  { pattern: '/login', view: loginView, chrome: null },
  { pattern: '/', view: tonightView, chrome: { topbar: true, nav: 'tonight' } },
  { pattern: '/gala', view: galaView, chrome: { topbar: false, nav: 'tonight' } },
  { pattern: '/startup/:id', view: startupDetailView, chrome: { topbar: false, nav: 'tonight' } },
  { pattern: '/rate/:id', view: rateView, chrome: { topbar: false, nav: 'tonight' } },
  { pattern: '/portfolio', view: portfolioView, chrome: { topbar: false, nav: 'tonight' } },
  { pattern: '/agenda', view: agendaView, chrome: { topbar: true, nav: 'agenda' } },
  { pattern: '/tickets', view: ticketsView, chrome: { topbar: true, nav: 'tickets' } },
  { pattern: '/event/:slug', view: eventDetailView, chrome: { topbar: false, nav: 'tonight' } },
  { pattern: '/meetings', view: meetingsView, chrome: { topbar: true, nav: 'meetings' } },
  { pattern: '/meetings/:id', view: meetingDetailView, chrome: { topbar: false, nav: 'meetings' } },
  { pattern: '/admin', view: adminView, chrome: null },
  // AP Globale Davos team. Has its own passcode, so it skips the investor login.
  { pattern: '/davos-admin', view: davosAdminView, chrome: null, public: true, wide: true },
];

const appView = document.getElementById('app-view');
const topBarEl = document.getElementById('top-bar');
const bottomNavEl = document.getElementById('bottom-nav');
const overlayRoot = document.getElementById('overlay-root');

function matchRoute(path) {
  for (const route of routes) {
    const parts = route.pattern.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);
    if (parts.length !== pathParts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].startsWith(':')) {
        params[parts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (parts[i] !== pathParts[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { route, params };
  }
  return null;
}

function currentPath() {
  const hash = location.hash.replace(/^#/, '');
  return hash || '/';
}

export function navigate(path) {
  location.hash = `#${path}`;
}

const ctx = { navigate, overlayRoot };

function applyChrome(chrome, user) {
  if (!chrome) {
    hideTopBar(topBarEl);
    hideBottomNav(bottomNavEl);
    appView.classList.add('no-nav-pad');
    return;
  }
  if (chrome.topbar) {
    renderTopBar(topBarEl, {
      user,
      onProfileClick: () => openProfileDrawer(overlayRoot, { onSignedOut: () => navigate('/login') }),
    });
  } else {
    hideTopBar(topBarEl);
  }
  renderBottomNav(bottomNavEl, { active: chrome.nav });
  appView.classList.remove('no-nav-pad');
}

function render() {
  overlayRoot.innerHTML = '';
  const path = currentPath();
  const user = getUser();

  const match = matchRoute(path);
  document.body.classList.toggle('wide-shell', Boolean(match?.route.wide));

  if (!user && path !== '/login' && !match?.route.public) {
    navigate('/login');
    return;
  }
  if (user && path === '/login') {
    navigate('/');
    return;
  }

  if (!match) {
    appView.innerHTML = '<div class="center-msg"><p class="h2">Not found</p></div>';
    hideTopBar(topBarEl);
    hideBottomNav(bottomNavEl);
    return;
  }

  applyChrome(match.route.chrome, user);
  appView.innerHTML = '';
  window.scrollTo(0, 0);
  match.route.view(appView, match.params, ctx);
}

window.addEventListener('hashchange', render);
// Re-draw the nav badge when the Davos schedule changes in the background.
window.addEventListener('davos:updated', () => {
  const match = matchRoute(currentPath());
  if (match?.route.chrome) renderBottomNav(bottomNavEl, { active: match.route.chrome.nav });
});
render();
startPolling();
