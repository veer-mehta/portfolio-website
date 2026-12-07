import { useState, useEffect, useCallback, useRef } from "react";
import { FaGithub, FaLinkedin, FaEnvelope, FaFileAlt } from "react-icons/fa";
import { CONTACT_EMAIL, useCopyEmail } from "../hooks/useCopyEmail";
import GameOfLife from "./GameOfLife";
import "./Hero.css";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz0123456789";
const DEFAULT_TEXT = "ahmedabad / remote";

const EMAIL_LABEL = {
	idle: "email",
	copied: "copied!",
	error: CONTACT_EMAIL,
};

// Animates text from its current value to a target through random glyphs.
function useScramble(initial) {
	const [text, setText] = useState(initial);
	const textRef = useRef(initial);
	const intervalRef = useRef(null);

	const scrambleTo = useCallback((targetText) => {
		clearInterval(intervalRef.current);

		const fromText = textRef.current;
		const maxLen = Math.max(fromText.length, targetText.length);
		const FRAME_INTERVAL = 24;
		const resizeFrames = 18;
		const totalFrames = 38;

		const glyphBuffer = Array.from({ length: maxLen }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
		let frame = 0;

		intervalRef.current = setInterval(() => {
			frame++;
			let output = "";

			if (frame <= resizeFrames) {
				const progress = frame / resizeFrames;
				const currentLen = Math.round(fromText.length + (targetText.length - fromText.length) * progress);

				for (let i = 0; i < currentLen; i++) {
					if (Math.random() < 0.28) {
						glyphBuffer[i] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
					}
					output += glyphBuffer[i];
				}
			} else if (frame < totalFrames) {
				for (let i = 0; i < targetText.length; i++) {
					if (targetText[i] === " ") {
						output += " ";
					} else {
						if (Math.random() < 0.28) {
							glyphBuffer[i] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
						}
						output += glyphBuffer[i];
					}
				}
			} else {
				clearInterval(intervalRef.current);
				output = targetText;
			}

			setText(output);
			textRef.current = output;
		}, FRAME_INTERVAL);
	}, []);

	useEffect(() => () => clearInterval(intervalRef.current), []);

	return [text, scrambleTo];
}

export default function Hero() {
	const [loaded, setLoaded] = useState(false);
	const [pillText, scramblePill] = useScramble(DEFAULT_TEXT);
	const [copyState, copyEmail] = useCopyEmail();
	const resetTimerRef = useRef(null);

	useEffect(() => {
		const timer = setTimeout(() => setLoaded(true), 500);
		return () => clearTimeout(timer);
	}, []);

	useEffect(() => {
		const onReseed = () => {
			clearTimeout(resetTimerRef.current);
			scramblePill("reseeded");
			resetTimerRef.current = setTimeout(() => scramblePill(DEFAULT_TEXT), 1600);
		};
		window.addEventListener("vm:life-reseed", onReseed);
		return () => {
			window.removeEventListener("vm:life-reseed", onReseed);
			clearTimeout(resetTimerRef.current);
		};
	}, [scramblePill]);

	return (
		<section className="hero" id="hero-section">
			<GameOfLife />
			<div className="hero-container">
				<div className={`hero-content ${loaded ? "show" : ""}`}>
					<span className="hero-eyebrow-pill" data-life-clear aria-label="Location">
						{pillText}
					</span>

					<h1 className="hero-name" data-life-clear>Veer&nbsp;Mehta</h1>

					<p className="hero-summary" data-life-clear>
						I spend most of my free time building games, configuring and learning
						Linux, and tinkering with my home server &amp; software systems. Most
						of my projects start from simple curiosity and evolve into tools I
						can build, break, and optimize.
					</p>

					<div className="hero-actions" data-life-clear>
						<a
							href="https://github.com/veer-mehta"
							target="_blank"
							rel="noopener noreferrer"
							className="hero-action"
						>
							<FaGithub /> github
						</a>
						<a
							href="https://linkedin.com/in/viirmehta"
							target="_blank"
							rel="noopener noreferrer"
							className="hero-action"
						>
							<FaLinkedin /> linkedin
						</a>
						<a
							href={`mailto:${CONTACT_EMAIL}`}
							onClick={copyEmail}
							className="hero-action"
						>
							<FaEnvelope />{" "}
							<span aria-live="polite">{EMAIL_LABEL[copyState]}</span>
						</a>
						<a href="/VeerMehtaResume.pdf" download className="hero-action">
							<FaFileAlt /> resume
						</a>
					</div>
				</div>
			</div>
		</section>
	);
}
