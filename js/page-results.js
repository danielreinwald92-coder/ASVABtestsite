// Page logic for results.html
// Externalized from an inline <script> (CSP script-src hardening).
// Functions stay top-level (not IIFE-wrapped) so unit tests can invoke them
// directly. Inline on* attributes were replaced with addEventListener wiring
// at the end of this file.
// Loaded at end of <body> after js/auth.js, js/test-config.js, js/scoring.js.
// Visiting results.html with nothing to show: hide the score chrome (which
// would otherwise render "Great work" and "--" placeholders) and leave one
// clear message + the "Take Another Test" nav CTA.
function showEmptyResultsState(title, detail) {
  const hide = (el) => { if (el) el.style.display = 'none'; };
  const badge = document.querySelector('.completion-badge');
  if (badge) badge.textContent = 'No Results';
  hide(document.querySelector('.greeting'));
  hide(document.getElementById('userName'));
  hide(document.querySelector('.afqt-section'));
  hide(document.querySelector('.stats-row'));
  const msg = document.getElementById('scoreMessage');
  if (msg) msg.textContent = title;
  const desc = document.getElementById('scoreDescription');
  if (desc) desc.textContent = detail;
}

// IRT v2 — `afqtBand` is a +/-1 SE interval (~68% coverage), not a 95%
// confidence interval, so the copy deliberately says "likely range" and never
// "confidence interval" (per scoring-methodology.md). Falls back to the plain
// percentile line when the band is absent — covers legacy stored results
// (pre-IRT-v2, no `afqtBand` field) and any case where scoring couldn't
// produce a band.
function formatAfqtPercentileLine(afqt, band) {
  const base = `${afqt}${getOrdinalSuffix(afqt)} Percentile`;
  if (!band || typeof band.low !== 'number' || typeof band.high !== 'number') return base;
  return `${base} · likely range ${band.low}-${band.high}`;
}

function loadResults() {
  try {
    const resultsRaw = localStorage.getItem('quizResults');

    if (!resultsRaw) {
      showEmptyResultsState('No results yet', 'Take a practice test to see your score breakdown here.');
      return;
    }

    const results = JSON.parse(resultsRaw);
    const userName = localStorage.getItem('asvabUserName') || 'Test Taker';

    if (!results || typeof results !== 'object') {
      showEmptyResultsState('Invalid results data', 'Please retake the practice test.');
      return;
    }

  document.getElementById('userName').textContent = userName;

  // Test type used when a user reports a question (4.3 — report-a-question).
  reviewTestType = results.testType || null;
  window.trackPractice?.('practice_results_view', results.testType, results.mode);

  // Handle null AFQT (single section tests): show practice score, not a percentile
  const hasAFQT = typeof results.afqt === 'number';
  const isTutor = results.mode === 'tutor';
  const isDiagnostic = results.testType === 'diagnostic';
  const isApt = results.testType === 'apt';
  // Without an AFQT estimate the headline is percent correct. Show it WITH a %
  // sign and say plainly it is not an AFQT: a bare "50" in the AFQT slot reads
  // like a 50th-percentile AFQT.
  const pct = results.score || 0;
  document.getElementById('afqtScore').textContent = hasAFQT ? results.afqt : `${pct}%`;
  const noAfqtLine = 'Answers correct. This is not an AFQT score. Take the AFQT Predictor to estimate your AFQT.';
  // The diagnostic and tutor practice now carry an AFQT estimate whenever all
  // four AFQT sections were taken (Nov 2026); older stored results without
  // one keep the percent-correct headline below.
  if (hasAFQT && isDiagnostic) {
    document.getElementById('afqtLabel').textContent = 'Estimated AFQT (Diagnostic)';
    document.getElementById('afqtPercentile').textContent = `${formatAfqtPercentileLine(results.afqt, results.afqtBand)}. Based on 18 questions, so the range is wide.`;
  } else if (hasAFQT && isTutor) {
    document.getElementById('afqtLabel').textContent = 'Estimated AFQT (Untimed Tutor Practice)';
    document.getElementById('afqtPercentile').textContent = `${formatAfqtPercentileLine(results.afqt, results.afqtBand)}. Untimed with instant feedback, so a timed test is more realistic.`;
  } else if (isDiagnostic) {
    document.getElementById('afqtLabel').textContent = 'Diagnostic: Percent Correct';
    document.getElementById('afqtPercentile').textContent = noAfqtLine;
  } else if (hasAFQT && isApt) {
    document.getElementById('afqtLabel').textContent = 'Predicted AFQT (APT-Style)';
    document.getElementById('afqtPercentile').textContent = formatAfqtPercentileLine(results.afqt, results.afqtBand);
  } else if (hasAFQT) {
    document.getElementById('afqtLabel').textContent = 'Estimated AFQT Score';
    document.getElementById('afqtPercentile').textContent = formatAfqtPercentileLine(results.afqt, results.afqtBand);
  } else if (isTutor) {
    document.getElementById('afqtLabel').textContent = 'Tutor Practice: Percent Correct';
    document.getElementById('afqtPercentile').textContent = noAfqtLine;
  } else {
    document.getElementById('afqtLabel').textContent = 'Section Practice: Percent Correct';
    document.getElementById('afqtPercentile').textContent = noAfqtLine;
  }
  document.getElementById('correctCount').textContent = results.correct || 0;
  document.getElementById('incorrectCount').textContent = results.incorrect || 0;

  const minutes = Math.floor(results.timeUsed / 60);
  const seconds = results.timeUsed % 60;
  const timeUsedEl = document.getElementById('timeUsed');
  timeUsedEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  // Tutor mode is untimed — a "Time Used 0:00" stat is meaningless noise.
  if (isTutor) {
    const timeCard = timeUsedEl.closest && timeUsedEl.closest('.stat-card');
    if (timeCard) timeCard.style.display = 'none';
  }

  // Keep the greeting honest — "Great work," over a below-minimum score reads wrong.
  const greetingEl = document.querySelector('.greeting');
  if (greetingEl && !isTutor) {
    const headline = hasAFQT ? results.afqt : (results.score || 0);
    if (headline < (hasAFQT ? 31 : 50)) greetingEl.textContent = 'Keep going,';
  }

  // AFQT-based messaging only when we have a real AFQT estimate.
  // For single-section practice, use raw % with neutral copy (no eligibility claims).
  const afqt = hasAFQT ? results.afqt : results.score;
  let message, description;

  if (isDiagnostic) {
    message = 'Your Starting Point Is Ready';
    description = 'See which areas to work on below, then start Today’s Mission.';
  } else if (isTutor) {
    message = 'Practice Complete';
    description = hasAFQT
      ? 'Review each question below with its explanation. Weak areas from this session feed your study plan. Take a timed AFQT Practice for the most realistic AFQT estimate.'
      : 'Review each question below with its explanation. Weak areas from this session feed your study plan. Take a timed test when you want an AFQT estimate.';
  } else if (!hasAFQT) {
    if (afqt >= 80) {
      message = "Strong Section Practice";
      description = "Great work on this section. Take a full AFQT practice test to see your estimated enlistment score.";
    } else if (afqt >= 60) {
      message = "Solid Progress";
      description = "Good practice on this section. Review the topics below and try a full AFQT practice test next.";
    } else {
      message = "Keep Practicing";
      description = "Review the study guide for this section, then try again. A full AFQT practice test will give you an estimated enlistment score.";
    }
  } else if (afqt >= 93) {
    message = "Outstanding Performance!";
    description = "Based on this practice estimate, you're in the top tier and would likely qualify for virtually all military occupations. Only the official ASVAB counts, so this is a great time to schedule it.";
  } else if (afqt >= 65) {
    message = "Excellent Work!";
    description = "This practice estimate puts you well above the minimum requirements. A score like this on the official test would open many career fields.";
  } else if (afqt >= 50) {
    message = "Great Job!";
    description = "This practice estimate is above average and above the enlistment minimum. Keep it up. Only the official ASVAB determines eligibility.";
  } else if (afqt >= 31) {
    message = "On Track to Qualify";
    description = "Based on this practice estimate, you'd likely meet the Army's minimum AFQT requirement of 31, but it's close, so keep practicing to build a safety margin. Only the official ASVAB determines eligibility.";
  } else if (afqt >= 21) {
    message = "Almost There";
    description = "You're close to the minimum score of 31. Focus on the sections below and retake the practice test.";
  } else {
    message = "Keep Practicing";
    description = "Review the study guide and focus on the sections marked below. You can improve with dedicated practice.";
  }

  if (isApt && hasAFQT) {
    description += ' This 20-question predictor uses 5 questions per area, so its likely range is wide. Take the full AFQT Practice for a sharper estimate.';
  }

  document.getElementById('scoreMessage').textContent = message;
  document.getElementById('scoreDescription').textContent = description;

  // Render section breakdown
  renderSectionBreakdown(results.sectionResults);

  // Turn this attempt into one stable, resumable next step. Generation is
  // deterministic, then persisted so reopening the page never changes it.
  renderTodaysMission(results);

  // Render line scores for full tests
  if (results.testType === 'full') {
    renderLineScores(results.sectionResults);
  }

  // "See my options": job matches across all five branches (AFQT tests too).
  renderJobOptionsCta(results);

  // Render answer review
  renderAnswerReview(results.sectionResults);

  // Prepare the shareable result card (locally generated; no PII, no upload).
  setupShareResult(results, hasAFQT, isTutor);

  } catch (error) {
    console.error('Error loading results:', error);
    document.getElementById('scoreMessage').textContent = 'Error loading results';
    document.getElementById('scoreDescription').textContent = 'Please try taking the test again. Error: ' + error.message;
  }
}

let currentMission = null;

function readCompletedChapters() {
  try {
    const value = JSON.parse(localStorage.getItem('completedChapters') || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch (_) { return {}; }
}

function renderTodaysMission(results) {
  const panel = document.getElementById('missionPanel');
  const M = (typeof MissionASVABMissions !== 'undefined') ? MissionASVABMissions : null;
  const P = (typeof MissionASVABMissionProgress !== 'undefined') ? MissionASVABMissionProgress : null;
  if (!panel || !M || !P || !M.ENABLED) return;

  const sourceId = M.resultClientId(results);
  currentMission = P.getCurrentLocalMission(sourceId);
  if (!currentMission || currentMission.version !== M.VERSION || !M.validateTarget(currentMission.target)) {
    currentMission = M.buildMission(results, { completedChapters: readCompletedChapters() });
    if (currentMission) P.saveLocalMission(currentMission);
  }
  if (!currentMission) return;

  document.getElementById('missionTitle').textContent = currentMission.title;
  document.getElementById('missionSummary').textContent = currentMission.summary;
  document.getElementById('missionWhy').textContent = currentMission.evidenceNote;

  const meta = document.getElementById('missionMeta');
  meta.innerHTML = '';
  [`About ${currentMission.estimatedMinutes} minutes`, 'Lesson + checkpoint'].forEach((label) => {
    const chip = document.createElement('span');
    chip.className = 'mission-chip';
    chip.textContent = label;
    meta.appendChild(chip);
  });

  const priorities = document.getElementById('missionPriorities');
  priorities.innerHTML = '';
  (currentMission.priorities || []).forEach((priority) => {
    const card = document.createElement('div');
    card.className = 'mission-priority';
    const name = document.createElement('strong');
    name.textContent = priority.name;
    const detail = document.createElement('span');
    detail.textContent = priority.reason;
    card.appendChild(name);
    card.appendChild(detail);
    priorities.appendChild(card);
  });

  const start = document.getElementById('missionStartBtn');
  start.href = M.targetUrl(currentMission.target, currentMission.clientId);
  if (currentMission.status === 'completed') {
    start.textContent = 'Mission Complete: Review Again →';
    start.classList.add('mission-complete');
  } else if (currentMission.status === 'in_progress') {
    start.textContent = 'Resume Today’s Mission →';
  }
  start.addEventListener('click', () => {
    P.setMissionStatus(currentMission.clientId, 'in_progress');
  }, { once: true });
  panel.style.display = 'block';
}

// IRT v2 — section rows get a "Standard score N" suffix only when the section
// was actually scored (details.sections stamped theta/sem/ss onto it in
// submitQuiz). Legacy stored results and diagnostic/tutor sections never have
// `ss`, so this is a no-op fallback to the plain correct/total line for them.
function formatSectionScoreLine(data) {
  const base = `${data.correct} of ${data.total} correct`;
  return (typeof data.ss === 'number') ? `${base} · Standard score ${data.ss}` : base;
}

// Carried-over Task 6 review requirement: the percent-correct bar counts
// never-reached CAT questions as wrong, while the quiz warns unanswered items
// are scored "as if a random guess." Surface that same story here so the two
// don't contradict — only when the section actually has unanswered > 0
// (legacy results never have this key, so this is naturally a no-op for them).
//
// The "random guess" framing is only true for sections the IRT penalty-table
// path actually scored (i.e. `ss` was stamped by submitQuiz) — diagnostic and
// tutor sections never run through getScoreDetails, so their unanswered
// questions really do just get zero credit. Claiming the random-guess
// adjustment for those would be a new, avoidable inaccuracy.
function formatUnansweredNote(data) {
  const n = data.unanswered;
  if (typeof n !== 'number' || n <= 0) return '';
  const guess = n === 1 ? 'a random guess' : 'random guesses';
  return (typeof data.ss === 'number')
    ? `${n} unanswered: scored as ${guess}`
    : `${n} unanswered: no credit given`;
}

function renderSectionBreakdown(sectionResults) {
  if (!sectionResults || Object.keys(sectionResults).length === 0) return;

  const container = document.getElementById('sectionBreakdown');
  const grid = document.getElementById('breakdownGrid');

  container.style.display = 'block';

  const sectionNames = {
    'AR': 'Arithmetic Reasoning',
    'WK': 'Word Knowledge',
    'PC': 'Paragraph Comprehension',
    'MK': 'Mathematics Knowledge',
    'GS': 'General Science',
    'AS': 'Auto & Shop',
    'MC': 'Mechanical Comprehension',
    'EI': 'Electronics Information'
  };

  let html = '';
  for (const [code, data] of Object.entries(sectionResults)) {
    const percent = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
    const needsWork = percent < 70;
    const statusClass = needsWork ? 'needs-work' : 'good';
    const name = sectionNames[code] || data.name || code;
    const scoreLine = formatSectionScoreLine(data);
    const unansweredNote = formatUnansweredNote(data);

    html += `
      <div class="breakdown-item ${statusClass}">
        <span class="breakdown-section-name">${name}</span>
        <div class="breakdown-meta">
          <span class="breakdown-score">${scoreLine}</span>
          ${unansweredNote ? `<span class="breakdown-note">${unansweredNote}</span>` : ''}
        </div>
        <div class="breakdown-bar">
          <div class="breakdown-fill" style="width: ${percent}%"></div>
        </div>
      </div>
    `;
  }

  grid.innerHTML = html;
}

// Teaser card linking to my-options.html. Needs an AFQT estimate, so the
// diagnostic, single-section and tutor results skip it.
function renderJobOptionsCta(results) {
  const card = document.getElementById('jobOptionsCta');
  const V = window.MissionASVABOptionsView;
  if (!card || !V) return;
  let scores = null;
  try { scores = V.scoresFromResults(results); } catch (_) { scores = null; }
  if (!scores) return;
  const c = V.counts(window.MissionASVABJobMatcher.matchAll(window.MissionASVABJobs, scores));
  const jobs = (n) => `${n} job${n === 1 ? '' : 's'}`;
  let title;
  let text;
  if (scores.full) {
    title = c.qualifies ? `You may qualify for ${jobs(c.qualifies)}` : 'See the jobs you are closest to';
    text = `Across all five branches` + (c.close ? `, and you are close on ${jobs(c.close)} more.` : '.') +
      ' See which ones, and what to study to open more.';
  } else {
    title = `You meet the minimum AFQT for ${c.branchesMet} of ${c.branches} branches`;
    text = (c.qualifies ? `You may already qualify for ${jobs(c.qualifies)}. ` : '') +
      'Take the full practice test to see every job, including the technical ones.';
  }
  document.getElementById('jobOptionsTitle').textContent = title;
  document.getElementById('jobOptionsText').textContent = text;
  card.hidden = false;
}

function renderLineScores(sectionResults) {
  if (!sectionResults) return;

  const container = document.getElementById('lineScores');
  const grid = document.getElementById('lineScoresGrid');

  const lineScores = MissionASVABScoring.calculateLineScores(sectionResults);
  if (!lineScores) return;

  container.style.display = 'block';

  let html = '';
  for (const [code, data] of Object.entries(lineScores)) {
    // Skip if score is 0 (missing required sections)
    if (data.score === 0) continue;


    const scoreClass = data.score >= 110 ? 'high' : data.score >= 90 ? 'medium' : 'low';
    html += `
      <div class="line-score-card ${scoreClass}">
        <div class="line-score-code">${code}</div>
        <div class="line-score-value">${data.score}</div>
        <div class="line-score-name">${data.name}</div>
      </div>
    `;
  }

  grid.innerHTML = html;
}

let allReviewQuestions = [];

// SP1 — explanation map (lazy-loaded) + the filter currently shown, so we can
// re-render in place once explanations arrive.
let questionExplanations = {};
let currentReviewFilter = 'all';

// 4.3 — report-a-question state. `reviewTestType` is the overall test type of
// the results being reviewed; `reportedQuestionIds` is a client-side rate-limit
// so the same question can't be reported twice in one session.
let reviewTestType = null;
const reportedQuestionIds = new Set();

function renderAnswerReview(sectionResults) {
  if (!sectionResults || Object.keys(sectionResults).length === 0) return;

  const container = document.getElementById('answerReview');
  const list = document.getElementById('reviewQuestionsList');

  container.style.display = 'block';

  const sectionNames = {
    'AR': 'Arithmetic Reasoning',
    'WK': 'Word Knowledge',
    'PC': 'Paragraph Comprehension',
    'MK': 'Mathematics Knowledge',
    'GS': 'General Science',
    'AS': 'Auto & Shop',
    'MC': 'Mechanical Comprehension',
    'EI': 'Electronics Information'
  };

  const letters = ['A', 'B', 'C', 'D'];
  allReviewQuestions = [];
  let questionNum = 1;

  for (const [code, data] of Object.entries(sectionResults)) {
    if (!data.questions) continue;

    data.questions.forEach(q => {
      allReviewQuestions.push({
        num: questionNum++,
        section: code,
        sectionName: sectionNames[code] || code,
        ...q
      });
    });
  }

  renderFilteredQuestions('all');

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      renderFilteredQuestions(e.target.dataset.filter);
      // Choosing a filter means they want to see the list.
      const list = document.getElementById('reviewQuestionsList');
      const toggle = document.getElementById('reviewToggleBtn');
      if (list && !list.classList.contains('visible')) {
        list.classList.add('visible');
        if (toggle) toggle.textContent = 'Hide Answers ▲';
      }
    });
  });

  // SP1 — pull in explanations without blocking the initial review render, then
  // re-render the current filter so the 💡 blocks appear.
  if (typeof loadExplanations === 'function') {
    loadExplanations().then((map) => {
      questionExplanations = map || {};
      renderFilteredQuestions(currentReviewFilter);
    });
  }
}

// Bank content is first-party, but some questions legitimately contain < > &
// (e.g. "x < 6") — escape at render time so they can never corrupt the DOM.
function escReview(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderFilteredQuestions(filter) {
  currentReviewFilter = filter;
  const list = document.getElementById('reviewQuestionsList');
  const letters = ['A', 'B', 'C', 'D'];

  let filtered = allReviewQuestions;
  if (filter === 'incorrect') {
    filtered = allReviewQuestions.filter(q => !q.isCorrect);
  } else if (filter === 'correct') {
    filtered = allReviewQuestions.filter(q => q.isCorrect);
  }

  if (filtered.length === 0) {
    list.innerHTML = `<div class="no-questions-message">No ${filter === 'incorrect' ? 'incorrect' : 'correct'} answers to show.</div>`;
    return;
  }

  let html = '';
  filtered.forEach(q => {
    const statusClass = q.isCorrect ? 'correct' : 'incorrect';
    const statusText = q.isCorrect ? 'Correct' : 'Incorrect';

    html += `
      <div class="review-question ${statusClass}">
        <div class="review-question-header">
          <span class="review-question-number">${escReview(q.sectionName)} - Question ${q.num}</span>
          <span class="review-question-status ${statusClass}">${statusText}</span>
        </div>
        <div class="review-question-text">${escReview(q.text)}</div>
        <div class="review-options">
    `;

    q.options.forEach((opt, idx) => {
      let optionClass = '';
      let indicator = '';

      if (idx === q.correctAnswer) {
        optionClass = 'correct-answer';
        indicator = '✓ Correct';
      }
      if (idx === q.userAnswer && !q.isCorrect) {
        optionClass = 'user-answer incorrect';
        indicator = '✗ Your answer';
      } else if (idx === q.userAnswer && q.isCorrect) {
        optionClass = 'correct-answer';
        indicator = '✓ Your answer';
      }

      html += `
        <div class="review-option ${optionClass}">
          <span class="option-letter">${letters[idx]}</span>
          <span class="option-text">${escReview(opt)}</span>
          ${indicator ? `<span class="option-indicator">${indicator}</span>` : ''}
        </div>
      `;
    });

    html += `
        </div>
    `;

    // 4.3 — per-question "Report" control. Only when the question has an id we
    // can reference. Uses data-* hooks wired by a delegated listener (no inline
    // on* handlers — CSP/inline-JS gate).
    if (q.id) {
      const reported = reportedQuestionIds.has(q.id);
      html += `
        <div class="review-report" data-qid="${q.id}" data-section="${q.section || ''}">
          ${reported
            ? '<span class="report-done">Reported ✓</span>'
            : '<button type="button" class="report-btn" data-action="report-question">Report this question</button>'}
        </div>
      `;
    }

    // SP1 — explanation block (first-party static content; renders only when loaded).
    const explanation = questionExplanations[q.originalId];
    if (explanation) {
      html += `
        <div class="review-explanation">
          <span class="review-explanation-label"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10c.7.6 1 1.4 1 2h6c0-.6.3-1.4 1-2a6 6 0 0 0-4-10z"/></svg> Explanation</span>
          <p class="review-explanation-text">${explanation}</p>
        </div>
      `;
    }

    html += `
      </div>
    `;
  });

  list.innerHTML = html;
}

function toggleAnswerReview() {
  const list = document.getElementById('reviewQuestionsList');
  const btn = document.getElementById('reviewToggleBtn');

  if (list.classList.contains('visible')) {
    list.classList.remove('visible');
    btn.textContent = 'Show All Answers ▼';
  } else {
    list.classList.add('visible');
    btn.textContent = 'Hide Answers ▲';
  }
}

function getOrdinalSuffix(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

document.addEventListener('DOMContentLoaded', loadResults);

// Show auth-appropriate CTA
getSession().then(async session => {
  const note = document.getElementById('missionAccountNote');
  if (session) {
    document.getElementById('dashboardBtn').style.display = 'inline-flex';
    document.getElementById('homeBtn').style.display = 'none';
    checkPendingResultSync();
    if (typeof MissionASVABMissionProgress !== 'undefined') {
      const synced = await MissionASVABMissionProgress.syncLocalProgress(session);
      if (note) note.textContent = synced.missionsFailed
        ? 'Your mission is saved here; account sync will retry later.'
        : 'Saved to your account so you can continue on another device.';
    }
  } else {
    document.getElementById('signupBtn').style.display = 'inline-flex';
    document.getElementById('signupBtn').textContent = 'Save Progress with a Free Account';
    if (note) note.innerHTML = 'Saved on this browser. <a href="register.html">Create a free account</a> to build cross-device test and mission history.';
  }
});

function checkPendingResultSync() {
  // The engine queues failed saves under the ARRAY key 'pendingTestResults'
  // (js/quiz-engine.js _queuePendingResult); the legacy single key is also
  // honored. Draining goes through flushPendingTestResults (js/offline-queue.js)
  // so retry and auto-flush share one dedup-safe path.
  let count = 0;
  try {
    const raw = localStorage.getItem('pendingTestResults');
    const arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr)) count = arr.length;
  } catch (_) { /* corrupt queue — offline-queue readQueue treats it as empty too */ }
  if (localStorage.getItem('pendingTestResult')) count += 1;
  if (count === 0) return;

  // offline-queue.js also auto-flushes on load/online; clear the banner when
  // that background flush drains the queue instead of waiting for a click.
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('missionasvab:queue-flushed', (e) => {
      if (e && e.detail && e.detail.remaining === 0) {
        document.getElementById('saveStatusBanner').style.display = 'none';
      }
    });
  }

  showSaveBanner(count === 1
    ? 'Your results could not be saved to your account. Click retry to try again.'
    : `${count} test results could not be saved to your account. Click retry to try again.`);
  document.getElementById('retrySaveBtn').onclick = async () => {
    const btn = document.getElementById('retrySaveBtn');
    btn.disabled = true; btn.textContent = 'Retrying...';
    try {
      const res = (typeof flushPendingTestResults === 'function')
        ? await flushPendingTestResults()
        : { remaining: count };
      if (res && res.remaining === 0) {
        document.getElementById('saveStatusBanner').style.display = 'none';
      } else {
        showSaveBanner('Retry failed. Still offline or the server rejected the save. Your results stay saved on this device.');
        btn.disabled = false; btn.textContent = 'Retry';
      }
    } catch (err) {
      showSaveBanner('Retry failed: ' + (err.message || 'Network error'));
      btn.disabled = false; btn.textContent = 'Retry';
    }
  };
}

function showSaveBanner(text) {
  document.getElementById('saveStatusText').textContent = text;
  document.getElementById('saveStatusBanner').style.display = 'block';
}

// ---------------------------------------------------------------------------
// 4.3 — report-a-question on the review list (RLS-protected insert).
// ---------------------------------------------------------------------------
const REPORT_REASONS = [
  'Incorrect answer',
  'Typo or unclear wording',
  'Confusing or ambiguous question',
  'Other'
];

// Delegated click handler for the report controls inside the review list.
async function onReportListClick(e) {
  if (!e.target || !e.target.closest) return;

  const reasonBtn = e.target.closest('[data-action="report-reason"]');
  if (reasonBtn) return submitReport(reasonBtn);

  const cancelBtn = e.target.closest('[data-action="report-cancel"]');
  if (cancelBtn) return closeReportMenu(cancelBtn);

  const reportBtn = e.target.closest('[data-action="report-question"]');
  if (reportBtn) return openReportMenu(reportBtn);
}

async function openReportMenu(reportBtn) {
  const wrap = reportBtn.closest('.review-report');
  if (!wrap) return;
  const qid = wrap.dataset.qid;
  if (!qid || reportedQuestionIds.has(qid)) return;

  const session = await getSession();
  if (!session) {
    wrap.innerHTML =
      '<span class="report-note">Please <a href="login.html">sign in</a> to report a question.</span>';
    return;
  }

  const options = REPORT_REASONS.map(
    (r) => `<button type="button" class="report-reason-btn" data-action="report-reason" data-reason="${r}">${r}</button>`
  ).join('');

  wrap.innerHTML = `
    <div class="report-menu">
      <span class="report-menu-label">Why are you reporting this question?</span>
      <div class="report-reasons">${options}</div>
      <textarea class="report-details" rows="2" maxlength="500" placeholder="Optional details (what's wrong?)"></textarea>
      <div class="report-menu-actions">
        <button type="button" class="report-cancel-btn" data-action="report-cancel">Cancel</button>
      </div>
      <div class="report-msg" role="status"></div>
    </div>
  `;
}

function closeReportMenu(cancelBtn) {
  const wrap = cancelBtn.closest('.review-report');
  if (!wrap) return;
  wrap.innerHTML =
    '<button type="button" class="report-btn" data-action="report-question">Report this question</button>';
}

async function submitReport(reasonBtn) {
  const wrap = reasonBtn.closest('.review-report');
  if (!wrap) return;
  const qid = wrap.dataset.qid;
  const section = wrap.dataset.section || null;
  const reason = reasonBtn.dataset.reason || 'Other';
  if (!qid || reportedQuestionIds.has(qid)) return;

  const detailsEl = wrap.querySelector('.report-details');
  const details = detailsEl && detailsEl.value.trim() ? detailsEl.value.trim() : null;
  const msgEl = wrap.querySelector('.report-msg');

  const session = await getSession();
  if (!session) {
    wrap.innerHTML =
      '<span class="report-note">Please <a href="login.html">sign in</a> to report a question.</span>';
    return;
  }

  // Disable reason buttons while the insert is in flight (double-submit guard).
  wrap.querySelectorAll('[data-action="report-reason"]').forEach((b) => { b.disabled = true; });
  if (msgEl) msgEl.textContent = 'Submitting…';

  try {
    const { error } = await getClient()
      .from('question_reports')
      .insert({
        user_id: session.user.id,
        question_id: qid,
        test_type: reviewTestType,
        reason,
        details
      });

    if (error) {
      if (msgEl) msgEl.textContent = 'Could not submit report: ' + error.message;
      wrap.querySelectorAll('[data-action="report-reason"]').forEach((b) => { b.disabled = false; });
      return;
    }

    reportedQuestionIds.add(qid);
    wrap.innerHTML = '<span class="report-done">Reported ✓</span>';
  } catch (err) {
    if (msgEl) msgEl.textContent = 'Could not submit report: ' + (err.message || 'Network error');
    wrap.querySelectorAll('[data-action="report-reason"]').forEach((b) => { b.disabled = false; });
  }
}

// Build the share payload from already-computed scores and reveal the button.
// Uses only score data — never the user's name — matching share-card.js.
function setupShareResult(results, hasAFQT, isTutor) {
  const btn = document.getElementById('shareResultBtn');
  if (!btn || typeof MissionASVABShareCard === 'undefined') return;

  let lineScores = [];
  if (results.testType === 'full' && typeof MissionASVABScoring !== 'undefined') {
    const ls = MissionASVABScoring.calculateLineScores(results.sectionResults);
    if (ls) {
      lineScores = Object.entries(ls)
        .filter(([, d]) => d && d.score > 0)
        .map(([code, d]) => ({ code, score: d.score }));
    }
  }

  let dateStr = '';
  try { dateStr = new Date().toLocaleDateString(); } catch (e) { dateStr = ''; }

  const payload = {
    mode: isTutor ? 'tutor' : (hasAFQT ? 'timed' : 'practice'),
    afqtPercentile: hasAFQT && !isTutor ? results.afqt : undefined,
    lineScores: lineScores,
    dateStr: dateStr
  };

  btn.hidden = false;
  btn.addEventListener('click', () => MissionASVABShareCard.renderAndShare(payload));
}

// Wire up controls that previously used inline on* attributes.
(function wireResultsControls() {
  const reviewToggleBtn = document.getElementById('reviewToggleBtn');
  if (reviewToggleBtn) reviewToggleBtn.addEventListener('click', toggleAnswerReview);
  // 4.3 — delegated report controls (rendered into the review list dynamically).
  const reviewList = document.getElementById('reviewQuestionsList');
  if (reviewList) reviewList.addEventListener('click', onReportListClick);
})();
