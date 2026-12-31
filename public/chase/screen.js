// A public display follows the room by code. It never joins as a voter and
// never reads or transmits a saved host session, even on a shared laptop.
import { clips } from './stories.js';
import { playClip } from './film.js';

const valid = code => /^[A-HJ-NP-Z]{6}$/.test(code);
const clean = value => value.toUpperCase().replace(/[\s-]/g, '');

export function startScreen({app, draw}) {
  document.body.classList.add('host', 'watching');
  document.title = 'The Chase · Main screen';
  const banner = document.createElement('div');
  banner.className = 'screen-offline';
  banner.setAttribute('role', 'status');
  banner.innerHTML = 'Reconnecting to the room… <a href="#screen">Change room</a>';
  let code = '', busy = false, timer, lastPing = 0, revision = 0;
  let dialog, lastFilm;

  // Repeated watch responses must not restart a clip, even if someone used
  // Return to show on this computer. A fresh play command always replays it.
  function followFilm(film) {
    if (lastFilm && film && lastFilm.seq === film.seq &&
        lastFilm.index === film.index && lastFilm.mode === film.mode) return;
    if (dialog?.open && (!film || lastFilm?.index !== film.index)) dialog.close();
    if (!film || !clips[film.index]) {
      dialog = lastFilm = null;
      return;
    }
    if (dialog?.open) dialog.setClipMode(film.mode);
    else dialog = playClip(clips[film.index], undefined, film.mode);
    lastFilm = film;
  }

  const setAddress = value => {
    try { history.replaceState(null, '', value ? '#screen=' + value : '#screen'); } catch {}
  };
  function entry(error = '', initial = '') {
    code = '';
    revision = lastPing = 0;
    clearTimeout(timer);
    banner.remove();
    followFilm(null);
    document.querySelector('dialog[open]')?.close();
    app.innerHTML = `<section class="screen-pair">
      <div class="screen-pair-copy">
        <a href="/chase">← Back to start</a>
        <div class="screen-pair-title">
          <div class="edition"><i class="checks"></i>The Chase</div>
          <h1>Main screen</h1>
          <p>On your phone, choose <strong>Host with phone</strong>. Enter the six letters here to show the race on this computer.</p>
        </div>
        <form id="screen-connect" novalidate>
          <label for="screen-code">Room code</label>
          <div class="screen-fields">
            <input type="text" id="screen-code" autocomplete="off" autocapitalize="characters"
              spellcheck="false" aria-describedby="screen-feedback" placeholder="ABCDEF" maxlength="12" required>
            <button class="black" type="submit">Connect</button>
          </div>
          <div id="screen-feedback" role="status"></div>
        </form>
        <p class="screen-pair-help">Your phone controls the show. Only players who join count toward the teams.</p>
      </div>
      <div class="screen-pair-photo" role="img" aria-label="Cyclists racing in the mountains"></div>
    </section>`;
    const form = document.getElementById('screen-connect');
    const input = document.getElementById('screen-code');
    const feedback = document.getElementById('screen-feedback');
    feedback.textContent = error;
    input.value = initial;
    input.focus();
    input.select?.();
    input.oninput = () => { feedback.textContent = ''; };
    const connect = () => {
      if (busy || code) return;
      const candidate = clean(input.value);
      if (!valid(candidate)) {
        feedback.textContent = 'Check the six letters on the host’s phone.';
        input.focus();
        input.select?.();
        return;
      }
      code = input.value = candidate;
      input.readOnly = true;
      form.querySelector('button').disabled = true;
      feedback.textContent = 'Connecting…';
      watch();
    };
    form.onsubmit = e => { e.preventDefault(); connect(); };
    if (initial && !error) connect();
  }

  async function watch() {
    if (!code || busy) return;
    busy = true;
    clearTimeout(timer);
    const began = Date.now();
    const ping = !lastPing || began - lastPing >= 4000;
    const abort = new AbortController();
    const guard = setTimeout(() => abort.abort(), 6500);
    let delay = 1000;
    try {
      const response = await fetch('/api/chase', {
        method:'POST', cache:'no-store', signal:abort.signal,
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'watch', code, ...(ping ? {ping:true} : {})})
      });
      if ([400,403,404,410].includes(response.status)) {
        setAddress('');
        return entry(revision ? 'This room has closed.' : 'Room not found. Check the code or start a new room on your phone.', revision ? '' : code);
      }
      if (!response.ok) throw new Error('Room unavailable');
      const state = await response.json();
      if (state.code !== code) throw new Error('Wrong room');
      if (state.revision < revision) return;
      if (ping) lastPing = began;
      if (!revision) setAddress(code);
      banner.remove();
      if (state.story || !state.film) followFilm(null);
      await draw(state);
      if (!state.story && state.film) followFilm(state.film);
      revision = state.revision;
    } catch {
      if (!revision) {
        setAddress('');
        return entry('Can’t connect. Check your internet connection and try again.', code);
      }
      // Keep the last good slide visible. A modal sits in the browser's top
      // layer, so a reconnect notice belongs inside it while it is open.
      const target = document.querySelector('dialog[open]') || document.body;
      if (banner.parentNode !== target) target.append(banner);
      delay = 2200;
    } finally {
      busy = false;
      clearTimeout(guard);
      if (code) timer = setTimeout(watch, Math.max(250, delay - (Date.now() - began)));
    }
  }

  // A hash-only link back to /chase must boot the normal landing page.
  window.addEventListener('hashchange', () => location.reload());
  window.addEventListener('online', watch);
  window.addEventListener('pageshow', watch);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
  const fromLink = clean(new URLSearchParams(location.hash.slice(1)).get('screen') || '');
  if (valid(fromLink)) entry('', fromLink);
  else entry(fromLink ? 'Check the six letters on the host’s phone.' : '');
}
