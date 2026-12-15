// Page logic for study-guide.html (study-guide SPA)
// Externalized from an inline <script> (CSP script-src hardening).
// Inline on* attributes were replaced with a single delegated click listener
// keyed off data-action/data-* hooks. Loaded at end of <body> after
// js/section-config.js and js/quiz-data.js; courses.js is lazy-loaded on demand.
(function () {
    let currentCourse = null, currentChapter = null, currentQuiz = null;
    let activeMissionId = null;
    let currentQuestionIndex = 0, score = 0, selectedOption = null, answered = false;
    // One corrupt value here would otherwise throw during script evaluation
    // and blank the entire study-guide SPA.
    let completedChapters = {};
    try {
      const parsed = JSON.parse(localStorage.getItem('completedChapters') || '{}');
      if (parsed && typeof parsed === 'object') completedChapters = parsed;
    } catch (_) { completedChapters = {}; }

    // Vocabulary flashcards for Word Knowledge
    const vocabFlashcards = [
      { word: 'Abate', definition: 'To reduce or lessen', example: 'The storm began to abate after midnight.' },
      { word: 'Candid', definition: 'Honest and straightforward', example: 'She gave a candid assessment of the situation.' },
      { word: 'Diligent', definition: 'Hardworking and careful', example: 'The diligent student studied every night.' },
      { word: 'Elusive', definition: 'Hard to catch or define', example: 'The elusive answer finally came to him.' },
      { word: 'Frugal', definition: 'Careful with money, not wasteful', example: 'His frugal habits helped him save money.' },
      { word: 'Gregarious', definition: 'Sociable, enjoys company', example: 'The gregarious host welcomed every guest.' },
      { word: 'Hinder', definition: 'To slow down or obstruct', example: 'Bad weather will hinder our progress.' },
      { word: 'Imminent', definition: 'About to happen very soon', example: 'The imminent deadline caused stress.' },
      { word: 'Jovial', definition: 'Cheerful and friendly', example: 'His jovial personality made everyone smile.' },
      { word: 'Keen', definition: 'Sharp, eager, or intense', example: 'She has a keen eye for detail.' },
      { word: 'Lethargic', definition: 'Sluggish, lacking energy', example: 'The hot weather made everyone lethargic.' },
      { word: 'Mundane', definition: 'Ordinary, not exciting', example: 'He was bored with mundane daily tasks.' },
      { word: 'Novice', definition: 'A beginner', example: 'As a novice, she needed extra training.' },
      { word: 'Obsolete', definition: 'No longer used or outdated', example: 'Typewriters are now obsolete.' },
      { word: 'Prudent', definition: 'Wise and careful in decisions', example: 'It was prudent to save for emergencies.' },
      { word: 'Resilient', definition: 'Able to recover quickly', example: 'The resilient team bounced back from defeat.' },
      { word: 'Sparse', definition: 'Thinly scattered, not dense', example: 'The sparse vegetation offered little shade.' },
      { word: 'Tenacious', definition: 'Persistent, not giving up', example: 'Her tenacious attitude led to success.' },
      { word: 'Urbane', definition: 'Sophisticated and polished', example: 'The urbane diplomat handled the situation well.' },
      { word: 'Viable', definition: 'Capable of working or succeeding', example: 'Is this a viable solution to the problem?' },
      { word: 'Wary', definition: 'Cautious, on guard', example: 'Be wary of offers that seem too good.' },
      { word: 'Zealous', definition: 'Very enthusiastic', example: 'The zealous volunteers worked all day.' },
      { word: 'Ambiguous', definition: 'Having more than one meaning, unclear', example: 'The ambiguous instructions confused everyone.' },
      { word: 'Brevity', definition: 'Shortness, being brief', example: 'The brevity of his speech was appreciated.' },
      { word: 'Concise', definition: 'Brief but complete', example: 'Write a concise summary of the article.' },
      { word: 'Denounce', definition: 'To publicly criticize', example: 'Leaders denounced the violent actions.' },
      { word: 'Exemplary', definition: 'Serving as an excellent example', example: 'Her exemplary work earned a promotion.' },
      { word: 'Feasible', definition: 'Possible and practical', example: 'The plan was feasible within our budget.' },
      { word: 'Gratuitous', definition: 'Unnecessary, uncalled for', example: 'The movie had gratuitous violence.' },
      { word: 'Hypothetical', definition: 'Based on assumption, not real', example: 'Let\'s consider a hypothetical situation.' },
      // Words from the public word-list page (2026-09)
      { word: 'Abundant', definition: 'Present in large amounts, plentiful', example: 'Fish were abundant in the river after the spring rains.' },
      { word: 'Adamant', definition: 'Refusing to change your mind', example: 'He was adamant that the team leave before sunrise.' },
      { word: 'Adverse', definition: 'Harmful or working against you', example: 'The medicine caused adverse effects in a few patients.' },
      { word: 'Amiable', definition: 'Friendly and pleasant', example: 'Our amiable neighbor waves and chats with everyone he meets.' },
      { word: 'Apathy', definition: 'Lack of interest or concern', example: 'Voter apathy kept many people home on election day.' },
      { word: 'Arduous', definition: 'Very difficult and tiring', example: 'The arduous climb left the hikers exhausted by noon.' },
      { word: 'Astute', definition: 'Sharp and quick to understand', example: 'The astute lawyer noticed the flaw in the contract immediately.' },
      { word: 'Audacious', definition: 'Bold and daring', example: 'The audacious pilot attempted a landing no one else would try.' },
      { word: 'Benevolent', definition: 'Kind and generous', example: 'A benevolent donor paid for the new children\'s library.' },
      { word: 'Coerce', definition: 'To force someone to do something', example: 'No one can coerce you into signing that agreement.' },
      { word: 'Competent', definition: 'Having the skill to do something well', example: 'She proved competent enough to run the clinic alone.' },
      { word: 'Condone', definition: 'To accept or overlook wrong behavior', example: 'The coach refused to condone cheating of any kind.' },
      { word: 'Cordial', definition: 'Warm and polite', example: 'The staff gave every visitor a cordial welcome at the door.' },
      { word: 'Credible', definition: 'Believable or trustworthy', example: 'The witness gave a credible account of the accident.' },
      { word: 'Cunning', definition: 'Clever in a sly way', example: 'The cunning fox slipped past every trap the farmer set.' },
      { word: 'Daunting', definition: 'Intimidating or discouraging', example: 'Rebuilding the house after the flood felt like a daunting task.' },
      { word: 'Deficient', definition: 'Lacking something that is needed', example: 'His diet was deficient in iron and other key nutrients.' },
      { word: 'Deter', definition: 'To discourage someone from acting', example: 'Bright lights deter burglars from approaching the warehouse at night.' },
      { word: 'Discreet', definition: 'Careful about what you say or reveal', example: 'Be discreet about the surprise party when talking to her.' },
      { word: 'Docile', definition: 'Easy to manage or teach', example: 'The docile horse let the children ride without any trouble.' },
      { word: 'Dormant', definition: 'Inactive for now, able to become active', example: 'The volcano has been dormant for over a hundred years.' },
      { word: 'Dubious', definition: 'Doubtful or questionable', example: 'His dubious excuse convinced no one in the room.' },
      { word: 'Durable', definition: 'Able to last through heavy use', example: 'These durable boots survived three years of daily wear.' },
      { word: 'Eloquent', definition: 'Skilled and persuasive with words', example: 'Her eloquent speech moved the crowd to loud applause.' },
      { word: 'Elude', definition: 'To escape or avoid capture', example: 'The suspect managed to elude police for three days.' },
      { word: 'Endorse', definition: 'To publicly support or approve', example: 'Several mayors endorse the plan to expand the bus routes.' },
      { word: 'Evade', definition: 'To avoid or escape by cleverness', example: 'The rabbit darted sideways to evade the diving hawk.' },
      { word: 'Exempt', definition: 'Free from a duty others must meet', example: 'Active soldiers are exempt from paying the entry fee.' },
      { word: 'Exploit', definition: 'To use unfairly for selfish gain', example: 'The scheme was designed to exploit inexperienced investors.' },
      { word: 'Feign', definition: 'To fake or pretend', example: 'He tried to feign illness to skip the morning drill.' },
      { word: 'Fluctuate', definition: 'To shift up and down irregularly', example: 'Gas prices fluctuate from week to week without warning.' },
      { word: 'Futile', definition: 'Pointless and certain to fail', example: 'Arguing with the referee proved futile, so we played on.' },
      { word: 'Garner', definition: 'To gather or collect', example: 'The recruiter worked hard to garner support from local schools.' },
      { word: 'Genuine', definition: 'Real and sincere', example: 'Her thanks were genuine, not just polite words.' },
      { word: 'Grave', definition: 'Very serious or solemn', example: 'The doctor spoke in a grave tone about the diagnosis.' },
      { word: 'Gullible', definition: 'Easily fooled or tricked', example: 'Only a gullible person would believe that obvious scam email.' },
      { word: 'Hamper', definition: 'To slow or block progress', example: 'Heavy fog continued to hamper the search for the boat.' },
      { word: 'Haphazard', definition: 'Done without order or plan', example: 'The tools were stored in a haphazard pile on the floor.' },
      { word: 'Hazardous', definition: 'Dangerous or risky', example: 'Icy roads made driving hazardous across the entire county.' },
      { word: 'Hostile', definition: 'Unfriendly or aggressive', example: 'The crowd grew hostile after the referee\'s late call.' },
      { word: 'Immense', definition: 'Extremely large in size', example: 'An immense wave crashed over the ship\'s bow.' },
      { word: 'Impartial', definition: 'Fair and not taking sides', example: 'A judge must stay impartial no matter who is on trial.' },
      { word: 'Imply', definition: 'To suggest without saying directly', example: 'Her raised eyebrow seemed to imply she doubted the story.' },
      { word: 'Indifferent', definition: 'Showing no interest or concern', example: 'He seemed indifferent to whether the team won or lost.' },
      { word: 'Intact', definition: 'Whole and undamaged', example: 'Somehow the vase arrived intact despite the rough shipping.' },
      { word: 'Intricate', definition: 'Very detailed and complicated', example: 'The watch contained hundreds of intricate moving parts.' },
      { word: 'Jeopardy', definition: 'Danger or risk of loss', example: 'One more penalty would put the whole season in jeopardy.' },
      { word: 'Lenient', definition: 'Not strict, mild in punishment', example: 'The lenient teacher accepted homework two days late.' },
      { word: 'Lucrative', definition: 'Producing a lot of money', example: 'Repairing phones turned into a lucrative side business for him.' },
      { word: 'Meager', definition: 'Small in amount, barely enough', example: 'They survived the winter on meager rations of rice.' },
      { word: 'Meticulous', definition: 'Extremely careful about details', example: 'The mechanic kept meticulous records of every repair he made.' },
      { word: 'Negligent', definition: 'Careless in a duty', example: 'The negligent guard left the gate unlocked overnight.' },
      { word: 'Nullify', definition: 'To cancel or make invalid', example: 'A missed signature can nullify the entire contract.' },
      { word: 'Obstinate', definition: 'Stubborn and hard to persuade', example: 'The obstinate mule refused to move another step.' },
      { word: 'Ominous', definition: 'Suggesting something bad will happen', example: 'Ominous clouds gathered over the field before the storm.' },
      { word: 'Opaque', definition: 'Impossible to see through or understand', example: 'The opaque curtains blocked every bit of morning light.' },
      { word: 'Pertinent', definition: 'Directly related to the matter', example: 'Please share only facts pertinent to this case.' },
      { word: 'Placid', definition: 'Calm and peaceful', example: 'The placid lake mirrored the mountains without a ripple.' },
      { word: 'Plausible', definition: 'Believable and reasonable', example: 'His explanation sounded plausible, so the officer let him go.' },
      { word: 'Potent', definition: 'Strong and powerful', example: 'The potent medicine eased his pain within minutes.' },
      { word: 'Pragmatic', definition: 'Practical rather than idealistic', example: 'She took a pragmatic approach and fixed what she could afford.' },
      { word: 'Precise', definition: 'Exact and accurate', example: 'The recipe calls for precise measurements of flour and water.' },
      { word: 'Provoke', definition: 'To stir up anger or action', example: 'Don\'t provoke the dog by pulling on its tail.' },
      { word: 'Punctual', definition: 'Arriving or acting exactly on time', example: 'Be punctual, because the bus leaves at exactly seven.' },
      { word: 'Pursue', definition: 'To chase or work toward', example: 'She plans to pursue a career in military medicine.' },
      { word: 'Quell', definition: 'To put down or silence', example: 'Extra officers were sent to quell the riot downtown.' },
      { word: 'Quench', definition: 'To satisfy thirst or put out', example: 'A cold drink of water will quench your thirst quickly.' },
      { word: 'Rash', definition: 'Acting without thinking first', example: 'His rash decision to quit left him without a paycheck.' },
      { word: 'Rebuke', definition: 'To scold sharply', example: 'The sergeant rebuked the recruits for leaving their bunks messy.' },
      { word: 'Redundant', definition: 'Unnecessarily repeated or no longer needed', example: 'Cut the redundant sentences that repeat the same point.' },
      { word: 'Reluctant', definition: 'Unwilling or hesitant', example: 'He was reluctant to lend his new truck to anyone.' },
      { word: 'Robust', definition: 'Strong and healthy', example: 'Regular exercise kept the old farmer robust into his eighties.' },
      { word: 'Rupture', definition: 'To break or burst apart', example: 'Extreme pressure caused the old pipe to rupture overnight.' },
      { word: 'Scrutinize', definition: 'To examine very closely', example: 'Inspectors scrutinize every weld before the bridge opens.' },
      { word: 'Serene', definition: 'Calm and untroubled', example: 'She stayed serene even while everyone else panicked.' },
      { word: 'Shrewd', definition: 'Sharp in practical judgment', example: 'A shrewd trader, he sold just before prices fell.' },
      { word: 'Somber', definition: 'Dark, gloomy, or serious', example: 'A somber mood filled the room after the announcement.' },
      { word: 'Stagnant', definition: 'Not moving or growing', example: 'Mosquitoes bred in the stagnant water near the barn.' },
      { word: 'Stern', definition: 'Strict and serious', example: 'The stern instructor allowed no talking during the drill.' },
      { word: 'Subside', definition: 'To sink down or grow quieter', example: 'The flood waters finally began to subside after three days.' },
      { word: 'Subtle', definition: 'Slight and not obvious', example: 'There is a subtle difference between the two paint colors.' },
      { word: 'Succinct', definition: 'Brief and clearly stated', example: 'Keep your report succinct so the commander can read it fast.' },
      { word: 'Superficial', definition: 'On the surface only, shallow', example: 'The crash left only superficial scratches on the car door.' },
      { word: 'Tangible', definition: 'Real and able to be touched', example: 'The deed gave her tangible proof of owning the land.' },
      { word: 'Tedious', definition: 'Boring, slow, and repetitive', example: 'Sorting thousands of files by hand was tedious work.' },
      { word: 'Tentative', definition: 'Uncertain and not final', example: 'We set a tentative date that could still change.' },
      { word: 'Terse', definition: 'Brief to the point of bluntness', example: 'She gave a terse answer and hung up the phone.' },
      { word: 'Thrive', definition: 'To grow strong and succeed', example: 'Tomato plants thrive in warm sun and rich soil.' },
      { word: 'Thwart', definition: 'To block or prevent', example: 'Guards thwarted the prisoners\' plan to escape through the tunnel.' },
      { word: 'Tranquil', definition: 'Calm and quiet', example: 'The campsite was tranquil once the generators shut off.' },
      { word: 'Trivial', definition: 'Of little importance', example: 'They argued for an hour over a trivial spelling mistake.' },
      { word: 'Unanimous', definition: 'Agreed on by everyone', example: 'The jury reached a unanimous verdict in two hours.' },
      { word: 'Uniform', definition: 'The same throughout', example: 'Cut the boards to a uniform length of six feet.' },
      { word: 'Urgent', definition: 'Needing immediate attention', example: 'The hospital received an urgent call for more blood donors.' },
      { word: 'Vacant', definition: 'Empty or unoccupied', example: 'The old house stood vacant for nearly ten years.' },
      { word: 'Verify', definition: 'To confirm as true', example: 'Please verify your address before we ship the package.' },
      { word: 'Versatile', definition: 'Useful in many different ways', example: 'This versatile jacket works in rain, wind, or snow.' },
      { word: 'Vigilant', definition: 'Watchful and alert for danger', example: 'The sentry stayed vigilant throughout the long night watch.' },
      { word: 'Vital', definition: 'Absolutely necessary for life or success', example: 'Clean water is vital to every soldier in the field.' },
      { word: 'Wither', definition: 'To dry up and shrivel', example: 'Without rain, the crops began to wither in the fields.' },
      { word: 'Yield', definition: 'To give way or produce', example: 'Drivers must yield to trucks entering the narrow bridge.' }
    ];

    // Formula data for cheat sheet and flashcards - ASVAB essentials only
    const formulaData = {
      'Percentages': [
        { name: 'Find the Part', formula: 'Part = Whole × Percent', description: 'Convert percent to decimal first (20% = 0.20)', example: '20% of 150 = 150 × 0.20 = 30' },
        { name: 'Find the Percent', formula: 'Percent = Part ÷ Whole', description: 'Divide then multiply by 100', example: '30 out of 150 = 30÷150 = 0.20 = 20%' }
      ],
      'Proportions': [
        { name: 'Cross Multiply', formula: 'a/b = c/d → a×d = b×c', description: 'The #1 most useful trick on the ASVAB', example: '3/4 = x/20 → 3×20 = 4×x → x = 15' },
        { name: 'Unit Rate', formula: 'Rate = Total ÷ Units', description: 'Find the cost or value per one item', example: '$45 for 5 items = $9 each' }
      ],
      'Distance, Rate, Time': [
        { name: 'Distance', formula: 'Distance = Rate × Time', description: 'How far you travel', example: '60 mph × 2 hours = 120 miles' },
        { name: 'Rate', formula: 'Rate = Distance ÷ Time', description: 'How fast you go', example: '120 miles ÷ 2 hours = 60 mph' },
        { name: 'Time', formula: 'Time = Distance ÷ Rate', description: 'How long it takes', example: '120 miles ÷ 60 mph = 2 hours' }
      ],
      'Area': [
        { name: 'Rectangle Area', formula: 'A = length × width', description: 'Multiply the two sides', example: '8 × 5 = 40 square feet' },
        { name: 'Triangle', formula: 'A = ½ × base × height', description: 'Half of base times height', example: '½ × 10 × 6 = 30' },
        { name: 'Circle', formula: 'A = π × r²', description: 'Pi (3.14) times radius squared', example: '3.14 × 5² = 78.5' }
      ],
      'Perimeter': [
        { name: 'Rectangle Perimeter', formula: 'P = 2l + 2w', description: 'Add all four sides', example: '2(8) + 2(5) = 26 feet' },
        { name: 'Circle (Circumference)', formula: 'C = π × diameter', description: 'Pi times the diameter across', example: '3.14 × 10 = 31.4' }
      ],
      'Right Triangles': [
        { name: 'Pythagorean Theorem', formula: 'a² + b² = c²', description: 'Two short sides squared = long side squared', example: '3² + 4² = 5² → 9 + 16 = 25 ✓' }
      ],
      'Averages': [
        { name: 'Mean (Average)', formula: 'Average = Sum ÷ Count', description: 'Add all numbers, divide by how many', example: '(80 + 90 + 100) ÷ 3 = 90' }
      ]
    };

    // Video resources by section
    const videoResources = {
      AR: [
        { id: 'O0brxMViHuk', title: 'ASVAB Study Guide - Arithmetic Reasoning Review', channel: 'Mometrix Test Preparation' },
        { id: 'JsNDcbUPKEI', title: 'How to Solve ASVAB Arithmetic Reasoning Word Problems', channel: 'ASVAB Boot Camp' },
        { id: 'BHc3Bjb3BIc', title: 'Arithmetic Reasoning Practice Test (115 Questions)', channel: 'Grammar Hero' }
      ],
      MK: [
        { id: 'LJ14urgyIGA', title: 'ASVAB Mathematics Knowledge 2023', channel: 'The Organic Chemistry Tutor' },
        { id: 'e5fpdRtRMMk', title: 'ASVAB 2025 Mathematical Knowledge Practice Test', channel: 'ASVAB Coach' },
        { id: 'HUsYt61FkxI', title: 'Math Knowledge: Algebra & Word Problem Practice', channel: 'ASVAB Boot Camp' }
      ],
      WK: [
        { id: 'jcnZpzGr8s4', title: 'ASVAB Word Knowledge Study Guide', channel: 'Mometrix Test Preparation' },
        { id: 'opftbWXzDFY', title: 'How to Raise Your Word Knowledge Score', channel: 'ASVAB Boot Camp' },
        { id: 'G_4wCzm1JYU', title: 'Word Knowledge Practice Test (40 Questions)', channel: 'ASVAB Coach' }
      ],
      PC: [
        { id: 'LrTL3sl1F9k', title: 'ASVAB Paragraph Comprehension Study Guide', channel: 'Mometrix Test Preparation' },
        { id: 'FAT3Zlut11Y', title: 'How to Raise Your PC Score', channel: 'ASVAB Boot Camp' },
        { id: 'd4MRxAPoW28', title: 'How to PASS Paragraph Comprehension (2 Hour Class)', channel: 'ASVAB Coach' }
      ]
    };

    // Section Practice state
    let sectionPractice = {
      code: null,
      questions: [],
      answers: {},
      currentIndex: 0,
      timeLimit: 0,
      timeRemaining: 0,
      timerInterval: null
    };

    function showView(name) {
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      document.getElementById(name + '-view').classList.add('active');
      window.scrollTo(0, 0);
    }

    function shuffleArray(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    // Lazy-load the large course data bundles on demand instead of as
    // render-blocking <script>s in the initial page load. courses.js declares
    // a top-level `const courses` shared across classic scripts; once it
    // executes the bare `courses` identifier is available here.
    // courses-tech.js (GS/AS/MC/EI) declares `coursesTech`, merged into
    // `courses` after both load. A courses-tech.js load failure is tolerated:
    // the base AR/MK/WK/PC courses must keep working without it.
    // The promise is cached so each script is only ever injected once.
    function injectScript(src) {
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(s);
      });
    }
    let _coursesPromise = null;
    function loadCourses() {
      if (_coursesPromise) return _coursesPromise;
      const base = (typeof courses !== 'undefined')
        ? Promise.resolve()
        : injectScript('js/courses.js').then(() => {
            if (typeof courses === 'undefined') {
              throw new Error('courses.js loaded but `courses` is undefined');
            }
          });
      _coursesPromise = base
        .then(() => injectScript('js/courses-tech.js').catch((e) => console.warn(e)))
        .then(() => {
          if (typeof coursesTech !== 'undefined') Object.assign(courses, coursesTech);
        });
      return _coursesPromise;
    }

    async function initHome() {
      try {
        await loadCourses();
      } catch (e) {
        console.error(e);
      }
      // The HTML ships same-size placeholder cards (no layout shift while the
      // course bundles load); swap them for the live, clickable cards.
      const grid = document.getElementById('course-grid');
      grid.innerHTML = '';
      grid.removeAttribute('aria-busy');

      const allCourses = ['AR', 'MK', 'WK', 'PC', 'GS', 'AS', 'MC', 'EI'].map((code) => ({
        code,
        available: typeof courses !== 'undefined' && !!courses[code]
      }));

      allCourses.forEach(({code, available}) => {
        const course = (typeof courses !== 'undefined') ? courses[code] : null;
        const card = document.createElement('div');

        if (course && available) {
          const done = course.chapters.filter(ch => completedChapters[ch.id]).length;
          card.className = 'course-card';
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');
          card.onclick = () => showCourse(code);
          card.innerHTML = `
            <div class="icon icon-code" aria-hidden="true">${code}</div>
            <h3>${course.name}</h3>
            <p>${course.description}</p>
            <div class="meta">${course.chapters.length} chapters • ${done}/${course.chapters.length} completed</div>
          `;
        } else {
          const names = {
            AR: 'Arithmetic Reasoning', MK: 'Mathematics Knowledge', WK: 'Word Knowledge',
            PC: 'Paragraph Comprehension', GS: 'General Science', AS: 'Auto & Shop Information',
            MC: 'Mechanical Comprehension', EI: 'Electronics Information'
          };
          // "Unavailable" here almost always means the course bundle failed to
          // load (offline/blocked), not that the content doesn't exist — say so.
          card.className = 'course-card coming-soon';
          card.innerHTML = `
            <div class="icon icon-code" aria-hidden="true">${code}</div>
            <h3>${names[code] || code}</h3>
            <p>Couldn't load this course</p>
            <div class="meta">Check your connection and refresh</div>
          `;
        }
        grid.appendChild(card);
      });
    }

    // Each course also has a one-page, indexable section guide
    // (generated by scripts/build-section-guides.js). Link the two so they
    // read as one study area, not two competing ones.
    const GUIDE_PAGES = {
      AR: 'asvab-arithmetic-reasoning.html', WK: 'asvab-word-knowledge.html',
      PC: 'asvab-paragraph-comprehension.html', MK: 'asvab-mathematics-knowledge.html',
      GS: 'asvab-general-science.html', EI: 'asvab-electronics-information.html',
      AS: 'asvab-auto-and-shop.html', MC: 'asvab-mechanical-comprehension.html',
    };

    function showCourse(code) {
      currentCourse = courses[code];
      currentCourse.code = code;
      showView('course');
      document.getElementById('course-header').innerHTML = `
        <div class="icon icon-code" aria-hidden="true">${currentCourse.code}</div>
        <h1>${currentCourse.name}</h1>
        <p>${currentCourse.description}</p>
        ${GUIDE_PAGES[code] ? `<p class="guide-link">Prefer one page? <a href="${GUIDE_PAGES[code]}">Read all ${currentCourse.name} lessons plus 10 sample questions</a></p>` : ''}
      `;
      const list = document.getElementById('chapter-list');
      list.innerHTML = '';
      currentCourse.chapters.forEach((ch, i) => {
        const done = completedChapters[ch.id];
        const card = document.createElement('div');
        card.className = 'chapter-card' + (done ? ' completed' : '');
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.onclick = () => showLesson(ch);
        card.innerHTML = `
          <div class="chapter-num">${done ? '✓' : i + 1}</div>
          <div class="chapter-info"><h3>${ch.title}</h3><p>${ch.description}</p></div>
          <div class="chapter-arrow">→</div>
        `;
        list.appendChild(card);
      });

      // Add Video Resources section
      const videos = videoResources[code];
      if (videos && videos.length > 0) {
        const videoSection = document.createElement('div');
        videoSection.className = 'video-resources video-links';
        videoSection.innerHTML = `
          <div class="video-resources-header">
            <div class="yt-icon"></div>
            <h3>Video Resources</h3>
          </div>
          <div class="video-grid">
            ${videos.map(v => `
              <a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener" class="video-card">
                <div class="video-thumbnail">
                  <img src="https://img.youtube.com/vi/${v.id}/mqdefault.jpg" alt="${v.title}" loading="lazy">
                  <div class="video-play-btn"></div>
                </div>
                <div class="video-info">
                  <h4>${v.title}</h4>
                  <span class="channel">${v.channel}</span>
                </div>
              </a>
            `).join('')}
          </div>
        `;
        list.appendChild(videoSection);
      }

      // Add Study Tools section (contextual to course)
      const toolsSection = document.createElement('div');
      toolsSection.className = 'video-resources'; // reuse styling

      if (code === 'AR' || code === 'MK') {
        toolsSection.innerHTML = `
          <div class="video-resources-header">
            <h3>Study Tools</h3>
          </div>
          <div class="tools-grid">
            <div class="tool-card" role="button" tabindex="0" data-action="show-flashcards" data-type="formulas">
              <div class="icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg></div>
              <h3>Formula Flashcards</h3>
              <p>Drill the essential math formulas</p>
            </div>
            <div class="tool-card" role="button" tabindex="0" data-action="show-formulas">
              <div class="icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg></div>
              <h3>Formula Cheat Sheet</h3>
              <p>Quick reference for all formulas</p>
            </div>
          </div>
        `;
        list.appendChild(toolsSection);
      } else if (code === 'WK') {
        toolsSection.innerHTML = `
          <div class="video-resources-header">
            <h3>Study Tools</h3>
          </div>
          <div class="tools-grid">
            <div class="tool-card" role="button" tabindex="0" data-action="show-flashcards" data-type="vocab">
              <div class="icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg></div>
              <h3>Vocabulary Flashcards</h3>
              <p>Learn ${vocabFlashcards.length} common ASVAB words</p>
            </div>
          </div>
        `;
        list.appendChild(toolsSection);
      }

      // Add Section Practice card
      const completedCount = currentCourse.chapters.filter(ch => completedChapters[ch.id]).length;
      const allCompleted = completedCount === currentCourse.chapters.length;
      const sectionConfig = asvabData.sections[code];
      const timeMinutes = sectionConfig ? Math.floor(sectionConfig.timeLimit / 60) : 15;
      const questionCount = sectionConfig ? sectionConfig.questionsPerTest : 15;

      const practiceCard = document.createElement('div');
      practiceCard.className = 'section-practice-card' + (allCompleted ? '' : ' locked');
      practiceCard.innerHTML = allCompleted ? `
        <span class="badge">Ready to Practice</span>
        <h3>Section Practice Test</h3>
        <p>Test your knowledge with a timed practice quiz using real ASVAB-style questions.</p>
        <div class="meta">${questionCount} questions • ${timeMinutes} minutes • Timed</div>
        <button class="section-practice-btn" data-action="start-section-practice" data-code="${code}">Start Practice Test →</button>
      ` : `
        <span class="badge">Locked</span>
        <h3>Section Practice Test</h3>
        <p>Complete all ${currentCourse.chapters.length} chapters to unlock the timed practice test.</p>
        <div class="meta">${completedCount}/${currentCourse.chapters.length} chapters completed</div>
      `;
      list.appendChild(practiceCard);
      // External videos go after the site's own tools and practice test.
      const videoLinks = list.querySelector('.video-links');
      if (videoLinks) list.appendChild(videoLinks);
    }

    function showLesson(chapter) {
      currentChapter = chapter;
      showView('lesson');
      document.getElementById('lesson-back-btn').onclick = () => showCourse(Object.keys(courses).find(k => courses[k] === currentCourse));

      let html = `
        <div class="lesson-header">
          <p class="chapter-label">Chapter ${currentCourse.chapters.indexOf(chapter) + 1}</p>
          <h2>${chapter.title}</h2>
        </div>
        <div class="lesson-intro">${chapter.lesson.intro}</div>
      `;

      chapter.lesson.concepts.forEach(c => {
        const visual = c.svg ? `<div class="diagram-svg">${c.svg}</div>` : (c.diagram ? `<pre class="diagram">${c.diagram}</pre>` : '');
        html += `<div class="concept-section"><h3>${c.title}</h3><p>${c.content}</p>${visual}</div>`;
      });

      chapter.lesson.examples.forEach(ex => {
        const visual = ex.svg ? `<div class="diagram-svg">${ex.svg}</div>` : (ex.diagram ? `<pre class="diagram">${ex.diagram}</pre>` : '');
        html += `
          <div class="example-box">
            <h4>Worked Example</h4>
            <p class="problem">${ex.problem}</p>
            ${visual}
            ${ex.steps.map((s, i) => `<div class="step"><span class="step-num">${i + 1}</span><span class="step-text">${s}</span></div>`).join('')}
            ${ex.tip ? `<div class="tip-box"><strong><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10c.7.6 1 1.4 1 2h6c0-.6.3-1.4 1-2a6 6 0 0 0-4-10z"/></svg> Tip:</strong> ${ex.tip}</div>` : ''}
          </div>
        `;
      });

      html += `
        <div class="summary-box"><h4>Key Takeaway</h4><p>${chapter.lesson.summary}</p></div>
        <button class="start-quiz-btn" data-action="start-quiz">Start Chapter Quiz →</button>
      `;
      document.getElementById('lesson-container').innerHTML = html;
    }

    function startQuiz() {
      document.getElementById('quiz-back-btn').onclick = () => showLesson(currentChapter);
      const qs = shuffleArray(currentChapter.questions).slice(0, currentChapter.quizConfig.questionsPerQuiz);
      currentQuiz = qs.map(q => ({ ...q, options: shuffleArray([...q.options]) }));
      currentQuestionIndex = 0;
      score = 0;
      showView('quiz');
      showQuestion();
    }

    function showQuestion() {
      const q = currentQuiz[currentQuestionIndex];
      selectedOption = null;
      answered = false;
      document.getElementById('quiz-progress-fill').style.width = (currentQuestionIndex / currentQuiz.length * 100) + '%';
      document.getElementById('quiz-progress-text').textContent = `${currentQuestionIndex + 1} of ${currentQuiz.length}`;
      document.getElementById('quiz-title').textContent = currentChapter.title + ' Quiz';

      const letters = ['A', 'B', 'C', 'D'];
      document.getElementById('question-card').innerHTML = `
        <p class="question-text">${q.text}</p>
        <ul class="options-list">
          ${q.options.map((o, i) => `
            <button class="option-btn" data-index="${i}" data-action="select-option">
              <span class="option-letter">${letters[i]}</span><span>${o.text}</span>
            </button>
          `).join('')}
        </ul>
        <button class="submit-btn" data-action="submit-answer" disabled>Check Answer</button>
        <div class="feedback-box" id="feedback-box">
          <h4 id="feedback-title"></h4>
          <p id="feedback-text"></p>
          <button class="next-btn" data-action="next-question">Continue</button>
        </div>
      `;
    }

    function selectOption(i) {
      if (answered) return;
      selectedOption = i;
      document.querySelectorAll('.option-btn').forEach((b, j) => b.classList.toggle('selected', j === i));
      document.querySelector('.submit-btn').disabled = false;
    }

    function submitAnswer() {
      if (selectedOption === null || answered) return;
      answered = true;
      const q = currentQuiz[currentQuestionIndex];
      const correctIdx = q.options.findIndex(o => o.correct);
      const isCorrect = selectedOption === correctIdx;
      if (isCorrect) score++;

      document.querySelectorAll('.option-btn').forEach((b, i) => {
        b.disabled = true;
        b.classList.remove('selected');
        if (i === correctIdx) b.classList.add('correct');
        else if (i === selectedOption && !isCorrect) b.classList.add('incorrect');
      });

      const fb = document.getElementById('feedback-box');
      fb.className = 'feedback-box show ' + (isCorrect ? 'correct' : 'incorrect');
      document.getElementById('feedback-title').textContent = isCorrect ? '✓ Correct!' : '✗ Incorrect';
      document.getElementById('feedback-text').textContent = q.options[selectedOption].explanation;
      document.querySelector('.submit-btn').style.display = 'none';
    }

    function nextQuestion() {
      currentQuestionIndex++;
      if (currentQuestionIndex >= currentQuiz.length) showResults();
      else showQuestion();
    }

    function showResults() {
      showView('results');
      const pct = score / currentQuiz.length;
      const passed = pct >= currentChapter.quizConfig.passingScore;
      if (passed) {
        if (!completedChapters[currentChapter.id]) window.trackPractice?.('lesson_complete');
        completedChapters[currentChapter.id] = true;
        localStorage.setItem('completedChapters', JSON.stringify(completedChapters));
        if (activeMissionId && typeof MissionASVABMissionProgress !== 'undefined') {
          MissionASVABMissionProgress.setMissionStatus(activeMissionId, 'completed');
        }
      }
      const need = Math.ceil(currentChapter.quizConfig.passingScore * currentQuiz.length);
      document.getElementById('results-card').innerHTML = `
        <h2>${passed ? 'Chapter Complete!' : 'Keep Practicing'}</h2>
        <div class="results-score">${score}<span>/${currentQuiz.length}</span></div>
        <p class="results-message">${passed ? "Great job! You've mastered this chapter." : `You need ${need} correct to pass. Review the lesson and try again!`}</p>
        <div class="results-buttons">
          ${passed ? `<button class="result-btn primary" data-action="show-course" data-code="${Object.keys(courses).find(k => courses[k] === currentCourse)}">Continue Learning</button>` :
            `<button class="result-btn primary" data-action="show-lesson-current">Review Lesson</button>
             <button class="result-btn secondary" data-action="start-quiz">Try Quiz Again</button>
             <button class="result-btn secondary" data-action="show-course" data-code="${Object.keys(courses).find(k => courses[k] === currentCourse)}">Back to Chapters</button>`}
        </div>
      `;
    }

    // ============================================
    // SECTION PRACTICE FUNCTIONS
    // ============================================

    function startSectionPractice(code) {
      const config = asvabData.sections[code];
      const questions = asvabData.questions[code];

      if (!config || !questions || questions.length === 0) {
        alert('Questions not available for this section yet.');
        return;
      }

      // Shuffle and select questions
      const shuffled = shuffleArray([...questions]);
      const selected = shuffled.slice(0, config.questionsPerTest);

      sectionPractice = {
        code: code,
        questions: selected,
        answers: {},
        currentIndex: 0,
        timeLimit: config.timeLimit,
        timeRemaining: config.timeLimit,
        timerInterval: null
      };

      showView('section-practice');
      document.getElementById('section-practice-title').textContent = config.name + ' Practice';
      document.getElementById('section-practice-back-btn').onclick = () => {
        if (confirm('Are you sure you want to exit? Your progress will be lost.')) {
          clearInterval(sectionPractice.timerInterval);
          showCourse(code);
        }
      };

      startSectionTimer();
      showSectionQuestion();
    }

    function startSectionTimer() {
      updateTimerDisplay();
      sectionPractice.timerInterval = setInterval(() => {
        sectionPractice.timeRemaining--;
        updateTimerDisplay();
        if (sectionPractice.timeRemaining <= 0) {
          clearInterval(sectionPractice.timerInterval);
          submitSectionPractice(true);
        }
      }, 1000);
    }

    function updateTimerDisplay() {
      const mins = Math.floor(sectionPractice.timeRemaining / 60);
      const secs = sectionPractice.timeRemaining % 60;
      const timer = document.getElementById('section-practice-timer');
      timer.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;

      timer.classList.remove('warning', 'danger');
      if (sectionPractice.timeRemaining <= 60) {
        timer.classList.add('danger');
      } else if (sectionPractice.timeRemaining <= 300) {
        timer.classList.add('warning');
      }
    }

    function showSectionQuestion() {
      const q = sectionPractice.questions[sectionPractice.currentIndex];
      const total = sectionPractice.questions.length;
      const current = sectionPractice.currentIndex + 1;

      document.getElementById('section-practice-progress').textContent = `Question ${current} of ${total}`;

      const letters = ['A', 'B', 'C', 'D'];
      const savedAnswer = sectionPractice.answers[sectionPractice.currentIndex];

      document.getElementById('section-question-card').innerHTML = `
        <div class="section-question-num">Question ${current}</div>
        <div class="section-question-text">${q.text}</div>
        <div class="section-options">
          ${q.options.map((opt, i) => `
            <button class="section-option-btn ${savedAnswer === i ? 'selected' : ''}" data-action="select-section-answer" data-index="${i}">
              <span class="letter">${letters[i]}</span>
              <span>${opt}</span>
            </button>
          `).join('')}
        </div>
        <div class="section-quiz-nav">
          <button class="section-nav-btn secondary" data-action="prev-section-question" ${current === 1 ? 'disabled' : ''}>← Previous</button>
          ${current === total ?
            `<button class="section-nav-btn primary" data-action="submit-section-practice">Submit Test</button>` :
            `<button class="section-nav-btn primary" data-action="next-section-question">Next →</button>`
          }
        </div>
      `;
    }

    function selectSectionAnswer(index) {
      sectionPractice.answers[sectionPractice.currentIndex] = index;
      document.querySelectorAll('.section-option-btn').forEach((btn, i) => {
        btn.classList.toggle('selected', i === index);
      });
    }

    function prevSectionQuestion() {
      if (sectionPractice.currentIndex > 0) {
        sectionPractice.currentIndex--;
        showSectionQuestion();
      }
    }

    function nextSectionQuestion() {
      if (sectionPractice.currentIndex < sectionPractice.questions.length - 1) {
        sectionPractice.currentIndex++;
        showSectionQuestion();
      }
    }

    function submitSectionPractice(timeUp) {
      const unanswered = sectionPractice.questions.length - Object.keys(sectionPractice.answers).length;
      // Ask only on a manual submit; the timer keeps running if they cancel.
      if (!timeUp && unanswered > 0) {
        if (!confirm(`You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. Submit anyway?`)) {
          return;
        }
      }
      clearInterval(sectionPractice.timerInterval);

      let correct = 0;
      sectionPractice.questions.forEach((q, i) => {
        if (sectionPractice.answers[i] === q.correct) correct++;
      });

      const total = sectionPractice.questions.length;
      const pct = Math.round((correct / total) * 100);
      const timeUsed = sectionPractice.timeLimit - sectionPractice.timeRemaining;
      const mins = Math.floor(timeUsed / 60);
      const secs = timeUsed % 60;

      let message;
      if (pct >= 80) {
        message = "Excellent! You're well-prepared for this section of the ASVAB.";
      } else if (pct >= 60) {
        message = "Good progress! Review the chapters for topics you missed.";
      } else {
        message = "Keep studying! Go back through the chapters and try again.";
      }

      showView('section-results');
      document.getElementById('section-results-card').innerHTML = `
        <h2>${asvabData.sections[sectionPractice.code].name} Complete</h2>
        <div class="score">${pct}<span>%</span></div>
        <div class="stats">
          <div class="stat">
            <div class="stat-value correct">${correct}</div>
            <div class="stat-label">Correct</div>
          </div>
          <div class="stat">
            <div class="stat-value incorrect">${total - correct - unanswered}</div>
            <div class="stat-label">Incorrect</div>
          </div>
          ${unanswered > 0 ? `<div class="stat">
            <div class="stat-value">${unanswered}</div>
            <div class="stat-label">Skipped</div>
          </div>` : ''}
          <div class="stat">
            <div class="stat-value">${mins}:${secs.toString().padStart(2, '0')}</div>
            <div class="stat-label">Time Used</div>
          </div>
        </div>
        <p class="message">${message}</p>
        <div class="section-results-btns">
          <button class="section-nav-btn primary" data-action="start-section-practice" data-code="${sectionPractice.code}">Try Again</button>
          <button class="section-nav-btn secondary" data-action="show-course" data-code="${sectionPractice.code}">Back to Course</button>
        </div>
      `;
    }

    // ============================================
    // FORMULA CHEAT SHEET FUNCTIONS
    // ============================================

    let currentFormulaCategory = 'All';

    function showFormulas() {
      showView('formulas');

      // Set back button to return to current course
      const backBtn = document.getElementById('formulas-back-btn');
      if (currentCourse && currentCourse.code) {
        backBtn.onclick = () => showCourse(currentCourse.code);
      } else {
        backBtn.onclick = () => showView('home');
      }

      renderFormulaTabs();
      renderFormulas('All');
    }

    function renderFormulaTabs() {
      const tabs = document.getElementById('formula-tabs');
      const categories = ['All', ...Object.keys(formulaData)];
      tabs.innerHTML = categories.map(cat => `
        <button class="formula-tab ${cat === currentFormulaCategory ? 'active' : ''}" data-action="render-formulas" data-category="${cat}">${cat}</button>
      `).join('');
    }

    function renderFormulas(category) {
      currentFormulaCategory = category;
      renderFormulaTabs();

      const grid = document.getElementById('formula-grid');
      let formulas = [];

      if (category === 'All') {
        Object.entries(formulaData).forEach(([cat, items]) => {
          items.forEach(f => formulas.push({ ...f, category: cat }));
        });
      } else {
        formulas = formulaData[category].map(f => ({ ...f, category }));
      }

      grid.innerHTML = formulas.map(f => `
        <div class="formula-card">
          <h4>${f.name}</h4>
          <div class="formula">${f.formula}</div>
          <div class="description">${f.description}</div>
          <div class="example"><strong>Example:</strong> ${f.example}</div>
        </div>
      `).join('');
    }

    // ============================================
    // FLASHCARD FUNCTIONS
    // ============================================

    let flashcardState = {
      cards: [],
      allCards: [],
      currentIndex: 0,
      flipped: false,
      known: [],
      studying: [],
      srMode: false
    };

    // Local calendar day for spaced-repetition scheduling.
    function srToday() {
      try { return new Date().toLocaleDateString('en-CA'); } catch (e) { return '1970-01-01'; }
    }
    function srStoreFor(type) {
      if (typeof MissionASVABSR === 'undefined') return null;
      return new MissionASVABSR.SRStore(type);
    }

    function buildFlashcards(type) {
      const cards = [];
      if (type === 'vocab') {
        vocabFlashcards.forEach(v => {
          cards.push({ id: 'vocab:' + v.word, category: 'Vocabulary', question: v.word, answer: v.definition, explanation: v.example });
        });
      } else {
        Object.entries(formulaData).forEach(([category, formulas]) => {
          formulas.forEach(f => {
            cards.push({ id: 'formulas:' + f.name, category, question: f.name, answer: f.formula, explanation: f.description + '. Example: ' + f.example });
          });
        });
      }
      return cards;
    }

    function showFlashcards(type, opts) {
      opts = opts || {};
      flashcardState.type = type;
      flashcardState.srMode = !!opts.sr;
      flashcardState.allCards = buildFlashcards(type);

      let cards = flashcardState.allCards;
      if (flashcardState.srMode) {
        const store = srStoreFor(type);
        const states = store ? store.load() : {};
        const today = srToday();
        cards = cards.filter(c => MissionASVABSR.isDue(states[c.id], today));
      }
      flashcardState.cards = shuffleArray(cards.slice());
      flashcardState.currentIndex = 0;
      flashcardState.flipped = false;
      flashcardState.known = [];
      flashcardState.studying = [];

      showView('flashcards');

      const header = document.querySelector('#flashcards-view .flashcard-header h1');
      header.textContent = type === 'vocab' ? 'Vocabulary Flashcards' : 'Formula Flashcards';

      const backBtn = document.getElementById('flashcards-back-btn');
      if (currentCourse && currentCourse.code) {
        backBtn.onclick = () => showCourse(currentCourse.code);
      } else {
        backBtn.onclick = () => showView('home');
      }

      updateFlashcardModeUI();

      if (flashcardState.srMode && flashcardState.cards.length === 0) {
        showFlashcardsComplete('All caught up! No cards are due for review right now.');
        return;
      }
      renderFlashcard();
    }

    // Toggle which action buttons + badge show based on SR vs classic mode.
    function updateFlashcardModeUI() {
      const classic = document.getElementById('flashcardActions');
      const sr = document.getElementById('flashcardSrActions');
      const nav = document.querySelector('#flashcards-view .flashcard-nav');
      const srBtn = document.getElementById('srReviewBtn');
      const badge = document.getElementById('srDueBadge');
      if (classic) classic.hidden = flashcardState.srMode;
      if (sr) sr.hidden = !flashcardState.srMode;
      if (nav) nav.style.display = flashcardState.srMode ? 'none' : '';
      if (srBtn) {
        srBtn.classList.toggle('active', flashcardState.srMode);
        srBtn.textContent = flashcardState.srMode ? 'Exit smart review' : 'Review due cards';
      }
      const hint = document.getElementById('srHint');
      if (hint) hint.hidden = !flashcardState.srMode;
      setSrGradeEnabled(flashcardState.flipped);

      // Due-count badge reflects the whole deck, not just this session.
      if (badge) {
        const store = srStoreFor(flashcardState.type);
        if (store && flashcardState.allCards.length) {
          const states = store.load();
          const today = srToday();
          const map = {};
          flashcardState.allCards.forEach(c => { map[c.id] = states[c.id]; });
          const due = MissionASVABSR.dueCount(map, today);
          badge.textContent = due + ' due today';
          badge.hidden = false;
        } else {
          badge.hidden = true;
        }
      }
    }

    function showFlashcardsComplete(message) {
      document.getElementById('flashcard-progress').textContent = '';
      document.getElementById('flashcard-front').innerHTML = `
        <div class="category">Done</div>
        <div class="question">${message}</div>
      `;
      document.getElementById('flashcard-back').innerHTML = '';
      document.getElementById('flashcard').classList.remove('flipped');
    }

    // Grading is only meaningful after the user has seen the answer.
    function setSrGradeEnabled(enabled) {
      document.querySelectorAll('#flashcardSrActions .flashcard-action-btn').forEach((b) => {
        b.disabled = !enabled;
      });
    }

    // Grade the current card in SR mode, persist its schedule, advance the queue.
    function gradeCard(grade) {
      if (!flashcardState.srMode || typeof MissionASVABSR === 'undefined') return;
      if (!flashcardState.flipped) return;
      const card = flashcardState.cards[flashcardState.currentIndex];
      if (!card) return;
      const store = srStoreFor(flashcardState.type);
      if (store) {
        const states = store.load();
        states[card.id] = MissionASVABSR.review(states[card.id] || null, grade, srToday());
        store.save(states);
      }
      if (flashcardState.currentIndex < flashcardState.cards.length - 1) {
        flashcardState.currentIndex++;
        renderFlashcard();
        updateFlashcardModeUI();
      } else {
        updateFlashcardModeUI();
        showFlashcardsComplete('Review complete, nice work. Come back tomorrow for the next batch.');
      }
    }

    function renderFlashcard() {
      const card = flashcardState.cards[flashcardState.currentIndex];
      const total = flashcardState.cards.length;
      const current = flashcardState.currentIndex + 1;
      const isVocab = flashcardState.type === 'vocab';

      document.getElementById('flashcard-progress').textContent = `Card ${current} of ${total}`;

      document.getElementById('flashcard-front').innerHTML = `
        <div class="category">${card.category}</div>
        <div class="question">${card.question}</div>
        <div class="hint">Tap to reveal ${isVocab ? 'definition' : 'formula'}</div>
      `;

      document.getElementById('flashcard-back').innerHTML = `
        <div class="answer">${card.answer}</div>
        <div class="explanation">${isVocab ? '"' + card.explanation + '"' : card.explanation}</div>
      `;

      // Reset flip state
      document.getElementById('flashcard').classList.remove('flipped');
      flashcardState.flipped = false;
      setSrGradeEnabled(false);

      // Update nav buttons
      document.getElementById('prevCardBtn').disabled = flashcardState.currentIndex === 0;
      document.getElementById('nextCardBtn').disabled = flashcardState.currentIndex === total - 1;
    }

    function flipCard() {
      const card = document.getElementById('flashcard');
      card.classList.toggle('flipped');
      flashcardState.flipped = !flashcardState.flipped;
      if (flashcardState.flipped) setSrGradeEnabled(true);
    }

    function prevCard() {
      if (flashcardState.currentIndex > 0) {
        flashcardState.currentIndex--;
        renderFlashcard();
      }
    }

    function nextCard() {
      if (flashcardState.currentIndex < flashcardState.cards.length - 1) {
        flashcardState.currentIndex++;
        renderFlashcard();
      }
    }

    function markCard(status) {
      const cardIndex = flashcardState.currentIndex;

      if (status === 'knew') {
        flashcardState.known.push(cardIndex);
      } else {
        flashcardState.studying.push(cardIndex);
      }

      // Move to next card or show completion
      if (flashcardState.currentIndex < flashcardState.cards.length - 1) {
        flashcardState.currentIndex++;
        renderFlashcard();
      } else {
        // Show completion summary
        const knewCount = flashcardState.known.length;
        const studyCount = flashcardState.studying.length;
        const total = flashcardState.cards.length;

        document.getElementById('flashcard-front').innerHTML = `
          <div class="category">Complete!</div>
          <div class="question">You reviewed all ${total} cards</div>
          <div class="hint">${knewCount} got it • ${studyCount} to study more</div>
        `;
        document.getElementById('flashcard-back').innerHTML = '';
        const progress = document.getElementById('flashcard-progress');
        if (progress) progress.textContent = '';
        document.getElementById('flashcard').classList.remove('flipped');
      }
    }


    // Delegated click handling replaces the former inline on* attributes so the
    // page needs no inline JS (CSP script-src hardening).
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      switch (el.dataset.action) {
        case 'show-home': showView('home'); break;
        case 'flip-card': flipCard(); break;
        case 'prev-card': prevCard(); break;
        case 'next-card': nextCard(); break;
        case 'mark-card': markCard(el.dataset.status); break;
        case 'show-flashcards': showFlashcards(el.dataset.type); break;
        case 'start-sr': showFlashcards(flashcardState.type, { sr: !flashcardState.srMode }); break;
        case 'grade-card': gradeCard(el.dataset.grade); break;
        case 'show-formulas': showFormulas(); break;
        case 'start-section-practice': startSectionPractice(el.dataset.code); break;
        case 'start-quiz': startQuiz(); break;
        case 'select-option': selectOption(Number(el.dataset.index)); break;
        case 'submit-answer': submitAnswer(); break;
        case 'next-question': nextQuestion(); break;
        case 'show-course': showCourse(el.dataset.code); break;
        case 'show-lesson-current': showLesson(currentChapter); break;
        case 'select-section-answer': selectSectionAnswer(Number(el.dataset.index)); break;
        case 'prev-section-question': prevSectionQuestion(); break;
        case 'submit-section-practice': submitSectionPractice(); break;
        case 'next-section-question': nextSectionQuestion(); break;
        case 'render-formulas': renderFormulas(el.dataset.category); break;
      }
    });

    // Keyboard activation for the div/span cards above (role="button"):
    // Enter/Space triggers the same delegated click path, so keyboard and
    // switch-control users can navigate courses, chapters, tools, and back links.
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const el = e.target && e.target.closest && e.target.closest('[role="button"]');
      if (!el || el.tagName === 'BUTTON' || el.tagName === 'A') return;
      e.preventDefault();
      el.click();
    });

    // Deep links can open a section or one allowlisted chapter. The mission id
    // records start/completion locally and, when signed in, in Supabase.
    initHome().then(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const sec = params.get('section');
        const chapterId = params.get('chapter');
        activeMissionId = params.get('mission');
        if (sec && typeof courses !== 'undefined' && courses[sec]) {
          showCourse(sec);
          if (chapterId) {
            const chapter = courses[sec].chapters.find((item) => item.id === chapterId);
            if (chapter) showLesson(chapter);
          }
          if (activeMissionId && typeof MissionASVABMissionProgress !== 'undefined') {
            MissionASVABMissionProgress.setMissionStatus(activeMissionId, 'in_progress');
          }
        }
      } catch (_) { /* no-op: fall back to the home view */ }
    });
})();
