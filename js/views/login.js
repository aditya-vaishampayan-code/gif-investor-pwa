import { login } from '../state.js';

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="login-screen">
      <div class="login-hero">
        <p class="eyebrow eyebrow-on-grad">Global Impact Forum II</p>
        <p class="h1">Every great institution begins with a single conversation.</p>
        <p class="tagline">Log in to review the shortlist and allocate your investment interest.</p>
      </div>
      <div class="login-card">
        <form id="login-form">
          <label class="field-label caps" for="name">Full Name<span class="req">*</span></label>
          <input class="field" id="name" placeholder="e.g Raj Devayani" autocomplete="name" />
          <label class="field-label" for="email">Email id</label>
          <input class="field" id="email" type="email" placeholder="rajdev@abc.com" autocomplete="email" />
          <label class="field-label" for="password">Password</label>
          <input class="field" id="password" type="password" placeholder="••••••••••" autocomplete="current-password" />
          <div class="check-row">
            <input type="checkbox" id="terms" />
            <label for="terms">Agree all the Terms and Conditions</label>
          </div>
          <p class="error-text" id="login-error" style="display:none"></p>
          <button class="btn btn-primary btn-compact" type="submit">Start Investing</button>
        </form>
      </div>
      <div class="login-foot">
        <p>Demo build — any credentials accepted. Data stored locally, not transmitted.</p>
      </div>
    </div>
  `;

  const form = container.querySelector('#login-form');
  const errorEl = container.querySelector('#login-error');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#name').value;
    const email = container.querySelector('#email').value;
    const password = container.querySelector('#password').value;

    if (!name.trim() || !email.trim() || !password.trim()) {
      errorEl.textContent = 'Please complete all fields.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      login({ name, email });
      ctx.navigate('/');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = 'block';
    }
  });
}
