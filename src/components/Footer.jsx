import { useEffect, useState } from 'react';
import './Footer.css';

const POLL_MS = 60_000;

function formatUptime(seconds) {
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	return days > 0 ? `${days}d ${hours}h` : `${hours}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function useServerStatus() {
	const [status, setStatus] = useState(null);

	useEffect(() => {
		const controller = new AbortController();
		const load = async () => {
			try {
				const res = await fetch('/api/status', { signal: controller.signal });
				if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
					throw new Error(`status ${res.status}`);
				}
				setStatus(await res.json());
			} catch (err) {
				if (err.name !== 'AbortError') setStatus(null);
			}
		};
		load();
		const id = setInterval(load, POLL_MS);
		return () => {
			controller.abort();
			clearInterval(id);
		};
	}, []);

	return status;
}

export default function Footer() {
	const status = useServerStatus();
	const stats = status
		? [
			status.uptimeSeconds != null && ['uptime', formatUptime(status.uptimeSeconds)],
			status.load1 != null && ['load', status.load1.toFixed(2)],
			status.memUsed != null && ['mem', `${Math.round(status.memUsed * 100)}%`],
			status.tempC != null && ['temp', `${status.tempC}°C`],
		].filter(Boolean)
		: [];

	return (
		<footer className="footer">
			<div className="footer-inner">
				<div className="footer-left">
					<span className="footer-logo">vm.</span>
					<span className="footer-tagline">self-hosted on my home server</span>
					{stats.length > 0 && (
						<dl className="footer-status" title={status.kernel ? `linux ${status.kernel}` : undefined}>
							<span className="footer-status-dot" aria-hidden="true" />
							{stats.map(([label, value]) => (
								<div key={label}>
									<dt>{label}</dt>
									<dd>{value}</dd>
								</div>
							))}
						</dl>
					)}
				</div>
				<div className="footer-right">
					<span className="footer-copyright">
						<span>© {new Date().getFullYear()}</span> <span className="footer-copyright-name">Veer Mehta</span>
					</span>
				</div>
			</div>
		</footer>
	);
}
