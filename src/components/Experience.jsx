import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './Experience.css';

const EXPERIENCES = [
	{
		year: "'26",
		period: "may — present",
		role: "Software Developer Intern",
		company: "GreyCube Technologies",
		location: "Ahmedabad",
		bullets: [
			<>Built a <b className="exp-hl">multi-tenant SaaS platform</b> that provisions isolated Frappe/ERPNext instances via Docker.</>,
			<>Designed the <b className="exp-hl">full bench lifecycle</b>, from spin up, to teardown, without touching other tenants.</>,
			<>Created a <b className="exp-hl">meeting scheduler</b> where clients browse agent availability from open tickets and book slots for meetings with the agent.</>,
		],
		stack: ["Frappe", "ERPNext", "Docker", "Python"],
		side: 'right',
	},
	{
		year: "'24",
		period: "jun — dec",
		role: "Freelance Developer",
		company: "Copilot Data Solutions",
		location: "Pennsylvania, USA (Remote)",
		bullets: [
			<>Automated a POS system end-to-end with Selenium, <b className="exp-hl">eliminating manual data entry</b> workflows.</>,
			<>Added a <b className="exp-hl">natural language layer</b> so operators run complex workflows through plain text commands.</>,
		],
		stack: ["Python", "Selenium", "NLP", "Web Automation"],
		side: 'left',
	},
];

const f = (n) => Math.round(n * 10) / 10;

// The line is intentionally anchored independently from the card edges.
// This lets the curve follow the hand-drawn shape instead of using one
// symmetric "gap" for both sides.
const NODE_OFFSET_X = {
	right: 150,
	left: 110,
};

// Positive values move the timeline nodes down into the experience cards.
// This keeps the lead-in beside the section heading instead of above it.
const NODE_OFFSET_Y = {
	right: 80,
	left: 100,
};

const LEAD_OUT_DOWN = 300;
const LEAD_OUT_RIGHT = 200;

function buildWrapPath(cardRects) {
	if (cardRects.length === 0) return { d: '', marks: [] };

	const marks = cardRects.map((r) => ({
		x:
			r.side === 'right'
				? r.left - NODE_OFFSET_X.right
				: r.right - NODE_OFFSET_X.left,
		y: r.top + NODE_OFFSET_Y[r.side],
		side: r.side,
	}));

	const first = marks[0];

	let d = `M ${f(first.x)} ${f(first.y)} `;

	// Horizontal lead-in beside the section heading, then a very smooth
	// transition into a vertical tangent at the first node.
	d +=
		`C ${f(first.x + 95)} ${f(first.y)}, ` +
		`${f(first.x)} ${f(first.y - 60)}, ` +
		`${f(first.x)} ${f(first.y)} `;

	for (let i = 0; i < marks.length - 1; i++) {
		const a = marks[i];
		const b = marks[i + 1];
		const dy = b.y - a.y;

		// Keep the line almost vertical for most of the drop so it stays
		// outside the first card, then make the sweep toward the next node.
		const cp1_x = a.x;
		const cp1_y = a.y + dy * 0.62;
		const cp2_x = b.x - 280;
		const cp2_y = b.y - 50;

		d +=
			`C ${f(cp1_x)} ${f(cp1_y)}, ` +
			`${f(cp2_x)} ${f(cp2_y)}, ` +
			`${f(b.x)} ${f(b.y)} `;
	}

	// Continue the same tangent after the last node so the tail does not kink.
	const last = marks[marks.length - 1];
	const endX = last.x + LEAD_OUT_RIGHT;
	const endY = last.y + LEAD_OUT_DOWN;

	d +=
		`C ${f(last.x + 160)} ${f(last.y + 50)}, ` +
		`${f(endX - 10)} ${f(last.y + LEAD_OUT_DOWN * 0.68)}, ` +
		`${f(endX)} ${f(endY)} `;

	return { d: d.trim(), marks };
}

export default function Experience() {
	const timelineRef = useRef(null);
	const drawPathRef = useRef(null);
	const lastPathRef = useRef('');
	const [visible, setVisible] = useState(false);
	const [geom, setGeom] = useState(null);
	const [, setIsMobile] = useState(false);
	const reducedMotion = useReducedMotion();

	useEffect(() => {
		const el = timelineRef.current;
		if (!el) return;
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setVisible(true);
					io.disconnect();
				}
			},
			{ threshold: 0.12 }
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	useEffect(() => {
		const tl = timelineRef.current;
		if (!tl) return;
		let raf = 0;
		let active = true;

		const measure = () => {
			if (!active) return;
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => {
				if (!active) return;
				const mobile = window.innerWidth <= 768;
				setIsMobile(mobile);
				if (mobile) { setGeom(null); return; }

				const entryEls = Array.from(tl.querySelectorAll('.exp-entry'));
				if (entryEls.length === 0) return;

				const rect = tl.getBoundingClientRect();
				if (!rect.width) return;

				const cardRects = entryEls.map((el, i) => {
					const r = el.getBoundingClientRect();
					return {
						side: EXPERIENCES[i].side,
						top: r.top - rect.top,
						left: r.left - rect.left,
						right: r.right - rect.left,
					};
				});

				const next = buildWrapPath(cardRects);
				if (next.d !== lastPathRef.current) {
					lastPathRef.current = next.d;
					setGeom(next);
				}
			});
		};

		measure();
		const t1 = setTimeout(measure, 60);
		const t2 = setTimeout(measure, 300);
		if (document.fonts?.ready) document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(tl);
		window.addEventListener('resize', measure);

		return () => {
			active = false;
			clearTimeout(t1);
			clearTimeout(t2);
			ro.disconnect();
			window.removeEventListener('resize', measure);
			cancelAnimationFrame(raf);
		};
	}, []);

	// drive the "draw itself in" stroke animation once geometry + visibility are ready
	useEffect(() => {
		const path = drawPathRef.current;
		if (!path || !geom?.d || !visible) return;

		// These are inline styles, so the reduced-motion block in the
		// stylesheet cannot reach them — the line has to be told here to
		// simply exist rather than draw itself in.
		if (reducedMotion) {
			path.style.transition = 'none';
			path.style.strokeDasharray = 'none';
			path.style.strokeDashoffset = '0';
			return;
		}

		const len = path.getTotalLength();
		path.style.transition = 'none';
		path.style.strokeDasharray = `${len}`;
		path.style.strokeDashoffset = `${len}`;
		// force reflow so the transition below actually animates
		void path.getBoundingClientRect();
		path.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(0.22, 1, 0.36, 1)';
		path.style.strokeDashoffset = '0';
	}, [geom, visible, reducedMotion]);

	const marks = geom?.marks ?? [];
	const mainD = geom?.d ?? '';

	return (
		<div id="experience" className="section">
			<div className="section-header-row">
				<span className="section-index">02</span>
				<div>
					<h2 className="section-title"><span>Experience</span></h2>
				</div>
			</div>

			<div
				ref={timelineRef}
				className={`exp-timeline${visible ? ' is-visible' : ''}`}
			>
				{EXPERIENCES.map((exp, idx) => (
					<div key={idx} className={`exp-entry side-${exp.side}`}>
						<div className="exp-card" style={{ '--i': idx }}>
							<div className="exp-period">{exp.period}</div>

							<h3 className="exp-role">{exp.role}</h3>

							<div className="exp-company-line">
								<span className="exp-company">{exp.company}</span>
								<span className="exp-location">{exp.location}</span>
							</div>

							<ul className="exp-bullets">
								{exp.bullets.map((bullet, bIdx) => (
									<li key={bIdx} className="exp-bullet">{bullet}</li>
								))}
							</ul>

							<div className="exp-stack">
								{exp.stack.map((tech, tIdx) => (
									<span
										key={tech}
										className="exp-tech"
										style={{ '--t': tIdx }}
									>
										{tech}
									</span>
								))}
							</div>
						</div>
					</div>
				))}

				{mainD && (
					<svg className="exp-graph" aria-hidden="true" width="100%" height="100%">
						<path ref={drawPathRef} className="exp-line-draw" d={mainD} />
						<path className="exp-line-pulse" d={mainD} pathLength="100" />
						{marks.map((mark, i) => (
							<g key={i} className="exp-mark" style={{ '--i': i }}>
								{i === 0 && (
									<circle className="exp-node-ring" cx={mark.x} cy={mark.y} r={8} />
								)}
								<circle
									className={`exp-node${i === 0 ? ' is-present' : ''}`}
									cx={mark.x}
									cy={mark.y}
									r={6.5}
								/>
								<text
									x={i === 0 ? mark.x - 13 : mark.x}
									y={i === 0 ? mark.y : mark.y - 16}
									textAnchor={i === 0 ? 'end' : 'middle'}
									dominantBaseline={i === 0 ? 'central' : 'auto'}
									className="exp-node-year"
								>
									{EXPERIENCES[i].year}
								</text>
							</g>
						))}
					</svg>
				)}
			</div>
		</div>
	);
}