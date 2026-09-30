import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../data/projects';
import './Projects.css';

const Balatro = lazy(() => import('./Balatro'));
const VimArenaBackground = lazy(() => import('./VimArenaBackground'));

const BACKGROUNDS = PROJECTS.map((project) => {
    const title = project.title.toLowerCase();
    if (title.includes('joqer') || title.includes('balatro')) return 'balatro';
    if (title.includes('vim') || title.includes('arena')) return 'vimarena';
    return null;
});

const BG_FADE_MS = 500;

class BackgroundBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

const REST = 0.25;
const TRAVEL = 1 - REST * 2;

export default function Projects() {
    const sectionRef = useRef(null);
    const trackRef = useRef(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPinned, setIsPinned] = useState(false);
    const [isNarrowScreen, setIsNarrowScreen] = useState(false);
    const currentIndexRef = useRef(0);
    const isPinnedRef = useRef(false);

    const unpinned = isNarrowScreen;

    const geomRef = useRef({ frame: 0, nav: 0, sectionTop: 0, segs: 1 });

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 768px)');
        const sync = () => setIsNarrowScreen(mq.matches);
        sync();
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
    }, []);

    useEffect(() => {
        if (unpinned) return;

        const section = sectionRef.current;
        const track = trackRef.current;
        if (!section || !track) return;

        let raf = 0;
        let max = 0;
        let segs = 1;
        let frame = 0;
        let nav = 0;
        let idle = 0;
        const measure = () => {
            const bar = document.querySelector('.navbar');
            nav = bar ? bar.offsetHeight : 0;
            frame = window.innerHeight - nav;
            max = track.scrollWidth - track.clientWidth;
            segs = Math.max(track.children.length - 1, 1);
            geomRef.current = {
                frame,
                nav,
                segs,
                sectionTop: section.getBoundingClientRect().top + window.scrollY,
            };
        };

        const update = () => {
            raf = 0;
            const rect = section.getBoundingClientRect();
            const progress = frame > 0
                ? Math.min(Math.max((nav - rect.top) / (segs * frame), 0), 1)
                : 0;
            const raw = progress * segs;
            const idx = Math.min(Math.floor(raw), segs - 1);
            const frac = raw - idx;
            const t = Math.min(Math.max((frac - REST) / TRAVEL, 0), 1);
            const eased = t * t * (3 - 2 * t);
            const x = ((idx + eased) / segs) * max;
            const bgIndex = Math.min(eased < 0.5 ? idx : idx + 1, PROJECTS.length - 1);

            const pinned = rect.top <= nav && rect.bottom > nav;

            track.style.transform = `translate3d(${-x}px, 0, 0)`;

            if (bgIndex !== currentIndexRef.current) {
                currentIndexRef.current = bgIndex;
                setCurrentIndex(bgIndex);
            }
            if (pinned !== isPinnedRef.current) {
                isPinnedRef.current = pinned;
                setIsPinned(pinned);
            }
        };

        const markScrolling = () => {
            section.classList.add('is-scrolling');
            if (idle) clearTimeout(idle);
            idle = window.setTimeout(() => {
                idle = 0;
                section.classList.remove('is-scrolling');
            }, 400);
        };

        const onResize = () => {
            measure();
            markScrolling();
            if (!raf) raf = requestAnimationFrame(update);
        };
        const onScroll = () => {
            markScrolling();
            if (!raf) raf = requestAnimationFrame(update);
        };

        measure();
        raf = requestAnimationFrame(update);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
            if (raf) cancelAnimationFrame(raf);
            if (idle) clearTimeout(idle);
            section.classList.remove('is-scrolling');
            track.style.transform = '';
        };
    }, [unpinned]);

    const scrollToProject = useCallback((i) => {
        const { frame, nav, sectionTop, segs } = geomRef.current;
        if (!frame) return;
        const raw = i >= segs ? segs - REST / 2 : i + REST / 2;
        window.scrollTo({ top: raw * frame + sectionTop - nav, behavior: 'smooth' });
    }, []);

    useEffect(() => {
        if (unpinned) return;
        const onKey = (e) => {
            if (e.defaultPrevented || !isPinnedRef.current) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            const el = e.target;
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return;

            const at = currentIndexRef.current;
            let next = null;
            if (e.key === 'ArrowRight') next = Math.min(at + 1, PROJECTS.length - 1);
            else if (e.key === 'ArrowLeft') next = Math.max(at - 1, 0);
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = PROJECTS.length - 1;
            if (next === null) return;

            e.preventDefault();
            scrollToProject(next);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [unpinned, scrollToProject]);

    const showShader = !unpinned;
    const pinned = showShader && isPinned;
    const currentBg = BACKGROUNDS[currentIndex];

    return (
        <section
            id="projects"
            className={`section projects-modern-view${unpinned ? ' is-unpinned' : ''}`}
            ref={sectionRef}
            style={{ '--project-count': PROJECTS.length }}
        >
            <div className="projects-pin">
                {showShader && (
                    <>
                        <BackgroundBoundary>
                        <Suspense fallback={null}>
                            <div className={`project-balatro-fixed-bg ${pinned && currentBg === 'balatro' ? 'is-visible' : ''}`}>
                                <Balatro
                                    color1="#d9534f"
                                    color2="#1B4A73"
                                    color3="#0a0e0c"
                                    active={pinned && currentBg === 'balatro'}
                                    fadeMs={BG_FADE_MS}
                                />
                            </div>

                            <div className={`project-vimarena-fixed-bg ${pinned && currentBg === 'vimarena' ? 'is-visible' : ''}`}>
                                <VimArenaBackground
                                    active={pinned && currentBg === 'vimarena'}
                                    fadeMs={BG_FADE_MS}
                                />
                            </div>
                        </Suspense>
                        </BackgroundBoundary>
                    </>
                )}

                <div className="section-header-row">
                    <span className="section-index">01</span>
                    <div>
                        <h2 className="section-title"><span>Projects</span></h2>
                    </div>
                </div>

                <div className="projects-interactive-list" ref={trackRef}>
                    {PROJECTS.map((project, i) => (
                        <div key={project.id} className="project-entry">
                            <div className="project-entry-main">
                                <div className="entry-index">{String(i + 1).padStart(2, '0')}</div>

                                <div className="entry-info">
                                    <div className="entry-header">
                                        <h3 className="entry-title">{project.title}</h3>
                                        <span className="entry-category">{project.type}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="project-expanded-area">
                                <div className="expanded-inner">
                                    <div className="expanded-visual">
                                        {project.video ? (
                                            <video
                                                className="expanded-image"
                                                src={project.video}
                                                poster={project.image}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                preload="metadata"
                                                aria-label={`${project.title} preview`}
                                            />
                                        ) : (
                                            <img
                                                src={project.image}
                                                alt={project.title}
                                                className="expanded-image"
                                                loading="lazy"
                                                decoding="async"
                                                width="1280"
                                                height="720"
                                            />
                                        )}
                                    </div>

                                    <div className="expanded-details">
                                        <p className="full-description">{project.fullDesc}</p>
                                        <div className="expanded-links">
                                            <a href={project.github} target="_blank" rel="noopener noreferrer" className="expanded-link github">
                                                github
                                            </a>
                                            {project.demo && (
                                                <a href={project.demo} target="_blank" rel="noopener noreferrer" className="expanded-link demo">
                                                    try it
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {}
                {!unpinned && (
                    <nav className="projects-progress" aria-label="Projects">
                        <ol className="projects-progress-dots">
                            {PROJECTS.map((project, i) => (
                                <li key={project.id}>
                                    <button
                                        type="button"
                                        className={`projects-progress-dot${i === currentIndex ? ' is-current' : ''}`}
                                        onClick={() => scrollToProject(i)}
                                        aria-current={i === currentIndex ? 'true' : undefined}
                                        aria-label={`${project.title} — project ${i + 1} of ${PROJECTS.length}`}
                                    />
                                </li>
                            ))}
                        </ol>

                    </nav>
                )}
            </div>

            {!unpinned &&
                PROJECTS.map((project, i) => (
                    <div
                        key={`snap-${project.id}`}
                        className="projects-snap"
                        aria-hidden="true"
                        style={{
                            '--snap-at':
                                i >= PROJECTS.length - 1
                                    ? PROJECTS.length - 1 - REST / 2
                                    : i + REST / 2,
                        }}
                    />
                ))}
        </section>
    );
}
