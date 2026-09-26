import { useRef, useEffect } from 'react';

const WORDS = [
	'function', 'return', 'const', 'let', 'type', 'class', 'import', 'export',
	'interface', 'array', 'string', 'number', 'boolean', 'object', 'async',
	'await', 'promise', 'error', 'debug', 'stack', 'loop', 'while', 'break',
	'switch', 'default', 'filter', 'reduce', 'map', 'find', 'sort', 'slice',
	'parse', 'format', 'render', 'update', 'delete', 'insert', 'search',
	'replace', 'buffer', 'cursor', 'motion', 'normal', 'visual',
	'yank', 'paste', 'macro', 'register', 'pattern', 'regex', 'match',
	'token', 'syntax', 'scope', 'block', 'inline', 'offset', 'index',
	'value', 'target', 'source', 'result', 'output', 'input', 'config',
	'system', 'engine', 'plugin', 'module', 'widget', 'signal', 'event',
	'queue', 'cache', 'flush', 'drain', 'spawn', 'merge', 'diff', 'patch',
	'clone', 'proxy', 'guard', 'route', 'state', 'store', 'action',
	'arena', 'tower', 'enemy', 'range', 'damage', 'combat', 'kill',
];

const ENEMY_CHARS = ['/', '#', '@', '!', '*'];
const FONT_SIZE = 24;
const ROW_HEIGHT = 28;
const FONT_FAMILY = '"Press Start 2P", monospace';

function pick(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

export default function VimArenaBackground({ active = true, fadeMs = 500 }) {
	const canvasRef = useRef(null);
	const engineRef = useRef(null);
	const activeRef = useRef(active);
	const fadeRef = useRef(fadeMs);
	useEffect(() => { activeRef.current = active; }, [active]);
	useEffect(() => { fadeRef.current = fadeMs; }, [fadeMs]);

	// Builds the canvas side once, then hands back nothing but a way to run
	// and park it. React only ever sets the switch.
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');

		let width = 0;
		let height = 0;
		let charWidth;
		let textLines = [];
		let enemies = [];
		let spawnTimer = 0;
		let lastTime = 0;
		let animId = 0;
		let releaseId = 0;
		let running = false;
		let disposed = false;
		// Viewport the cached text was built for.
		let linesW = 0;
		let linesH = 0;

		const generateLines = () => {
			if (width === 0 || height === 0) return;
			ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
			charWidth = ctx.measureText('M').width || 24;

			const charsPerLine = Math.ceil((width + 300) / charWidth);
			const visibleRows = Math.ceil(height / ROW_HEIGHT) + 4;
			const lines = [];

			for (let r = 0; r < visibleRows; r++) {
				let line = pick(WORDS);
				while (line.length < charsPerLine) line += ' ' + pick(WORDS);
				lines.push(line);
			}

			textLines = lines;
			linesW = width;
			linesH = height;
		};

		// Resizing the canvas is cheap; rebuilding the text is not. They are
		// separated so activation can do the first without paying for the
		// second.
		const syncSize = () => {
			width = window.innerWidth;
			height = window.innerHeight;
			canvas.width = width;
			canvas.height = height;
		};

		const ensureLines = (force = false) => {
			if (force || textLines.length === 0 || width !== linesW || height !== linesH) {
				generateLines();
			}
		};

		const resize = () => {
			syncSize();
			ensureLines();
		};

		resize();

		if (document.fonts) {
			document.fonts.ready.then(() => {
				// The real font changes charWidth, so this one has to rebuild.
				if (disposed) return;
				syncSize();
				ensureLines(true);
			});
		}

		const spawnEnemy = () => {
			const margin = 40;
			let x = 0, y = 0, tx = 0, ty = 0;
			const edge = Math.floor(Math.random() * 4);

			if (edge === 0) { // left -> right
				x = -margin;
				y = Math.random() * height;
				tx = width + margin;
				ty = y + (Math.random() - 0.5) * 200;
			} else if (edge === 1) { // right -> left
				x = width + margin;
				y = Math.random() * height;
				tx = -margin;
				ty = y + (Math.random() - 0.5) * 200;
			} else if (edge === 2) { // top -> bottom
				x = Math.random() * width;
				y = -margin;
				tx = x + (Math.random() - 0.5) * 200;
				ty = height + margin;
			} else { // bottom -> top
				x = Math.random() * width;
				y = height + margin;
				tx = x + (Math.random() - 0.5) * 200;
				ty = -margin;
			}

			const speed = 110 + Math.random() * 140;
			const char = pick(ENEMY_CHARS);
			const hasLabel = Math.random() < 0.35;
			const label = hasLabel ? String.fromCharCode(97 + Math.floor(Math.random() * 26)) : null;

			enemies.push({
				x,
				y,
				targetX: tx,
				targetY: ty,
				bodyX: x,
				bodyY: y,
				speed,
				char,
				label,
			});
		};

		const step = (time) => {
			// The clock only moves while we are drawing. An idle background
			// is parked where it stopped, and the first frame back carries no
			// delta, so resuming never lurches the enemies forward.
			const delta = lastTime ? Math.min(time - lastTime, 100) : 0;
			lastTime = time;

			const dt = delta / 1000;

			spawnTimer -= delta;
			if (spawnTimer <= 0) {
				spawnTimer = 700 + Math.random() * 900;
				spawnEnemy();
			}

			ctx.fillStyle = '#050505';
			ctx.fillRect(0, 0, width, height);

			ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
			ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
			ctx.textBaseline = 'top';
			ctx.textAlign = 'left';

			for (let r = 0; r < textLines.length; r++) {
				ctx.fillText(textLines[r], 0, r * ROW_HEIGHT);
			}

			// Update & draw enemies
			for (let i = enemies.length - 1; i >= 0; i--) {
				const e = enemies[i];

				// Move towards target
				const dx = e.targetX - e.x;
				const dy = e.targetY - e.y;
				const dist = Math.hypot(dx, dy);

				if (dist > 10) {
					e.x += (dx / dist) * e.speed * dt;
					e.y += (dy / dist) * e.speed * dt;
				}

				// Twitchy grid lerp for authentic buggy movement
				const col = Math.floor(e.x / charWidth);
				const row = Math.floor(e.y / ROW_HEIGHT);
				const targetGX = col * charWidth + charWidth / 2;
				const targetGY = row * ROW_HEIGHT + ROW_HEIGHT / 2;

				const lerpFactor = 1 - Math.pow(0.00000001, dt);
				e.bodyX += (targetGX - e.bodyX) * lerpFactor;
				e.bodyY += (targetGY - e.bodyY) * lerpFactor;

				// Remove if offscreen
				if (
					e.x < -120 || e.x > width + 120 ||
					e.y < -120 || e.y > height + 120
				) {
					enemies.splice(i, 1);
					continue;
				}

				// Draw enemy red box & character
				const boxSize = 24;
				ctx.fillStyle = '#b32d2d';
				ctx.fillRect(e.bodyX - boxSize / 2, e.bodyY - boxSize / 2, boxSize, boxSize);

				ctx.font = '14px "Press Start 2P", monospace';
				ctx.fillStyle = '#ffffff';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(e.char, e.bodyX, e.bodyY);

				// Draw floating yellow label if present
				if (e.label) {
					const labelY = e.bodyY - 20;
					ctx.fillStyle = '#000000';
					ctx.fillRect(e.bodyX - 9, labelY - 8, 18, 16);

					ctx.font = '10px "Press Start 2P", monospace';
					ctx.fillStyle = '#ffff00';
					ctx.fillText(e.label, e.bodyX, labelY);
				}
			}
		};

		const loop = (time) => {
			animId = requestAnimationFrame(loop);
			step(time);
		};

		const start = () => {
			if (animId) return;
			lastTime = 0;
			// One frame up front, so a background fading up already has real
			// pixels underneath it instead of a blank canvas.
			step(performance.now());
			animId = requestAnimationFrame(loop);
		};

		const stop = () => {
			if (!animId) return;
			cancelAnimationFrame(animId);
			animId = 0;
			lastTime = 0;
		};

		const setRunning = (next) => {
			if (next === running) return;
			running = next;
			clearTimeout(releaseId);
			releaseId = 0;
			if (next) {
				// Sizing only. The text is already built; rebuilding it here
				// is what used to stall the handover into this background.
				syncSize();
				ensureLines();
				window.addEventListener('resize', resize);
				start();
			} else {
				window.removeEventListener('resize', resize);
				// Still fading out, still on screen. Keep drawing until the
				// fade is over so it dissolves instead of freezing.
				releaseId = setTimeout(stop, fadeRef.current);
			}
		};

		engineRef.current = setRunning;
		setRunning(activeRef.current);

		return () => {
			disposed = true;
			clearTimeout(releaseId);
			stop();
			engineRef.current = null;
			window.removeEventListener('resize', resize);
		};
	}, []);

	// The prop is the switch, nothing more: it says whether this background
	// is the one on screen, and the engine handles the rest of the timing.
	useEffect(() => {
		if (engineRef.current) engineRef.current(active);
	}, [active]);

	return (
		<canvas
			ref={canvasRef}
			style={{
				width: '100%',
				height: '100%',
				display: 'block',
				backgroundColor: '#050505',
			}}
		/>
	);
}
