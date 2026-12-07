import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PROJECTS, TRACKS } from '../data/projects';
import './Projects.css';

const Balatro = lazy(() => import('./Balatro'));
const VimArenaBackground = lazy(() => import('./VimArenaBackground'));

function backgroundFor(project) {
    const title = project?.title.toLowerCase() ?? '';
    if (title.includes('joqer') || title.includes('balatro')) return 'balatro';
    if (title.includes('vim') || title.includes('arena')) return 'vimarena';
    return null;
}

// A route id is either a track ("games") or a project; a project keeps the current track when it belongs to it.
// Anything else (the home route) falls back to the first track, so software is the default.
function trackFor(id, current) {
    if (TRACKS.some((t) => t.id === id)) return id;
    const project = PROJECTS.find((p) => p.id === id);
    if (!project) return TRACKS[0].id;
    return project.tracks.includes(current) ? current : project.tracks[0];
}

const BG_FADE_MS = 500;
// Games slide the other way so the two tracks feel distinct.
const REVERSED_TRACKS = new Set(['games']);

class BackgroundBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function ProjectVideo({ src, poster, title }) {
    const ref = useRef(null);

    useEffect(() => {
        const video = ref.current;
        if (!video) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    // play() rejects when the browser blocks autoplay; the poster stays up, which is fine.
                    video.play().catch(() => {});
                } else {
                    video.pause();
                }
            },
            { threshold: 0.25 }
        );
        io.observe(video);
        return () => io.disconnect();
    }, []);

    return (
        <video
            ref={ref}
            className="expanded-image"
            src={src}
            poster={poster}
            loop
            muted
            playsInline
            preload="none"
            aria-label={`${title} preview`}
        />
    );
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
    const { projectId } = useParams();
    const [category, setCategory] = useState(() => trackFor(projectId, TRACKS[0].id));
    const [prevProjectId, setPrevProjectId] = useState(projectId);
    if (projectId !== prevProjectId) {
        setPrevProjectId(projectId);
        setCategory(trackFor(projectId, category));
    }
    const visible = PROJECTS.filter((p) => p.tracks.includes(category));
    const firstJumpRef = useRef(true);
    const [copiedId, setCopiedId] = useState(null);
    const copyTimerRef = useRef(0);

    useEffect(() => () => clearTimeout(copyTimerRef.current), []);

    const copyProjectLink = async (e, id) => {
        if (!navigator.clipboard?.writeText) return;
        e.preventDefault();
        try {
            await navigator.clipboard.writeText(`${window.location.origin}/projects/${id}`);
        } catch {
            window.location.assign(`/projects/${id}`);
            return;
        }
        setCopiedId(id);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedId(null), 1600);
    };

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
        const dir = REVERSED_TRACKS.has(category) ? 1 : -1;
        const measure = () => {
            const bar = document.querySelector('.navbar');
            nav = bar ? bar.offsetHeight : 0;
            frame = window.innerHeight - nav;
            max = (track.children.length - 1) * track.clientWidth;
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
            const bgIndex = Math.min(eased < 0.5 ? idx : idx + 1, track.children.length - 1);

            const pinned = rect.top <= nav && rect.bottom > nav;

            track.style.transform = `translate3d(${dir * x}px, 0, 0)`;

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
    }, [unpinned, category]);

    const scrollToProject = useCallback((i, behavior = 'smooth') => {
        const { frame, nav, sectionTop, segs } = geomRef.current;
        if (!frame) return;
        const raw = i >= segs ? segs - REST / 2 : i + REST / 2;
        window.scrollTo({ top: raw * frame + sectionTop - nav, behavior });
    }, []);

    useEffect(() => {
        if (unpinned) return;
        const forward = REVERSED_TRACKS.has(category) ? ['ArrowLeft', 'h'] : ['ArrowRight', 'l'];
        const back = REVERSED_TRACKS.has(category) ? ['ArrowRight', 'l'] : ['ArrowLeft', 'h'];
        const onKey = (e) => {
            if (e.defaultPrevented || !isPinnedRef.current) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            const el = e.target;
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return;

            const at = currentIndexRef.current;
            const last = (trackRef.current?.children.length ?? 1) - 1;
            let next = null;
            if (forward.includes(e.key)) next = Math.min(at + 1, last);
            else if (back.includes(e.key)) next = Math.max(at - 1, 0);
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = last;
            if (next === null) return;

            e.preventDefault();
            scrollToProject(next);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [unpinned, category, scrollToProject]);

    useEffect(() => {
        const isTrack = TRACKS.some((t) => t.id === projectId);
        const i = isTrack ? 0 : PROJECTS.filter((p) => p.tracks.includes(category)).findIndex((p) => p.id === projectId);
        if (i < 0) return;
        const behavior = firstJumpRef.current ? 'instant' : 'smooth';
        firstJumpRef.current = false;
        let cancelled = false;
        // Wait for web fonts so the layout above the project has settled before jumping.
        document.fonts.ready.then(() => {
            if (cancelled) return;
            if (!unpinned) scrollToProject(i, behavior);
            else if (isTrack) sectionRef.current?.scrollIntoView({ behavior });
            else trackRef.current?.children[i]?.scrollIntoView({ block: 'start', behavior });
        });
        return () => {
            cancelled = true;
        };
    }, [projectId, category, unpinned, scrollToProject]);

    const showShader = !unpinned;
    const pinned = showShader && isPinned;
    const currentBg = backgroundFor(visible[currentIndex]);

    return (
        <section
            id="projects"
            className={`section projects-modern-view${unpinned ? ' is-unpinned' : ''}`}
            ref={sectionRef}
            data-track={category}
            style={{ '--project-count': visible.length }}
        >
            <div className="projects-pin">
                {showShader && (
                    <>
                        <BackgroundBoundary>
                        <Suspense fallback={null}>
                            <div className={`project-balatro-fixed-bg ${pinned && currentBg === 'balatro' ? 'is-visible' : ''}`}>
                                <Balatro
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
                    <div className="projects-header">
                        <h2 className="section-title"><span>Projects</span></h2>
                        <nav className="projects-tabs" aria-label="Project categories">
                            {TRACKS.map((t) => (
                                <Link
                                    key={t.id}
                                    to={`/projects/${t.id}`}
                                    replace
                                    className="projects-tab"
                                    aria-current={t.id === category ? 'page' : undefined}
                                >
                                    {t.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                </div>

                <div className="projects-interactive-list" ref={trackRef}>
                    {visible.map((project, i) => (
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
                                    <div className="expanded-media">
                                        <div className="expanded-visual">
                                            {project.video ? (
                                                <ProjectVideo src={project.video} poster={project.image} title={project.title} />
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
                                        <dl className="project-stats">
                                            {project.stats.map((stat) => (
                                                <div key={stat.label}>
                                                    <dt>{stat.label}</dt>
                                                    <dd>{stat.value}</dd>
                                                </div>
                                            ))}
                                        </dl>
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
                                            <a
                                                href={`/projects/${project.id}`}
                                                className="expanded-link"
                                                onClick={(e) => copyProjectLink(e, project.id)}
                                            >
                                                {copiedId === project.id ? 'link copied' : 'share'}
                                            </a>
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
                            {visible.map((project, i) => (
                                <li key={project.id}>
                                    <button
                                        type="button"
                                        className={`projects-progress-dot${i === currentIndex ? ' is-current' : ''}`}
                                        onClick={() => scrollToProject(i)}
                                        aria-current={i === currentIndex ? 'true' : undefined}
                                        aria-label={`${project.title} — project ${i + 1} of ${visible.length}`}
                                    />
                                </li>
                            ))}
                        </ol>

                    </nav>
                )}
            </div>

            {!unpinned &&
                visible.map((project, i) => (
                    <div
                        key={`snap-${project.id}`}
                        className="projects-snap"
                        aria-hidden="true"
                        style={{
                            '--snap-at':
                                i >= visible.length - 1
                                    ? visible.length - 1 - REST / 2
                                    : i + REST / 2,
                        }}
                    />
                ))}
        </section>
    );
}
