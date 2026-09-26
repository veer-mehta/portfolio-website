import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../data/projects';
import { scrollBehavior, useReducedMotion } from '../hooks/useReducedMotion';
import './Projects.css';

const Balatro = lazy(() => import('./Balatro'));
const VimArenaBackground = lazy(() => import('./VimArenaBackground'));

// One index per project gives one background layer, so at most one of them is
// ever at full opacity.
const BACKGROUNDS = PROJECTS.map((project) => {
    const title = project.title.toLowerCase();
    if (title.includes('joqer') || title.includes('balatro')) return 'balatro';
    if (title.includes('vim') || title.includes('arena')) return 'vimarena';
    return null;
});

// Must stay in step with --project-bg-fade in Projects.css. A background
// keeps drawing for this long after it stops being the current one, so the
// fade-out ends on a live frame instead of a frozen one.
const BG_FADE_MS = 500;

// One frame per project, split into a rest band (REST) at either end of a
// travel window (TRAVEL); Projects.css parks its snap markers at each rest band.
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
    const reducedMotion = useReducedMotion();

    // Four viewport-heights of hijacked scroll is exactly what reduced motion
    // asks you not to do, so the track un-pins into a plain vertical list —
    // the same shape touch already gets.
    const unpinned = isNarrowScreen || reducedMotion;

    // Read by the keyboard handler and the progress dots so they can convert a
    // project index back into a scroll position.
    const geomRef = useRef({ frame: 0, nav: 0, sectionTop: 0, segs: 1 });

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 768px)');
        const sync = () => setIsNarrowScreen(mq.matches);
        sync();
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
    }, []);

    // Vertical scroll drives horizontal travel through the projects.
    // Geometry is cached and only re-measured on resize — reading
    // offsetHeight/scrollWidth every frame forces a synchronous layout.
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
            // One rect read per frame, shared by the progress maths and the pin test.
            const rect = section.getBoundingClientRect();
            // Measured from the first centred position, not the section top: the middle projects would sit a fraction of a frame off-centre.
            const progress = frame > 0
                ? Math.min(Math.max((nav - rect.top) / (segs * frame), 0), 1)
                : 0;
            const raw = progress * segs;
            const idx = Math.min(Math.floor(raw), segs - 1);
            const frac = raw - idx;
            const t = Math.min(Math.max((frac - REST) / TRAVEL, 0), 1);
            const eased = t * t * (3 - 2 * t);
            const x = ((idx + eased) / segs) * max;
            // crossfade hands over once, at the slide midpoint; clamped to the last project, not the last segment
            const bgIndex = Math.min(eased < 0.5 ? idx : idx + 1, PROJECTS.length - 1);

            // The backgrounds are viewport-fixed, so they also need to know
            // the pin is on screen.
            const pinned = rect.top <= nav && rect.bottom > nav;

            track.style.transform = `translate3d(${-x}px, 0, 0)`;

            // Publish the background the centred project is heading into.
            if (bgIndex !== currentIndexRef.current) {
                currentIndexRef.current = bgIndex;
                setCurrentIndex(bgIndex);
            }
            if (pinned !== isPinnedRef.current) {
                isPinnedRef.current = pinned;
                setIsPinned(pinned);
            }
        };

        // A layer four viewports wide is an expensive thing to keep
        // resident for the whole page, so it is only asked for while the
        // track is actually being moved.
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
        // On a frame rather than inline, so the first publish of the
        // centred project happens outside this effect's own body.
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

    // Inverse of the mapping above: put project `i` at the middle of its
    // rest band, which is also where its snap marker sits. Every project
    // rests in the leading quarter of its own segment, except the last,
    // which rests in the trailing quarter of the final segment where the
    // track has run out of travel.
    const scrollToProject = useCallback((i) => {
        const { frame, nav, sectionTop, segs } = geomRef.current;
        if (!frame) return;
        const raw = i >= segs ? segs - REST / 2 : i + REST / 2;
        window.scrollTo({ top: raw * frame + sectionTop - nav, behavior: scrollBehavior() });
    }, []);

    // The track was mouse-and-trackpad only: a keyboard user could not advance
    // it at all. Arrow keys step through it while the pin is on screen.
    useEffect(() => {
        if (unpinned) return;
        const onKey = (e) => {
            // The command palette handles its own arrows and marks them handled.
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

    // The backgrounds only exist on wide screens with motion allowed, and only
    // while the pin is actually on screen.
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
                {/* One fixed background layer per project; only the layer the centred project asks for is at full opacity, and the one it replaces may still be dissolving underneath — that is the crossfade. */}
                {showShader && (
                    <>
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
                                                // Reduced motion gets the poster and a control to
                                                // start it themselves.
                                                autoPlay={!reducedMotion}
                                                loop
                                                muted
                                                playsInline
                                                controls={reducedMotion}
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

                {/* How far through the pin you are, doubling as the pointer-accessible way through the track. */}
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

            {/* One snap point per project, in the section's own scroll length — the pin must not carry the alignment, or one gesture would swallow the whole track. */}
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
