/**
 * Pin board for the credentials section: notes drop in and get pinned, can be
 * dragged around (swinging from their pin like a pendulum), and are tied to
 * skill labels with strings drawn in SVG.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const DRAG_THRESHOLD = 4;
const INTRO_MS = 2600;

interface NoteState {
  el: HTMLElement;
  pin: HTMLElement;
  links: string[];
  x: number; // % of board width
  y: number; // % of board height
  homeX: number;
  homeY: number;
  base: number; // resting rotation (deg)
  angle: number;
  velocity: number;
  target: number;
}

interface StringPath {
  note: NoteState;
  tag: HTMLElement;
  tagPin: HTMLElement;
  line: SVGPathElement;
  shadow: SVGPathElement;
}

function readPercent(el: HTMLElement, name: string): number {
  return parseFloat(el.style.getPropertyValue(name)) || 0;
}

export function mountPinboard(board: HTMLElement): () => void {
  const svg = board.querySelector<SVGSVGElement>('[data-pinboard-strings]');
  const tidyButton = board.parentElement?.querySelector<HTMLButtonElement>('[data-pinboard-tidy]') ?? null;
  if (!svg) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tags = new Map<string, HTMLElement>();
  board.querySelectorAll<HTMLElement>('[data-tag]').forEach((tag) => tags.set(tag.dataset.tag ?? '', tag));

  const notes: NoteState[] = Array.from(board.querySelectorAll<HTMLElement>('[data-note]')).map((el) => {
    const x = readPercent(el, '--x');
    const y = readPercent(el, '--y');
    const base = parseFloat(el.style.getPropertyValue('--r')) || 0;
    return {
      el,
      pin: el.querySelector<HTMLElement>('[data-pin]') ?? el,
      links: (el.dataset.links ?? '').split(' ').filter((key) => tags.has(key)),
      x,
      y,
      homeX: x,
      homeY: y,
      base,
      angle: base,
      velocity: 0,
      target: base,
    };
  });

  // ---------- Strings ----------
  const strings: StringPath[] = [];
  notes.forEach((note) => {
    note.links.forEach((key) => {
      const tag = tags.get(key);
      if (!tag) return;
      const shadow = document.createElementNS(SVG_NS, 'path');
      shadow.setAttribute('class', 'pin-string-shadow');
      shadow.setAttribute('pathLength', '1');
      const line = document.createElementNS(SVG_NS, 'path');
      line.setAttribute('class', 'pin-string');
      line.setAttribute('pathLength', '1');
      line.dataset.stringNote = note.el.dataset.note;
      line.dataset.stringTag = key;
      svg.append(shadow, line);
      strings.push({ note, tag, tagPin: tag.querySelector<HTMLElement>('[data-pin]') ?? tag, line, shadow });
    });
  });

  const centerOf = (el: HTMLElement, origin: DOMRect) => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2 - origin.left, y: rect.top + rect.height / 2 - origin.top };
  };

  const drawStrings = () => {
    const origin = board.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${origin.width} ${origin.height}`);
    strings.forEach(({ note, tagPin, line, shadow }) => {
      const a = centerOf(note.pin, origin);
      const b = centerOf(tagPin, origin);
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      const sag = Math.min(distance * 0.14, 70);
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2 + sag;
      const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      line.setAttribute('d', d);
      shadow.setAttribute('d', `M${(a.x + 2).toFixed(1)} ${(a.y + 4).toFixed(1)} Q${(cx + 3).toFixed(1)} ${(cy + 8).toFixed(1)} ${(b.x + 2).toFixed(1)} ${(b.y + 4).toFixed(1)}`);
    });
  };

  // ---------- Animation loop (runs only while something moves) ----------
  let frame = 0;
  let lastTime = 0;
  let keepAliveUntil = 0;
  let dragging: NoteState | null = null;

  const applyNote = (note: NoteState) => {
    note.el.style.setProperty('--x', `${note.x}%`);
    note.el.style.setProperty('--y', `${note.y}%`);
    note.el.style.setProperty('--angle', `${note.angle.toFixed(2)}deg`);
  };

  const step = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    let moving = false;

    notes.forEach((note) => {
      if (reducedMotion) {
        note.angle = note.target;
      } else {
        // Damped spring around the pin.
        const accel = (note.target - note.angle) * 140 - note.velocity * 11;
        note.velocity += accel * dt;
        note.angle += note.velocity * dt;
      }
      if (Math.abs(note.velocity) > 0.05 || Math.abs(note.target - note.angle) > 0.05) moving = true;
      applyNote(note);
    });

    drawStrings();

    if (moving || dragging || now < keepAliveUntil) {
      frame = requestAnimationFrame(step);
    } else {
      frame = 0;
    }
  };

  const wake = (extraMs = 0) => {
    keepAliveUntil = Math.max(keepAliveUntil, performance.now() + extraMs);
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(step);
  };

  // ---------- Dragging ----------
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;
  let lastMoveX = 0;
  let lastMoveTime = 0;
  let candidate: NoteState | null = null;
  let suppressClick = false;
  let zTop = 10;

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const el = (event.target as Element).closest<HTMLElement>('[data-note]');
    const note = notes.find((item) => item.el === el);
    if (!note) return;
    candidate = note;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    originX = note.x;
    originY = note.y;
    lastMoveX = event.clientX;
    lastMoveTime = performance.now();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!candidate || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = candidate;
      dragging.el.setPointerCapture?.(event.pointerId);
      dragging.el.classList.add('is-dragging');
      dragging.el.style.zIndex = String(++zTop);
      board.classList.add('is-dragging');
      wake();
    }

    const rect = board.getBoundingClientRect();
    const noteWidth = (dragging.el.offsetWidth / rect.width) * 100;
    const noteHeight = (dragging.el.offsetHeight / rect.height) * 100;
    dragging.x = Math.min(Math.max(originX + (dx / rect.width) * 100, 0), 100 - noteWidth);
    dragging.y = Math.min(Math.max(originY + (dy / rect.height) * 100, 0), 100 - noteHeight);

    // Horizontal speed tilts the note away from the direction of travel.
    const now = performance.now();
    const vx = (event.clientX - lastMoveX) / Math.max((now - lastMoveTime) / 1000, 0.008);
    lastMoveX = event.clientX;
    lastMoveTime = now;
    dragging.target = dragging.base + Math.max(-18, Math.min(18, -vx * 0.022));
    event.preventDefault();
  };

  const endDrag = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (dragging) {
      dragging.target = dragging.base;
      dragging.el.classList.remove('is-dragging');
      board.classList.remove('is-dragging');
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
      dragging = null;
      wake(400);
    }
    candidate = null;
    pointerId = null;
  };

  // A drag that ends on a link must not open it.
  const onClick = (event: MouseEvent) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  };

  // ---------- Highlighting ----------
  const highlight = (noteKeys: string[], tagKeys: string[]) => {
    const active = noteKeys.length > 0 || tagKeys.length > 0;
    board.classList.toggle('is-focusing', active);
    strings.forEach(({ line, note, tag }) => {
      const lit = noteKeys.includes(note.el.dataset.note ?? '') || tagKeys.includes(tag.dataset.tag ?? '');
      line.classList.toggle('is-lit', active && lit);
    });
    notes.forEach((note) => {
      const lit = noteKeys.includes(note.el.dataset.note ?? '') || note.links.some((key) => tagKeys.includes(key));
      note.el.classList.toggle('is-lit', active && lit);
    });
    tags.forEach((tag, key) => {
      const lit =
        tagKeys.includes(key) || notes.some((note) => noteKeys.includes(note.el.dataset.note ?? '') && note.links.includes(key));
      tag.classList.toggle('is-lit', active && lit);
    });
  };

  const onOver = (event: Event) => {
    if (dragging) return;
    const target = event.target as Element;
    const note = target.closest<HTMLElement>('[data-note]');
    const tag = target.closest<HTMLElement>('[data-tag]');
    if (note) highlight([note.dataset.note ?? ''], []);
    else if (tag) highlight([], [tag.dataset.tag ?? '']);
    else highlight([], []);
  };
  const onLeave = () => highlight([], []);

  // ---------- Tidy up ----------
  const onTidy = () => {
    board.classList.add('is-tidying');
    notes.forEach((note) => {
      note.x = note.homeX;
      note.y = note.homeY;
      note.target = note.base;
      note.velocity += reducedMotion ? 0 : (Math.random() - 0.5) * 60;
      note.el.style.zIndex = '';
    });
    wake(900);
    window.setTimeout(() => board.classList.remove('is-tidying'), 900);
  };

  // ---------- Intro: notes drop in and get pinned ----------
  board.classList.add('is-armed');
  const introObserver = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      introObserver.disconnect();
      board.classList.add('is-pinned');
      // Each note lands with a little swing.
      if (!reducedMotion) {
        notes.forEach((note, index) => {
          window.setTimeout(() => {
            note.velocity = (index % 2 ? 1 : -1) * 70;
            wake(300);
          }, 180 + index * 110);
        });
      }
      wake(INTRO_MS);
    },
    { threshold: 0.2 },
  );
  introObserver.observe(board);

  const resizeObserver = new ResizeObserver(() => drawStrings());
  resizeObserver.observe(board);

  board.addEventListener('pointerdown', onPointerDown);
  board.addEventListener('pointermove', onPointerMove);
  board.addEventListener('pointerup', endDrag);
  board.addEventListener('pointercancel', endDrag);
  board.addEventListener('click', onClick, true);
  board.addEventListener('pointerover', onOver);
  board.addEventListener('focusin', onOver);
  board.addEventListener('pointerleave', onLeave);
  board.addEventListener('focusout', onLeave);
  tidyButton?.addEventListener('click', onTidy);

  notes.forEach(applyNote);
  drawStrings();

  return () => {
    cancelAnimationFrame(frame);
    introObserver.disconnect();
    resizeObserver.disconnect();
    board.removeEventListener('pointerdown', onPointerDown);
    board.removeEventListener('pointermove', onPointerMove);
    board.removeEventListener('pointerup', endDrag);
    board.removeEventListener('pointercancel', endDrag);
    board.removeEventListener('click', onClick, true);
    board.removeEventListener('pointerover', onOver);
    board.removeEventListener('focusin', onOver);
    board.removeEventListener('pointerleave', onLeave);
    board.removeEventListener('focusout', onLeave);
    tidyButton?.removeEventListener('click', onTidy);
    svg.replaceChildren();
    board.classList.remove('is-armed', 'is-pinned', 'is-focusing', 'is-dragging', 'is-tidying');
  };
}
