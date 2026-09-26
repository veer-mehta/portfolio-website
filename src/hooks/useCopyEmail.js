import { useCallback, useEffect, useRef, useState } from 'react';

export const CONTACT_EMAIL = 'hello@veermehta.dev';

/**
 * Copies the contact address and reports what actually happened.
 * 'idle' | 'copied' | 'error' — clipboard writes reject on insecure origins
 * and when the permission is denied, so the result is surfaced instead of
 * assumed. Callers show the address itself on 'error' so it stays selectable.
 */
export function useCopyEmail(resetMs = 2000) {
	const [state, setState] = useState('idle');
	const timerRef = useRef(0);

	useEffect(() => () => clearTimeout(timerRef.current), []);

	const copy = useCallback(
		async (e) => {
			e?.preventDefault();
			clearTimeout(timerRef.current);
			try {
				if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
				await navigator.clipboard.writeText(CONTACT_EMAIL);
				setState('copied');
			} catch {
				setState('error');
			}
			timerRef.current = setTimeout(() => setState('idle'), resetMs);
		},
		[resetMs]
	);

	return [state, copy];
}
