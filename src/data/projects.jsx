// Array order is display order in the pinned Projects track.
export const PROJECTS = [
	{
		id: 'h2cred',
		title: 'H2Cred',
		type: 'Full-Stack dApp',
		fullDesc: <>A full-stack dApp for buying, transferring, and managing hydrogen credits on Sepolia <span className="tech-inline">Ethereum</span>, with <span className="tech-inline">Solidity</span> smart contracts handling the ledger and a <span className="tech-inline">React</span> frontend wired to it through <span className="tech-inline">Ethers.js</span>.</>,
		github: 'https://github.com/veer-mehta/h2cred',
		demo: null,
		image: '/assets/h2cred.png',
	},
	{
		id: 'vim-arena',
		title: 'Vim Arena',
		type: 'Game Development',
		fullDesc: <>A tower defense game built with <span className="tech-inline">Phaser.js</span> and <span className="tech-inline">TypeScript</span>, where the battlefield is a <span className="tech-inline">Vim</span>-style text editor — a command buffer queues your actions, grid movement snaps between lanes, and the whole thing persists through <span className="tech-inline">MongoDB</span>.</>,
		github: 'https://github.com/veer-mehta/vim-arena',
		demo: 'https://vim-arena.veermehta.dev',
		// Was an 81MB GIF. h264 at the same size is 4.6MB and decodes on the
		// GPU; the poster is what shows until it plays.
		video: '/assets/vimarena.mp4',
		image: '/assets/vimarena.jpg',
	},
	{
		id: 'fathom-mcp',
		title: 'Fathom MCP',
		type: 'AI / Backend',
		fullDesc: <>A documentation RAG system that crawls docs sites, chunks and embeds them locally with <span className="tech-inline">HuggingFace</span>, stores them in <span className="tech-inline">PostgreSQL</span> with <span className="tech-inline">pgvector</span>, and serves semantic search through an <span className="tech-inline">MCP</span> server, a <span className="tech-inline">FastAPI</span> REST API, and a web UI — pluggable across embedding providers and wired into AI clients like Claude Code and OpenCode.</>,
		github: 'https://github.com/veer-mehta/fathom-mcp',
		demo: 'https://fathom-mcp.veermehta.dev/',
		image: '/assets/fathom-mcp.png',
	},
	{
		id: 'joqer-engine',
		title: 'Joqer Engine',
		type: 'Machine Learning / Game Modding',
		fullDesc: <>A reinforcement learning agent that plays Balatro, trained with <span className="tech-inline">Double DQN</span> in <span className="tech-inline">PyTorch</span> and shipped as a Steamodded mod written in <span className="tech-inline">Lua</span>, so it reaches into the game engine directly and picks its moves probabilistically instead of following a fixed script.</>,
		github: 'https://github.com/veer-mehta/joqer-engine',
		demo: null,
		// Was a 39MB GIF; see the note on Vim Arena above.
		video: '/assets/joqermod.mp4',
		image: '/assets/joqermod.jpg',
	},
];
