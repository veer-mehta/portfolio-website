import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import "./Navbar.css";

const MENU_ITEMS = [
	{ id: "home", label: "home", sectionId: "hero-section" },
	{ id: "projects", label: "projects", sectionId: "projects" },
	{ id: "experience", label: "experience", sectionId: "experience" },
	{ id: "skills", label: "skills", sectionId: "skills" },
	{ id: "links", label: "links", sectionId: "links-section" },
];

export default function Navbar({ paletteOpen = false, onTogglePalette }) {
	const location = useLocation();
	const navigate = useNavigate();
	const [activeSection, setActiveSection] = useState("home");
	const [menuOpen, setMenuOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const linkRefs = useRef({});
	const navRef = useRef(null);
	const [underline, setUnderline] = useState({ left: 0, top: 0, width: 0 });

	const isHome = location.pathname === "/" || location.pathname.startsWith("/projects/");

	const [navKey, setNavKey] = useState(location.key);
	if (location.key !== navKey) {
		setNavKey(location.key);
		setMenuOpen(false);
	}

	useEffect(() => {
		const item = MENU_ITEMS.find((i) => i.id === activeSection);
		if (!item) return;
		const el = document.getElementById(item.sectionId);
		const accent = el ? getComputedStyle(el).getPropertyValue("--accent").trim() : "";
		if (accent) {
			navRef.current?.style.setProperty("--accent", accent);
			document.documentElement.style.setProperty("--accent", accent);
		}
	}, [activeSection, location.pathname]);

	useEffect(() => {
		let cancelled = false;
		const measure = () => {
			if (cancelled) return;
			const el = linkRefs.current[activeSection];
			if (!el) {
				setUnderline((u) => (u.width === 0 ? u : { ...u, width: 0 }));
				return;
			}
			const next = {
				left: el.offsetLeft,
				top: el.offsetTop + el.offsetHeight - 2,
				width: el.offsetWidth,
			};
			setUnderline((u) =>
				u.left === next.left && u.top === next.top && u.width === next.width ? u : next
			);
		};

		measure();

		
		document.fonts?.ready.then(measure);

		const el = linkRefs.current[activeSection];
		const ro = el ? new ResizeObserver(measure) : null;
		ro?.observe(el);

		window.addEventListener("resize", measure);
		return () => {
			cancelled = true;
			ro?.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, [activeSection, menuOpen]);

	useEffect(() => {
		if (isHome && location.hash) {
			const id = location.hash.replace("#", "");
			const el = document.getElementById(id);
			if (el) {
				const timer = setTimeout(() => {
					el.scrollIntoView({ behavior: "smooth" });
				}, 150);
				return () => clearTimeout(timer);
			}
		}
	}, [isHome, location.hash]);

	useEffect(() => {
		if (!menuOpen) return;
		const onKey = (e) => {
			if (e.key === "Escape") setMenuOpen(false);
		};
		const onPointerDown = (e) => {
			if (!navRef.current?.contains(e.target)) setMenuOpen(false);
		};
		window.addEventListener("keydown", onKey);
		window.addEventListener("pointerdown", onPointerDown);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("pointerdown", onPointerDown);
		};
	}, [menuOpen]);

	useEffect(() => {
		let bounds = [];
		const measure = () => {
			bounds = MENU_ITEMS.filter((item) => item.id !== "home")
				.map((item) => {
					const el = document.getElementById(item.sectionId);
					if (!el) return null;
					const rect = el.getBoundingClientRect();
					return {
						id: item.id,
						top: rect.top + window.scrollY,
						bottom: rect.bottom + window.scrollY,
					};
				})
				.filter(Boolean);
		};

		const handleScroll = () => {
			const y = window.scrollY;
			setScrolled(y > 40);

			if (!isHome) {
				setActiveSection("");
				return;
			}
			if (y < 150) {
				setActiveSection("home");
				return;
			}

			const probe = y + window.innerHeight * 0.4;
			let current = "home";
			for (const b of bounds) {
				if (b.top <= probe && b.bottom >= probe) {
					current = b.id;
					break;
				}
			}
			setActiveSection(current);
		};

		measure();
		handleScroll();

		let raf = 0;
		const schedule = () => {
			if (!raf) {
				raf = requestAnimationFrame(() => {
					raf = 0;
					handleScroll();
				});
			}
		};
		const onResize = () => {
			measure();
			schedule();
		};

		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", onResize);
		return () => {
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", onResize);
			if (raf) cancelAnimationFrame(raf);
		};
	}, [isHome]);

	useEffect(() => {
		if (!isHome) return;
		let lastG = 0;
		const onKey = (e) => {
			if (paletteOpen || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
			const t = e.target;
			if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable) return;

			if (e.key === "G") {
				e.preventDefault();
				window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
				return;
			}
			if (e.key === "g") {
				const now = e.timeStamp;
				if (now - lastG < 500) {
					e.preventDefault();
					lastG = 0;
					window.scrollTo({ top: 0, behavior: "smooth" });
				} else {
					lastG = now;
				}
				return;
			}
			if (e.key !== "j" && e.key !== "k") return;

			const nav = navRef.current?.offsetHeight ?? 0;
			const tops = MENU_ITEMS.map((item) => document.getElementById(item.sectionId))
				.filter(Boolean)
				.map((el) => ({ el, top: el.getBoundingClientRect().top - nav }));
			const target = e.key === "j"
				? tops.find((s) => s.top > 2)
				: tops.findLast((s) => s.top < -2);
			if (!target) return;
			e.preventDefault();
			target.el.scrollIntoView({ behavior: "smooth" });
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [isHome, paletteOpen]);

	const handleNavClick = (item, e) => {
		e.preventDefault();
		setMenuOpen(false);
		if (!isHome) {
			navigate(item.id === "home" ? "/" : `/#${item.sectionId}`);
			return;
		}
		if (item.id === "home") {
			window.scrollTo({ top: 0, behavior: "smooth" });
			navigate("/", { replace: true });
			return;
		}
		const el = document.getElementById(item.sectionId);
		if (el) {
			el.scrollIntoView({ behavior: "smooth" });
			window.history.pushState(null, "", `/#${item.sectionId}`);
			setActiveSection(item.id);
		}
	};

	const handleLogoClick = (e) => {
		e.preventDefault();
		setMenuOpen(false);
		if (isHome) {
			window.scrollTo({ top: 0, behavior: "smooth" });
			navigate("/", { replace: true });
		} else {
			navigate("/");
		}
	};

	return (
		<nav
			ref={navRef}
			className={`navbar ${scrolled ? "navbar--scrolled" : ""} ${menuOpen ? "navbar--open" : ""}`}
		>
			<div className="navbar-inner">
			<Link
				to="/"
				className="navbar-logo"
				onClick={handleLogoClick}
			>
				vm.
			</Link>

				<button
					className={`navbar-toggle ${menuOpen ? "open" : ""}`}
					onClick={() => setMenuOpen(!menuOpen)}
					aria-label="Toggle menu"
					aria-expanded={menuOpen}
				>
					<span className="toggle-bar" />
					<span className="toggle-bar" />
				</button>

				{}
				<div className="navbar-nav">
				<ul className={`navbar-links ${menuOpen ? "open" : ""}`}>
					{MENU_ITEMS.map((item) => {
						const active = activeSection === item.id;
						return (
							<li key={item.id}>
								<a
									href={item.id === "home" ? "/" : `/#${item.sectionId}`}
									ref={(el) => { linkRefs.current[item.id] = el; }}
									className={`nav-link ${active ? "active" : ""}`}
									aria-current={active ? "true" : undefined}
									onClick={(e) => handleNavClick(item, e)}
								>
									{item.label}
								</a>
							</li>
						);
					})}
					<span
						className="nav-underline"
						style={{
							transform: `translate3d(${underline.left}px, ${underline.top}px, 0) scaleX(${underline.width / 100})`,
						}}
						aria-hidden="true"
					/>
				</ul>

				<button
					className="navbar-cmd"
					data-cp-trigger
					onClick={() => {
						setMenuOpen(false);
						onTogglePalette?.();
					}}
					aria-label="Command palette"
					aria-expanded={paletteOpen}
					title="Command palette: press /"
				>
					/
				</button>
				</div>
			</div>
		</nav>
	);
}
