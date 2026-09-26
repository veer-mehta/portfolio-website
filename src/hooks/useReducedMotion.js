import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

// scrollIntoView and window.scrollTo ignore the CSS scroll-behavior property
// when they are handed an explicit behavior, so every programmatic scroll has
// to ask for itself. Read at call time rather than through the hook, so a
// one-off scroll does not need to re-render its component first.
export function scrollBehavior() {
	if (typeof window === 'undefined') return 'auto';
	return window.matchMedia(QUERY).matches ? 'auto' : 'smooth';
}

// Read by the canvas and scroll-driven pieces, which CSS alone cannot gate:
// they own their own rAF loops, so they have to ask.
export function useReducedMotion() {
	const [reduced, setReduced] = useState(
		() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches
	);

	useEffect(() => {
		const mq = window.matchMedia(QUERY);
		const sync = () => setReduced(mq.matches);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	}, []);

	return reduced;
}
