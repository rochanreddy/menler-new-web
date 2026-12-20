import { PROGRAM_PRICES, formatINR } from './pricing.js';

/* /courses — every program side by side. Batch dates stay on the program pages,
 * so this page can never show one that has passed. */
/* Change both when a fee, length or course here changes. */
export const COURSES_UPDATED = { iso: '2026-12-20', label: '20 December 2026' };

export const COURSES_SEO = {
  title: 'Menler Courses: Compare AI Programs, Fees & Duration',
  description: `Compare all Menler AI courses: the Gen AI Kickstarter (14 days, ${formatINR(PROGRAM_PRICES.kickstarter.amount)}), AI Generalist Fellowship (10 weeks) and AI FDE Fellowship (12 weeks).`,
  keywords: 'Menler courses, Menler AI courses, Menler course fees, Menler programs, Menler Kickstarter, Menler AI Generalist, Menler AI FDE',
  intro: 'Menler runs three live, online AI courses. The Gen AI Kickstarter is a 14-day start for beginners. The AI Generalist Fellowship is a 10-week no-code course for using AI at work. The AI FDE Fellowship is a 12-week course for people who want to build and deploy AI systems.',
};

export const COURSES = [
  {
    name: 'Gen AI Kickstarter', path: '/kickstarter',
    pick: 'You are new to AI and want a short, practical start.',
    rows: {
      Length: '14 days, 4 live sessions over 2 weekends',
      Fee: formatINR(PROGRAM_PRICES.kickstarter.amount),
      Coding: 'Not needed',
      'You build': '4 mini-builds with 10+ AI tools',
      'You get': 'Fluency certificate',
    },
  },
  {
    name: 'AI Generalist Fellowship', path: '/generalist',
    pick: 'You work with information, people or decisions and want AI in your daily job.',
    rows: {
      Length: '10 weeks, 50 live hours',
      Fee: `${formatINR(PROGRAM_PRICES.generalist.amount)}, EMI available`,
      Coding: 'Not needed',
      'You build': '10+ projects in your own domain',
      'You get': 'Claude Specialist certificate and placement support',
    },
  },
  {
    name: 'AI FDE Fellowship', path: '/ai-engineering',
    pick: 'You want to build AI agents and RAG systems and run them in production.',
    rows: {
      Length: '12 weeks, 48 live hours at weekends',
      Fee: `${formatINR(PROGRAM_PRICES.engineering.amount)}, EMI available`,
      Coding: 'Basics help; Week 1 covers the essentials',
      'You build': '6 systems on real Indian business cases',
      'You get': 'Menler AI FDE certification and placement support',
    },
  },
];

export const COURSES_FAQS = [
  {
    q: 'Which Menler course should I take?',
    a: 'Take the Gen AI Kickstarter if you are new to AI and want to start small. Take the AI Generalist Fellowship if you want to use AI across a non-technical job. Take the AI FDE Fellowship if you want to build and deploy AI systems for a living.',
  },
  {
    q: 'Can I start with the Kickstarter and move up later?',
    a: 'Yes. Kickstarter alumni get a 30% scholarship to the AI Generalist Fellowship or the AI FDE Fellowship.',
  },
  {
    q: 'Are Menler courses live or recorded?',
    a: 'They are live and online, and every live class is recorded so you can watch it again.',
  },
  {
    q: 'Where do Menler students log in?',
    a: 'Students log in at lms.menler.in, where classes, recordings, assignments and certificates are kept.',
  },
];
