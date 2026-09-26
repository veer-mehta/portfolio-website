import { useState } from 'react';
import { FaCrosshairs, FaGithub, FaLinkedin, FaFileAlt, FaEnvelope } from 'react-icons/fa';
import { SiLeetcode, SiItchdotio } from 'react-icons/si';
import Footer from './Footer';
import { CONTACT_EMAIL, useCopyEmail } from '../hooks/useCopyEmail';
import './ContactForm.css';

const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

// A missing key used to fall back to an empty string, so the request went out,
// failed server-side, and surfaced as a generic "try again" — indistinguishable
// from a network error. Fail before the fetch instead, and say so out loud in
// dev where it is the developer's problem to fix.
if (!ACCESS_KEY && import.meta.env.DEV) {
	console.error(
		'[ContactForm] VITE_WEB3FORMS_ACCESS_KEY is not set — the message form is disabled. Add it to .env.local.'
	);
}

const BUTTON_LABEL = {
	idle: 'send message',
	sending: 'sending...',
	success: 'message sent!',
	error: 'failed. try again',
	unconfigured: 'form unavailable',
};

const STATUS_MESSAGE = {
	success: 'Thanks — your message is on its way.',
	error: 'That did not go through. Email me directly instead.',
	unconfigured: `This form is not configured right now. Email me at ${CONTACT_EMAIL}.`,
};

export default function ContactForm() {
	const [status, setStatus] = useState(ACCESS_KEY ? 'idle' : 'unconfigured');
	const [copyState, copyEmail] = useCopyEmail();

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!ACCESS_KEY) {
			setStatus('unconfigured');
			return;
		}

		const form = e.target;
		setStatus('sending');

		const formData = new FormData(form);
		formData.append('access_key', ACCESS_KEY);

		try {
			const response = await fetch('https://api.web3forms.com/submit', {
				method: 'POST',
				body: formData,
			});

			const data = await response.json();

			if (data.success) {
				setStatus('success');
				form.reset();
				setTimeout(() => setStatus('idle'), 3000);
			} else {
				setStatus('error');
			}
		} catch {
			setStatus('error');
		}
	};

	const emailLabel =
		copyState === 'copied' ? (
			<strong>copied to clipboard</strong>
		) : copyState === 'error' ? (
			<>
				copy failed — <strong>{CONTACT_EMAIL}</strong>
			</>
		) : (
			<>
				send an email to <strong>{CONTACT_EMAIL}</strong>
			</>
		);

	return (
		<section id="links-section" className="section">
			<div className="section-header-row">
				<span className="section-index">04</span>
				<div>
					<h2 className="section-title"><span>Links</span></h2>
				</div>
			</div>

			<div className="links-section-grid">
				<div className="links-directory">
					<span className="links-col-heading">elsewhere</span>
					<div className="links-list">
						<a
							href="https://vim-arena.veermehta.dev"
							target="_blank"
							rel="noopener noreferrer"
							className="links-item highlight"
						>
							<div className="links-item-left">
								<FaCrosshairs className="links-item-icon" />
								<span className="links-item-name">
									play my game <strong>vim-arena</strong>
								</span>
							</div>
							<span className="links-item-arrow">↗</span>
						</a>
						<a
							href="https://github.com/veer-mehta"
							target="_blank"
							rel="noopener noreferrer"
							className="links-item"
						>
							<div className="links-item-left">
								<FaGithub className="links-item-icon" />
								<span className="links-item-name">
									view my projects on <strong>github</strong>
								</span>
							</div>
							<span className="links-item-arrow">↗</span>
						</a>
						<a
							href="https://linkedin.com/in/viirmehta"
							target="_blank"
							rel="noopener noreferrer"
							className="links-item"
						>
							<div className="links-item-left">
								<FaLinkedin className="links-item-icon" />
								<span className="links-item-name">
									connect with me on <strong>linkedin</strong>
								</span>
							</div>
							<span className="links-item-arrow">↗</span>
						</a>
						<a
							href={`mailto:${CONTACT_EMAIL}`}
							onClick={copyEmail}
							className="links-item"
						>
							<div className="links-item-left">
								<FaEnvelope className="links-item-icon" />
								<span className="links-item-name" aria-live="polite">
									{emailLabel}
								</span>
							</div>
							<span className="links-item-arrow">
								{copyState === 'copied' ? '!' : '↗'}
							</span>
						</a>
						<a
							href="/VeerMehtaResume.pdf"
							download
							className="links-item"
						>
							<div className="links-item-left">
								<FaFileAlt className="links-item-icon" />
								<span className="links-item-name">
									download my <strong>resume</strong>
								</span>
							</div>
							<span className="links-item-arrow">↓</span>
						</a>
						<div className="links-item-pair">
							<a
								href="https://leetcode.com/u/viirmehta"
								target="_blank"
								rel="noopener noreferrer"
								className="links-item"
							>
								<div className="links-item-left">
									<SiLeetcode className="links-item-icon" />
									<span className="links-item-name">
										<strong>leetcode</strong>
									</span>
								</div>
								<span className="links-item-arrow">↗</span>
							</a>
							<a
								href="https://viirmehta.itch.io"
								target="_blank"
								rel="noopener noreferrer"
								className="links-item"
							>
								<div className="links-item-left">
									<SiItchdotio className="links-item-icon" />
									<span className="links-item-name">
										<strong>itch.io</strong>
									</span>
								</div>
								<span className="links-item-arrow">↗</span>
							</a>
						</div>
					</div>
				</div>

				<div className="links-form-column">
					<span className="links-col-heading">send a message</span>
					<form onSubmit={handleSubmit} className="editorial-email-form">
						<div className="editorial-form-group">
							<label htmlFor="email" className="editorial-label">email</label>
							<input
								type="email"
								id="email"
								name="email"
								required
								placeholder={CONTACT_EMAIL}
								className="editorial-input"
							/>
						</div>
						<div className="editorial-form-group">
							<label htmlFor="message" className="editorial-label">message</label>
							<textarea
								id="message"
								name="message"
								required
								placeholder="..."
								rows="2"
								className="editorial-textarea"
							></textarea>
						</div>

						{/* Web3Forms rejects the submission if this is checked. Hidden
						    from people and from assistive tech; only a bot fills it. */}
						<label className="editorial-botcheck" aria-hidden="true">
							<input type="checkbox" name="botcheck" tabIndex={-1} />
						</label>

						<button
							type="submit"
							className="editorial-submit-btn"

							disabled={status === 'sending' || status === 'unconfigured'}
						>
							{BUTTON_LABEL[status]}
						</button>

						{/* The outcome was previously only in the button label, which
						    screen readers do not re-announce. */}
						<p className="editorial-form-status" role="status" aria-live="polite">
							{STATUS_MESSAGE[status] ?? ''}
						</p>
					</form>
				</div>
			</div>

			<Footer />
		</section>
	);
}
