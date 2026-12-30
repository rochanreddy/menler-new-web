import { PROGRAM_PRICES, formatINR } from './pricing.js';

/* The guides at /guides/<slug>: every word, in page order.
 *
 * Written for search and answer engines as much as for readers. Each guide
 * opens with a short answer to the question in its title (the part an engine
 * quotes), then the detail, then a short FAQ. The page, the prerendered HTML,
 * the structured data and llms.txt all read from here.
 *
 * Rules: no salary figures, rankings or claims about other schools that we
 * cannot source, and Menler's own facts must match coursesData.js. When a guide
 * changes, change its `updated` date: the page and the sitemap both show it.
 *
 * Block types: p, list, steps, table. */

const FEE = {
  kickstarter: formatINR(PROGRAM_PRICES.kickstarter.amount),
  generalist: formatINR(PROGRAM_PRICES.generalist.amount),
  engineering: formatINR(PROGRAM_PRICES.engineering.amount),
};

const CTA = {
  engineering: {
    title: 'Train for the role in 12 weeks',
    text: `The Menler AI FDE Fellowship is live online at weekends: RAG, AI agents and MCP servers on six real Indian business cases, deployed and defended to a panel. ${FEE.engineering} including taxes, EMI available.`,
    label: 'See the AI FDE Fellowship', href: '/ai-engineering',
  },
  generalist: {
    title: 'Become an AI generalist in 10 weeks',
    text: `The Menler AI Generalist Fellowship is a live, no-code course with 50 live hours, projects in your own field and placement support. ${FEE.generalist}, EMI available.`,
    label: 'See the AI Generalist Fellowship', href: '/generalist',
  },
  courses: {
    title: 'See Menler’s three courses side by side',
    text: 'Length, fee, coding needed, what you build and what you get, in one table.',
    label: 'Compare Menler courses', href: '/courses',
  },
};

export const GUIDES = [
  {
    slug: 'how-to-become-a-forward-deployed-engineer',
    title: 'How to become a Forward Deployed Engineer in India',
    metaTitle: 'How to Become a Forward Deployed Engineer in India | Menler',
    description: 'What an AI Forward Deployed Engineer does, the skills the job needs, a 12-week plan to learn them, and the projects to show in an interview.',
    keywords: 'how to become a forward deployed engineer, forward deployed engineer India, AI forward deployed engineer, FDE skills, FDE roadmap',
    published: '2026-12-31', updated: '2026-12-31', readMins: 6,
    answer: 'A Forward Deployed Engineer (FDE) works inside a client’s business, finds the real problem, builds the AI system that solves it and keeps it running. To become one, learn four things in this order: working code in Python or JavaScript, building with language models (prompting, RAG, agents and MCP), putting systems into production, and talking to clients. Then build three to six deployed projects on real business problems. With basic coding and about 12 hours a week, plan on roughly three months.',
    sections: [
      { heading: 'What does a Forward Deployed Engineer do?', blocks: [
        { type: 'p', text: 'The title became known through Palantir, which placed engineers with its customers. AI companies, including OpenAI and Anthropic, now hire for the same role, because most businesses can buy an AI model but need someone to make it work with their own data, staff and rules.' },
        { type: 'list', items: [
          'Sit with the client’s team and find out where time or money is being lost.',
          'Decide whether AI is the right answer, and say so when it is not.',
          'Build a first working version quickly, then test it on real cases.',
          'Connect it to the client’s systems, with the right access and data protection.',
          'Put it live, watch it, fix it, and show what it saved.',
        ] },
      ] },
      { heading: 'How is an FDE different from a software or AI engineer?', blocks: [
        { type: 'table', head: ['', 'Software engineer', 'AI engineer', 'Forward Deployed Engineer'], rows: [
          ['Works on', 'A product for many users', 'AI features and systems', 'One client’s problem at a time'],
          ['Talks to clients', 'Sometimes', 'Sometimes', 'Most weeks'],
          ['Judged on', 'Reliable, clean software', 'How well the AI system performs', 'Whether the client’s work got better'],
          ['Hardest part', 'Scale and upkeep', 'Unpredictable model output', 'An unclear problem and a short deadline'],
        ] },
      ] },
      { heading: 'What skills do you need?', blocks: [
        { type: 'list', items: [
          'Coding: enough Python or JavaScript to read, change and debug a real app, plus APIs, Git and basic SQL.',
          'Language models: prompting, context, structured output, and knowing where models fail.',
          'RAG: letting a model answer from a company’s own documents, with sources.',
          'Agents and MCP: letting a model use tools safely and in the right order.',
          'Evaluation: a set of test cases that shows whether a change made things better or worse.',
          'Production: deployment, logs, cost, security and personal-data rules such as India’s DPDP Act.',
          'Client work: asking good questions, writing a short plan and explaining trade-offs in plain words.',
        ] },
      ] },
      { heading: 'A 12-week plan', blocks: [
        { type: 'steps', items: [
          { title: 'Weeks 1–2: Foundations', text: 'Learn how language models behave, call one from code, and get reliable structured output. Refresh Python or JavaScript as you go.' },
          { title: 'Weeks 3–4: RAG', text: 'Build an assistant that answers from a set of real documents and shows its sources. Measure how often it is right.' },
          { title: 'Weeks 5–7: Agents and MCP', text: 'Build an agent that uses two or three tools. Write one MCP server. Add limits and a human approval step.' },
          { title: 'Weeks 8–9: Evaluation and security', text: 'Write test cases before you change anything. Try to break your own system with bad input.' },
          { title: 'Weeks 10–12: One client project', text: 'Find a real user, such as a local business or a team at work. Build, deploy, measure the result and present it.' },
        ] },
      ] },
      { heading: 'What should your portfolio show?', blocks: [
        { type: 'p', text: 'A deployed system with a real user is stronger than ten tutorials. For each project, write half a page: the problem, what you built, how you tested it, what went wrong, and what changed for the user. Interviewers for this role ask about decisions more than syntax.' },
      ] },
    ],
    faq: [
      { q: 'Can a fresher become a Forward Deployed Engineer?', a: 'Yes, though many openings ask for some work experience. A fresher needs stronger proof: deployed projects, a real user for at least one of them, and the ability to explain every decision.' },
      { q: 'Do I need to know coding to become an FDE?', a: 'Yes, you need the basics. AI coding tools write a lot of the code, but you must be able to read it, find the fault and fix it in front of a client.' },
      { q: 'Do I need a machine learning degree?', a: 'No. FDEs mostly build with existing models rather than train new ones. Knowing how models behave matters more than the maths behind training them.' },
      { q: 'What does an FDE course cost at Menler?', a: `The Menler AI FDE Fellowship is ${FEE.engineering} including taxes, with EMI available. It runs for 12 weeks, live online at weekends, with 24 sessions and 48 live hours.` },
    ],
    cta: CTA.engineering,
    related: ['what-is-rag', 'what-is-mcp', 'ai-generalist-vs-ai-engineer'],
  },
  {
    slug: 'how-to-become-an-ai-generalist',
    title: 'How to become an AI generalist',
    metaTitle: 'How to Become an AI Generalist: Skills and 10-Week Plan | Menler',
    description: 'What an AI generalist does, which skills and tools to learn first, a 10-week plan you can follow without coding, and how to prove your skills.',
    keywords: 'how to become an AI generalist, what is an AI generalist, AI generalist skills, AI generalist roadmap, AI generalist jobs India',
    published: '2026-12-31', updated: '2026-12-31', readMins: 6,
    answer: 'An AI generalist uses AI across everyday business work, such as research, writing, analysis, automation and simple tools, without being a programmer. To become one, learn one AI assistant deeply, then automation, then no-code building, and use each on real work in a field you already know. Expect about 10 weeks of steady practice. What gets you hired or promoted is three or four finished projects that saved someone time, not a list of tools.',
    sections: [
      { heading: 'What does an AI generalist do?', blocks: [
        { type: 'p', text: 'An AI generalist is the person in a team who looks at a slow process and makes it faster with AI. The job title varies: AI operations, AI specialist, growth, business analyst or founder’s office. The work is similar.' },
        { type: 'list', items: [
          'Research a market or a customer and check the sources.',
          'Turn meetings, reports and spreadsheets into clear documents and decisions.',
          'Automate repeated work between email, sheets, forms and the CRM.',
          'Build simple internal tools and pages without a developer.',
          'Teach the rest of the team what works, and what not to trust.',
        ] },
      ] },
      { heading: 'Which skills matter most?', blocks: [
        { type: 'table', head: ['Skill', 'What good looks like', 'Tools to practise on'], rows: [
          ['Prompting and context', 'Useful output on the first or second try', 'Claude, ChatGPT'],
          ['Research', 'Answers with sources you have checked', 'Claude, Perplexity, NotebookLM'],
          ['Documents and data', 'Reports, slides and sheets people use as they are', 'Claude, Excel, Google Sheets'],
          ['Automation', 'A workflow that runs without you', 'n8n, Make, Zapier'],
          ['No-code building', 'A small tool that others use', 'Lovable, Claude Code'],
          ['Judgement', 'You catch wrong output before others do', 'Your own field knowledge'],
        ] },
      ] },
      { heading: 'A 10-week plan without coding', blocks: [
        { type: 'steps', items: [
          { title: 'Weeks 1–2: One assistant', text: 'Use Claude or ChatGPT on a real task every day. Learn to give context, an example and a format.' },
          { title: 'Weeks 3–4: Research and documents', text: 'Do two research tasks with checked sources. Turn one messy spreadsheet into a clear report.' },
          { title: 'Weeks 5–6: Automation', text: 'Build one workflow that runs on its own, such as sorting enquiries or a weekly report.' },
          { title: 'Weeks 7–8: Build something', text: 'Make a small tool or page that a colleague or client will use.' },
          { title: 'Weeks 9–10: Your field', text: 'Do one larger project in your own area, such as marketing, finance, HR or operations. Measure the time it saves and write it up.' },
        ] },
      ] },
      { heading: 'Who is this path right for?', blocks: [
        { type: 'p', text: 'It suits people who already understand some kind of work: marketers, analysts, HR and operations staff, founders, teachers, and students who know which field they want. Your knowledge of the work is what makes the AI output useful. If you would rather build the AI systems themselves, look at AI engineering instead.' },
      ] },
    ],
    faq: [
      { q: 'Does an AI generalist need to code?', a: 'No. You work with assistants, automation tools and no-code builders. Being able to read a little code helps later, but it is not needed to start.' },
      { q: 'How long does it take to become an AI generalist?', a: 'About 10 weeks of steady practice is enough to use the main tools well and finish a few real projects. You keep learning after that, because the tools change.' },
      { q: 'Is AI generalist a real job title?', a: 'Sometimes. Many companies use other titles, such as AI operations or AI specialist, or simply expect these skills in a marketing, analyst or operations role. Search by skill as well as by title.' },
      { q: 'Can I become an AI generalist after a non-technical degree?', a: 'Yes. Commerce, arts and management graduates often do well, because the job depends on understanding the work and writing clearly.' },
    ],
    cta: CTA.generalist,
    related: ['ai-generalist-vs-ai-engineer', 'how-to-choose-an-ai-course-in-india', 'what-is-rag'],
  },
  {
    slug: 'how-to-choose-an-ai-course-in-india',
    title: 'How to choose an AI course in India: fees, questions and red flags',
    metaTitle: 'How to Choose an AI Course in India: Fees & Checklist | Menler',
    description: 'What decides an AI course’s fee, ten questions to ask before you pay, the red flags to avoid, and how to pick a course for your goal.',
    keywords: 'AI course fees in India, how to choose an AI course, best AI course in India, AI course with placement, AI course for working professionals',
    published: '2026-12-31', updated: '2026-12-31', readMins: 6,
    answer: 'Choose an AI course by your goal first, then by what you will build, and only then by the fee. If you want to use AI at work, take a no-code course; if you want to build AI systems, take an engineering course. Before paying, ask for the number of live hours, who teaches, what you will have built at the end, the refund policy in writing, and exactly what “placement” means. Be careful with any course that guarantees a job.',
    sections: [
      { heading: 'Start with your goal', blocks: [
        { type: 'table', head: ['Your goal', 'Look for', 'You can skip'], rows: [
          ['Try AI for the first time', 'A short, low-cost beginner course or free material', 'Long programs'],
          ['Use AI in your current job', 'A no-code course with projects in your field', 'Machine learning maths'],
          ['Build AI apps and agents', 'An engineering course: RAG, agents, evaluation, deployment', 'Tool overviews'],
          ['Research or train models', 'A machine learning degree or a deep technical course', 'Prompting courses'],
        ] },
      ] },
      { heading: 'What decides the fee?', blocks: [
        { type: 'p', text: 'Recorded courses cost little because nobody has to teach them again. Live teaching, small groups, project feedback and career support cost more. To compare two courses fairly, divide each fee by its live hours, then look at the group size and who reviews your work.' },
        { type: 'p', text: 'For reference, these are Menler’s own courses. We run courses, so use the same questions on us as on anyone else.' },
        { type: 'table', head: ['Menler course', 'Fee', 'Length', 'Live hours', 'Coding'], rows: [
          ['Gen AI Kickstarter', FEE.kickstarter, '14 days', '8', 'Not needed'],
          ['AI Generalist Fellowship', FEE.generalist, '10 weeks', '50', 'Not needed'],
          ['AI FDE Fellowship', FEE.engineering, '12 weeks', '48', 'Basics help'],
        ] },
      ] },
      { heading: 'Ten questions to ask before you pay', blocks: [
        { type: 'list', items: [
          'How many hours are live, and how many are recorded?',
          'Who teaches, and what have they built or run themselves?',
          'How many learners share one mentor?',
          'What exactly will I have built by the end? Can I see past projects?',
          'Who reviews my work, and how quickly?',
          'When was the syllabus last updated?',
          'Which tools do I have to pay for separately?',
          'What does placement support include, and is anything guaranteed in writing?',
          'What is the refund policy, and by which date?',
          'If I pay by EMI, who is the lender and what is the total cost?',
        ] },
      ] },
      { heading: 'Red flags', blocks: [
        { type: 'list', items: [
          'A guaranteed job or a guaranteed salary.',
          'A discount that always ends tonight.',
          'No named teachers, or no way to check them.',
          'Reviews that appear only on the course’s own site.',
          'A refund policy you cannot read before paying.',
        ] },
      ] },
    ],
    faq: [
      { q: 'Which AI course is best for beginners in India?', a: 'The best one for a beginner is short, needs no coding and ends with something you built. Start with free material or a low-cost course before you commit to a long program.' },
      { q: 'How much does an AI course cost in India?', a: `It ranges from free recorded lessons to several lakh rupees for long programs. At Menler, the 14-day Gen AI Kickstarter is ${FEE.kickstarter}, the 10-week AI Generalist Fellowship is ${FEE.generalist} and the 12-week AI FDE Fellowship is ${FEE.engineering}.` },
      { q: 'Are AI certificates worth it?', a: 'A certificate helps a recruiter find you, but the projects behind it decide the interview. Choose a course whose certificate is tied to work you can show.' },
      { q: 'Is a live course better than a recorded one?', a: 'Live is better if you need feedback and a fixed schedule. Recorded is better if you are disciplined and on a small budget.' },
    ],
    cta: CTA.courses,
    related: ['how-to-become-an-ai-generalist', 'how-to-become-a-forward-deployed-engineer', 'ai-generalist-vs-ai-engineer'],
  },
  {
    slug: 'ai-generalist-vs-ai-engineer',
    title: 'AI generalist vs AI engineer: which should you become?',
    metaTitle: 'AI Generalist vs AI Engineer: Which Should You Become? | Menler',
    description: 'An AI generalist uses AI to do business work; an AI engineer builds the AI systems. Compare the work, skills, coding needed and how to choose.',
    keywords: 'AI generalist vs AI engineer, AI engineer vs AI generalist, AI career paths India, AI jobs without coding',
    published: '2026-12-31', updated: '2026-12-31', readMins: 4,
    answer: 'An AI generalist uses AI tools to do business work faster and does not need to code. An AI engineer builds the AI systems other people use and works in code every day. Choose generalist if you like working with people, information and decisions in a field such as marketing or finance. Choose engineer if you enjoy building software and solving technical faults. You can start as a generalist and move to engineering later.',
    sections: [
      { heading: 'The two roles side by side', blocks: [
        { type: 'table', head: ['', 'AI generalist', 'AI engineer'], rows: [
          ['Main job', 'Improve business work with AI', 'Build and run AI systems'],
          ['Coding', 'Not needed', 'Needed: usually Python or JavaScript'],
          ['Typical tools', 'Claude, ChatGPT, n8n, Lovable', 'Claude API, Claude Code, vector databases, MCP'],
          ['Typical project', 'An automated weekly sales report', 'A support assistant that answers from company documents'],
          ['Good background', 'Marketing, finance, HR, operations, any degree', 'Software, data, or a strong interest in building'],
          ['Judged on', 'Time saved and quality of the work', 'Accuracy, reliability, cost and security of the system'],
        ] },
      ] },
      { heading: 'How to decide', blocks: [
        { type: 'list', items: [
          'Pick generalist if you would rather use a finished tool to solve ten problems.',
          'Pick engineer if you would rather spend a week making one tool work properly.',
          'Pick generalist if you want results in your current job soon.',
          'Pick engineer if you want a technical career and can give it about 12 hours a week.',
        ] },
        { type: 'p', text: 'Still unsure? Spend one weekend on each. Automate one task from your own work, then follow a beginner tutorial that calls an AI model from code. The one you want to continue on Monday is your answer.' },
      ] },
      { heading: 'Where does a Forward Deployed Engineer fit?', blocks: [
        { type: 'p', text: 'A Forward Deployed Engineer sits between the two: an AI engineer who also works directly with the client. It suits people who like building and also like talking to the people who will use what they build.' },
      ] },
    ],
    faq: [
      { q: 'Can an AI generalist become an AI engineer?', a: 'Yes. A generalist already knows how models behave and where they fail. The next steps are coding basics, APIs, RAG, evaluation and deployment.' },
      { q: 'Which has more jobs, AI generalist or AI engineer?', a: 'They appear differently. AI engineer is a common job title. Generalist skills are more often asked for inside other roles, such as marketing, analyst or operations jobs.' },
      { q: 'Which is easier to learn?', a: 'The generalist path has an easier start because it needs no coding. Becoming good at either takes real projects.' },
    ],
    cta: CTA.courses,
    related: ['how-to-become-an-ai-generalist', 'how-to-become-a-forward-deployed-engineer', 'how-to-choose-an-ai-course-in-india'],
  },
  {
    slug: 'what-is-rag',
    title: 'What is RAG (retrieval-augmented generation)?',
    metaTitle: 'What Is RAG? Retrieval-Augmented Generation Explained | Menler',
    description: 'RAG lets an AI model answer from your own documents. How it works step by step, when to use it, common mistakes and how to test it.',
    keywords: 'what is RAG, retrieval augmented generation, RAG explained, RAG in AI, how RAG works, RAG vs fine-tuning',
    published: '2026-12-31', updated: '2026-12-31', readMins: 5,
    answer: 'RAG, or retrieval-augmented generation, is a way to make an AI model answer from your own documents. When someone asks a question, the system first searches your documents for the most relevant passages, then gives those passages to the model and asks it to answer from them. It is used when answers must be current, private to a company, or backed by a source. It reduces made-up answers but does not remove them.',
    sections: [
      { heading: 'How does RAG work?', blocks: [
        { type: 'steps', items: [
          { title: 'Prepare', text: 'Collect the documents, clean them and split them into passages.' },
          { title: 'Index', text: 'Turn each passage into an embedding, a list of numbers that represents its meaning, and store it so it can be searched.' },
          { title: 'Retrieve', text: 'When a question arrives, find the passages closest to it. Good systems combine meaning search with keyword search, then re-rank the results.' },
          { title: 'Generate', text: 'Send the question and the best passages to the model, and tell it to answer only from them and name its sources.' },
          { title: 'Check', text: 'Test on real questions with known answers, and look at the failures.' },
        ] },
      ] },
      { heading: 'A simple example', blocks: [
        { type: 'p', text: 'A bank employee asks, “What is the time limit for a failed UPI refund?” Without RAG, the model answers from its training data, which may be old. With RAG, the system finds the right paragraph in the bank’s current policy, answers from it and links to the page.' },
      ] },
      { heading: 'RAG, fine-tuning or a long prompt?', blocks: [
        { type: 'table', head: ['Option', 'Use it when', 'Weak point'], rows: [
          ['Long prompt', 'You have a few documents that fit in the model’s context', 'Cost and speed as the text grows'],
          ['RAG', 'You have many documents, they change, or you need sources', 'Wrong passages lead to wrong answers'],
          ['Fine-tuning', 'You need a certain style or format every time', 'Poor for facts that change'],
        ] },
      ] },
      { heading: 'Common mistakes', blocks: [
        { type: 'list', items: [
          'Splitting documents in the middle of tables or rules.',
          'Using only meaning search, so exact codes and names are missed.',
          'Not letting the system say “I don’t know”.',
          'Ignoring access rights, so staff can see documents they should not.',
          'Changing settings without a fixed set of test questions.',
        ] },
      ] },
    ],
    faq: [
      { q: 'What does RAG stand for?', a: 'Retrieval-augmented generation: the system retrieves relevant text first, and the model generates its answer from that text.' },
      { q: 'Does RAG stop AI hallucinations?', a: 'It reduces them, because the model has the right text in front of it. It can still go wrong if the search finds the wrong passage or the model misreads it, so sources and testing matter.' },
      { q: 'Do I need a vector database for RAG?', a: 'Not always. A small set of documents can use simple search or a standard database. A vector database helps when there are many passages and you need to search by meaning.' },
      { q: 'Is RAG still useful now that models accept long documents?', a: 'Yes. Long context works well for a few files. RAG is still better for large or changing collections, for lower cost, and when each user may only see some documents.' },
    ],
    cta: CTA.engineering,
    related: ['what-is-mcp', 'how-to-become-a-forward-deployed-engineer', 'ai-generalist-vs-ai-engineer'],
  },
  {
    slug: 'what-is-mcp',
    title: 'What is MCP (Model Context Protocol)?',
    metaTitle: 'What Is MCP? Model Context Protocol Explained Simply | Menler',
    description: 'MCP is an open standard that connects AI assistants to tools and data. How it works, what an MCP server is, MCP vs API, and how to use it safely.',
    keywords: 'what is MCP, model context protocol, MCP server, MCP explained, MCP vs API, Claude MCP',
    published: '2026-12-31', updated: '2026-12-31', readMins: 5,
    answer: 'MCP, the Model Context Protocol, is an open standard for connecting AI assistants to other tools and data, such as files, databases, calendars and business apps. Anthropic released it in November 2024, and other AI companies have since adopted it. Before MCP, every connection between an AI app and a tool was custom work. With MCP, a tool is wrapped once as an “MCP server” and any AI app that supports the standard can use it.',
    sections: [
      { heading: 'How does MCP work?', blocks: [
        { type: 'table', head: ['Part', 'What it is', 'Example'], rows: [
          ['Host', 'The AI app you use', 'Claude'],
          ['Client', 'The part of the app that holds one connection', 'Built into the app'],
          ['Server', 'A small program that offers a tool or data source', 'A server for your company’s CRM'],
        ] },
        { type: 'p', text: 'A server can offer three things: tools the model can call (such as “create a ticket”), resources it can read (such as a file), and ready-made prompts. The model sees what is available, asks to use one, the server does the work and sends back the result.' },
      ] },
      { heading: 'What can you do with it?', blocks: [
        { type: 'list', items: [
          'Ask questions across your documents, chat and project boards in one place.',
          'Let an assistant look up a customer and draft the reply.',
          'Give a coding assistant access to your repository and error logs.',
          'Build a weekly briefing that reads several systems and writes one page.',
        ] },
      ] },
      { heading: 'MCP vs API', blocks: [
        { type: 'p', text: 'An API is how software talks to one particular service. MCP is a common way for an AI model to discover and use many services. MCP does not replace APIs: most MCP servers call an API behind the scenes and describe it in a form a model understands.' },
      ] },
      { heading: 'Using MCP safely', blocks: [
        { type: 'list', items: [
          'Install servers only from sources you trust; a server runs with the access you give it.',
          'Start with read-only access and add write access later, one tool at a time.',
          'Keep a person’s approval on anything that sends, deletes or pays.',
          'Treat text from emails and web pages as untrusted: it can contain instructions meant to mislead the model.',
        ] },
      ] },
      { heading: 'How to start', blocks: [
        { type: 'steps', items: [
          { title: 'Use one', text: 'Connect an existing server, such as a file or calendar connection, to an AI app that supports MCP.' },
          { title: 'Build one', text: 'Use the official SDK for Python or TypeScript to wrap a simple task, such as searching a spreadsheet.' },
          { title: 'Test it', text: 'Check that the model picks the right tool. Clear tool names and descriptions matter more than most people expect.' },
        ] },
      ] },
    ],
    faq: [
      { q: 'What does MCP stand for in AI?', a: 'Model Context Protocol. It is an open standard for connecting AI models to tools and data.' },
      { q: 'Is MCP only for Claude?', a: 'No. Anthropic created it, but it is an open standard, and other AI apps and developer tools support it too.' },
      { q: 'Do I need to code to use MCP?', a: 'No, if you use ready-made connections inside an AI app. You need some Python or TypeScript to build your own server.' },
      { q: 'What is the difference between MCP and RAG?', a: 'RAG finds relevant text and gives it to the model. MCP is a standard way to connect the model to tools and data. They work together: a document search can be offered through an MCP server.' },
    ],
    cta: CTA.engineering,
    related: ['what-is-rag', 'how-to-become-a-forward-deployed-engineer', 'how-to-become-an-ai-generalist'],
  },
];

export const GUIDES_SEO = {
  title: 'AI Guides: Careers, Courses and Concepts | Menler',
  description: 'Plain answers about AI careers and concepts: how to become an AI generalist or Forward Deployed Engineer, how to choose a course, and what RAG and MCP mean.',
  keywords: 'AI guides, AI career guide India, AI concepts explained, AI generalist guide, forward deployed engineer guide',
  h1: 'AI guides',
  intro: 'Plain answers to the questions people ask before they start learning AI.',
};

export const guideBySlug = (slug) => GUIDES.find((g) => g.slug === slug);

export const guideDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
