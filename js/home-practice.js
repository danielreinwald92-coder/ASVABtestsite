// Browser-local practice. The daily set never overwrites a timed test or score.
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  function read(key, tab = false) {
    try { return JSON.parse((tab ? sessionStorage : localStorage).getItem(key)); }
    catch (_) { return null; }
  }
  function add(parent, tag, text, href) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (href) el.href = href;
    parent.append(el);
    return el;
  }

  const card = byId('returnLinks');
  const result = read('quizResults');
  const goal = read('missionasvab.goal.v1');
  const resume = read('quizState', true)?.schemaV === 2 && read('generatedTest', true)?.questions && read('testConfig', true);
  if (resume || goal?.code || result?.testType) {
    document.querySelector('figure.report').hidden = true;
    card.hidden = false;
    add(card, 'h2', 'Your practice');
    add(card, 'p', 'On this browser');
    if (resume) add(card, 'a', 'Resume your test →', 'quiz.html');
    if (result?.testType) {
      const score = Number.isFinite(result.afqt) ? 'Estimated AFQT ' + result.afqt :
        Number.isFinite(result.score) ? result.score + '% correct' : 'View results';
      add(card, 'a', 'Latest test · ' + score, 'results.html');
      const mission = window.MissionASVABMissionProgress.getCurrentLocalMission(window.MissionASVABMissions.resultClientId(result));
      const url = mission && window.MissionASVABMissions.targetUrl(mission.target, mission.clientId);
      if (url) add(card, 'a', (mission.status === 'completed' ? 'Review' : 'Study') + ' · ' + mission.title, url);
    }
    add(card, 'a', goal?.code ? 'Job goal · ' + goal.code + ' ' + goal.title : 'Choose a job goal →', 'my-options.html#goal');
  }

  const key = 'missionasvab.daily.v1';
  const panel = byId('dailyPanel');
  const toggle = byId('dailyStart');
  const dateKey = () => {
    const d = new Date();
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
  };
  const today = dateKey();
  const saved = read(key);
  const history = Array.isArray(saved?.history) ? saved.history.filter(h => typeof h?.date === 'string' && Number.isInteger(h.score)) : [];
  const answers = saved?.date === today && Array.isArray(saved.answers) &&
    (saved.answers.length < 5 || history.at(-1)?.date === today) &&
    saved.answers.length <= 5 && saved.answers.every(n => Number.isInteger(n) && n >= 0 && n < 4) ? saved.answers : [];
  let questions;
  let volatile = false;
  function stats() {
    const streak = window.MissionASVABStreak.computeStreak(history.map(h => h.date), today).current;
    const recent = history.slice(-7);
    const average = recent.length ? Math.round(recent.reduce((s,h) => s + h.score, 0) * 20 / recent.length) : null;
    byId('dailyStats').textContent = [
      answers.length === 5 && history.length ? 'Today · ' + history.at(-1).score + '/5' : 'Five questions with instant explanations',
      streak ? streak + '-day streak' : '',
      recent.length > 1 ? 'Last ' + recent.length + ' sets · ' + average + '% correct' : '',
      volatile ? 'Storage unavailable. Progress lasts until you leave.' : ''
    ].filter(Boolean).join('  ·  ');
    toggle.textContent = !panel.hidden ? 'Close challenge' : answers.length === 5 ? 'Review answers' :
      answers.length ? 'Continue challenge →' : 'Start 5 questions →';
  }
  function load(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = reject;
      script.src = src;
      document.head.append(script);
    });
  }
  function answer(i, choice) {
    if (today !== dateKey()) return location.reload();
    if (answers.length !== i) return;
    // Another tab may already have answered this question.
    const current = read(key);
    if (current?.date === today && current.answers?.length > i) return location.reload();
    answers.push(choice);
    if (i === 0) window.trackPractice?.('daily_start');
    if (answers.length === 5) {
      const score = questions.filter((q, j) => q.correct === answers[j]).length;
      history.push({ date: today, score });
      window.trackPractice?.('daily_complete');
    }
    try { localStorage.setItem(key, JSON.stringify({ date: today, answers, history })); }
    catch (_) { volatile = true; }
    stats();
    render(i);
  }
  function render(i) {
    panel.replaceChildren();
    const q = questions[i];
    const answered = i < answers.length;
    const heading = add(panel, 'h3', (i + 1) + ' / 5  ·  ' + SECTION_CONFIG[q.id.slice(0, 2)].name);
    add(panel, 'p', q.text);
    q.options.forEach((label, j) => {
      const button = add(panel, 'button', String.fromCharCode(65 + j) + '.  ' + label);
      button.disabled = answered;
      if (answered && j === q.correct) button.className = 'right';
      if (answered && j === answers[i]) button.textContent += '  (your answer)';
      button.addEventListener('click', () => answer(i, j));
    });
    let focus = heading;
    if (answered) {
      focus = add(panel, 'strong', answers[i] === q.correct ? 'Correct!' : 'Correct answer · ' + q.options[q.correct]);
      add(panel, 'p', window.QUIZ_EXPLANATIONS[q.id]);
      if (i < 4) {
        const next = add(panel, 'button', 'Next question →');
        next.className = 'daily-next';
        next.addEventListener('click', () => render(i + 1));
      } else {
        add(panel, 'h3', history.at(-1).score + ' out of 5 · Come back tomorrow for a fresh set.');
        const review = add(panel, 'button', 'Review answers');
        review.className = 'daily-next';
        review.addEventListener('click', () => render(0));
      }
    }
    focus.tabIndex = -1;
    focus.focus();
  }

  const shortcut = document.querySelector('.hero-try');
  shortcut.textContent = 'Try today’s challenge';
  shortcut.href = '#dailyStart';
  shortcut.addEventListener('click', e => {
    e.preventDefault();
    if (panel.hidden) toggle.click();
    toggle.scrollIntoView({ block: 'center' });
  });
  toggle.addEventListener('click', async () => {
    if (today !== dateKey()) return location.reload();
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    stats();
    if (panel.hidden) return;
    toggle.disabled = true;
    panel.textContent = 'Loading today’s questions…';
    try {
      if (!window.asvabData) await load(panel.dataset.src);
      if (!window.QUIZ_EXPLANATIONS) await load(panel.dataset.explainSrc);
      const day = Date.parse(today) / 86400000;
      const codes = ['AR','WK','MK','PC',['GS','EI','AS','MC'][day % 4]];
      questions = codes.map((code, i) => {
        const pool = window.asvabData.questions[code];
        return pool[((i === 4 ? Math.floor(day / 4) : day) + i * 17) % pool.length];
      });
      render(answers.length === 5 ? 0 : answers.length);
    } catch (_) {
      panel.textContent = 'Couldn’t load the questions. Check your connection and reopen the challenge.';
    } finally { toggle.disabled = false; }
  });
  stats();
  document.querySelector('.practice-strip').hidden = false;
})();
