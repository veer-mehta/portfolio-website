import {
	SiPython, SiJavascript, SiTypescript, SiCplusplus, SiLua, SiReact,
	SiSolidity, SiLinux, SiGit, SiSelenium,
	SiDocker, SiFirebase, SiDjango, SiFlask, SiMongodb, SiApachespark,
	SiUnity, SiGodotengine, SiEthereum, SiGithub, SiPostman,
	SiPostgresql, SiN8N, SiFastapi, SiFrappe, SiExpress,
	SiBlender, SiP5Dotjs
} from 'react-icons/si';
import { FaMeteor } from 'react-icons/fa';
import './Skills.css';

const SKILL_GROUPS = [
	{
		category: 'Languages',
		skills: [
			{ name: 'Python', icon: <SiPython />, tier: 'S' },
			{ name: 'JavaScript', icon: <SiJavascript />, tier: 'A' },
			{ name: 'TypeScript', icon: <SiTypescript />, tier: 'B' },
			{ name: 'C++', icon: <SiCplusplus />, tier: 'S' },
			{ name: 'Lua', icon: <SiLua />, tier: 'C' },
			{ name: 'Solidity', icon: <SiSolidity />, tier: 'C' },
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
			{ name: 'Frappe', icon: <SiFrappe />, tier: 'C' },
			{ name: 'MongoDB', icon: <SiMongodb />, tier: 'B' },
			{ name: 'Firebase', icon: <SiFirebase />, tier: 'C' },
			{ name: 'Express.js', icon: <SiExpress />, tier: 'B' },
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
			{ name: 'PySpark', icon: <SiApachespark />, tier: 'C' },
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
