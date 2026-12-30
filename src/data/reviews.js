/* ── Testimonials: real reviews from Menler's Google listing, in the reviewers' own words (whole sentences only).
 * "about" is what each person says they took; reviews that don't say have none.
 * "key" is the phrase picked out on the PC cards. ── */
export const GOOGLE_URL = 'https://www.google.com/maps?cid=4055317394075014187';
export const GOOGLE_REVIEWS = [
  { name: 'Agrim Arya', key: 'a real sales outreach project', about: 'AI Kickstarter', text: 'I completed Menler’s AI Kickstarter through my IIM Ranchi VLP. The hands-on work helped me explore Claude, map opportunities for AI in everyday workflows, and apply what I learned to a real sales outreach project.' },
  { name: 'SK Vaseevulla', key: 'practical approach to teaching AI', about: 'AI Generalist Fellowship', text: 'Had a great learning experience with Menler through their AI Generalist Fellowship. What I really liked was their practical approach to teaching AI rather than just focusing on theory.' },
  { name: 'Lalit Kumar Sharma', key: 'The training is practical, the guidance is clear', text: 'The training is practical, the guidance is clear, and the overall learning experience feels very useful for beginners and aspiring professionals alike.' },
  { name: 'Pooja Gupta', key: 'informative, engaging, and easy to understand', about: 'Live webinar', text: 'The session was very informative, engaging, and easy to understand. The speaker explained everything really well and also made the session interactive.' },
  { name: 'Vishesh Pakhale', key: 'without making things complicated', about: 'Live session', text: 'One of the better learning sessions I’ve attended recently. The presentation was engaging and the concepts were explained without making things complicated.' },
  { name: 'Rutuja Sonawane', key: 'professional and supportive team', text: 'Provides a great learning environment with a professional and supportive team. It offers valuable opportunities for skill development, career growth, and industry exposure.' },
  { name: 'Tarit Choudhury', key: 'tested practical AI knowledge', about: 'AI Aptitude Test', text: 'I recently took the AI Aptitude Test by Menler, and it was a well-designed experience. The questions were engaging and tested practical AI knowledge along with logical thinking, rather than just theory.' },
  { name: 'Shivangi Singh', key: 'always willing to help', text: 'Had a really good experience with Menler Learning System. The team is supportive, professional, and always willing to help.' },
];

/* Where people review Menler. Shown on /about, linked from the footer, and
 * baked into the crawlable HTML. The numbers are the sites' own on the date
 * below: check them when you change this file. They are deliberately not marked
 * up as star ratings, because Google does not allow a company to do that for
 * reviews of itself. */
export const AMBITIONBOX_URL = 'https://www.ambitionbox.com/reviews/menler-learning-systems-reviews';
export const REVIEWS_CHECKED = 'December 2026';
export const REVIEW_SITES = [
  { name: 'Google reviews', who: 'From learners and session attendees', score: '5.0', desc: 'What people say about Menler courses, live sessions and the AI Aptitude Test.', url: GOOGLE_URL, link: 'Read Menler reviews on Google' },
  { name: 'AmbitionBox', who: 'From 8 people who work at Menler', score: '4.9', desc: 'Employee reviews. Rated highest for skill development, at 5.0 out of 5.', url: AMBITIONBOX_URL, link: 'Read Menler reviews on AmbitionBox' },
];
