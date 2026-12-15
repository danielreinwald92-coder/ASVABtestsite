// Auth-aware nav logic for index.html
// Externalized from an inline <script> (CSP script-src hardening).
// Loaded after js/auth.js, which provides applyAuthNav() and getSession().
(function () {
  applyAuthNav();
  getSession().then(session => {
    const fine = document.getElementById('heroFine');
    if (fine && session) {
      fine.textContent = 'Signed in. Your scores save automatically. ';
      const link = document.createElement('a');
      link.href = 'dashboard.html';
      link.textContent = 'Go to my dashboard';
      fine.appendChild(link);
      getProfile().then(profile => {
        if (!profile?.test_date) return;
        const now = new Date();
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const days = (Date.parse(profile.test_date) - today) / 86400000;
        if (Number.isInteger(days) && days >= 0) {
          fine.append(days === 0 ? ' · Test day is today' : ' · ' + days + (days === 1 ? ' day' : ' days') + ' to test day');
        }
      }).catch(() => {});
    }
  });
})();
