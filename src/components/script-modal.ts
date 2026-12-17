import { gsap } from 'gsap';
import { ease, prefersReducedMotion, setAmbientPaused } from '../animations/motion';

/* ─────────────── Lua highlighting (safe: builds text nodes only, never HTML) ─────────────── */

const KEYWORDS = new Set([
  'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'goto', 'if', 'in',
  'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while', 'continue',
]);
const BUILTINS = new Set([
  'print', 'warn', 'error', 'assert', 'pairs', 'ipairs', 'next', 'select', 'type', 'typeof', 'tostring',
  'tonumber', 'pcall', 'xpcall', 'require', 'loadstring', 'setmetatable', 'getmetatable', 'rawget', 'rawset',
  'game', 'workspace', 'script', 'task', 'wait', 'spawn', 'delay', 'string', 'table', 'math', 'os',
  'coroutine', 'Instance', 'Vector3', 'CFrame', 'Color3', 'Enum', 'UDim2',
]);

const TOKEN = new RegExp(
  [
    String.raw`(?<comment>--\[(?<ceq>=*)\[[\s\S]*?\]\k<ceq>\]|--[^\n]*)`,
    String.raw`(?<string>"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|\[(?<seq>=*)\[[\s\S]*?\]\k<seq>\])`,
    String.raw`(?<number>0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)`,
    String.raw`(?<ident>[A-Za-z_]\w*)`,
    String.raw`(?<punct>[^\sA-Za-z_\d"'\-\[]+|-|\[)`,
  ].join('|'),
  'g',
);

export function highlightLua(source: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  let last = 0;
  const push = (text: string, cls?: string) => {
    if (!text) return;
    if (!cls) {
      frag.append(document.createTextNode(text));
      return;
    }
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    frag.append(span);
  };

  for (const m of source.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) push(source.slice(last, idx));
    const g = m.groups ?? {};
    const text = m[0];
    if (g.comment) push(text, 'tok-comment');
    else if (g.string) push(text, 'tok-string');
    else if (g.number) push(text, 'tok-number');
    else if (g.ident) push(text, KEYWORDS.has(text) ? 'tok-keyword' : BUILTINS.has(text) ? 'tok-builtin' : undefined);
    else push(text, 'tok-punct');
    last = idx + text.length;
  }
  if (last < source.length) push(source.slice(last));
  return frag;
}

/* ─────────────── Clipboard ─────────────── */

async function writeClipboard(text: string, host: HTMLElement): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall through to the legacy path */
    }
  }
  // Legacy path. The textarea must live inside the open dialog: everything outside it is inert.
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-hidden', 'true');
  ta.tabIndex = -1;
  Object.assign(ta.style, { position: 'fixed', top: '0', left: '0', opacity: '0', pointerEvents: 'none', width: '1px', height: '1px' });
  host.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

/* ─────────────── Modal ─────────────── */

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function initScriptModal(script: string): void {
  const dialog = document.querySelector<HTMLDialogElement>('#script-modal');
  const opener = document.querySelector<HTMLButtonElement>('#get-script');
  if (!dialog || !opener) return;

  const backdrop = dialog.querySelector<HTMLElement>('.modal__backdrop')!;
  const panel = dialog.querySelector<HTMLElement>('.modal__wrap')!;
  const parts = dialog.querySelectorAll<HTMLElement>('.modal__head, .modal__body');
  const codeBox = dialog.querySelector<HTMLElement>('.code')!;
  const codeEl = dialog.querySelector<HTMLElement>('[data-script]')!;
  const copyBtn = dialog.querySelector<HTMLButtonElement>('[data-copy]')!;
  const copyLabel = dialog.querySelector<HTMLElement>('[data-copy-label]')!;
  const fallback = dialog.querySelector<HTMLElement>('[data-fallback]')!;
  const toast = dialog.querySelector<HTMLElement>('.toast')!;
  const toastText = dialog.querySelector<HTMLElement>('[data-toast]')!;

  codeEl.replaceChildren(highlightLua(script));

  let anim: gsap.core.Timeline | null = null;
  let closing = false;
  let resetTimer = 0;
  let toastTimer = 0;
  let returnFocusTo: HTMLElement = opener;

  const lockScroll = (on: boolean) => {
    const root = document.documentElement;
    if (on) root.style.setProperty('--sbw', `${window.innerWidth - root.clientWidth}px`);
    root.classList.toggle('is-locked', on);
  };

  function open(trigger?: HTMLElement) {
    if (dialog!.open) return;
    returnFocusTo = trigger ?? opener!;
    closing = false;
    anim?.kill();
    fallback.hidden = true;
    lockScroll(true);
    setAmbientPaused(true);
    dialog!.showModal();
    copyBtn.focus({ preventScroll: true });

    if (prefersReducedMotion()) {
      anim = gsap
        .timeline()
        .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, 0)
        .fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, 0);
      return;
    }

    anim = gsap
      .timeline({ defaults: { ease: ease.out } })
      .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: 'power2.out' }, 0)
      .fromTo(panel, { opacity: 0, scale: 0.97, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.5 }, 0.03)
      .fromTo(parts, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06 }, 0.1);
  }

  function finishClose() {
    if (dialog!.open) dialog!.close();
    lockScroll(false);
    setAmbientPaused(false);
    closing = false;
    toast.classList.remove('is-visible');
    returnFocusTo.focus({ preventScroll: true });
  }

  function close() {
    if (!dialog!.open || closing) return;
    closing = true;
    anim?.kill();
    const d = prefersReducedMotion() ? 0.12 : 0.24;
    anim = gsap
      .timeline({ onComplete: finishClose })
      .to(panel, prefersReducedMotion() ? { opacity: 0, duration: d } : { opacity: 0, scale: 0.98, y: 6, duration: d, ease: ease.ui }, 0)
      .to(backdrop, { opacity: 0, duration: d + 0.06, ease: 'power2.out' }, 0);
  }

  opener.addEventListener('click', () => open(opener));

  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === dialog || target.closest('[data-close]')) close();
  });

  // Escape: animate out instead of the native instant close.
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  // If the browser closes it some other way, still clean up.
  dialog.addEventListener('close', () => {
    if (document.documentElement.classList.contains('is-locked')) finishClose();
  });

  // Focus trap: Tab cycles inside the panel.
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hidden && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (active === first || !panel.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  });

  /* Copy */
  const showToast = (message: string) => {
    window.clearTimeout(toastTimer);
    toastText.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => (toastText.textContent = ''), 300);
    }, 2400);
  };

  const resetCopy = () => {
    copyBtn.classList.remove('is-copied');
    codeBox.classList.remove('is-flash');
    copyLabel.textContent = 'Copy Script';
  };

  const selectCode = () => {
    const range = document.createRange();
    range.selectNodeContents(codeEl);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };

  copyBtn.addEventListener('click', async () => {
    window.clearTimeout(resetTimer);
    resetCopy();
    const ok = await writeClipboard(script, panel);
    if (document.activeElement !== copyBtn) copyBtn.focus({ preventScroll: true });

    if (!ok) {
      fallback.hidden = false;
      codeBox.focus({ preventScroll: true });
      selectCode();
      return;
    }

    fallback.hidden = true;
    // Force a reflow so the one-shot glint restarts on repeated copies.
    void copyBtn.offsetWidth;
    copyBtn.classList.add('is-copied');
    codeBox.classList.add('is-flash');
    copyLabel.textContent = 'Copied!';
    showToast('Script copied to clipboard');
    resetTimer = window.setTimeout(resetCopy, 2200);
  });
}
