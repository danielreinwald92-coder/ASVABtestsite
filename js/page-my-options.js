// Page logic for my-options.html: reads the latest practice result on this
// device and renders the job options view (js/options-view.js).
(function () {
  const V = window.MissionASVABOptionsView;
  const view = document.getElementById('optView');
  const empty = document.getElementById('optEmpty');
  if (!V || !view || !empty) return;

  const TEST_NAMES = { full: 'Full Army Assessment', quick: 'AFQT Practice Test', apt: 'APT-Style AFQT Predictor' };

  function showEmpty(title, text) {
    if (title) document.getElementById('optEmptyTitle').textContent = title;
    if (text) document.getElementById('optEmptyText').textContent = text;
    empty.hidden = false;
  }

  let results = null;
  try { results = JSON.parse(localStorage.getItem('quizResults') || 'null'); } catch (_) { results = null; }
  const scores = V.scoresFromResults(results);
  setupGoal(scores);
  if (!results) { showEmpty(); return; }

  if (results.testType === 'diagnostic') {
    showEmpty('Use a Timed Test for Job Matching',
      'The starting-point diagnostic helps you plan your study time. Its practice estimate is excluded from job matching. Take the AFQT practice test or the full practice test to see your options.');
    return;
  }

  if (!scores) {
    showEmpty('Use a Timed Test for Job Matching',
      'Single-section practice, tutor practice and the diagnostic cannot match jobs. Take the AFQT practice test or the full practice test to see your options.');
    return;
  }

  const out = V.render(scores);
  view.innerHTML = out.html;
  V.bind(view);

  const c = V.counts(out.result);
  document.getElementById('optAfqt').textContent = scores.afqt;
  document.getElementById('optAfqtLabel').textContent = results.testType === 'apt' ? 'Predicted AFQT' : 'Estimated AFQT';
  document.getElementById('optQualifyCount').textContent = c.qualifies;
  document.getElementById('optCloseCount').textContent = c.close;
  document.getElementById('optSummary').hidden = false;

  const src = document.getElementById('optSource');
  const name = TEST_NAMES[results.testType] || 'practice test';
  let when = '';
  if (results.completedAt) {
    const d = new Date(results.completedAt);
    if (!isNaN(d)) when = ' on ' + d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }
  src.textContent = 'Based on your ' + name + when + '.' +
    (scores.full ? '' : ' This test covers the AFQT sections only, so the full practice test will show many more jobs.');
  src.hidden = false;
})();

function setupGoal(scores) {
  const store = 'missionasvab.goal.v1';
  const data = window.MissionASVABJobs;
  const matcher = window.MissionASVABJobMatcher;
  const branch = document.getElementById('goalBranch');
  const jobs = document.getElementById('goalJob');
  const status = document.getElementById('goalStatus');
  const clear = document.getElementById('goalClear');
  for (const key of data.ORDER) branch.add(new Option(data.BRANCHES[key].name, key));
  function populate() {
    jobs.replaceChildren(new Option('Select a job', ''));
    for (const j of data.BRANCHES[branch.value].jobs) jobs.add(new Option(j.code + ' · ' + j.title, j.code));
  }
  function line(text, href) {
    const el = document.createElement(href ? 'a' : 'p');
    el.textContent = text;
    if (href) el.href = href;
    status.append(el);
  }
  function display(job) {
    const key = branch.value;
    const b = data.BRANCHES[key];
    status.replaceChildren();
    clear.hidden = false;
    line(b.name + ' · ' + job.code + ' ' + job.title, window.MissionASVABOptionsView.jobHref(key, job));
    line('Branch AFQT minimum ' + b.afqtMin + ' · ' + matcher.ruleText(job.rule));
    if (scores) {
      const entry = matcher.evaluateJob(key, job, matcher.context(scores));
      const missing = b.afqtMin - scores.afqt;
      line('Your AFQT estimate ' + scores.afqt + (missing > 0 ? ' · ' + missing + ' below the branch minimum' : ''));
      if (entry.values?.length) line('Your practice scores · ' + entry.values.map(window.MissionASVABOptionsView.valueText).join(', '));
      if (entry.status === 'other') line('This role requires additional testing outside this practice site.');
      else if (entry.status === 'unknown') line('Take the full test to estimate the missing scores.');
      else if (entry.gap) line('Closest assessed path · ' + entry.gap + ' total points short.');
      else if (missing <= 0) line('Your practice scores meet the listed score targets.');
      if (entry.study && SECTION_CONFIG[entry.study]) line('Study ' + SECTION_CONFIG[entry.study].name + ' →', 'study-guide.html?section=' + entry.study);
    }
    if (!scores || !scores.full) line('Take the full practice test →', 'select-test.html?type=full&start=1');
    line('Practice estimates only. Confirm current requirements with a recruiter.');
  }
  branch.addEventListener('change', populate);
  let saved;
  try { saved = JSON.parse(localStorage.getItem(store)); } catch (_) {}
  if (data.ORDER.includes(saved?.branch)) branch.value = saved.branch;
  populate();
  if (saved?.branch === branch.value && saved.code) {
    jobs.value = saved.code;
    if (jobs.value) display(data.BRANCHES[branch.value].jobs.find(j => j.code === jobs.value));
  }
  document.getElementById('goalForm').addEventListener('submit', e => {
    e.preventDefault();
    const job = data.BRANCHES[branch.value].jobs.find(j => j.code === jobs.value);
    if (!job) return;
    try {
      localStorage.setItem(store, JSON.stringify({ branch: branch.value, code: job.code, title: job.title }));
    } catch (_) { status.textContent = 'Could not save. Check your browser storage settings.'; return; }
    display(job);
  });
  clear.addEventListener('click', () => {
    try { localStorage.removeItem(store); }
    catch (_) { status.textContent = 'Could not remove your goal. Check browser storage settings.'; return; }
    clear.hidden = true;
    jobs.value = '';
    status.textContent = 'Goal removed.';
    jobs.focus();
  });
  document.getElementById('goal').hidden = false;
}
