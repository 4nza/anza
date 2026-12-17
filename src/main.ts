import './styles/tokens.css';
import './styles/layout.css';
import './styles/animations.css';

import { site } from './config/site';
import { initAmbientAndPointer, playEntrance, prefersReducedMotion } from './animations/motion';
import { initScriptModal } from './components/script-modal';

/* Game title from config. The on-page title gets an inner span for its mask reveal. */
document.querySelectorAll<HTMLElement>('[data-game-title]').forEach((el) => {
  if (el.classList.contains('game-title')) {
    const inner = document.createElement('span');
    inner.className = 'game-title__text';
    inner.textContent = site.gameTitle;
    el.replaceChildren(inner);
  } else {
    el.textContent = site.gameTitle;
  }
});

/* Footer year + optional verified social links (rendered as text, https only). */
const year = document.querySelector<HTMLElement>('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());

const socialList = document.querySelector<HTMLUListElement>('[data-socials]');
if (socialList) {
  const links = site.socials.filter((s) => {
    try {
      return new URL(s.url).protocol === 'https:' && s.label.trim().length > 0;
    } catch {
      return false;
    }
  });
  for (const s of links) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = s.url;
    a.textContent = s.label;
    a.rel = 'noopener noreferrer me';
    li.append(a);
    socialList.append(li);
  }
  socialList.hidden = links.length === 0;
}

/* Logo returns to the top without adding a hash to the URL. */
document.querySelector<HTMLAnchorElement>('.brand')?.addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
});

initScriptModal(site.luaScript);
playEntrance();
initAmbientAndPointer();
