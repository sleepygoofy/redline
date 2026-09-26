(() => {
  const style = document.createElement('style');
  style.textContent = `
    #ownerOverlay{position:fixed;inset:0;z-index:2100;display:grid;place-items:center;padding:16px;background:#000d;color:#fff;font:14px Arial,sans-serif}
    #ownerOverlay[hidden]{display:none}
    #ownerDialog{width:min(900px,100%);max-height:90vh;overflow:auto;box-sizing:border-box;padding:20px;background:#101014;border:1px solid #e84444;box-shadow:0 12px 45px #000}
    #ownerDialog h2,#ownerDialog h3{margin:0 0 14px}
    #ownerDialog h3{margin-top:22px}
    #ownerDialog button,#ownerDialog select,#ownerDialog input{box-sizing:border-box;padding:9px;background:#08080a;color:#fff;border:1px solid #555}
    #ownerDialog button{cursor:pointer;background:#b5232b;border:0;font-weight:bold}
    #ownerClose{float:right}
    #ownerStatus{min-height:18px;color:#ddd}
    .ownerUser{display:grid;grid-template-columns:minmax(120px,1fr) minmax(140px,180px) 140px auto auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #333}
    .ownerSystem{padding:10px 0;border-bottom:1px solid #333}
    @media(max-width:620px){.ownerUser{grid-template-columns:1fr 1fr}.ownerUser input{grid-column:1/-1}}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'ownerOverlay';
  overlay.hidden = true;
  overlay.innerHTML = '<section id="ownerDialog" role="dialog" aria-modal="true" aria-labelledby="ownerHeading"><button id="ownerClose" type="button">CLOSE</button><h2 id="ownerHeading">OVERSEER PANEL</h2><p id="ownerStatus" role="status" aria-live="polite"></p><h3>Human accounts</h3><div id="ownerUsers"></div><h3>System accounts</h3><div id="ownerSystems"></div></section>';
  document.body.appendChild(overlay);
  const status = overlay.querySelector('#ownerStatus');
  const users = overlay.querySelector('#ownerUsers');
  const systems = overlay.querySelector('#ownerSystems');
  const button = document.getElementById('ownerPanelButton');
  const close = () => {
    if (window.RedlineUI) window.RedlineUI.conceal(overlay, () => button?.focus());
    else { overlay.hidden = true; button?.focus(); }
  };
  document.getElementById('ownerClose').addEventListener('click', close);
  button?.addEventListener('click', () => {
    if (window.RedlineUI) window.RedlineUI.reveal(overlay);
    else overlay.hidden = false;
    loadUsers();
  });
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', event => { if (!overlay.hidden && event.key === 'Escape') close(); });

  async function send(action, data = {}) {
    const response = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Owner request failed.');
    return result;
  }

  function renderUsers(rows) {
    users.replaceChildren();
    for (const user of rows) {
      const row = document.createElement('div');
      row.className = 'ownerUser';
      const id = document.createElement('span');
      id.textContent = `#${user.id} · ${user.role}`;
      const username = document.createElement('input');
      username.value = user.username;
      username.maxLength = 20;
      username.setAttribute('aria-label', `Username for account ${user.id}`);
      const role = document.createElement('select');
      role.setAttribute('aria-label', `Role for account ${user.id}`);
      for (const value of ['rider', 'moderator', 'overseer']) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value === 'overseer' ? 'Overseer' : value[0].toUpperCase() + value.slice(1);
        option.selected = user.role === value;
        role.append(option);
      }
      const save = document.createElement('button');
      save.type = 'button';
      save.textContent = 'SAVE';
      save.addEventListener('click', async () => {
        status.textContent = 'Saving account…';
        try {
          await send('admin_update_user', { id: Number(user.id), username: username.value, role: role.value });
          status.textContent = 'Account updated.';
          await loadUsers();
          const session = await fetch('/api/auth', { cache: 'no-store' }).then(response => response.json());
          window.dispatchEvent(new CustomEvent('redline:session', { detail: session }));
        } catch (error) { status.textContent = error.message; }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'DELETE';
      remove.addEventListener('click', async () => {
        if (!window.confirm(`Permanently delete ${user.username} and their leaderboard score?`)) return;
        status.textContent = 'Deleting account…';
        try {
          await send('admin_delete_user', { id: Number(user.id) });
          status.textContent = 'Account deleted.';
          await loadUsers();
        } catch (error) { status.textContent = error.message; }
      });
      row.append(id, username, role, save, remove);
      users.append(row);
    }
    if (!rows.length) users.textContent = 'No registered human accounts.';
  }

  function renderSystems(rows) {
    systems.replaceChildren();
    for (const account of rows) {
      const row = document.createElement('div');
      row.className = 'ownerSystem';
      row.textContent = `${account.name} — ${account.purpose} (${Number(account.enabled) ? 'enabled' : 'disabled; reserved for later'})`;
      systems.append(row);
    }
  }

  async function loadUsers() {
    status.textContent = 'Loading accounts…';
    users.replaceChildren();
    systems.replaceChildren();
    try {
      const result = await send('admin_list');
      renderUsers(result.users);
      renderSystems(result.systemAccounts);
      status.textContent = '';
    } catch (error) {
      status.textContent = error.message;
    }
  }

  window.addEventListener('redline:session', event => {
    if (event.detail?.user?.role !== 'overseer' && !overlay.hidden) close();
  });
})();
