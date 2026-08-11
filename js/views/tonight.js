const events = [
  { time: '11:00 PM – 1:00 AM', lines: ['Ancient', 'Medicine'], slug: 'ancient-medicine', desc: 'A curated late-night summit for founders & investors.', mood: 'photo-mood-night' },
  { time: '11:00 PM – 1:00 AM', lines: ['XYZ'], slug: 'xyz', desc: 'The forum’s closing night showcase.', mood: 'photo-mood-vr' },
];

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="search-bar-wrap">
      <input class="search-bar" placeholder="Discover" />
    </div>
    <div class="hero-card">
      <span class="hero-live-badge"><span class="dot"></span>LIVE</span>
      <p class="eyebrow eyebrow-on-grad" style="margin-bottom:2px">Happening Now</p>
      <button class="photo photo-mood-hall hero-photo" id="gala-card" type="button" style="width:100%;border:none;padding:16px;text-align:left"></button>
      <div class="white-panel">
        <p class="title">Pitch Night Gala</p>
        <p class="sub">All 10 Startups</p>
      </div>
    </div>
    <div class="later-tonight-title">
      <p class="eyebrow eyebrow-on-grad">Later Tonight</p>
    </div>
    <div class="later-scroll">
      ${events
        .map(
          (e) => `
        <button class="later-card" data-slug="${e.slug}" type="button">
          <div class="photo ${e.mood}"></div>
          <div class="body">
            <p class="name">${e.lines.join(' ')}</p>
            <p class="desc">${e.desc}</p>
            <span class="time-badge">${e.time}</span>
          </div>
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
