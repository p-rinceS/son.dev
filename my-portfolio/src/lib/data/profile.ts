/**
 * Everything the portfolio shows lives here. Edit this file to change the
 * content; the page and components only handle layout.
 */

export const profile = {
	name: 'Prince Sonani',
	// Short line shown beside your photo.
	quip: 'Building things that make hard problems feel simple.',
	links: [
		{ label: 'GitHub', href: 'https://github.com/p-rinceS' },
		{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/psonani' }
	]
};

/** Home tab: each string is a paragraph. */
export const bio: string[] = [
	"I'm Prince, a software engineer. Write a sentence or two here about what you work on and what you care about.",
	'Add a second paragraph about side projects, interests, or what you are looking for next.'
];

export type Job = {
	role: string;
	org: string;
	start: string; // e.g. 'Jun 2024'
	end?: string; // leave out for a current role
	highlights: string[];
};

/** Logo shown beside each company in the Work tab (files live in static/logos). */
export const companyLogos: Record<string, string> = {
	'Motorola Solutions': '/logos/motorola.svg',
	'University of Illinois Chicago': '/logos/uic.png',
	'Driving Forward': '/logos/driving-forward.png'
};

/** Work tab timeline, newest first. */
export const jobs: Job[] = [
	{
		role: 'Software Engineer',
		org: 'Motorola Solutions',
		start: 'Jun 2025',
		highlights: [
			'Develop and maintain the Inter-System Gateway (ISGW) in the ASTRO mission-critical communications platform, connecting distributed radio systems.',
			'Led the migration of ISGW from 32-bit to 64-bit to support RHEL 10, using AI-driven strategies to move the legacy application efficiently.',
			'Built Jenkins CI/CD pipelines that automate upgrade testing and deployment.',
			'Set up a self-hosted CI runner for nightly iOS tests on the Edge Node Companion App, expanding coverage and cutting manual validation.'
		]
	},
	{
		role: 'Software Engineer Co-Op',
		org: 'Motorola Solutions',
		start: 'Aug 2024',
		end: 'May 2025', // assumed: the month before the full-time role started
		highlights: [
			'End-to-end testing on the PCR Solutions team to find front-end and back-end defects.',
			'Built data fetchers connecting the front end and back end with Apollo and GraphQL.'
		]
	},
	{
		role: 'Software Engineer Intern',
		org: 'Motorola Solutions',
		start: 'May 2024',
		end: 'Aug 2024',
		highlights: [
			'Designed and built the front end of a portal for connected IoT devices in retail and hospitality, using React, TypeScript and Jest.',
			'Helped a DevOps team adopt trunk-based development and Kanban in Jira, for continuous integration and deployment on Azure.'
		]
	},
	{
		role: 'Software Engineering Teaching Assistant',
		org: 'University of Illinois Chicago',
		start: 'Jan 2025',
		end: 'May 2025',
		highlights: [
			'Supported 100+ undergraduates across two core software engineering courses on Agile, Scrum, design patterns and project management with Jira.',
			'Guided students on Git, GitHub and Jira for version control and project tracking in their semester-long project.',
			'Answered questions on Piazza and by email, clarifying concepts, troubleshooting tool issues and reinforcing design and development ideas.'
		]
	},
	{
		role: 'Consultant Intern',
		org: 'Driving Forward',
		start: 'Jan 2023',
		end: 'Mar 2023',
		highlights: [
			'Ran an external case study of a Fortune 500 food & beverage company with a team of interns, developing solutions to social justice challenges.',
			'Delegated tasks and kept the project on track through to delivery.'
		]
	}
];

export type Project = {
	name: string;
	stack: string;
	date: string;
	description: string;
	source?: string; // code link
	website?: string; // live site link
};

/** Projects tab, newest first. */
export const projects: Project[] = [
	{
		name: 'Idle Farming Simulator',
		stack: 'Python',
		date: 'Feb 2024',
		description:
			'A farming game built over 4-week sprints. Led the team as Scrum Master, using design patterns and object-oriented practices.'
	},
	{
		name: 'Digital Portfolio',
		stack: 'React · Tailwind CSS',
		date: 'Jan 2024',
		description: 'My previous portfolio site, designed and built from scratch.',
		source: 'https://github.com/p-rinceS/digital-portfolio'
	},
	{
		name: 'Baccarat Card Game',
		stack: 'Java · JavaFX',
		date: 'Oct 2023',
		description:
			'A full Baccarat game following the traditional rules, with an intuitive UI and JUnit-tested game logic.',
		source: 'https://github.com/p-rinceS/baccarat'
	}
];

export type Season = 'Fall' | 'Winter' | 'Spring' | 'Summer';

export type Term = {
	season: Season;
	year: number;
	courses: { code: string; name: string }[];
};

/**
 * Academics tab. List terms in order; they're grouped into school years
 * automatically (Fall 2021 + Spring 2022 -> 2021–22).
 */
export const academics = {
	school: 'University of Illinois Chicago',
	degree: 'B.S. in Computer Science, Software Engineering concentration',
	// CS, math and engineering courses only (through Fall 2022 from the degree audit).
	// Add later terms below as you go.
	terms: [
		{
			season: 'Fall',
			year: 2021,
			courses: [
				{ code: 'CS 111', name: 'Program Design I' },
				{ code: 'MATH 180', name: 'Calculus I' }
			]
		},
		{
			season: 'Spring',
			year: 2022,
			courses: [
				{ code: 'CS 141', name: 'Program Design II' },
				{ code: 'CS 151', name: 'Foundations of Computing' },
				{ code: 'MATH 181', name: 'Calculus II' }
			]
		},
		{
			season: 'Fall',
			year: 2022,
			courses: [
				{ code: 'CS 211', name: 'Programming Practicum' },
				{ code: 'CS 251', name: 'Data Structures' },
				{ code: 'CS 301', name: 'Languages and Automata' },
				{ code: 'MATH 210', name: 'Calculus III' }
			]
		},
		{
			season: 'Spring',
			year: 2023,
			courses: [
				{ code: 'MATH 220', name: 'Differential Equations' },
				{ code: 'IE 342', name: 'Probability & Statistics for Engineers' },
				{ code: 'MATH 310', name: 'Applied Linear Algebra' },
				{ code: 'CS 261', name: 'Machine Organization' }
			]
		},
		{
			season: 'Fall',
			year: 2023,
			courses: [
				{ code: 'CS 341', name: 'Programming Language Design' },
				{ code: 'CS 377', name: 'Ethical Issues in Computing' },
				{ code: 'CS 342', name: 'Software Design' }
			]
		},
		{
			season: 'Spring',
			year: 2024,
			courses: [
				{ code: 'CS 362', name: 'Computer Design' },
				{ code: 'CS 361', name: 'Systems Programming' },
				{ code: 'CS 440', name: 'Software Engineering I' },
				{ code: 'CS 401', name: 'Computer Algorithms I' }
			]
		},
		{
			season: 'Fall',
			year: 2024,
			courses: [
				{ code: 'CS 442', name: 'Software Engineering II' },
				{ code: 'CS 277', name: 'Technical Communication' },
				{ code: 'CS 487', name: 'Secure Computer Systems' },
				{ code: 'CS 484', name: 'Secure Web App Development' }
			]
		},
		{
			season: 'Spring',
			year: 2025,
			courses: [
				{ code: 'CS 478', name: 'Software Development for Mobile Devices' },
				{ code: 'CS 474', name: 'Object-Oriented Environments' },
				{ code: 'CS 480', name: 'Database Systems' },
				{ code: 'CS 418', name: 'Intro to Data Science' },
				{ code: 'CS 454', name: 'Principles of Concurrent Programming' }
			]
		}
	] as Term[]
};
