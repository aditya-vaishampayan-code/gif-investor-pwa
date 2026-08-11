const events = [
  { time: '11:00 PM', lines: ['Ancient', 'Medicine'], slug: 'ancient-medicine' },
  { time: '12:30 AM', lines: ['XYZ'], slug: 'xyz' },
];

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="section-title">
      <p class="eyebrow">Happening Now</p>
    </div>
    <div class="section">
      <button class="live-card" id="gala-card" type="button">
        <span class="live-badge"><span class="live-dot"></span>PITCH NIGHT · LIVE</span>
        <p class="h2">Pitch Night Gala</p>
        <p class="sub">All 10 Startups</p>
        <span class="cta">All 10 Startups →</span>
      </button>
    </div>
    <div class="section-title">
      <p class="eyebrow">Later Tonight</p>
    </div>
    <div class="section">
      ${events
        .map(
          (e) => `
        <button class="event-row" data-slug="${e.slug}" type="button">
          <span class="time">${e.time}</span>
          <span class="name">${e.lines.join(' ')}</span>
          <span class="status">Coming Soon</span>
        </button>`
        )
        .join('')}
    </div>
  `;

  container.querySelector('#gala-card').addEventListener('click', () => ctx.navigate('/gala'));
  container.querySelectorAll('[data-slug]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/event/${el.dataset.slug}`));
  });
}
