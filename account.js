(() => {
  const style = document.createElement('style');
  style.textContent = '#accountMenu{position:fixed;z-index:50;top:14px;left:14px;color:#fff;font:700 12px Arial,sans-serif;letter-spacing:.08em}#accountMenu>summary{list-style:none;cursor:pointer;border:1px solid #e84444;background:#101014;padding:11px 15px}#accountMenu>summary::-webkit-details-marker{display:none}#accountPanel{width:min(310px,calc(100vw - 48px));margin-top:8px;padding:18px;background:#101014;border:1px solid #e84444;box-shadow:0 10px 35px #000b;letter-spacing:normal}#accountPanel h2{margin:0 0 12px;font-size:18px}#accountPanel label{display:block;margin:12px 0 5px;color:#bbb;font-size:12px}#accountPanel input{box-sizing:border-box;width:100%;padding:11px;background:#08080a;border:1px solid #555;color:#fff;font-size:14px}#accountPanel button{cursor:pointer;margin:12px 6px 0 0;padding:10px 12px;border:0;background:#e33131;color:#fff;font-weight:bold}#accountPanel button[type=button]{background:#38383d}#accountPanel .terms{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font:12px Arial,sans-serif;letter-spacing:normal}#accountPanel .terms input{width:auto;margin:2px 0 0}#accountMessage{min-height:18px;margin:10px 0 0;color:#ddd;font:13px Arial,sans-serif}#accountPanel a,footer a{color:#ff6565}';
  document.head.appendChild(style);
  const menu = document.createElement('details');
  menu.id = 'accountMenu';
  menu.open = new URLSearchParams(window.location.search).get('account') === '1';
  menu.innerHTML = '<summary id="accountSummary">ACCOUNT</summary><div id="accountPanel"><h2>REDLINE ACCOUNT</h2><form id="authForm"><label for="accountUsername">Username</label><input id="accountUsername" name="username" autocomplete="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" required><label for="accountPassword">Password (12–128 characters)</label><input id="accountPassword" name="password" type="password" autocomplete="current-password" minlength="12" maxlength="128" required><button type="submit" value="login">LOG IN</button><button type="submit" value="signup">SIGN UP</button><label class="terms"><input id="acceptTerms" type="checkbox"><span>I agree to the <a href="/terms.html">Terms</a> and have read the <a href="/privacy.html">Privacy Notice</a>.</span></label></form><p id="accountMessage" role="status" aria-live="polite">No email required.</p><button id="logoutButton" type="button" hidden>LOG OUT</button></div>';
  document.body.appendChild(menu);
  const footer = document.querySelector('footer');
  if (footer) footer.insertAdjacentHTML('beforeend', ' | <a href="/terms.html">Terms</a> | <a href="/privacy.html">Privacy</a>');
  const summary = document.getElementById('accountSummary'), form = document.getElementById('authForm');
  const message = document.getElementById('accountMessage'), logout = document.getElementById('logoutButton');
  function setUser(user) {
    if (user) { summary.textContent = 'HI, ' + user.username.toUpperCase(); form.hidden = true; logout.hidden = false; message.textContent = 'You are signed in.'; }
    else { summary.textContent = 'ACCOUNT'; form.hidden = false; logout.hidden = true; }
  }
  async function request(action, values) {
    message.textContent = 'Please wait...';
    try {
      const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action }, values || {})) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed.');
      if (data.user) setUser(data.user); else if (action === 'logout') setUser(null);
      message.textContent = action === 'logout' ? 'You are signed out.' : (data.user ? 'Signed in as ' + data.user.username + '.' : '');
    } catch (error) { message.textContent = error.message || 'Could not reach the account service.'; }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = event.submitter;
    if (button.value === 'signup' && !document.getElementById('acceptTerms').checked) { message.textContent = 'Please agree to the Terms to create an account.'; return; }
    request(button.value, { username: form.elements.username.value, password: form.elements.password.value }).then(() => { form.elements.password.value = ''; });
  });
  logout.addEventListener('click', () => request('logout'));
  fetch('/api/auth').then(response => { if (!response.ok) throw new Error('Session check failed.'); return response.json(); }).then(data => setUser(data.user)).catch(error => { message.textContent = error.message; });
})();
