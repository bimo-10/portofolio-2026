const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);
const finePointer = window.matchMedia("(pointer: fine)");

let revealObserver: IntersectionObserver | null = null;
let countObserver: IntersectionObserver | null = null;
let scrollFrame = 0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function setActiveSection(id: string) {
  document
    .querySelectorAll<HTMLElement>("[data-nav-link], [data-rail-link]")
    .forEach((link) => {
      link.classList.toggle("is-active", link.dataset.section === id);
    });
}

function updateScrollUI() {
  const scrollTop = window.scrollY;
  const doc = document.documentElement;
  const maxScroll = doc.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0;
  doc.style.setProperty("--scroll-progress", String(progress));

  const header = document.querySelector<HTMLElement>("[data-header]");
  header?.classList.toggle("is-scrolled", scrollTop > 16);

  if (header) {
    const probeY = header.getBoundingClientRect().height + 8;
    const underHeader = document.elementFromPoint(
      window.innerWidth / 2,
      probeY,
    );
    const overDark = Boolean(
      underHeader?.closest(".section--ink, .site-footer"),
    );
    header.classList.toggle("is-inverted", overDark);
    document
      .querySelector(".editorial-rail")
      ?.classList.toggle("is-inverted", overDark);
  }

  const mobileBar = document.querySelector<HTMLElement>("[data-mobile-bar]");
  mobileBar?.classList.toggle(
    "is-visible",
    scrollTop > window.innerHeight * 0.45,
  );

  const sections = Array.from(
    document.querySelectorAll<HTMLElement>("section[id]"),
  );
  if (sections.length > 0) {
    const marker = scrollTop + window.innerHeight * 0.32;
    let current = sections[0]?.id ?? "";
    for (const section of sections) {
      if (section.offsetTop <= marker) current = section.id;
    }
    if (current) setActiveSection(current);
  }

  const timeline = document.querySelector<HTMLElement>("[data-timeline]");
  const timelineProgress = document.querySelector<HTMLElement>(
    "[data-timeline-progress]",
  );
  if (timeline && timelineProgress) {
    const rect = timeline.getBoundingClientRect();
    const value = clamp(
      (window.innerHeight * 0.62 - rect.top) / rect.height,
      0,
      1,
    );
    timelineProgress.style.setProperty("--timeline-progress", String(value));
  }

  const timelineItems = Array.from(
    document.querySelectorAll<HTMLElement>("[data-timeline-item]"),
  );
  const experienceYear = document.querySelector<HTMLElement>(
    "[data-experience-year]",
  );
  if (timelineItems.length > 0 && experienceYear) {
    const marker = scrollTop + window.innerHeight * 0.42;
    let currentItem = timelineItems[0];
    for (const item of timelineItems) {
      if (item.getBoundingClientRect().top + scrollTop <= marker)
        currentItem = item;
    }
    timelineItems.forEach((item) =>
      item.classList.toggle("is-in-view", item === currentItem),
    );
    const year = currentItem.dataset.year ?? "";
    if (year && experienceYear.textContent !== year) {
      experienceYear.textContent = year;
      experienceYear.classList.remove("is-changing");
      void experienceYear.offsetWidth;
      experienceYear.classList.add("is-changing");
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

  // Hold the hero entrance until the space intro has left the screen.
  if (document.documentElement.dataset.intro === "play") {
    window.addEventListener("aji:intro-done", initReveals, { once: true });
    return;
  }

  const elements = Array.from(
    document.querySelectorAll<HTMLElement>("[data-reveal]"),
  );
  if (elements.length === 0) return;

  if (prefersReducedMotion.matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver?.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );

  elements.forEach((element) => {
    if (element.classList.contains("is-visible")) return;
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      element.classList.add("is-visible");
    } else {
      revealObserver?.observe(element);
    }
  });
}

function initCounters() {
  countObserver?.disconnect();

  const counters = Array.from(
    document.querySelectorAll<HTMLElement>("[data-count]"),
  );
  if (counters.length === 0) return;

  const run = (element: HTMLElement) => {
    if (element.dataset.counted === "true") return;
    element.dataset.counted = "true";

    const target = Number(element.dataset.countTo ?? 0);
    const suffix = element.dataset.countSuffix ?? "";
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
  const dialog =
    document.querySelector<HTMLDialogElement>("[data-menu-dialog]");
  if (!dialog) return;

  if (dialog.dataset.bound !== "true") {
    dialog.dataset.bound = "true";
    dialog.addEventListener("close", () => {
      document.body.style.overflow = "";
      document
        .querySelector<HTMLElement>("[data-menu-toggle]")
        ?.setAttribute("aria-expanded", "false");
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

function initCursorLabel() {
  const label = document.querySelector<HTMLElement>("[data-cursor-label]");
  if (!label) return;

  const text = document.body.dataset.cursorText ?? "View live";
  label.textContent = text;

  if (!finePointer.matches || prefersReducedMotion.matches) {
    label.classList.remove("is-visible");
    return;
  }
}

function initContactCurtain() {
  const contact = document.getElementById("contact");
  if (!contact || contact.classList.contains("is-revealed")) return;

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        contact.classList.add("is-revealed");
        observer.disconnect();
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -12% 0px" },
  );

  observer.observe(contact);
}

function initContactForm() {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  if (!form || form.dataset.bound === "true") return;
  form.dataset.bound = "true";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const submitter = (event as SubmitEvent).submitter as HTMLElement | null;
    const channel = submitter?.dataset.channel === "email" ? "email" : "whatsapp";
    void handleContactSubmit(form, channel);
  });
}

function handleCopy(button: HTMLElement) {
  const value = button.dataset.copyValue;
  const label = button.querySelector<HTMLElement>("[data-copy-label]");
  if (!value || !label) return;

  const original = label.textContent ?? "";
  const copied = button.dataset.copiedLabel ?? "Copied";

  const done = () => {
    label.textContent = copied;
    window.setTimeout(() => {
      label.textContent = original;
    }, 2000);
  };

  const fallback = () => {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const exec = (
        document as unknown as { execCommand?: (command: string) => boolean }
      ).execCommand;
      if (exec?.("copy")) done();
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

const DEFAULT_MESSAGE_TEMPLATE =
  "Hello Aji Bimantoro,\n\nMy name is {name}, and I’m reaching out through your portfolio website.\n\n{message}\n\nYou can reach me by email at {email} or WhatsApp at {number}.\n\nBest regards,\n{name}";

async function handleContactSubmit(
  form: HTMLFormElement,
  channel: "whatsapp" | "email",
) {
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  if (!status) return;
  status.className = "form-status is-visible";

  const target =
    channel === "email" ? form.dataset.email : form.dataset.whatsapp;
  if (!target) {
    status.classList.add("is-error");
    status.textContent = form.dataset.error ?? "Message could not be sent.";
    return;
  }

  const data = new FormData(form);
  const field = (key: string) => String(data.get(key) ?? "").trim();
  const fill = (template: string) =>
    template.replace(/\{(name|email|message|number)\}/g, (_, key: string) =>
      field(key),
    );

  if (channel === "email") {
    const subject = fill(form.dataset.mailSubject || "Portfolio enquiry — {name}");
    const body = fill(form.dataset.mailTemplate || DEFAULT_MESSAGE_TEMPLATE);
    window.location.href = `mailto:${target}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.classList.add("is-success");
    status.textContent = form.dataset.successEmail ?? "Email app opened.";
    form.reset();
    return;
  }

  const text = fill(
    form.dataset.waTemplate || DEFAULT_MESSAGE_TEMPLATE.replace("{name},", "*{name}*,"),
  );
  const url = `https://wa.me/${target}?text=${encodeURIComponent(text)}`;

  const opened = window.open(url, "_blank");
  if (opened) opened.opener = null;
  else window.location.href = url;

  status.classList.add("is-success");
  status.textContent = form.dataset.success ?? "WhatsApp opened.";
  form.reset();
}

const tiltState = new WeakMap<HTMLElement, number>();

function handleTilt(event: PointerEvent) {
  const tilt = (event.target as Element).closest<HTMLElement>("[data-tilt]");
  if (!tilt || !finePointer.matches || prefersReducedMotion.matches) return;

  const rect = tilt.getBoundingClientRect();
  const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  const max = Number(tilt.dataset.tiltMax ?? 8);

  cancelAnimationFrame(tiltState.get(tilt) ?? 0);
  tiltState.set(
    tilt,
    requestAnimationFrame(() => {
      tilt.classList.add("is-tilting");
      tilt.style.setProperty(
        "--tilt-x",
        `${((0.5 - py) * max * 2).toFixed(2)}deg`,
      );
      tilt.style.setProperty(
        "--tilt-y",
        `${((px - 0.5) * max * 2).toFixed(2)}deg`,
      );
      tilt.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
      tilt.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
      tilt.style.setProperty("--glare-o", "1");
    }),
  );
}

function resetTilt(tilt: HTMLElement) {
  cancelAnimationFrame(tiltState.get(tilt) ?? 0);
  tilt.classList.remove("is-tilting");
  tilt.style.setProperty("--tilt-x", "0deg");
  tilt.style.setProperty("--tilt-y", "0deg");
  tilt.style.setProperty("--glare-o", "0");
}

let sceneCleanups: Array<() => void> = [];

function runWhenIdle(callback: () => void) {
  const idle = (
    window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number },
      ) => number;
    }
  ).requestIdleCallback;
  if (idle) idle(callback, { timeout: 1200 });
  else window.setTimeout(callback, 200);
}

function initHeroScene() {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-hero-scene]");
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (!canvas || !hero || canvas.dataset.mounted === "true") return;
  canvas.dataset.mounted = "true";

  runWhenIdle(() => {
    import("./hero-scene")
      .then(({ mountHeroScene }) => {
        if (!canvas.isConnected) return;
        sceneCleanups.push(mountHeroScene(canvas, hero));
      })
      .catch(() => {
        canvas.hidden = true;
      });
  });
}

function initSkillGlobe() {
  const globe = document.querySelector<HTMLElement>("[data-skill-globe]");
  if (!globe || globe.dataset.mounted === "true") return;
  globe.dataset.mounted = "true";

  import("./skill-globe")
    .then(({ mountSkillGlobe }) => {
      if (!globe.isConnected) return;
      sceneCleanups.push(mountSkillGlobe(globe));
    })
    .catch(() => {
      globe.hidden = true;
    });
}

const wideScreen = window.matchMedia("(min-width: 901px)");

/** Import and mount a scene only once its element comes within ~400px of the viewport. */
function mountWhenNear(element: HTMLElement, mount: () => Promise<() => void>) {
  if (element.dataset.mounted === "true") return;
  element.dataset.mounted = "true";

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      mount()
        .then((cleanup) => {
          if (element.isConnected) sceneCleanups.push(cleanup);
          else cleanup();
        })
        .catch(() => {
          element.hidden = true;
        });
    },
    { rootMargin: "400px 0px" },
  );
  observer.observe(element);
  sceneCleanups.push(() => observer.disconnect());
}

function initSectionScenes() {
  if (!wideScreen.matches) return;

  const path = document.querySelector<HTMLCanvasElement>(
    "[data-experience-path]",
  );
  if (path) {
    mountWhenNear(path, async () => {
      const { mountExperiencePath } = await import("./experience-path");
      return mountExperiencePath(path);
    });
  }

  const pinboard = document.querySelector<HTMLElement>("[data-pinboard]");
  if (pinboard) {
    mountWhenNear(pinboard, async () => {
      const { mountPinboard } = await import("./pinboard");
      return mountPinboard(pinboard);
    });
  }
}

function initContactScene() {
  if (!wideScreen.matches) return;
  const section = document.getElementById("contact");
  const globe = section?.querySelector<HTMLCanvasElement>(
    "[data-contact-globe]",
  );
  if (!section || !globe) return;
  mountWhenNear(globe, async () => {
    const { mountContactGlobe } = await import("./contact-globe");
    return mountContactGlobe(globe, section);
  });
}

function destroyScenes() {
  sceneCleanups.forEach((cleanup) => cleanup());
  sceneCleanups = [];
}

// ---------- Theme (light / dark / system) ----------
type ThemePref = "light" | "dark" | "system";
const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

function readThemePref(): ThemePref {
  const pref = document.documentElement.dataset.themePref;
  return pref === "light" || pref === "dark" ? pref : "system";
}

function syncThemeSwitches() {
  const pref = readThemePref();
  document
    .querySelectorAll<HTMLElement>("[data-theme-option]")
    .forEach((button) => {
      button.setAttribute(
        "aria-checked",
        String(button.dataset.themeOption === pref),
      );
    });
}

function applyThemePref() {
  const before = document.documentElement.dataset.theme;
  (window as Window & { __applyTheme?: () => void }).__applyTheme?.();
  syncThemeSwitches();
  if (document.documentElement.dataset.theme !== before) {
    document.dispatchEvent(
      new CustomEvent("themechange", {
        detail: { theme: document.documentElement.dataset.theme },
      }),
    );
  }
}

function setThemePref(pref: ThemePref, origin?: HTMLElement) {
  try {
    localStorage.setItem("theme", pref);
  } catch {
    // Storage unavailable (private mode): still apply for this page view.
    document.documentElement.dataset.themePref = pref;
  }

  const willChange =
    (pref === "dark" || (pref === "system" && darkScheme.matches)) !==
    (document.documentElement.dataset.theme === "dark");
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (!willChange || !doc.startViewTransition || prefersReducedMotion.matches) {
    applyThemePref();
    return;
  }

  // Circular reveal from the clicked button.
  const rect = origin?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const root = document.documentElement;
  root.classList.add("is-theme-switching");
  const transition = doc.startViewTransition(() => applyThemePref());
  transition.ready
    .then(
      () =>
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 650,
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ).finished,
    )
    .catch(() => {})
    .finally(() => root.classList.remove("is-theme-switching"));
}

// Follow the OS while on "system". Also re-check when the tab comes back into view,
// in case the OS setting changed while the page was in the background.
const followSystem = () => {
  if (readThemePref() === "system") applyThemePref();
};
darkScheme.addEventListener("change", followSystem);
window.addEventListener("focus", followSystem);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) followSystem();
});

// Global listeners, attached once per document.
// Language switches must resolve before Astro's View Transition click handler.
document.addEventListener(
  "click",
  (event) => {
    const langSwitch = (event.target as Element).closest<HTMLAnchorElement>(
      "[data-lang-switch]",
    );
    // Exact counterpart pages (e.g. a translated note) keep their own URL.
    if (!langSwitch || langSwitch.hasAttribute("data-lang-exact")) return;

    let hash = window.location.hash;
    if (!hash) {
      const marker = window.innerHeight * 0.3;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>("section[id]"),
      );
      let current = "";
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= marker) current = section.id;
      }
      if (current && current !== "top") hash = `#${current}`;
    }

    if (!hash) return;
    event.preventDefault();
    const href = langSwitch.getAttribute("href") ?? "/";
    window.location.href = `${href.split("#")[0]}${hash}`;
  },
  true,
);

document.addEventListener("click", (event) => {
  const target = event.target as Element;

  const menuToggle = target.closest<HTMLElement>("[data-menu-toggle]");
  if (menuToggle) {
    const dialog =
      document.querySelector<HTMLDialogElement>("[data-menu-dialog]");
    if (dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
      menuToggle.setAttribute("aria-expanded", "true");
    }
    return;
  }

  const menuClose = target.closest<HTMLElement>("[data-menu-close]");
  if (menuClose) {
    document.querySelector<HTMLDialogElement>("[data-menu-dialog]")?.close();
    return;
  }

  const menuLink = target.closest<HTMLElement>("[data-menu-link]");
  if (menuLink) {
    document.querySelector<HTMLDialogElement>("[data-menu-dialog]")?.close();
    return;
  }

  const themeOption = target.closest<HTMLElement>("[data-theme-option]");
  if (themeOption) {
    const value = themeOption.dataset.themeOption;
    if (value === "light" || value === "dark" || value === "system")
      setThemePref(value, themeOption);
    return;
  }

  const copyButton = target.closest<HTMLElement>("[data-copy-email]");
  if (copyButton) {
    handleCopy(copyButton);
  }
});

document.addEventListener("pointermove", (event) => {
  const target = event.target as Element;
  handleTilt(event);
  const magnetic = target.closest<HTMLElement>("[data-magnetic]");
  if (magnetic && finePointer.matches && !prefersReducedMotion.matches) {
    const rect = magnetic.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left - rect.width / 2) * 0.12, -3, 3);
    const y = clamp(
      (event.clientY - rect.top - rect.height / 2) * 0.18,
      -2.5,
      2.5,
    );
    magnetic.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  const label = document.querySelector<HTMLElement>("[data-cursor-label]");
  if (!label) return;

  if (!finePointer.matches || prefersReducedMotion.matches) {
    label.classList.remove("is-visible");
    return;
  }

  const row = target.closest(".work-row");
  if (row) {
    label.style.left = `${event.clientX + 18}px`;
    label.style.top = `${event.clientY + 18}px`;
    label.classList.add("is-visible");
  } else {
    label.classList.remove("is-visible");
  }
});

document.addEventListener("pointerout", (event) => {
  const tilt = (event.target as Element).closest<HTMLElement>("[data-tilt]");
  if (tilt && !tilt.contains(event.relatedTarget as Node | null)) {
    resetTilt(tilt);
  }

  const magnetic = (event.target as Element).closest<HTMLElement>(
    "[data-magnetic]",
  );
  if (magnetic && !magnetic.contains(event.relatedTarget as Node | null)) {
    magnetic.style.transform = "";
  }
});

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);

// Hero ticker: the marquee runs on its own; scrolling briefly speeds it up, then it eases back.
let tickerBoost = 1;
let tickerFrame = 0;
let tickerLastY = window.scrollY;

function settleTicker() {
  const animations = Array.from(
    document.querySelectorAll<HTMLElement>(".ticker-track"),
  ).flatMap((track) => track.getAnimations());
  if (!animations.length) {
    tickerFrame = 0;
    return;
  }
  tickerBoost += (1 - tickerBoost) * 0.06;
  const done = Math.abs(tickerBoost - 1) < 0.02;
  if (done) tickerBoost = 1;
  animations.forEach((animation) => animation.updatePlaybackRate(tickerBoost));
  tickerFrame = done ? 0 : window.requestAnimationFrame(settleTicker);
}

window.addEventListener(
  "scroll",
  () => {
    const delta = Math.abs(window.scrollY - tickerLastY);
    tickerLastY = window.scrollY;
    if (prefersReducedMotion.matches) return;
    tickerBoost = Math.min(Math.max(tickerBoost, 1 + delta * 0.06), 4);
    if (!tickerFrame) tickerFrame = window.requestAnimationFrame(settleTicker);
  },
  { passive: true },
);

function initScenes() {
  initHeroScene();
  initSkillGlobe();
  initSectionScenes();
  initContactScene();
}

function initPage() {
  initReveals();
  initCounters();
  initMenu();
  initCursorLabel();
  initContactCurtain();
  initContactForm();
  syncThemeSwitches();
  // WebGL scenes compete with the intro for the main thread: start them once it has left.
  if (document.documentElement.dataset.intro === "play") {
    window.addEventListener("aji:intro-done", initScenes, { once: true });
  } else {
    initScenes();
  }
  updateScrollUI();

  if (window.location.hash) {
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(window.location.hash);
      target?.scrollIntoView({ block: "start" });
    }, 80);
  }
}

initPage();
(window as Window & { __ajiMotionReady?: boolean }).__ajiMotionReady = true;
document.addEventListener("astro:page-load", initPage);
document.addEventListener("astro:before-swap", destroyScenes);

prefersReducedMotion.addEventListener("change", (event) => {
  if (event.matches) {
    document
      .querySelectorAll("[data-reveal]")
      .forEach((element) => element.classList.add("is-visible"));
    document
      .querySelector("[data-cursor-label]")
      ?.classList.remove("is-visible");
    updateScrollUI();
  }
});
