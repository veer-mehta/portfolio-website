import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

export function scrollBehavior() {
	if (typeof window === 'undefined') return 'auto';
	return window.matchMedia(QUERY).matches ? 'auto' : 'smooth';
}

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
