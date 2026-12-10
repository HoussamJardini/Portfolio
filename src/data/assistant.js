// ==========================================
// ASK ME — the answer bank of the on-page assistant
// ==========================================
// Every answer the assistant can give is written here, from the same facts
// as the rest of the site. The assistant never writes text of its own: it
// picks the topic whose example questions are closest to what the visitor
// typed (src/lib/askEngine.js) and shows that topic's answer.
//
// A topic:
//   id, label        key, and the text on its suggestion chip
//   q                example questions (add more to teach it new wordings)
//   names            exact words that settle the topic on their own
//   a                the text answer
//   show             visual blocks shown under the text:
//                      { type: 'stats',    items: [[value, label], ...] }
//                      { type: 'bars',     title, rows: [{ label, value, max, unit, mine }] }
//                      { type: 'image',    src, caption }
//                      { type: 'timeline', items: [{ when, what, where }] }
//                      { type: 'tags',     groups: [{ title, items }] }
//   go               [label, sectionId] buttons that scroll the page there
//   nav              a section to scroll to straight away
//   open             a project slug: "Open the case" button
//   links            [label, href] buttons
//   next             topic ids offered as follow-up chips
// ==========================================
import { person, projects, toolkit, path, flagship } from './portfolioData';
import { coverFor } from './media';
import portrait from '../assets/portrait.webp';

const P = Object.fromEntries(projects.map((p) => [p.slug, p]));
const noCeo = (rows) => rows.filter(([, v]) => !/CEO/i.test(v));

const contactLinks = [
  ['Email', `mailto:${person.email}`],
  ['LinkedIn', person.linkedin],
  ['GitHub', person.github],
];

// a project topic built from the project's own data
const project = (id, slug, { names = [], q = [], extra = '', show = [], label } = {}) => {
  const p = P[slug];
  const cover = coverFor(slug);
  return {
    id,
    label: label || p.title,
    names: [p.title.toLowerCase(), ...names],
    q: [`tell me about ${p.title}`, `what is ${p.title}`, p.summary.toLowerCase(), ...q],
    a: `${p.title} (${[p.field, p.year].filter(Boolean).join(', ')}): ${p.summary}${extra ? ` ${extra}` : ''}`,
    show: [
      ...(cover ? [{ type: 'image', src: cover, caption: p.title }] : []),
      { type: 'stats', items: noCeo(p.numbers || []) },
      ...show,
      { type: 'tags', groups: [{ title: 'Built with', items: p.stack || [] }] },
    ],
    open: slug,
    go: [['See all work', 'work']],
    next: ['best', 'projects'],
  };
};

const experience = path.filter((p) => !p.edu);
const education = path.filter((p) => p.edu).map((p) => ({ ...p, detail: undefined }));

export const topics = [
  // ================================================================ who
  {
    id: 'name',
    label: 'His name',
    names: ['last name', 'surname', 'family name', 'full name', 'first name', 'nom de famille', 'prenom'],
    q: ['what is your name', 'what is your last name', 'what is his surname', 'what is his full name', 'who am i talking about', 'comment tu t appelles', 'quel est ton nom', 'how do you spell his name'],
    a: `His full name is ${person.name}. First name Houssam, last name (family name) Jardini.`,
    next: ['about', 'contact'],
  },
  {
    id: 'about',
    label: 'Who is Houssam?',
    q: ['who are you', 'who is houssam', 'who is houssam jardini', 'who is jardini', 'tell me about yourself', 'introduce yourself', 'who is he', 'what kind of engineer are you', 'what do you do', 'what is your job', 'summary of your profile', 'give me a quick overview', 'présente toi', 'qui es tu'],
    a: `${person.name} is an AI / ML engineer from Morocco who just finished a Master of Excellence in AI. He trains models from scratch when the off-the-shelf ones are too heavy, too slow or too wrong, then builds the app, the API and the edge cases that make them useful.`,
    show: [
      { type: 'stats', items: [[String(projects.length), 'projects'], ['9.71M', 'param model, from scratch'], ['−98%', 'manual labelling at Arteka'], ['4', 'awards']] },
    ],
    go: [['About section', 'about']],
    next: ['best', 'experience', 'hire'],
  },
  {
    id: 'hello',
    label: 'Hello',
    q: ['hi', 'hello', 'hey', 'hey there', 'good morning', 'good evening', 'salam', 'salam alaykoum', 'salut', 'bonjour', 'yo', 'hola'],
    a: "Hi! Ask me anything about Houssam: his projects, experience, skills, awards or how to reach him. I can also take you to any part of the site.",
    next: ['about', 'best', 'availability', 'contact'],
  },
  {
    id: 'thanks',
    label: 'Thanks',
    q: ['thank you', 'thanks', 'merci', 'great thanks', 'cool', 'nice', 'ok', 'awesome', 'perfect'],
    a: "You're welcome. If he looks like a fit, the fastest way to reach him is email.",
    links: contactLinks.slice(0, 2),
    next: ['best', 'availability'],
  },
  {
    id: 'languages',
    label: 'Languages spoken',
    q: ['what languages do you speak', 'do you speak french', 'do you speak english', 'english level', 'does he speak arabic', 'tu parles français', 'spoken languages'],
    a: 'Arabic, English at C1 and French at B2. He works comfortably in all three.',
    show: [{ type: 'bars', title: 'Language level', rows: [{ label: 'Arabic', value: 6, max: 6, display: 'Native', mine: true }, { label: 'English', value: 5, max: 6, display: 'C1' }, { label: 'French', value: 4, max: 6, display: 'B2' }] }],
  },
  {
    id: 'age',
    label: 'Age',
    names: ['age', 'old', 'born', 'birthday', 'birth'],
    q: ['how old is he', 'what is your age', 'when were you born'],
    a: "He doesn't list his age here. For context, he finished his Master's in 2026. Anything personal is best asked to him directly.",
    links: contactLinks.slice(0, 1),
    next: ['education', 'about'],
  },
  {
    id: 'personal',
    label: 'Personal',
    names: ['married', 'religion', 'girlfriend', 'wife'],
    q: ['are you single', 'is he married', 'how tall is he', 'how much does he weigh', 'what is his favourite food', 'what is his religion', 'what does he look like', 'his favorite color', 'what is his zodiac sign'],
    a: "That's personal, and not something this page covers. I only know about his work, background and availability; anything else is his to share.",
    next: ['about', 'hobbies'],
  },
  {
    id: 'hobbies',
    label: 'Outside work',
    names: ['hobby', 'hobbies', 'free time', 'for fun'],
    q: ['what does he do for fun', 'what are his hobbies', 'what does he do in his free time', 'what does he like besides ai', 'tes loisirs'],
    a: "He doesn't list hobbies here. What he does outside the day job is mostly more building: a mobile game he designed and published alone, and innovation competitions with his team. For anything more personal, ask him.",
    next: ['awards', 'teaching', 'projects'],
  },
  {
    id: 'offtopic',
    label: 'Off topic',
    q: ['what is the weather today', 'do you like football', 'what is the capital of france', 'recommend a good movie', 'tell me a joke', 'can you write me a poem', 'what time is it', 'what do you think about politics', 'will ai take our jobs', 'who will win the world cup', 'solve this math problem', 'what is the meaning of life', 'translate this sentence', 'write code for me', 'what is bitcoin price', 'quel temps fait il'],
    a: "That's outside what I know. I'm not a general chatbot: I only answer questions about Houssam, his work and this site. Try one of these:",
    next: ['about', 'best', 'availability', 'navigate'],
    muted: true,
  },
  {
    id: 'origin',
    label: 'Where is he from?',
    q: ['where are you from', 'what is your nationality', 'is he moroccan', 'which country', 'tu viens d ou'],
    a: `He's Moroccan, based in ${person.location}.`,
    next: ['location', 'availability'],
  },

  // ================================================================ hiring
  {
    id: 'hire',
    label: 'Why hire him?',
    q: ['why should we hire you', 'why hire him', 'what makes you different', 'what are your strengths', 'what is his biggest strength', 'why choose him over another candidate', 'what is special about him', 'why is he a good candidate', 'what are you best at', 'what value do you bring', 'sell yourself', 'pourquoi toi'],
    a: "Three things: he can design and train a model from scratch when off-the-shelf ones don't fit, he ships the full product around it (API, app, edge cases), and he measures everything against a real benchmark. His table model shows it: 5.5× smaller than the state of the art, within 0.016 S-TEDS of it, built under a CPU-only, offline constraint.",
    show: [{ type: 'stats', items: [['5.5×', 'smaller than SOTA'], ['99%', 'valid JSON, up from 34–54%'], ['200+', 'customers on his own app'], ['−95%', 'screening time automated']] }],
    links: contactLinks.slice(0, 2),
    next: ['best', 'availability'],
  },
  {
    id: 'role',
    label: 'What role does he want?',
    q: ['what job are you looking for', 'what position do you want', 'what role are you looking for', 'what kind of job', 'job title', 'quel poste'],
    a: 'An AI / ML engineering role in Morocco: computer vision, document AI, LLM systems or applied research that has to ship. He can start immediately.',
    next: ['availability', 'contact'],
  },
  {
    id: 'availability',
    label: 'Is he available?',
    q: ['are you available', 'when can you start', 'are you looking for a job', 'open to work', 'are you hiring ready', 'can you start next week', 'tu es disponible', 'is he free now'],
    a: "Yes, available now. He's looking for an AI / ML engineering role in Morocco and can start immediately.",
    show: [{ type: 'stats', items: [['Now', 'available'], ['Morocco', 'open to relocate']] }],
    links: contactLinks.slice(0, 2),
    go: [['Contact section', 'contact']],
  },
  {
    id: 'location',
    label: 'Where is he based?',
    q: ['where do you live', 'where are you based', 'can you relocate', 'can you move to casablanca', 'can you move to rabat', 'which city', 'tu habites où'],
    names: ['oulmes', 'relocate', 'relocation'],
    a: `He lives in ${person.location} and is open to relocating anywhere in Morocco.`,
    next: ['availability', 'contact'],
  },
  {
    id: 'salary',
    label: 'Salary',
    names: ['salary', 'salaire', 'pay', 'compensation'],
    q: ['salary expectations', 'how much do you want to earn', 'what are your rates'],
    a: "That's best discussed with him directly; it depends on the role.",
    links: contactLinks.slice(0, 2),
  },
  {
    id: 'contact',
    label: 'Contact',
    names: ['email', 'mail', 'phone', 'whatsapp', 'linkedin', 'github'],
    q: ['how can I contact you', 'how to reach you', 'send me your email', 'comment te contacter', 'can we talk', 'get in touch', 'your number'],
    a: `Email ${person.email}\nPhone ${person.phone}\nLinkedIn and GitHub below.`,
    links: contactLinks,
    go: [['Contact section', 'contact']],
  },
  {
    id: 'cv',
    label: 'His CV',
    names: ['curriculum'],
    q: ['can I see your cv', 'download your resume', 'send me your cv', 'ton cv'],
    a: 'He tailors his CV to each role, so the best way to get one is to email him with the position you have in mind. Everything on it is on this site too.',
    links: contactLinks.slice(0, 2),
    go: [['Path section', 'path']],
  },

  // ================================================================ path
  {
    id: 'experience',
    label: 'Experience',
    names: ['code212'],
    q: ['work experience', 'where have you worked', 'jobs you had', 'what did you do at harmony technology', 'professional experience', 'what are you working on lately', 'what is he doing now', 'current job', 'tes expériences professionnelles'],
    a: 'Newest first: his end-of-studies internship as an AI / ML engineer at Harmony Technology, a remote AI internship at Arteka (France), an AI & robotics internship at Code212, and part-time teaching at Group Academy.',
    show: [{ type: 'timeline', items: experience }],
    go: [['Path section', 'path']],
    next: ['flagship', 'arteka', 'teaching'],
  },
  {
    id: 'flagship',
    label: 'Harmony Technology',
    names: ['harmony', 'pfe'],
    q: ['what did you do at harmony', 'your end of studies project', 'pfe', 'final year internship', 'what was his final year project', 'final year project', 'graduation project', 'projet de fin d etudes', 'your thesis project', 'document ai at harmony'],
    a: `${flagship.org}, ${flagship.period}. ${flagship.lede}`,
    show: [
      { type: 'stats', items: flagship.docstruct.stats.map((s) => [s.k, s.v]) },
      { type: 'bars', title: 'JSON validity, before → after constrained decoding', rows: [{ label: 'Before', value: 54, max: 100, unit: '%' }, { label: 'After', value: 99, max: 100, unit: '%', mine: true }] },
    ],
    go: [['Lab section', 'lab']],
    open: 'docstruct',
    next: ['tsr', 'docstruct'],
  },
  {
    id: 'arteka',
    label: 'Arteka',
    names: ['arteka'],
    q: ['arteka internship', 'which company did he work at in france', 'his internship in france', 'did he work abroad', 'remote internship for a french company', 'synthetic data internship', 'football pitch segmentation', 'what did you do at arteka', 'unity synthetic annotation'],
    a: 'At Arteka (Amiens, France, remote, Jul–Oct 2024) he built a Unity 3D pipeline that generated 10,000+ labelled football-pitch images instead of drawing them by hand, then trained YOLO segmentation over 28 pitch classes.',
    show: [{ type: 'stats', items: [['10,000+', 'synthetic labelled images'], ['−98%', 'manual labelling'], ['28', 'pitch classes']] }],
    go: [['Path section', 'path']],
  },
  {
    id: 'teaching',
    label: 'Teaching',
    names: ['group academy', 'teach', 'teaching'],
    q: ['do you teach', 'teaching experience', 'instructor', 'group academy', 'do you give courses', 'formateur'],
    a: 'He teaches programming, algorithms and IT fundamentals part-time at Group Academy (since Apr 2026), to students, professionals and engineers.',
  },
  {
    id: 'education',
    label: 'Education',
    names: ['ibn tofail', 'master', 'bachelor', 'licence', 'diploma', 'degree', 'university'],
    q: ['what did you study', 'tell me about his education', 'his studies', 'where did he study', 'university and master', 'education background', 'what degree do you have', 'quelle est ta formation', 'tes diplômes', 'did you graduate', 'which school', 'grades'],
    a: 'Master of Excellence in AI & Connected Objects (2024–2026, mention Très Bien) and Bachelor of Excellence in AI & Data Engineering (2023–2024, mention Bien), both at Ibn Tofail University, Kénitra.',
    show: [{ type: 'timeline', items: education }],
    go: [['Path section', 'path']],
  },
  {
    id: 'awards',
    label: 'Awards',
    names: ['award', 'awards', 'prize', 'prizes', 'boeing', 'injaz', 'sportech', 'hackathon', 'bronze'],
    q: ['competitions you won', 'what prizes did you win', 'any distinctions', 'tes prix', 'did you win anything'],
    a: 'Four distinctions in just over a year, three of them with the MotionSync team.',
    show: [{
      type: 'timeline',
      items: [
        { when: 'Nov 2026', what: 'Bronze award', where: "China Int'l College Students' Innovation Competition, Morocco round" },
        { when: 'Jan 2026', what: 'Code212Prize, 1st edition', where: 'Ibn Tofail University · with MotionSync' },
        { when: 'Jan 2026', what: 'Pitch Deck Prize & 3rd Grand Prize', where: 'SporTech Hackathon, Marrakech · with MotionSync' },
        { when: 'Sep 2025', what: 'Boeing Innovation Prize', where: 'INJAZ Al-Maghrib national final, 21 finalist teams · with MotionSync' },
      ],
    }],
    open: 'motionsync',
  },
  {
    id: 'leadership',
    label: 'Teamwork',
    q: ['have you led a team', 'leadership experience', 'is he a team player', 'teamwork', 'can you work in a team', 'soft skills'],
    a: 'He led a student team to the Boeing Innovation Prize with MotionSync, built VoxMea in a team of six, and co-wrote a paper with his supervisors. He also teaches, so explaining technical work to others is part of his week.',
    next: ['awards', 'voxmea'],
  },

  // ================================================================ skills
  {
    id: 'skills',
    label: 'Tech stack',
    names: [...new Set(toolkit.flatMap((t) => t.items).map((x) => x.toLowerCase().replace(/[()]/g, '')).filter((x) => x.length > 2 && !['rag', 'yolo'].includes(x)))],
    q: ['what are your skills', 'can he do backend development', 'backend and apis', 'web development', 'is he full stack', 'can he build a frontend', 'devops and deployment', 'which frameworks do you use', 'tech stack', 'programming languages', 'tools you use', 'can you code', 'tes compétences', 'what technologies do you know'],
    a: 'His toolkit, by area:',
    show: [{ type: 'tags', groups: toolkit.map((t) => ({ title: t.area, items: t.items })) }],
    go: [['Toolkit section', 'toolkit']],
    next: ['llm', 'vision', 'rl'],
  },
  {
    id: 'llm',
    label: 'LLM experience',
    names: ['llm', 'llms', 'gpt', 'langchain', 'llamaindex', 'ollama', 'gemini', 'agents', 'genai'],
    q: ['experience with large language models', 'generative ai experience', 'have you built with llms', 'llm projects'],
    a: 'A lot of it, mostly local and constrained: schema-constrained decoding with a local GGUF model in DocStruct (JSON validity from 34–54% to 99%), 12 LLMs benchmarked on 409 real invoices, a cited-answers RAG assistant with Qdrant, a Gemini schema agent (SchemaForge), and the LLM backend of AjustoCV.',
    show: [{ type: 'stats', items: [['99%', 'valid JSON'], ['12', 'LLMs benchmarked'], ['409', 'real invoices']] }],
    next: ['docstruct', 'rag', 'ajustocv'],
  },
  {
    id: 'vision',
    label: 'Computer vision',
    names: ['computer vision', 'vision', 'opencv', 'mediapipe', 'yolo', 'segmentation', 'ocr', 'detection'],
    q: ['is he good at computer vision', 'image processing experience', 'cv projects with images'],
    a: 'Computer vision is the thread through most of his work: a table-structure recognition model trained from scratch, YOLO segmentation on synthetic data at Arteka, real-time sign-language recognition (VoxMea), pose tracking (MotionSync) and a hand-tracking robotic gripper.',
    show: [{ type: 'stats', items: [['0.872', 'S-TEDS, table model'], ['96.23%', 'sign-language accuracy'], ['49.5', 'FPS on a phone']] }],
    next: ['tsr', 'voxmea', 'motionsync'],
  },
  {
    id: 'rl',
    label: 'Reinforcement learning',
    names: ['reinforcement learning', 'ppo', 'ml-agents', 'q-learning'],
    q: ['experience with reinforcement learning', 'rl projects', 'robotics experience'],
    a: 'Two RL projects: a 4-DOF robotic arm that learned to reach 3D targets with PPO across 36 parallel agents (70% success, no IK solver), and a Q-learning teaching platform where you draw a maze and watch the agent learn.',
    next: ['robot', 'qlearning'],
  },
  {
    id: 'mobile',
    label: 'Mobile apps',
    names: ['react native', 'expo', 'android', 'ios', 'mobile app', 'mobile apps'],
    q: ['have you built mobile apps', 'app development experience', 'apps on the play store'],
    a: 'Yes: AjustoCV (Expo / React Native, live on Google Play, 200+ customers), VoxMea running on-device at 49.5 FPS, MotionSync on mobile, and vSlide, a game he published alone that stayed live 9+ months.',
    next: ['ajustocv', 'vslide'],
  },
  {
    id: 'method',
    label: 'How he works',
    q: ['how do you work', 'your process', 'your methodology', 'how do you approach a problem', 'workflow'],
    a: 'Frame the one number that says it works, get the data (synthesise it if there is none), train small and change one variable per run, wrap it in real software, and ship it on the hardware the client actually has.',
    go: [['Method section', 'method']],
  },
  {
    id: 'publications',
    label: 'Publications',
    names: ['paper', 'publication', 'publications', 'springer', 'lncs'],
    q: ['did he publish anything', 'research papers', 'scientific work'],
    a: 'His table-structure recognition work is written up as a Springer LNCS paper with his supervisors.',
    open: 'table-structure-model',
    next: ['tsr'],
  },

  // ================================================================ projects
  {
    id: 'best',
    label: 'Best projects?',
    q: ['what is your best project', 'strongest project', 'how big are his models', 'how big are the model weights', 'model size and parameter count', 'most impressive thing you built', 'your flagship work', 'which project are you proudest of', 'top projects', 'what should I look at first', 'ton meilleur projet'],
    a: 'Start with the table-structure model: trained from scratch, 5.5× smaller than the state of the art and within 0.016 S-TEDS of it. Then AjustoCV, a live product with 200+ customers, and VoxMea, sign language to text on a phone.',
    show: [
      { type: 'bars', title: 'Parameters (millions), lower is better', rows: flagship.tsr.compare.map((c, i) => ({ label: i === 0 ? 'His model' : c.name, value: c.params, max: 53, unit: 'M', mine: i === 0 })) },
      { type: 'bars', title: 'S-TEDS on real scanned tables, higher is better', rows: flagship.tsr.compare.map((c, i) => ({ label: i === 0 ? 'His model' : c.name, value: c.steds, max: 1, unit: '', mine: i === 0 })) },
    ],
    open: 'table-structure-model',
    go: [['Lab section', 'lab']],
    next: ['ajustocv', 'voxmea', 'projects'],
  },
  {
    id: 'projects',
    label: 'All projects',
    q: ['list your projects', 'what projects have you done', 'portfolio projects', 'tes projets', 'how many projects'],
    a: `${projects.length} projects. Ask about any of them by name, or scroll through them in the Work section.`,
    show: [{ type: 'tags', groups: [{ title: 'Projects', items: projects.map((p) => p.title) }] }],
    go: [['Work section', 'work'], ['Full index', 'index']],
  },
  project('docstruct', 'docstruct', { names: ['invoice', 'invoices', 'docling'], q: ['offline document parsing', 'document extraction pipeline'] }),
  project('tsr', 'table-structure-model', {
    label: 'Table model',
    names: ['otsl', 'tableformer', 'table model', 'table recognition'],
    q: ['how small is your table model', 'model trained from scratch'],
    extra: 'Written up as a Springer LNCS paper.',
    show: [{ type: 'bars', title: 'Parameters (millions)', rows: flagship.tsr.compare.map((c, i) => ({ label: i === 0 ? 'His model' : c.name, value: c.params, max: 53, unit: 'M', mine: i === 0 })) }],
  }),
  project('ajustocv', 'ajustocv', { names: ['mastercv'], q: ['the cv tailoring app', 'your job application app', 'how many customers does your app have'] }),
  project('voxmea', 'voxmea', { q: ['sign language project', 'french sign language to text', 'langue des signes'], names: ['sign language'] }),
  project('motionsync', 'motionsync', { q: ['fitness pose coaching app', 'pose tracking app'], names: ['fitness'] }),
  project('langdetect', 'langdetect', { q: ['language detection project', 'identify the language of a text'], names: ['language detection'] }),
  project('rag', 'rag-document-assistant', { label: 'RAG assistant', names: ['rag'], q: ['chat with your documents', 'retrieval augmented generation project'] }),
  project('robot', 'robotic-arm', { q: ['robot arm project', 'unity robot arm'], names: ['robotic arm', 'robot arm'] }),
  project('resume', 'ai-resume-screening', { q: ['cv screening automation', 'recruitment automation'], names: ['n8n', 'resume screening'] }),
  project('schemaforge', 'schemaforge', { q: ['text to er diagram', 'database schema generator'] }),
  project('qlearning', 'qlearning-platform', { q: ['reinforcement learning teaching platform', 'maze agent'], names: ['q-learning', 'qlearning', 'teaching platform', 'reinforcement learning teaching'] }),
  project('gripper', 'teleoperation-system', { q: ['hand gesture controlled robot', 'gesture robot', 'webcam controlled gripper'], names: ['gripper', 'teleoperation'] }),
  project('darija', 'darija-chatbot', { q: ['moroccan arabic chatbot', 'chatbot in darija'], names: ['darija'] }),
  project('vslide', 'vslide', { q: ['your mobile game', 'did you build a game', 'game on google play'], names: ['game', 'games'] }),

  // ================================================================ the site
  {
    id: 'navigate',
    label: 'Show me around',
    q: ['show me around', 'give me a tour', 'what is on this site', 'where should I start', 'site map'],
    a: 'Here is the map. Tap a section to go there:',
    go: [['Lab', 'lab'], ['Work', 'work'], ['About', 'about'], ['Path', 'path'], ['Method', 'method'], ['Toolkit', 'toolkit'], ['Contact', 'contact']],
  },
  { id: 'go-work', label: 'Go to Work', q: ['take me to the projects', 'go to work section', 'show me the work section', 'scroll to projects'], a: 'Taking you to the Work section.', nav: 'work' },
  { id: 'go-contact', label: 'Go to Contact', q: ['take me to contact', 'go to the contact section', 'scroll to contact'], a: 'Taking you to the Contact section.', nav: 'contact' },
  { id: 'go-about', label: 'Go to About', q: ['take me to about', 'go to the about section', 'scroll to about'], a: 'Taking you to the About section.', nav: 'about' },
  { id: 'go-path', label: 'Go to Path', q: ['take me to experience section', 'go to the path section', 'show the timeline', 'scroll to education'], a: 'Taking you to the Path section.', nav: 'path' },
  { id: 'go-lab', label: 'Go to Lab', q: ['take me to the lab', 'go to the lab section', 'show the research section'], a: 'Taking you to the Lab.', nav: 'lab' },
  { id: 'go-method', label: 'Go to Method', q: ['take me to the method section', 'show how he works section'], a: 'Taking you to the Method section.', nav: 'method' },
  { id: 'go-toolkit', label: 'Go to Toolkit', q: ['take me to the toolkit', 'go to the skills section'], a: 'Taking you to the Toolkit.', nav: 'toolkit' },
  { id: 'go-index', label: 'Go to Index', q: ['take me to the full index', 'go to the index section'], a: 'Taking you to the full project index.', nav: 'index' },
  { id: 'go-top', label: 'Back to top', q: ['go back to top', 'scroll to the top', 'take me home', 'back to the start'], a: 'Back to the top.', nav: 'top' },
  {
    id: 'site',
    label: 'This website',
    q: ['who built this website', 'who made this site', 'how was this site built', 'what is this website made with'],
    a: 'Houssam designed and built it himself: React and Vite, a three.js particle scene, Lenis smooth scrolling and Framer Motion. This chat runs in your browser too.',
  },
  {
    id: 'bot',
    label: 'How does this chat work?',
    q: ['how does this chat work', 'are you an ai', 'are you chatgpt', 'what model is this', 'are you a bot', 'are you real'],
    a: "I'm a small search model (Model2Vec, about 2 MB) running entirely in your browser: no server, no API, nothing you type leaves this page. I don't write free text; I match your question to answers Houssam wrote, so I can't make anything up.",
    show: [{ type: 'stats', items: [['2 MB', 'model'], ['<1 ms', 'per question'], ['0', 'servers']] }],
  },
];

// the chips shown when the chat opens, and always above the input
export const starters = ['about', 'best', 'availability', 'experience', 'skills', 'awards', 'contact', 'navigate'];

export const fallback = {
  a: "I don't have an answer for that one. I only know about Houssam's work, background and availability. You can ask him directly:",
  links: contactLinks.slice(0, 2),
};

// the toolkit keywords only decide the topic when no other topic claims them
{
  const claimed = new Set(topics.filter((t) => t.id !== 'skills').flatMap((t) => t.names || []));
  const skills = topics.find((t) => t.id === 'skills');
  skills.names = skills.names.filter((n) => !claimed.has(n));
}

export const avatar = portrait;
