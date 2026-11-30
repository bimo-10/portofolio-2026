const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(pointer: fine)');

let revealObserver: IntersectionObserver | null = null;
let countObserver: IntersectionObserver | null = null;
let scrollFrame = 0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function setActiveSection(id: string) {
  document.querySelectorAll<HTMLElement>('[data-nav-link], [data-rail-link]').forEach((link) => {
    link.classList.toggle('is-active', link.dataset.section === id);
  });
}

function updateScrollUI() {
  const scrollTop = window.scrollY;
  const doc = document.documentElement;
  const maxScroll = doc.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0;
  doc.style.setProperty('--scroll-progress', String(progress));

  const header = document.querySelector<HTMLElement>('[data-header]');
  header?.classList.toggle('is-scrolled', scrollTop > 16);

  if (header) {
    const probeY = header.getBoundingClientRect().height + 8;
    const underHeader = document.elementFromPoint(window.innerWidth / 2, probeY);
    const overDark = Boolean(underHeader?.closest('.section--ink, .site-footer'));
    header.classList.toggle('is-inverted', overDark);
    document.querySelector('.editorial-rail')?.classList.toggle('is-inverted', overDark);
  }

  const mobileBar = document.querySelector<HTMLElement>('[data-mobile-bar]');
  mobileBar?.classList.toggle('is-visible', scrollTop > window.innerHeight * 0.45);

  const sections = Array.from(document.querySelectorAll<HTMLElement>('section[id]'));
  if (sections.length > 0) {
    const marker = scrollTop + window.innerHeight * 0.32;
    let current = sections[0]?.id ?? '';
    for (const section of sections) {
      if (section.offsetTop <= marker) current = section.id;
    }
    if (current) setActiveSection(current);
  }

  const timeline = document.querySelector<HTMLElement>('[data-timeline]');
  const timelineProgress = document.querySelector<HTMLElement>('[data-timeline-progress]');
  if (timeline && timelineProgress) {
    const rect = timeline.getBoundingClientRect();
    const value = clamp((window.innerHeight * 0.62 - rect.top) / rect.height, 0, 1);
    timelineProgress.style.setProperty('--timeline-progress', String(value));
  }

  const timelineItems = Array.from(document.querySelectorAll<HTMLElement>('[data-timeline-item]'));
  const experienceYear = document.querySelector<HTMLElement>('[data-experience-year]');
  if (timelineItems.length > 0 && experienceYear) {
    const marker = scrollTop + window.innerHeight * 0.42;
    let currentItem = timelineItems[0];
    for (const item of timelineItems) {
      if (item.getBoundingClientRect().top + scrollTop <= marker) currentItem = item;
    }
    timelineItems.forEach((item) => item.classList.toggle('is-in-view', item === currentItem));
    const year = currentItem.dataset.year ?? '';
    if (year && experienceYear.textContent !== year) {
      experienceYear.textContent = year;
      experienceYear.classList.remove('is-changing');
      void experienceYear.offsetWidth;
      experienceYear.classList.add('is-changing');
    }
  }
}

function requestScrollUpdate() {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = 0;
    updateScrollUI();
  });
}

function initReveals() {
  revealObserver?.disconnect();

  const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (elements.length === 0) return;

  if (prefersReducedMotion.matches) {
    elements.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver?.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  elements.forEach((element) => {
    if (element.classList.contains('is-visible')) return;
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      element.classList.add('is-visible');
    } else {
      revealObserver?.observe(element);
    }
  });
}

function initCounters() {
  countObserver?.disconnect();

  const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
  if (counters.length === 0) return;

  const run = (element: HTMLElement) => {
    if (element.dataset.counted === 'true') return;
    element.dataset.counted = 'true';

    const target = Number(element.dataset.countTo ?? 0);
    const suffix = element.dataset.countSuffix ?? '';
    if (prefersReducedMotion.matches || target === 0) {
      element.textContent = `${target}${suffix}`;
      return;
    }

    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  };

  countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          run(entry.target as HTMLElement);
          countObserver?.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 },
  );

  counters.forEach((counter) => {
    const rect = counter.getBoundingClientRect();
    if (rect.top < window.innerHeight) run(counter);
    else countObserver?.observe(counter);
  });
}

function initMenu() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-menu-dialog]');
  if (!dialog) return;

  if (dialog.dataset.bound !== 'true') {
    dialog.dataset.bound = 'true';
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      document.querySelector<HTMLElement>('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

function initCursorLabel() {
  const label = document.querySelector<HTMLElement>('[data-cursor-label]');
  if (!label) return;

  const text = document.body.dataset.cursorText ?? 'View live';
  label.textContent = text;

  if (!finePointer.matches || prefersReducedMotion.matches) {
    label.classList.remove('is-visible');
    return;
  }
}

function initContactCurtain() {
  const contact = document.getElementById('contact');
  if (!contact || contact.classList.contains('is-revealed')) return;

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        contact.classList.add('is-revealed');
        observer.disconnect();
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -12% 0px' },
  );

  observer.observe(contact);
}

function initContactForm() {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form || form.dataset.bound === 'true') return;
  form.dataset.bound = 'true';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    void handleContactSubmit(form);
  });
}

function handleCopy(button: HTMLElement) {
  const value = button.dataset.copyValue;
  const label = button.querySelector<HTMLElement>('[data-copy-label]');
  if (!value || !label) return;

  const original = label.textContent ?? '';
  const copied = button.dataset.copiedLabel ?? 'Copied';

  const done = () => {
    label.textContent = copied;
    window.setTimeout(() => {
      label.textContent = original;
    }, 2000);
  };

  const fallback = () => {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const exec = (document as unknown as { execCommand?: (command: string) => boolean }).execCommand;
      if (exec?.('copy')) done();
      else label.textContent = value;
    } catch {
      label.textContent = value;
    } finally {
      textarea.remove();
    }
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).then(done).catch(fallback);
  } else {
    fallback();
  }
}

async function handleContactSubmit(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]');
  if (!status || !submit) return;

  const original = submit.innerHTML;
  submit.disabled = true;
  submit.textContent = form.dataset.sending ?? 'Sending…';
  status.className = 'form-status is-visible';
  status.textContent = '';

  try {
    const body = new URLSearchParams(Array.from(new FormData(form).entries()) as [string, string][]).toString();
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    if (!response.ok) throw new Error(`Request failed: ${response.status}`);

    status.classList.add('is-success');
    status.textContent = form.dataset.success ?? 'Message sent.';
    form.reset();
  } catch {
    status.classList.add('is-error');
    status.textContent = form.dataset.error ?? 'Message could not be sent.';
  } finally {
    submit.disabled = false;
    submit.innerHTML = original;
  }
}

// Global listeners, attached once per document.
// Language switches must resolve before Astro's View Transition click handler.
document.addEventListener(
  'click',
  (event) => {
    const langSwitch = (event.target as Element).closest<HTMLAnchorElement>('[data-lang-switch]');
    if (!langSwitch) return;

    let hash = window.location.hash;
    if (!hash) {
      const marker = window.innerHeight * 0.3;
      const sections = Array.from(document.querySelectorAll<HTMLElement>('section[id]'));
      let current = '';
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= marker) current = section.id;
      }
      if (current && current !== 'top') hash = `#${current}`;
    }

    if (!hash) return;
    event.preventDefault();
    const href = langSwitch.getAttribute('href') ?? '/';
    window.location.href = `${href.split('#')[0]}${hash}`;
  },
  true,
);

document.addEventListener('click', (event) => {
  const target = event.target as Element;

  const menuToggle = target.closest<HTMLElement>('[data-menu-toggle]');
  if (menuToggle) {
    const dialog = document.querySelector<HTMLDialogElement>('[data-menu-dialog]');
    if (dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
      menuToggle.setAttribute('aria-expanded', 'true');
    }
    return;
  }

  const menuClose = target.closest<HTMLElement>('[data-menu-close]');
  if (menuClose) {
    document.querySelector<HTMLDialogElement>('[data-menu-dialog]')?.close();
    return;
  }

  const menuLink = target.closest<HTMLElement>('[data-menu-link]');
  if (menuLink) {
    document.querySelector<HTMLDialogElement>('[data-menu-dialog]')?.close();
    return;
  }

  const copyButton = target.closest<HTMLElement>('[data-copy-email]');
  if (copyButton) {
    handleCopy(copyButton);
  }
});

document.addEventListener('pointermove', (event) => {
  const target = event.target as Element;
  const magnetic = target.closest<HTMLElement>('[data-magnetic]');
  if (magnetic && finePointer.matches && !prefersReducedMotion.matches) {
    const rect = magnetic.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left - rect.width / 2) * 0.12, -3, 3);
    const y = clamp((event.clientY - rect.top - rect.height / 2) * 0.18, -2.5, 2.5);
    magnetic.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  const label = document.querySelector<HTMLElement>('[data-cursor-label]');
  if (!label) return;

  if (!finePointer.matches || prefersReducedMotion.matches) {
    label.classList.remove('is-visible');
    return;
  }

  const row = target.closest('.work-row');
  if (row) {
    label.style.left = `${event.clientX + 18}px`;
    label.style.top = `${event.clientY + 18}px`;
    label.classList.add('is-visible');
  } else {
    label.classList.remove('is-visible');
  }
});

document.addEventListener('pointerout', (event) => {
  const magnetic = (event.target as Element).closest<HTMLElement>('[data-magnetic]');
  if (magnetic && !magnetic.contains(event.relatedTarget as Node | null)) {
    magnetic.style.transform = '';
  }
});

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate);

function initPage() {
  initReveals();
  initCounters();
  initMenu();
  initCursorLabel();
  initContactCurtain();
  initContactForm();
  updateScrollUI();

  if (window.location.hash) {
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(window.location.hash);
      target?.scrollIntoView({ block: 'start' });
    }, 80);
  }
}

initPage();
(window as Window & { __ajiMotionReady?: boolean }).__ajiMotionReady = true;
document.addEventListener('astro:page-load', initPage);

prefersReducedMotion.addEventListener('change', (event) => {
  if (event.matches) {
    document.querySelectorAll('[data-reveal]').forEach((element) => element.classList.add('is-visible'));
    document.querySelector('[data-cursor-label]')?.classList.remove('is-visible');
    updateScrollUI();
  }
});
