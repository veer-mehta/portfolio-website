import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import Seo from '../components/Seo';
import './NotFound.css';

export default function NotFound() {
	return (
		<main className="notfound-page">
			<Seo
				title="Page not found | Veer Mehta"
				description="This page does not exist."
				noindex
			/>
			<div className="section notfound-body">
				<div className="section-header-row">
					<span className="section-index">404</span>
					<div>
						<h1 className="section-title"><span>Page not found</span></h1>
					</div>
				</div>
				<p className="notfound-text">
					That route doesn&apos;t exist — it may have been removed, or the link was
					mistyped.
				</p>
				<Link to="/" className="notfound-link">
					back home <span aria-hidden="true">→</span>
				</Link>
			</div>
			<Footer />
		</main>
	);
}
