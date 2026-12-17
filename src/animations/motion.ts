import { gsap } from 'gsap';

/**
 * Anza motion system.
 * One orchestrated entrance, one ambient drift, one pointer response.
 * Everything else is CSS state transitions (hover, press, focus).
 */

export const ease = {
  /** Entrances and reveals: fast start, long settle. */
  out: 'expo.out',
  /** Light sweeps travelling across a surface. */
  sweep: 'power2.inOut',
  /** Short UI responses (modal, toast). */
  ui: 'power3.out',
} as const;

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

export const prefersReducedMotion = (): boolean => reduceQuery.matches;

/** Coarse pointers, low core counts, low memory or Data Saver: skip the decorative extras. */
export const isLiteDevice = (): boolean => {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 8;
  return (
    !fineQuery.matches ||
    cores <= 4 ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
    nav.connection?.saveData === true
  );
};

const $ = <T extends Element = HTMLElement>(sel: string): T | null => document.querySelector<T>(sel);

/* ─────────────── Entrance ─────────────── */

export function playEntrance(): void {
  const root = document.documentElement;

  if (prefersReducedMotion()) {
    root.classList.remove('is-entering');
    return;
  }

  const header = $('[data-enter="logo"]');
  const brand = $('.brand');
  const lead = $('[data-enter="lead"]');
  const word = $('[data-enter="brand"]');
  const showcase = $('[data-enter="showcase"]');
  const img = $('.showcase__img');
  const sheen = $('.showcase__sheen');
  const title = $('.game-title__text');
  const cta = $('[data-enter="cta"]');
  const footer = $('[data-enter="footer"]');
  const glows = gsap.utils.toArray<HTMLElement>('.ambient__glow');

  const tl = gsap.timeline({
    defaults: { ease: ease.out },
    onComplete: () => {
      gsap.set([lead, word, title, showcase, img, cta, header].filter(Boolean), { clearProps: 'transform' });
    },
  });

  // A restrained violet light fades into the room.
  tl.fromTo(glows, { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'power2.out' }, 0);

  // The monogram arrives, then catches the light once.
  if (header) tl.fromTo(header, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 1 }, 0.05);
  if (brand) tl.fromTo(brand, { '--sheen-x': '-110%' }, { '--sheen-x': '110%', duration: 1.2, ease: ease.sweep }, 0.6);

  // "Thanks for Trusting" rises out of its mask, "Anza" follows.
  if (lead) tl.fromTo(lead, { opacity: 1, yPercent: 108 }, { yPercent: 0, duration: 1.1 }, 0.2);
  if (word) {
    tl.fromTo(word, { opacity: 1, yPercent: 108 }, { yPercent: 0, duration: 1.2 }, 0.36);
    // One golden reflection across the word.
    tl.fromTo(word, { '--sweep': '120%' }, { '--sweep': '-20%', duration: 1.5, ease: ease.sweep }, 1.0);
  }

  // The artwork settles into its frame.
  if (showcase) tl.fromTo(showcase, { opacity: 0, y: 36, scale: 0.985 }, { opacity: 1, y: 0, scale: 1, duration: 1.4 }, 0.55);
  if (img) tl.fromTo(img, { scale: 1.08 }, { scale: 1, duration: 1.8 }, 0.55);
  if (sheen) {
    tl.fromTo(sheen, { xPercent: -100, opacity: 1 }, { xPercent: 100, duration: 1.5, ease: ease.sweep }, 1.05);
    tl.set(sheen, { opacity: 0, xPercent: 0 });
  }

  // Title out of its mask, then the action.
  if (title) tl.fromTo(title, { opacity: 1, yPercent: 110 }, { yPercent: 0, duration: 1.1 }, 0.85);
  if (cta) tl.fromTo(cta, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 1.0);
  if (footer) tl.fromTo(footer, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.out' }, 1.2);

  // From-states are now inline; release the CSS pre-paint guard.
  root.classList.remove('is-entering');
}

/* ─────────────── Ambient drift + pointer response ─────────────── */

let ambientTweens: gsap.core.Tween[] = [];

/** Paused while the modal is open (its backdrop blur sits over these layers) and while the tab is hidden. */
export function setAmbientPaused(paused: boolean): void {
  ambientTweens.forEach((t) => (paused ? t.pause() : t.resume()));
}

export function initAmbientAndPointer(): void {
  const mm = gsap.matchMedia();

  mm.add(
    { motionOK: '(prefers-reduced-motion: no-preference)', fine: '(hover: hover) and (pointer: fine)' },
    (context) => {
      const { motionOK, fine } = context.conditions as { motionOK: boolean; fine: boolean };
      if (!motionOK) return;

      const lite = isLiteDevice();
      document.documentElement.classList.toggle('is-lite', lite);

      // Slow drift of the two light pools. Transform only; no blur, no repaint of text.
      if (!lite) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        ambientTweens = [
          gsap.to('.ambient__glow--violet', { x: vw * 0.06, y: vh * 0.05, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
          gsap.to('.ambient__glow--deep', { x: -vw * 0.05, y: -vh * 0.04, duration: 19, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        ];
      }

      const onVisibility = () => setAmbientPaused(document.hidden);
      document.addEventListener('visibilitychange', onVisibility);

      // Very subtle tilt + reflection that follows the pointer, desktop only.
      const area = $('.showcase');
      const tilt = $('.showcase__tilt');
      const sheen = $('.showcase__sheen');
      let teardownPointer = () => {};

      if (fine && area && tilt && sheen) {
        const rotX = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: ease.ui });
        const rotY = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: ease.ui });
        const sheenX = gsap.quickTo(sheen, 'xPercent', { duration: 0.9, ease: ease.ui });
        const sheenO = gsap.quickTo(sheen, 'opacity', { duration: 0.6, ease: ease.ui });
        let rect: DOMRect | null = null;

        const onEnter = () => {
          rect = area.getBoundingClientRect();
          sheenO(0.9);
        };
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          if (!rect) rect = area.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 … 0.5
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          rotY(nx * 5);
          rotX(-ny * 4);
          sheenX(nx * 70);
        };
        const onLeave = () => {
          rect = null;
          rotX(0);
          rotY(0);
          sheenO(0);
        };
        const onResize = () => (rect = null);

        area.addEventListener('pointerenter', onEnter);
        area.addEventListener('pointermove', onMove);
        area.addEventListener('pointerleave', onLeave);
        window.addEventListener('scroll', onResize, { passive: true });
        window.addEventListener('resize', onResize);

        teardownPointer = () => {
          area.removeEventListener('pointerenter', onEnter);
          area.removeEventListener('pointermove', onMove);
          area.removeEventListener('pointerleave', onLeave);
          window.removeEventListener('scroll', onResize);
          window.removeEventListener('resize', onResize);
          gsap.set(tilt, { clearProps: 'transform' });
        };
      }

      return () => {
        document.removeEventListener('visibilitychange', onVisibility);
        ambientTweens.forEach((t) => t.kill());
        ambientTweens = [];
        teardownPointer();
      };
    },
  );
}
