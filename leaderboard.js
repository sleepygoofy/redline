(() => {
  const board = document.getElementById('globalLeaderboard');
  if (!board) return;

  const list = board.querySelector('[data-leaderboard-rows]');
  const status = board.querySelector('[data-leaderboard-status]');
  const style = document.createElement('style');
  style.textContent = `
    #globalLeaderboard{padding:56px 20px;background:#0d0c10;color:#fff;font-family:Arial,sans-serif}
    #globalLeaderboard .leaderboardWrap{max-width:900px;margin:0 auto}
    #globalLeaderboard h2{margin:0 0 10px;font-size:clamp(28px,5vw,44px)}
    #globalLeaderboard p{color:#bbb}
    #globalLeaderboard table{width:100%;border-collapse:collapse;text-align:left}
    #globalLeaderboard th,#globalLeaderboard td{padding:12px 8px;border-bottom:1px solid #39363d}
    #globalLeaderboard th{color:#ff6969;text-transform:uppercase;font-size:12px}
    #globalLeaderboard [data-leaderboard-status]{min-height:20px}
  `;
  document.head.appendChild(style);

  async function refresh() {
    status.textContent = 'Loading global scores…';
    try {
      const response = await fetch('/api/leaderboard', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load leaderboard.');
      list.replaceChildren();
      for (const [index, entry] of data.entries.entries()) {
        const row = document.createElement('tr');
        for (const value of [index + 1, entry.username, Number(entry.score).toLocaleString(), entry.bike]) {
          const cell = document.createElement('td');
          cell.textContent = value;
          row.append(cell);
        }
        list.append(row);
      }
      if (window.gsap && list.children.length) {
        window.gsap.fromTo(list.children, { autoAlpha: 0, y: 8 }, {
          autoAlpha: 1, y: 0, duration: 0.24, stagger: 0.045, ease: 'power2.out',
        });
      }
      status.textContent = data.entries.length ? 'Each rider’s best run. Updated after runs.' : 'No posted scores yet. Be the first to ride.';
    } catch (error) { status.textContent = error.message; }
  }

  async function submitRun(event) {
    try {
      const response = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event.detail),
      });
      const data = await response.json();
      if (response.status === 401) return;
      if (!response.ok) throw new Error(data.error || 'Score could not be submitted.');
      await refresh();
    } catch (error) { console.error('[leaderboard] Score submission failed:', error); }
  }

  window.addEventListener('redline:run-ended', submitRun);
  refresh();
})();
