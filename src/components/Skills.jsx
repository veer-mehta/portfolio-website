import {
	SiPython, SiJavascript, SiTypescript, SiCplusplus, SiLua, SiReact,
	SiSolidity, SiLinux, SiGit, SiSelenium,
	SiDocker, SiFirebase, SiDjango, SiFlask, SiMongodb, SiApachespark,
	SiUnity, SiGodotengine, SiEthereum, SiGithub, SiPostman,
	SiPostgresql, SiN8N, SiFastapi, SiFrappe, SiExpress,
	SiBlender, SiP5Dotjs, SiGo
} from 'react-icons/si';
import { FaMeteor } from 'react-icons/fa';
import './Skills.css';

// react-icons has no hexagon C# logo (Simple Icons dropped it), so it is drawn here
// to match the C++ hexagon: a C and a small # cut out of a solid hexagon.
function CSharpIcon() {
	return (
		<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
			<mask id="csharp-cutout">
				<rect width="24" height="24" fill="white" />
				<g fill="none" stroke="black">
					<path d="M13.54 8.46 A5 5 0 1 0 13.54 15.54" strokeWidth="2.4" />
					<path d="M16.4 9.9v4.2M18.2 9.9v4.2M15.2 11.1h4.2M15.2 12.9h4.2" strokeWidth="0.9" />
				</g>
			</mask>
			<path d="M12 1l9.53 5.5v11L12 23l-9.53-5.5v-11z" mask="url(#csharp-cutout)" />
		</svg>
	);
}

const SKILL_GROUPS = [
	{
		category: 'Languages',
		skills: [
			{ name: 'Python', icon: <SiPython />, tier: 'S' },
			{ name: 'JavaScript', icon: <SiJavascript />, tier: 'A' },
			{ name: 'TypeScript', icon: <SiTypescript />, tier: 'A' },
			{ name: 'C++', icon: <SiCplusplus />, tier: 'S' },
			{ name: 'Lua', icon: <SiLua />, tier: 'C' },
			{ name: 'Solidity', icon: <SiSolidity />, tier: 'A' },
			{ name: 'Go', icon: <SiGo />, tier: 'B' },
			{ name: 'C# (CSharp)', icon: <CSharpIcon />, tier: 'B' },
			{ name: 'PostgreSQL', icon: <SiPostgresql />, tier: 'A' },
		],
	},
	{
		category: 'dev frameworks',
		skills: [
			{ name: 'React', icon: <SiReact />, tier: 'S' },
			{ name: 'Django', icon: <SiDjango />, tier: 'A' },
			{ name: 'Flask', icon: <SiFlask />, tier: 'A' },
			{ name: 'FastAPI', icon: <SiFastapi />, tier: 'S' },
			{ name: 'Frappe', icon: <SiFrappe />, tier: 'A' },
			{ name: 'MongoDB', icon: <SiMongodb />, tier: 'B' },
			{ name: 'Firebase', icon: <SiFirebase />, tier: 'C' },
			{ name: 'Express.js', icon: <SiExpress />, tier: 'S' },
		],
	},
	{
		category: 'Creative Tools',
		skills: [
			{ name: 'Phaser.js', icon: <FaMeteor />, tier: 'S' },
			{ name: 'Blender', icon: <SiBlender />, tier: 'B' },
			{ name: 'p5.js', icon: <SiP5Dotjs />, tier: 'C' },
			{ name: 'Unity', icon: <SiUnity />, tier: 'S' },
			{ name: 'Godot', icon: <SiGodotengine />, tier: 'A' },
		],
	},
	{
		category: 'Misc',
		skills: [
			{ name: 'Linux', icon: <SiLinux />, tier: 'S' },
			{ name: 'Git', icon: <SiGit />, tier: 'A' },
			{ name: 'Postman', icon: <SiPostman />, tier: 'A' },
			{ name: 'Docker', icon: <SiDocker />, tier: 'S' },
			{ name: 'Ethers.js', icon: <SiEthereum />, tier: 'C' },
			{ name: 'PySpark', icon: <SiApachespark />, tier: 'A' },
			{ name: 'Selenium', icon: <SiSelenium />, tier: 'B' },
			{ name: 'n8n', icon: <SiN8N />, tier: 'A' },
		],
	},
];

const TIERS = [
	{ id: 'S', label: "things I'm very good at" },
	{ id: 'A', label: "things I'm good at" },
	{ id: 'B', label: "things I'm comfortable with" },
	{ id: 'C', label: "things I've worked with" },
];

export default function Skills() {
	return (
		<section id="skills" className="section skills-section">
			<div className="section-header-row">
				<span className="section-index">03</span>
				<div>
					<h2 className="section-title"><span>Skills</span></h2>
				</div>
			</div>

			<div className="tier-table">
				<div className="tier-row tier-header-row">
					<span className="tier-corner">Proficiency</span>
					{SKILL_GROUPS.map((group) => (
						<div key={group.category} className="tier-col-header">
							{group.category}
						</div>
					))}
				</div>

				{TIERS.map(({ id: tier, label }) => (
					<div key={tier} className={`tier-row tier-${tier.toLowerCase()}`}>
						<span className="tier-label">{label}</span>
						{SKILL_GROUPS.map((group) => (
							<div key={group.category} className="tier-cell" data-cat={group.category}>
								{group.skills
									.filter((s) => s.tier === tier)
									.map((skill) => (
										<div
											key={skill.name}
											className="skill-card"
											tabIndex={0}
											aria-label={`${skill.name}, ${group.category}, ${label}`}
										>
											<span className="skill-icon">{skill.icon}</span>
											<span className="skill-name">{skill.name}</span>
										</div>
									))}
							</div>
						))}
					</div>
				))}
			</div>
		</section>
	);
}
