/* Copy shared by a page and by the build-time HTML (scripts/prerender.mjs), so
 * a crawler that does not run JavaScript reads the same words a visitor does. */
export const ABOUT_STORY = [
  { title: 'Vision', desc: "To build the AI-native professionals powering India's next decade of growth." },
  { title: 'Pedagogy', desc: 'Menler starts with the realities of the modern workplace—not the classroom. Every program is built backwards from the skills, workflows, and outcomes required to create value with AI.' },
  { title: 'Opportunity', desc: 'Learning is measured by performance, not participation. Every Menler program is built backwards from the capabilities required to create value with AI in workplace.' },
  { title: 'Specialisation', desc: "The measure of learning isn't course completion. It's workplace performance. Menler is built around that belief." },
];

export const ABOUT_VALUES = [
  { title: 'Depth over breadth', desc: 'Master one AI ecosystem deeply instead of skimming dozens of tools.' },
  { title: 'Outcomes over completion', desc: 'Learning only matters when it translates into real career outcomes.' },
  { title: 'Specificity over vagueness', desc: 'We teach practical AI skills, not generic AI buzzwords.' },
  { title: 'Domain-first thinking', desc: 'AI creates value only when paired with deep domain expertise.' },
  { title: 'Fellows, not students', desc: 'Builders contribute, collaborate, and raise the bar together.' },
  { title: 'The era is now', desc: 'The best time to become AI-native is today, not someday.' },
];

export const COMMUNITY_PERKS = [
  { t: 'Updates & announcements', d: 'Cohort news, new programs, workshops and events — you hear it here first.' },
  { t: 'Free resources', d: 'Prompt packs, playbooks, tool guides and question banks, shared regularly.' },
  { t: 'Peer support', d: 'Ask questions and learn alongside students, professionals and builders.' },
  { t: 'Mentor tips', d: 'Practical answers and pointers from people who use AI every day.' },
  { t: 'Events & workshops', d: 'Live sessions, AMAs and hands-on workshops to sharpen your AI skills.' },
  { t: 'Opportunities', d: 'Internships, projects and hiring updates from our partner network.' },
];

export const APTITUDE_CARDS = [
  { title: 'What it tests', desc: 'AI readiness across three core dimensions: problem-solving, execution ability, and role alignment.' },
  { title: 'How it\'s scored', desc: '0–10 readiness score, broken into sub-scores and benchmarked against real-world performance indicators.' },
  { title: 'What you\'ll receive', desc: 'A personalised readiness report, learning roadmap, and placement-readiness insights.' },
  { title: 'Why it matters', desc: 'Most people don\'t know where they stand with AI. This assessment gives you a clear baseline before you invest resources.' },
];

/* The nine tests on /aptitude, by the names shown there. */
export const APTITUDE_DOMAINS = ['Student', 'Generalist', 'Engineering', 'Analyst', 'Finance', "Founder's Office", 'Human Resource', 'Marketing & Sales', 'Product Management'];

/* Who Menler is, in plain answers. Shown on /about and marked up as its FAQ.
 * Google was correcting "Menler" to "Mindler", so the difference is stated. */
export const ABOUT_FAQS = [
  { q: 'What is Menler?', a: 'Menler is an AI learning company based in Bengaluru, India. It runs live, online AI courses for students and professionals: the Gen AI Kickstarter, the AI Generalist Fellowship and the AI FDE Fellowship.' },
  { q: 'Is Menler the same as Mindler?', a: 'No. Menler (menler.in) teaches people to use and build with AI. Mindler is a separate company that offers career counselling. The names look alike, but the two are not connected.' },
  { q: 'Where can I read Menler reviews?', a: 'Learners review Menler on Google, where it is rated 5.0 out of 5. People who work at Menler review it on AmbitionBox, where it is rated 4.9 out of 5 from 8 employee reviews (December 2026). Reviews of Mindler, the career counselling company, are not about Menler.' },
  { q: 'Who runs Menler?', a: 'Menler was founded by Sachin Roy and is run by Menler Learning Systems Private Limited. Classes are taught by people who use AI in their own jobs.' },
  { q: 'What does Menler teach?', a: 'Practical AI skills, with Claude at the centre: prompting, research, automation and no-code building for non-technical people, and AI agents, RAG and deployment for people who code.' },
  { q: 'How do I contact Menler?', a: 'Email support@menler.in. Enrolled students log in at lms.menler.in.' },
];
