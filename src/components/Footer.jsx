import './Footer.css';

export default function Footer() {
	return (
		<footer className="footer">
			<div className="footer-inner">
				<div className="footer-left">
					<span className="footer-logo">vm.</span>
					<span className="footer-tagline">self-hosted on my home server</span>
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
