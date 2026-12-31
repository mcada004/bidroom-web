// Load the official player only when the host asks for a clip.
let loading;
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const previous = window.onYouTubeIframeAPIReady;
    const timer = setTimeout(failed, 10000);
    function cleanup() {
      clearTimeout(timer);
      if (window.onYouTubeIframeAPIReady === ready) window.onYouTubeIframeAPIReady = previous;
    }
    function failed() {
      cleanup();
      script.remove();
      loading = undefined;
      reject(new Error('Player unavailable'));
    }
    function ready() {
      cleanup();
      resolve(window.YT);
      previous?.();
    }
    window.onYouTubeIframeAPIReady = ready;
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = failed;
    document.head.append(script);
  });
  return loading;
}
const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export function playClip({id, start, end, title, caption}, onClose, firstMode = 'play') {
  if (document.querySelector('dialog.film[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'film';
  dialog.setAttribute('aria-labelledby', 'film-name');
  dialog.innerHTML = `
    <div class="film-head">
      <h2 id="film-name"></h2>
      <span class="film-time"></span>
      <button type="button" class="film-back" autofocus>Return to show</button>
    </div>
    <div class="film-stage">
      <div class="film-screen"></div>
      <div class="film-alt" hidden><strong></strong><p></p></div>
    </div>
    <div class="film-bar">
      <span class="film-status" role="status"></span>
      <button type="button" class="film-play">Replay</button>
      <button type="button" class="film-story">Tell the story</button>
      <a target="_blank" rel="noopener"></a>
    </div>`;
  const get = sel => dialog.querySelector(sel);
  const screen = get('.film-screen'), alt = get('.film-alt'), status = get('.film-status');
  const replay = get('.film-play'), story = get('.film-story'), link = get('a');
  get('h2').textContent = title;
  get('.film-time').textContent = time(start) + ' – ' + time(end);
  get('p').textContent = caption;
  link.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) + '&t=' + Math.floor(start) + 's';
  link.textContent = 'YouTube · stop at ' + time(end);
  document.body.append(dialog);
  let player, timer, guard, run = 0, finished = false;
  let ready = false, remotePaused = firstMode === 'pause';
  // A slide can open before the embedded player has finished loading.
  let inQuest = false, resumeClip = false;
  dialog.pauseForQuest = () => {
    inQuest = true;
    const playing = player?.getPlayerState?.();
    resumeClip = !finished && (playing === 1 || playing === 3);
    if (resumeClip) player?.pauseVideo?.();
    return () => {
      inQuest = false;
      if (dialog.open && resumeClip && !finished) player?.playVideo?.();
      resumeClip = false;
    };
  };
  function dispose() {
    run++;
    ready = false;
    clearTimeout(timer);
    clearInterval(guard);
    player?.destroy?.();
    player = null;
    screen.replaceChildren();
  }
  function narrate(reason) {
    dispose();
    screen.hidden = true;
    alt.hidden = false;
    get('strong').textContent = reason;
    status.textContent = 'Presenter version';
    story.hidden = true;
    replay.disabled = false;
    replay.textContent = 'Try video';
  }
  function done() {
    finished = true;
    clearTimeout(timer);
    clearInterval(guard);
    status.textContent = 'Clip complete';
    replay.textContent = 'Replay';
  }
  function startClip() {
    finished = false;
    replay.disabled = false;
    replay.textContent = 'Replay';
    status.textContent = 'Starting clip…';
    clearInterval(guard);
    clearTimeout(timer);
    const segment = {videoId: id, startSeconds: start, endSeconds: end};
    if (remotePaused) {
      status.textContent = 'Paused';
      player.cueVideoById(segment);
      return;
    }
    timer = setTimeout(() => { status.textContent = 'Press play in the video or use Tell the story.'; }, 8500);
    player.loadVideoById(segment);
  }
  async function mount() {
    if (navigator.onLine === false) return narrate('Offline · tell the story');
    dispose();
    const current = run;
    const fail = () => {
      if (current === run) narrate('Video unavailable · tell the story');
    };
    replay.disabled = true;
    alt.hidden = true;
    screen.hidden = story.hidden = false;
    status.textContent = 'Loading YouTube…';
    try {
      const yt = await youtube();
      if (current !== run || !dialog.open) return;
      const mountPoint = document.createElement('div');
      screen.append(mountPoint);
      timer = setTimeout(fail, 11000);
      player = new yt.Player(mountPoint, {
        width: '100%', height: '100%',
        playerVars: {origin: location.origin, playsinline: 1, rel: 0, controls: 1},
        events: {
          onReady() {
            if (current !== run) return;
            ready = true;
            startClip();
          },
          onError: fail,
          onAutoplayBlocked() {
            if (current !== run || remotePaused) return;
            clearTimeout(timer);
            status.textContent = 'Press play in the video.';
            replay.textContent = 'Play';
          },
          onStateChange({data}) {
            if (current !== run) return;
            clearInterval(guard);
            if (data === yt.PlayerState.ENDED) return done();
            if (data === yt.PlayerState.PAUSED) {
              if (!finished) status.textContent = 'Paused';
              return;
            }
            if (data !== yt.PlayerState.PLAYING) return;
            if (finished || remotePaused) return player.pauseVideo();
            if (inQuest) {
              resumeClip = true;
              return player.pauseVideo();
            }
            clearTimeout(timer);
            status.textContent = 'Playing';
            // Pause just before the API end point to keep the last frame on screen.
            // The player's own endSeconds still backs us up when the tab is throttled.
            guard = setInterval(() => {
              if (current === run && player.getCurrentTime() >= end - 0.18) {
                done();
                player.pauseVideo();
              }
            }, 50);
          }
        }
      });
    } catch { fail(); }
  }
  // Commands may arrive before the YouTube iframe is ready. In that case
  // onReady uses the most recent pause state, without mounting a second iframe.
  dialog.setClipMode = mode => {
    if (!dialog.open) return;
    remotePaused = mode === 'pause';
    if (mode === 'caption') return narrate('Tell the story');
    if (mode === 'play') {
      if (ready) startClip();
      else if (!alt.hidden) mount();
    } else if (ready && !finished) {
      if (remotePaused) {
        clearTimeout(timer);
        clearInterval(guard);
        status.textContent = 'Paused';
        player.pauseVideo();
      } else if (mode === 'resume') {
        status.textContent = 'Resuming…';
        player.playVideo();
      }
    }
  };
  story.onclick = () => dialog.setClipMode('caption');
  replay.onclick = () => dialog.setClipMode('play');
  link.onclick = () => player?.pauseVideo?.();
  get('.film-back').onclick = () => dialog.close();
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); dialog.close(); }
  };
  dialog.onclose = () => {
    dispose();
    dialog.remove();
    onClose?.();
  };
  dialog.showModal();
  if (firstMode === 'caption') narrate('Tell the story');
  else mount();
  return dialog;
}
