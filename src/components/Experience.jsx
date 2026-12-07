import { useEffect, useRef, useState } from 'react';
import './Experience.css';

const EXPERIENCES = [
	{
		year: "'26",
		period: "may — dec",
		role: "Software Developer Intern",
		company: "GreyCube Technologies",
		location: "Ahmedabad",
		bullets: [
			<>Built a <b className="exp-hl">multi-tenant SaaS platform</b> that provisions isolated Frappe/ERPNext instances via Docker, cutting new-site setup from <b className="exp-hl">1.5–2 hours to 10–15 minutes</b>.</>,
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
			<>Built a <b className="exp-hl">natural language layer</b> with Gemini and LangChain so operators run complex workflows through plain text commands.</>,
		],
		stack: ["Python", "Selenium", "LangChain", "Gemini"],
		side: 'left',
	},
];

const f = (n) => Math.round(n * 10) / 10;

// Distance between a node and the text of its card: right cards get their node on the left
// (room for the '26 loop), left cards on the right.
const NODE_GAP = { right: 90, left: 44 };
const CORNER = 48;
const CORNER_CLEARANCE = 12;
const BULLET_MARKER = 20;
const LEAD_OUT = 260;

function textBounds(card) {
	const rects = [];
	const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) {
		if (!walker.currentNode.textContent.trim()) continue;
		const range = document.createRange();
		range.selectNodeContents(walker.currentNode);
		rects.push(...range.getClientRects());
	}
	for (const li of card.querySelectorAll('.exp-bullet')) {
		const r = li.getBoundingClientRect();
		rects.push({ left: r.left - BULLET_MARKER, right: r.left, top: r.top, bottom: r.bottom });
	}
	return {
		left: Math.min(...rects.map((r) => r.left)),
		right: Math.max(...rects.map((r) => r.right)),
		top: Math.min(...rects.map((r) => r.top)),
		bottom: Math.max(...rects.map((r) => r.bottom)),
	};
}

// Each card is stacked below the previous one, so the line runs down beside a card, crosses
// in the gap between two cards, and runs down beside the next. It never enters a text box.
function buildWrapPath(cards) {
	if (cards.length === 0) return { d: '', marks: [] };

	const marks = cards.map((c) => ({
		x: c.side === 'right' ? c.left - NODE_GAP.right : c.right + NODE_GAP.left,
		y: c.roleY,
		side: c.side,
	}));

	const first = marks[0];
	let d = `M ${f(first.x)} ${f(first.y)} `;
	d +=
		`C ${f(first.x + 95)} ${f(first.y)}, ` +
		`${f(first.x)} ${f(first.y - 60)}, ` +
		`${f(first.x)} ${f(first.y)} `;

	for (let i = 0; i < marks.length - 1; i++) {
		const a = marks[i];
		const b = marks[i + 1];
		const gapY = (cards[i].bottom + cards[i + 1].top) / 2;
		const dir = Math.sign(b.x - a.x) || 1;
		const half = Math.abs(b.x - a.x) / 2;
		const r1 = Math.max(0, Math.min(CORNER, gapY - a.y, half, NODE_GAP[a.side] - CORNER_CLEARANCE));
		const r2 = Math.max(0, Math.min(CORNER, b.y - gapY, half, NODE_GAP[b.side] - CORNER_CLEARANCE));

		d +=
			`L ${f(a.x)} ${f(gapY - r1)} ` +
			`C ${f(a.x)} ${f(gapY - r1 * 0.45)}, ${f(a.x + dir * r1 * 0.45)} ${f(gapY)}, ${f(a.x + dir * r1)} ${f(gapY)} ` +
			`L ${f(b.x - dir * r2)} ${f(gapY)} ` +
			`C ${f(b.x - dir * r2 * 0.45)} ${f(gapY)}, ${f(b.x)} ${f(gapY + r2 * 0.45)}, ${f(b.x)} ${f(gapY + r2)} ` +
			`L ${f(b.x)} ${f(b.y)} `;
	}

	const last = marks[marks.length - 1];
	const drift = last.side === 'left' ? 1 : -1;
	d +=
		`C ${f(last.x)} ${f(last.y + LEAD_OUT * 0.5)}, ` +
		`${f(last.x + drift * 30)} ${f(last.y + LEAD_OUT * 0.8)}, ` +
		`${f(last.x + drift * 50)} ${f(last.y + LEAD_OUT)} `;

	return { d: d.trim(), marks };
}

export default function Experience() {
	const timelineRef = useRef(null);
	const drawPathRef = useRef(null);
	const lastPathRef = useRef('');
	const [visible, setVisible] = useState(false);
	const [geom, setGeom] = useState(null);
	const [, setIsMobile] = useState(false);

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

				// Cards fade in with a transform, so read text bounds relative to the card's own
				// box and place that box by its untransformed offsets.
				const cards = entryEls.map((el, i) => {
					const card = el.querySelector('.exp-card');
					const cardRect = card.getBoundingClientRect();
					const x0 = el.offsetLeft + card.offsetLeft - cardRect.left;
					const y0 = el.offsetTop + card.offsetTop - cardRect.top;
					const text = textBounds(card);
					const role = el.querySelector('.exp-role').getBoundingClientRect();
					return {
						side: EXPERIENCES[i].side,
						left: text.left + x0,
						right: text.right + x0,
						top: text.top + y0,
						bottom: text.bottom + y0,
						roleY: role.top + role.height / 2 + y0,
					};
				});

				const next = buildWrapPath(cards);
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

	useEffect(() => {
		const path = drawPathRef.current;
		if (!path || !geom?.d || !visible) return;

		const len = path.getTotalLength();
		path.style.transition = 'none';
		path.style.strokeDasharray = `${len}`;
		path.style.strokeDashoffset = `${len}`;
		void path.getBoundingClientRect();
		path.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(0.22, 1, 0.36, 1)';
		path.style.strokeDashoffset = '0';
	}, [geom, visible]);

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
									x={mark.side === 'right' ? mark.x - 13 : mark.x + 13}
									y={mark.y}
									textAnchor={mark.side === 'right' ? 'end' : 'start'}
									dominantBaseline="central"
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