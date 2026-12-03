import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUp, ArrowUpRight } from 'lucide-react';

export type WorkCategory = 'web-app' | 'company' | 'growth';
export type WorkStatus = 'live' | 'internal' | 'portal' | 'offline' | 'campaign';

export interface WorkProject {
  id: string;
  title: string;
  role: string;
  description: string;
  features: string[];
  category: WorkCategory;
  categoryLabel: string;
  year: string;
  status: WorkStatus;
  statusLabel: string;
  url: string;
  image: string;
  srcSet: string;
  cover: boolean;
  stack: string[];
  featured: boolean;
}

export interface WorkLabels {
  hint: string;
  cover: string;
  role: string;
  year: string;
  stack: string;
  viewProject: string;
  empty: string;
  noLink: string;
  filterLabel: string;
  filters: Record<'all' | WorkCategory, string>;
  resultCount: string;
  showAll: string;
  showLess: string;
}

interface Props {
  projects: WorkProject[];
  labels: WorkLabels;
}

type Filter = 'all' | WorkCategory;

const filters: Filter[] = ['all', 'web-app', 'company', 'growth'];

function galleryImage(project: WorkProject): string {
  return project.srcSet ? project.image.replace(/\.webp$/i, '-900.webp') : project.image;
}

type GalleryController = import('../scripts/work-gallery').WorkGallery;

function hasPublicLink(project: WorkProject): boolean {
  return Boolean(project.url) && project.status !== 'offline' && project.status !== 'campaign';
}

export default function WorkIndex({ projects, labels }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [activeId, setActiveId] = useState(projects[0]?.id ?? '');
  const [showAllMobile, setShowAllMobile] = useState(false);
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const manualPreviewRef = useRef(false);
  const galleryCanvasRef = useRef<HTMLCanvasElement>(null);
  const galleryRef = useRef<GalleryController | null>(null);
  const [galleryReady, setGalleryReady] = useState(false);
  const [galleryTick, setGalleryTick] = useState(0);

  const filtered = useMemo(
    () => projects.filter((project) => filter === 'all' || project.category === filter),
    [filter, projects],
  );

  const active = filtered.find((project) => project.id === activeId) ?? filtered[0];

  useEffect(() => {
    if (!filtered.some((project) => project.id === activeId)) {
      setActiveId(filtered[0]?.id ?? '');
    }
  }, [activeId, filtered]);

  // Scroll-driven preview: the row crossing the viewport center becomes active.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-project-id]'));
    if (rows.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (manualPreviewRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const id = (visible.target as HTMLElement).dataset.projectId;
        if (id) setActiveId(id);
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0 },
    );

    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [filtered]);

  // 3D gallery (desktop, fine pointer, motion allowed). Falls back to the static preview.
  useEffect(() => {
    const canvas = galleryCanvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root || reduceMotion) return;
    if (!window.matchMedia('(min-width: 1081px) and (pointer: fine)').matches) return;

    let cancelled = false;
    import('../scripts/work-gallery')
      .then(({ mountWorkGallery }) => {
        if (cancelled) return;
        galleryRef.current = mountWorkGallery(canvas, root, () => {
          if (!cancelled) setGalleryReady(true);
        });
        setGalleryTick((tick) => tick + 1);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      galleryRef.current?.destroy();
      galleryRef.current = null;
      setGalleryReady(false);
    };
  }, [reduceMotion]);


  useEffect(() => {
    galleryRef.current?.setItems(filtered.map(galleryImage));
  }, [filtered, galleryTick]);

  useEffect(() => {
    if (!active) return;
    galleryRef.current?.setActive(filtered.findIndex((project) => project.id === active.id));
  }, [active, filtered, galleryTick]);

  const activeIndex = active ? filtered.findIndex((project) => project.id === active.id) + 1 : 0;
  const counter = `${String(activeIndex).padStart(2, '0')} / ${String(filtered.length).padStart(2, '0')}`;
  const resultLabel = labels.resultCount.replace('{count}', String(filtered.length));

  return (
    <div className="work-index" ref={rootRef}>
      <div className="work-toolbar">
        <div className="work-filters" role="group" aria-label={labels.filterLabel}>
          {filters.map((key) => {
            const isActive = filter === key;
            return (
              <button
                key={key}
                type="button"
                className={`work-filter${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => {
                  setFilter(key);
                  setShowAllMobile(false);
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="work-filter-ink"
                    className="work-filter-ink"
                    transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span>{labels.filters[key]}</span>
              </button>
            );
          })}
        </div>
        <span className="work-hint">{labels.hint}</span>
      </div>

      <p className="sr-only" aria-live="polite">{resultLabel}</p>

      <div className="work-layout">
        <motion.ul layout className="work-list">
          <AnimatePresence initial={false}>
            {filtered.map((project, index) => {
              const isActive = active?.id === project.id;
              const rowClass = `work-row${isActive ? ' is-active' : ''}`;
              const commonProps = {
                className: rowClass,
                'data-project-id': project.id,
                onMouseEnter: () => {
                  manualPreviewRef.current = true;
                  setActiveId(project.id);
                },
                onMouseLeave: () => {
                  manualPreviewRef.current = false;
                },
                onFocus: () => {
                  manualPreviewRef.current = true;
                  setActiveId(project.id);
                },
                onBlur: () => {
                  manualPreviewRef.current = false;
                },
              };

              const content = (
                <>
                  <span className="index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="row-main">
                    <span className="row-title">{project.title}</span>
                    <span className="row-meta">
                      {project.categoryLabel} · {project.role}
                    </span>
                  </span>
                  <span className="row-year">{project.year}</span>
                  <span className="row-arrow" aria-hidden="true">
                    <ArrowUpRight size={13} strokeWidth={1.7} />
                  </span>
                </>
              );

              return (
                <motion.li
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {hasPublicLink(project) ? (
                    <a
                      {...commonProps}
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.title} — ${labels.viewProject}`}
                    >
                      {content}
                    </a>
                  ) : (
                    <button
                      {...commonProps}
                      type="button"
                      onClick={() => setActiveId(project.id)}
                      aria-label={`${project.title} — ${project.statusLabel}`}
                    >
                      {content}
                    </button>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>

        <div className={`work-preview${galleryReady ? ' has-gallery' : ''}`}>
          <div className="work-preview-sticky">
            <canvas className="work-gallery" ref={galleryCanvasRef} aria-hidden="true" />
            {active ? (
              <>
                <div className="work-preview-frame" data-tilt data-tilt-max="6">
                  <span className="tilt-glare" aria-hidden="true"></span>
                  <div className="work-preview-browser" aria-hidden="true">
                    <i></i><i></i><i></i>
                    <span className="browser-url">{active.url || active.title.toLowerCase().replace(/\s+/g, '')}</span>
                  </div>
                  <div className="work-preview-image">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={active.id}
                        src={active.image}
                        srcSet={active.srcSet || undefined}
                        sizes={active.srcSet ? '(max-width: 1080px) 90vw, 42vw' : undefined}
                        width="1440"
                        height="900"
                        alt={`${active.title} preview`}
                        loading="lazy"
                        decoding="async"
                        initial={{ opacity: 0, scale: 1.04, clipPath: 'inset(0 0 8% 0)' }}
                        animate={{ opacity: 1, scale: 1, clipPath: 'inset(0 0 0% 0)' }}
                        exit={{ opacity: 0 }}
                        transition={reduceMotion ? { duration: 0 } : { duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </AnimatePresence>
                  </div>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={active.id}
                    className="work-preview-info"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="work-preview-kicker">
                      <span>{active.categoryLabel}</span>
                      <span>·</span>
                      <span>{active.year}</span>
                      <span className="work-status">{active.statusLabel}</span>
                      {active.cover && <span>· {labels.cover}</span>}
                      <span className="work-preview-counter">{counter}</span>
                    </div>
                    <h3 className="work-preview-title">{active.title}</h3>
                    <p className="work-preview-desc">{active.description}</p>
                    {active.features.length > 0 && (
                      <ul className="work-preview-features">
                        {active.features.map((feature, index) => (
                          <li key={index}>{feature}</li>
                        ))}
                      </ul>
                    )}
                    <div className="work-preview-tags">
                      {active.stack.map((item) => <span className="tag" key={item}>{item}</span>)}
                    </div>
                    {hasPublicLink(active) ? (
                      <a
                        className="work-preview-link"
                        href={active.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {labels.viewProject}
                        <ArrowUpRight size={14} strokeWidth={1.7} />
                      </a>
                    ) : (
                      <span className="work-preview-link" style={{ color: 'var(--color-muted-2)' }}>
                        {active.status === 'offline' ? labels.noLink : active.statusLabel}
                      </span>
                    )}
                  </motion.div>
                </AnimatePresence>
              </>
            ) : (
              <p className="work-empty">{labels.empty}</p>
            )}
          </div>
        </div>
      </div>

      <div className={`work-mobile${showAllMobile ? ' is-expanded' : ''}`}>
        {filtered.map((project) => {
          const cardBody = (
            <>
              <div className="work-card-image" data-tilt>
                <img
                  src={project.image}
                  srcSet={project.srcSet || undefined}
                  sizes={project.srcSet ? '(max-width: 640px) calc(100vw - 2.5rem), 45vw' : undefined}
                  width="1440"
                  height="900"
                  alt={`${project.title} preview`}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="work-card-body">
                <div className="work-card-meta">
                  <span>{project.categoryLabel}</span>
                  <span>·</span>
                  <span>{project.year}</span>
                  <span className="work-status">{project.statusLabel}</span>
                  {project.cover && <span>· {labels.cover}</span>}
                </div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                {project.features.length > 0 && (
                  <ul className="work-card-features">
                    {project.features.slice(0, 3).map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                )}
                <div className="work-card-foot">
                  <div className="work-preview-tags">
                    {project.stack.slice(0, 3).map((item) => (
                      <span className="tag" key={item}>{item}</span>
                    ))}
                  </div>
                  {hasPublicLink(project) ? (
                    <span className="work-preview-link">
                      {labels.viewProject}
                      <ArrowUpRight size={14} strokeWidth={1.7} />
                    </span>
                  ) : (
                    <span className="work-preview-link" style={{ color: 'var(--color-muted-2)' }}>
                      {project.status === 'offline' ? labels.noLink : project.statusLabel}
                    </span>
                  )}
                </div>
              </div>
            </>
          );

          return hasPublicLink(project) ? (
            <a
              className="work-card"
              key={project.id}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {cardBody}
            </a>
          ) : (
            <article className="work-card" key={project.id}>
              {cardBody}
            </article>
          );
        })}

        {filtered.length > 6 && (
          <button
            className="work-more"
            type="button"
            onClick={() => setShowAllMobile((value) => !value)}
          >
            {showAllMobile
              ? labels.showLess
              : labels.showAll.replace('{count}', String(filtered.length))}
            {showAllMobile
              ? <ArrowUp size={15} strokeWidth={1.7} />
              : <ArrowDown size={15} strokeWidth={1.7} />}
          </button>
        )}
      </div>
    </div>
  );
}
