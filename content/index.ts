// Every fact on the site, in one place. Each one matches the approved
// canvas (Main, Plain and Project boards). Change a fact here, not in a
// component, and the tests in content/index.test.ts keep it honest.
import type {
  Figure,
  Flag,
  Impact,
  Job,
  Link,
  Post,
  Project,
  Recommendation,
} from "./types";

export * from "./types";

export const PROFILE = {
  name: "Shubham Aggarwal",
  tagline: "AI Engineer",
  lede: "AI Engineer with 2+ years shipping production platforms across iGaming, fintech, healthcare, EV infrastructure, and e-commerce.",
  now: "Associate SWE at Daffodil Unthinkable",
  where: "Delhi, India · IST",
  about:
    "Backend lead on a live platform serving 20,000+ users, with working ownership of React front ends and React Native mobile alongside Node.js services, SQL and NoSQL data layers, and serverless deployment on AWS and GCP.",
} as const;

export const CONTACT = {
  email: "aggarwalshubham026@gmail.com",
  subject: "Hello from shubham-aggarwal.tech",
  reply: "Email is the fastest way to reach me. I reply within 3 hours.",
  links: [
    { label: "Résumé", href: "/Shubham_Aggarwal_Resume.pdf" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/shubhamaggarwaltech" },
    { label: "GitHub", href: "https://github.com/Shubham-Aggarwal-1306" },
  ] satisfies Link[],
  signOff: "Thanks for walking down to the sea.",
  footer: "© 2026 Shubham Aggarwal",
  /** So the credit is plain to anyone judging the site (Awwwards fix, Dec 16 2026). */
  credit: "Design and code by Shubham Aggarwal",
} as const;

export const mailto = () =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(CONTACT.subject)}`;

export const INDUSTRIES = ["iGaming", "Fintech", "Healthcare", "EV infrastructure", "E-commerce"] as const;

export const STATS: Figure[] = [
  { value: "2+", label: "Years shipping production" },
  { value: "5", label: "Industries delivered in" },
  { value: "20,000+", label: "Users served in production" },
  { value: "40%", label: "Infrastructure cost reduction" },
];

/** The four figures in the plain view. */
export const PLAIN_STATS: Figure[] = [
  { value: "2+", label: "Years shipping production" },
  { value: "20,000+", label: "Users served in production" },
  { value: "70%", label: "Less developer intervention, 4xBay" },
  { value: "40%", label: "Lower infrastructure cost, Acumensa" },
];

/** The sluice gates. */
export const IMPACT: Impact[] = [
  { value: "70%", label: "less developer intervention", where: "4xBay, role and feature-level access control" },
  { value: "45%", label: "faster query response", where: "Zaloom, one data layer over MySQL and MongoDB" },
  { value: "40%", label: "lower infrastructure cost", where: "Acumensa, serverless on AWS and GCP" },
];

const LINKEDIN_REC: Link = {
  label: "LinkedIn recommendation under Recognition",
  href: "#recognition",
};

export const JOBS: Job[] = [
  {
    version: "1.3.0",
    org: "Daffodil Unthinkable",
    role: "Associate, Software Engineering",
    place: "Hisar, India (Hybrid)",
    dates: "Sep 2024 to now",
    current: true,
    points: [
      "Backend lead on Days of Poker from December 2024 to September 2026, a poker events and community platform serving 20,000+ users.",
      "Owned the tournament services running 100+ events monthly: scheduling, live results and league standings.",
      "Led a 3-engineer backend team, in a project team of about 10: service structure, code review standards and release process.",
    ],
    proof: [
      { label: "daysofpoker.com", href: "https://www.daysofpoker.com" },
      { label: "Listed as Backend Developer by Concept Booth", href: "https://www.conceptbooth.com/en/#team" },
      LINKEDIN_REC,
    ],
  },
  {
    version: "1.2.0",
    org: "Acumensa Technologies",
    role: "Full Stack Developer (Intern)",
    place: "Remote",
    dates: "Dec 2022 to Aug 2024",
    points: [
      "4xBay: an operations dashboard with role-based and feature-level access control, cutting developer intervention by 70%.",
      "Jiva Healthcare: a medtech app supporting 50+ connected IoT devices, shipped to the Google Play Store.",
      "Migrated deployments to serverless on AWS and GCP, cutting running costs by 40%.",
    ],
    proof: [
      { label: "Jiva Healthcare on Google Play", href: "https://play.google.com/store/apps/details?id=com.HealthApp" },
      LINKEDIN_REC,
    ],
  },
  {
    version: "1.1.0",
    org: "Zaloom",
    role: "Full Stack Development Intern",
    place: "Remote",
    dates: "Oct to Nov 2022",
    points: [
      "Engineered a backend of 10+ microservices, each serving a distinct domain responsibility.",
      "Integrated MySQL and MongoDB behind a unified data layer, reducing query response time by 45%.",
    ],
  },
  {
    version: "1.0.0",
    org: "Ahluwalia Contracts",
    role: "Internship Trainee",
    place: "Okhla, Delhi",
    dates: "Aug 2022",
    points: [
      "Built Python tooling to extract and analyse procurement data, producing reporting outputs for the procurement team.",
    ],
  },
];

/** The home walk shows the first two points of each job; the Markdown copies keep them all. */
export const homePoints = (j: Job) => j.points.slice(0, 2);

/** In the order the harbour shows them. */
export const ALL_PROJECTS: Project[] = [
  {
    type: "engineering",
    slug: "days-of-poker",
    name: "Days of Poker",
    kind: "iGaming · client work",
    status: "Live",
    host: "daysofpoker.com",
    href: "https://www.daysofpoker.com",
    role: "Backend lead",
    when: "Dec 2024 to Sep 2026",
    team: "About 10, with 3 backend engineers I led",
    stack: "Node.js, React Native, React.js, AWS, Redis, MongoDB",
    line: "Poker events and community platform serving 20,000+ users. I led its backend until September 2026, as client work through Daffodil Unthinkable.",
    built: [
      "Tournament services that run 100+ events a month: scheduling, live results and league standings.",
      "APIs and sign-in flows for the React Native app, with reCAPTCHA Enterprise on the Android OTP login.",
      "Email that holds up in dark mode, with SendGrid templates in more than one language.",
      "Led a 3-engineer backend team: service structure, code review standards and the release process.",
      "Some of the UI too: auth guards in the admin panel and the display screens.",
    ],
    figures: [
      { value: "20,000+", label: "Users on the platform" },
      { value: "100+", label: "Events run each month" },
      { value: "3", label: "Backend engineers I led" },
    ],
    image: {
      src: "/previews/days-of-poker.jpg",
      alt: "The Days of Poker division page for the Pokahnights league: cards on how the monthly divisions work, then the elite division standings for December 2026.",
    },
    note: {
      problem:
        "Run a poker events and community platform where 100+ tournaments a month open, fill and run on time for 20,000+ users.",
      decisions: [
        "Results are append-only, and league standings are worked out from them, never edited by hand.",
        "reCAPTCHA Enterprise on the Android OTP sign-in.",
      ],
      whatBroke:
        "Key response times sat at about 5 seconds, and Redis brought them under 500ms. reCAPTCHA Enterprise issues on the Android login were tracked down and resolved.",
      number: { value: "100+", label: "tournaments run each month" },
      mine: "As backend lead I owned the system design and the major modules, and assigned and managed tasks for the other developers. In a project team of about 10, frontend engineers built the React.js screens and animations, and mobile developers built the React Native app. I also built some of the UI: auth guards in the admin panel and the display screens.",
    },
    proof: [
      { label: "daysofpoker.com", href: "https://www.daysofpoker.com", note: "The live platform" },
      {
        label: "Concept Booth team page",
        href: "https://www.conceptbooth.com/en/#team",
        note: "Lists Shubham Aggarwal as Backend Developer",
      },
      {
        label: "LinkedIn recommendation from Krishan Kant Soni",
        href: "https://www.linkedin.com/in/shubhamaggarwaltech",
        note: "Also shown on the home page, under Recognition",
      },
    ],
  },
  {
    type: "engineering",
    slug: "finvault",
    name: "Finvault",
    kind: "Fintech",
    status: "Shipped",
    host: "finaccru.com",
    href: "https://finaccru.com",
    role: "Frontend developer",
    when: "Jan to Aug 2023",
    team: "Team of 4",
    stack: "FastAPI (Python), React.js, PostgreSQL, GCP",
    line: "B2B platform digitalising financial documentation and approval workflows, with 20+ features across vendors, purchase orders, expenses and VAT returns.",
    built: [
      "Brought vendor handling, purchasing, expense tracking and VAT return filing into one platform with 20+ features.",
      "Replaced manual, document-driven finance processes with a single auditable dashboard.",
      "Onboarded 30 companies onto the platform.",
    ],
    figures: [
      { value: "20+", label: "Features in one platform" },
      { value: "30", label: "Companies onboarded" },
    ],
    image: {
      src: "/previews/finvault.jpg",
      alt: "The Finaccru site: the headline “Simplify Your Accounting With Finaccru” between two large green and red shapes.",
    },
    note: {
      problem:
        "Finance teams handled vendors, purchase orders, expenses and VAT returns as manual, document-driven work.",
      decisions: [
        "The dashboard memoizes its complex data pipelines, so results are not worked out again on every render.",
      ],
      whatBroke:
        "Audit pages were slow with long lists, so they now use virtual lists that draw only the rows on screen.",
      number: { value: "30", label: "companies onboarded" },
      mine: "Frontend developer in a team of 4. I built the frontend with one other developer, and two people built the backend.",
    },
    proof: [{ label: "finaccru.com", href: "https://finaccru.com", note: "The live product" }],
  },
  {
    type: "engineering",
    slug: "x-ev",
    name: "X-EV",
    kind: "EV infrastructure",
    status: "Live",
    host: "x-ev.io",
    href: "https://www.x-ev.io",
    role: "Full stack developer",
    when: "Sep 2025 to Mar 2026",
    team: "Team of 6",
    stack: "Elixir, Go, Next.js, VerneMQ, OCTT",
    line: "Charge-point management platform for EV network operators, live across the operator’s first 5-station rollout.",
    built: [
      "Station provisioning, session monitoring and operator reporting for EV network operators.",
      "The platform behind the driver-facing iOS and Android apps.",
      "Support for chargers rated up to 480 kW.",
    ],
    figures: [
      { value: "5", label: "Stations in the first rollout" },
      { value: "480 kW", label: "Highest charger rating supported" },
      { value: "2", label: "Driver apps, iOS and Android" },
    ],
    image: {
      src: "/previews/x-ev.jpg",
      alt: "The X-EV site: a charging station lit in green beside an electric car, over the line “Powering your next move”.",
    },
    note: {
      problem:
        "EV network operators needed one place to provision stations, watch charging sessions and report on them.",
      decisions: [
        "gRPC between the critical services.",
        "A message queue with QoS levels set by how important each message is.",
        "A Redis-backed broker for socket messages.",
      ],
      whatBroke:
        "Webhook connections to the charging hardware failed during on-site testing because the timeouts did not match. A polling-based heartbeat API now keeps each connection safe, with support for OCPP 2.0 and 2.0.1.",
      number: { value: "5", label: "stations in the first rollout" },
      mine: "Full stack developer in a team of 6. I worked on the frontend with one other developer. Another developer built the Go and Elixir services, one handled hardware integration, and the team had a project manager and a delivery lead who was also the project owner.",
    },
    proof: [{ label: "x-ev.io", href: "https://www.x-ev.io", note: "The live platform" }],
  },
  {
    type: "engineering",
    slug: "the-washee",
    name: "The Washee",
    kind: "E-commerce",
    status: "Live",
    host: "thewashee.com",
    href: "https://thewashee.com",
    role: "Full stack developer",
    when: "Jan to Aug 2026",
    team: "Team of 5",
    stack: "Flutter, Next.js, Node.js, MongoDB, GCP",
    line: "Service booking platform with customer scheduling, admin dashboards, a promo-code engine and inspection workflows.",
    built: [
      "Customer scheduling for service bookings.",
      "Admin dashboards.",
      "A promo-code engine.",
      "Inspection workflows.",
    ],
    figures: [
      { value: "9", label: "Locations" },
      { value: "50+", label: "Customers a day" },
    ],
    image: {
      src: "/previews/washee.jpg",
      alt: "The Washee booking site: the headline “Luxury Care, At your Door” over a car being detailed, with a “Reserve Your Service” button.",
    },
    note: {
      problem: "A doorstep car-care service needed bookings, promo codes and inspections in one place.",
      decisions: [],
      number: { value: "9", label: "locations, with 50+ customers a day" },
      mine: "Full stack developer in a team of 5. I owned the customer website, the admin site and the backend, and another developer built the mobile apps for customers and technicians.",
    },
    proof: [{ label: "thewashee.com", href: "https://thewashee.com", note: "The live booking site" }],
  },
  {
    type: "design-and-code",
    slug: "ree-studio",
    name: "REE Studio",
    kind: "Design and code",
    status: "Live",
    host: "reestudio.in",
    href: "https://www.reestudio.in",
    role: "Design and code",
    when: "Dec 2026",
    stack: "Next.js, GSAP, Framer Motion, Vercel",
    line: "Brand, website design and code for reestudio.in, from story to live site.",
    built: [
      "Wrote the brand story, a Norse forge world without the costume, then a brand guide and a design system from it.",
      "Designed and built a painted hero that rises to a shelf of project books, process cards over a smithy painting with a working smith, and a glass menu pill that follows the pointer.",
      "Shipped it in Next.js with GSAP and Framer Motion, with a blog and a contact form.",
      "Fixed search basics after launch, then packaged the whole process as six reusable skills.",
    ],
    figures: [
      { value: "44", label: "Tests in the redesign" },
      { value: "15", label: "Pages Google read, no errors" },
      { value: "6", label: "Reusable skills from the process" },
    ],
    image: {
      src: "/previews/ree-studio.jpg",
      alt: "The reestudio.in home page: the headline “Forging AI products people love” beside a painted anvil with a glowing bar, in a dark forge.",
    },
    note: {
      problem: "A new studio needed a brand and a site that show its work before it has much to show.",
      decisions: [
        "Full motion for every visitor, since the site is the showcase.",
        "Painted art from free image tools, with paid generation only after a cost check.",
      ],
      whatBroke:
        "The first AI-generated draft had a good base, but with no story to tell it looked like any other AI-generated site. Building a focused skill with taste for REE Studio’s look, and a story to build from, fixed that.",
      number: { value: "44", label: "tests in the redesign" },
      mine: "Design and code, from the story to the live site.",
    },
    proof: [{ label: "reestudio.in", href: "https://www.reestudio.in", note: "The live site" }],
  },
  {
    type: "design-and-code",
    slug: "lore-of-toons",
    name: "Lore of Toons",
    hidden: true,
    kind: "AI · design and code",
    status: "In progress",
    host: "Not live yet",
    role: "Design and code",
    ai: "RAG, LangChain memory, cached answers",
    line: "Design and code for an AI-assisted fan wiki for webnovels.",
    built: [
      "Retrieval (RAG) over webnovel facts, with LangChain memory.",
      "A Q&A bot that caches common questions.",
    ],
    figures: [],
    proof: [],
  },
];

// What the site lists and gives a page. Lore of Toons stays in the facts, and
// in what the radio knows, but is hidden until it has something to show (his
// pick from the Awwwards review, Dec 16 2026: "Open it with all four").
export const PROJECTS: Project[] = ALL_PROJECTS.filter((p) => !p.hidden);

/** The longer Lore of Toons line in the plain view. */
export const LORE_OF_TOONS_PLAIN =
  "Design and code for an AI-assisted fan wiki for webnovels: retrieval over webnovel facts and a Q&A bot that caches common questions.";

export const FLAGS: Flag[] = [
  {
    title: "Early promotion",
    text: "Advanced to Associate at Daffodil Unthinkable a full year ahead of every peer in the same hiring cohort.",
  },
  {
    title: "Home Run",
    text: "Daffodil Unthinkable’s delivery-impact award, for contribution to client project outcomes.",
  },
  {
    title: "New Star on the Block",
    text: "Daffodil Unthinkable; one of only 5 recipients across the hiring cohort.",
  },
  {
    title: "Letter of Recommendation",
    text: "Awarded by Acumensa Technologies leadership on completion of the engagement.",
  },
];

/** Word for word from LinkedIn. */
export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "rec-fuad",
    name: "Md. Fakhrul Islam Fuad",
    initials: "MF",
    date: "Jul 2023",
    relation: "Next.js and FastAPI developer, same team",
    context: "Acumensa Technologies · Jiva Healthcare",
    excerpt:
      "Shubham is an excellent backend developer with a strong understanding of the software development process. … Overall, I strongly recommend Shubham for any backend developer role.",
    text: "Shubham is an excellent backend developer with a strong understanding of the software development process. He was able to provide valuable insights and solutions to complex problems we faced during the project. Whenever I was stuck on a problem, Shubham was always available to help me out and provide guidance. Apart from his technical skills, Shubham is a friendly and enthusiastic team player who was always willing to help others. His communication skills are excellent, and he was always able to explain complex technical concepts regarding servers in a clear and concise manner. Overall, I strongly recommend Shubham for any backend developer role. He has the skills, knowledge, and attitude required to fit in any position he takes on.",
  },
  {
    id: "rec-krishan",
    name: "Krishan Kant Soni",
    initials: "KS",
    date: "Dec 2026",
    relation: "React and React Native developer, senior on the same project",
    context: "Daffodil · Days of Poker",
    excerpt:
      "… He owns problems end to end, from resolving reCAPTCHA Enterprise issues on our Android login to cutting key response times from about 5 seconds to under 500ms with Redis. …",
    text: "I worked with Shubham at Daffodil across several projects, most closely on one where I led the frontend and he led the backend. He owns problems end to end, from resolving reCAPTCHA Enterprise issues on our Android login to cutting key response times from about 5 seconds to under 500ms with Redis. He also handled AWS WAF, encryption and GDPR work on a production platform serving users across Europe. I would recommend him for any team looking for a dependable backend engineer.",
  },
];

export const WRITING: Post[] = [
  {
    title: "How the radio works",
    summary:
      "Cheapest Claude model, answers from this page only, a log for repeat questions, and the limits that keep it to a few dollars a month.",
    where: "On this site",
    href: "/how-the-radio-works",
  },
  {
    title: "AI Didn’t Kill Software Engineering. It Killed the Easy Way In.",
    summary: "What AI tools changed about how junior developers get hired, and what still gets them in.",
    where: "Medium",
    href: "https://medium.com/@aggarwalshubham026/ai-didnt-kill-software-engineering-it-killed-the-easy-way-in-f98cacb1eedb",
  },
  {
    title: "November 2026: The Month the AI Trade Cracked and India Caught the Money",
    summary: "A markets recap: the AI trade’s wobble and the money that moved to India.",
    where: "Medium",
    href: "https://medium.com/@aggarwalshubham026/november-2026-the-month-the-ai-trade-cracked-and-india-caught-the-money-c0ef9b6987f4",
  },
];

/** The posts the site lists now: a post shows only once its page is live
 * ("How the radio works" joins with the AI radio, step F). */
export const LIVE_WRITING: Post[] = WRITING.filter((p) => !!p.href);

export const SKILLS = [
  { group: "Languages", items: "JavaScript, TypeScript, Python, Java, SQL" },
  { group: "Frameworks", items: "React.js, Next.js, React Native, Node.js, Express.js, Django" },
  { group: "Data & Cloud", items: "MySQL, PostgreSQL, MongoDB, Firebase, AWS, GCP, serverless deployment" },
] as const;

export const EDUCATION = {
  degree: "B.Tech. in Computer Science and Engineering",
  school: "Kurukshetra University, Haryana, India · 2021 to 2025",
} as const;
