import './style.css';
import './player';

// CRIST — small behaviors only. The scale does the rest.

// Loader: hold a beat, let the beam settle at its tilt, then open.
window.addEventListener('load', () => {
  const loader = document.getElementById('loader');
  if (!loader) return;
  window.setTimeout(() => loader.classList.add('done'), 650);
  window.setTimeout(() => loader.remove(), 1500);
});

// Lore pillar gauge: the stem of the scale fills with light as you descend.
const fill = document.getElementById('pillar-fill');
if (fill) {
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    fill.style.height = `${pct}%`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Contact form: no backend, no commerce. The form composes a letter
// and delivers it to phantomorionopera@gmail.com through the visitor's mail.
const form = document.getElementById('contact-form') as HTMLFormElement | null;
if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    const subject = encodeURIComponent(`Crist — contact from ${name || 'the site'}`);
    const body = encodeURIComponent(`${message}\n\n— ${name}${email ? `\n${email}` : ''}`);
    window.location.href = `mailto:phantomorionopera@gmail.com?subject=${subject}&body=${body}`;
  });
}
