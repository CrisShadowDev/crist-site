// CRIST — site player.
// The Phantom archive (the last release: Brother, Matrix, Enemy) runs as a
// site-wide playlist behind a floating dock. Browsers block sound autoplay
// until the first interaction, so the player attempts autoplay on load and,
// if refused, starts on the first tap or click anywhere. Position and track
// are kept in sessionStorage so moving between pages resumes where the
// music left off. Unholy is separate: a pre-release instrumental on the
// Music page, tap-to-play only, never part of the playlist.

interface ArchiveTrack {
  title: string;
  src: string;
  cover: string;
  length: string;
}

const TRACKS: ArchiveTrack[] = [
  { title: 'Brother', src: '/audio/phantom-brother.mp3', cover: '/covers/phantom-brother.png', length: '2:42' },
  { title: 'Matrix', src: '/audio/phantom-matrix.mp3', cover: '/covers/phantom-matrix.png', length: '3:36' },
  { title: 'Enemy', src: '/audio/phantom-enemy.mp3', cover: '/covers/phantom-enemy.png', length: '3:59' },
];

const STORE_KEY = 'crist-phantom-player';

interface SavedState {
  index: number;
  time: number;
  playing: boolean;
}

function loadState(): SavedState {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedState;
      if (typeof parsed.index === 'number' && parsed.index >= 0 && parsed.index < TRACKS.length) {
        return {
          index: parsed.index,
          time: typeof parsed.time === 'number' ? parsed.time : 0,
          playing: parsed.playing !== false,
        };
      }
    }
  } catch {
    /* storage unavailable — fall through to defaults */
  }
  return { index: 0, time: 0, playing: true };
}

const ICON_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
const ICON_PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const ICON_PREV = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h2.5v16H6zM20 4.5v15L9.5 12z"/></svg>';
const ICON_NEXT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 4H18v16h-2.5zM4 4.5v15L14.5 12z"/></svg>';

const state = loadState();
// True when the browser refused autoplay and we are waiting for the
// visitor's first interaction to start the music.
let blocked = false;

const audio = new Audio();
audio.preload = 'metadata';

const dock = document.createElement('div');
dock.className = 'player-dock';
dock.innerHTML = `
  <img class="player-cover" alt="" />
  <div class="player-info">
    <span class="player-title"></span>
    <span class="player-sub">Phantom — the last release</span>
  </div>
  <div class="player-controls">
    <button class="player-btn small" data-act="prev" aria-label="Previous track">${ICON_PREV}</button>
    <button class="player-btn toggle" data-act="toggle" aria-label="Play or pause the Phantom archive">${ICON_PLAY}</button>
    <button class="player-btn small" data-act="next" aria-label="Next track">${ICON_NEXT}</button>
  </div>`;
document.body.appendChild(dock);

const coverEl = dock.querySelector<HTMLImageElement>('.player-cover');
const titleEl = dock.querySelector<HTMLElement>('.player-title');
const subEl = dock.querySelector<HTMLElement>('.player-sub');
const toggleBtn = dock.querySelector<HTMLButtonElement>('[data-act="toggle"]');

function saveState() {
  try {
    const snapshot: SavedState = {
      index: state.index,
      time: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      playing: state.playing,
    };
    sessionStorage.setItem(STORE_KEY, JSON.stringify(snapshot));
  } catch {
    /* storage unavailable — playback continues without resume */
  }
}

function render() {
  const track = TRACKS[state.index];
  if (coverEl) coverEl.src = track.cover;
  if (titleEl) titleEl.textContent = track.title;
  if (toggleBtn) toggleBtn.innerHTML = state.playing && !blocked ? ICON_PAUSE : ICON_PLAY;
  if (subEl) {
    subEl.textContent = blocked
      ? 'Phantom — tap anywhere to begin'
      : 'Phantom — the last release';
  }
  dock.classList.toggle('is-playing', state.playing);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: 'Phantom',
      album: 'The Archive — the last release',
      artwork: [{ src: track.cover, sizes: '576x576', type: 'image/png' }],
    });
  }
  document.querySelectorAll<HTMLElement>('[data-play-track]').forEach((el) => {
    const idx = Number(el.dataset.playTrack);
    const current = idx === state.index;
    el.innerHTML = current && state.playing && !blocked ? ICON_PAUSE : ICON_PLAY;
    el.closest('.track-row')?.classList.toggle('is-current', current);
  });
}

function loadTrack(index: number, atTime = 0) {
  state.index = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
  audio.src = TRACKS[state.index].src;
  if (atTime > 0) {
    const seek = () => {
      try { audio.currentTime = atTime; } catch { /* not ready */ }
      audio.removeEventListener('loadedmetadata', seek);
    };
    audio.addEventListener('loadedmetadata', seek);
  }
  render();
}

function armGestureStart() {
  const start = (event: Event) => {
    // Taps on the player controls themselves are handled by their own
    // click handlers (also valid gestures) — don't double-start here.
    const target = event.target as HTMLElement | null;
    if (target && target.closest('.player-dock, .unholy-player, .row-play')) return;
    window.removeEventListener('pointerdown', start);
    window.removeEventListener('keydown', start);
    if (state.playing) void attemptPlay();
  };
  window.addEventListener('pointerdown', start);
  window.addEventListener('keydown', start);
}

async function attemptPlay() {
  try {
    await audio.play();
    blocked = false;
  } catch {
    // Autoplay refused: wait for the visitor's first interaction.
    blocked = true;
    armGestureStart();
  }
  render();
  saveState();
}

function playTrack(index: number) {
  stopUnholy();
  if (index !== state.index) loadTrack(index, 0);
  state.playing = true;
  void attemptPlay();
}

function togglePlaylist() {
  if (blocked) {
    // The click itself is the gesture the browser was waiting for.
    blocked = false;
    state.playing = true;
    void attemptPlay();
    return;
  }
  if (state.playing) {
    state.playing = false;
    audio.pause();
    render();
    saveState();
  } else {
    playTrack(state.index);
  }
}

dock.addEventListener('click', (event) => {
  const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'toggle') togglePlaylist();
  if (act === 'prev') playTrack(state.index - 1);
  if (act === 'next') playTrack(state.index + 1);
});

audio.addEventListener('ended', () => playTrack(state.index + 1));
audio.addEventListener('play', () => { if (blocked) { blocked = false; render(); } });
audio.addEventListener('pause', () => {
  if (blocked) { saveState(); return; }
  // Keep the dock honest if playback is paused outside our controls
  // (media keys, OS), but not when the pause is just a track ending or
  // Unholy taking over (both manage state themselves).
  const atEnd = audio.duration > 0 && audio.currentTime >= audio.duration - 0.3;
  const unholyTookOver = unholyAudio !== null && !unholyAudio.paused;
  if (state.playing && !atEnd && !unholyTookOver) {
    state.playing = false;
    render();
  }
  saveState();
});
window.setInterval(() => { if (state.playing) saveState(); }, 2500);
window.addEventListener('pagehide', saveState);

// Archive rows on the Music page jump the playlist to that track.
document.querySelectorAll<HTMLElement>('[data-play-track]').forEach((el) => {
  el.addEventListener('click', () => {
    const idx = Number(el.dataset.playTrack);
    if (idx === state.index) togglePlaylist();
    else playTrack(idx);
  });
});

/* ---------- Unholy: pre-release instrumental, tap-to-play only ---------- */

const unholyAudio = document.getElementById('unholy-audio') as HTMLAudioElement | null;
const unholyToggle = document.getElementById('unholy-toggle') as HTMLButtonElement | null;
const unholyFill = document.getElementById('unholy-progress-fill') as HTMLElement | null;
const unholyTime = document.getElementById('unholy-time') as HTMLElement | null;

function fmt(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function renderUnholy() {
  if (!unholyToggle || !unholyAudio) return;
  const playing = !unholyAudio.paused && !unholyAudio.ended;
  unholyToggle.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
  unholyToggle.setAttribute('aria-label', playing ? 'Pause Unholy' : 'Play Unholy, pre-release instrumental');
  if (unholyTime) {
    unholyTime.textContent = unholyAudio.ended
      ? fmt(unholyAudio.duration)
      : `${fmt(unholyAudio.currentTime)} / ${fmt(unholyAudio.duration)}`;
  }
}

function stopUnholy() {
  if (unholyAudio && !unholyAudio.paused) unholyAudio.pause();
}

if (unholyAudio && unholyToggle) {
  unholyToggle.innerHTML = ICON_PLAY;
  unholyToggle.addEventListener('click', () => {
    if (unholyAudio.paused || unholyAudio.ended) {
      // Choosing Unholy stills the archive playlist.
      state.playing = false;
      audio.pause();
      render();
      saveState();
      void unholyAudio.play();
    } else {
      unholyAudio.pause();
    }
  });
  unholyAudio.addEventListener('timeupdate', () => {
    if (unholyFill && unholyAudio.duration > 0) {
      unholyFill.style.width = `${(unholyAudio.currentTime / unholyAudio.duration) * 100}%`;
    }
    renderUnholy();
  });
  unholyAudio.addEventListener('loadedmetadata', renderUnholy);
  unholyAudio.addEventListener('play', renderUnholy);
  unholyAudio.addEventListener('pause', renderUnholy);
  unholyAudio.addEventListener('ended', () => {
    if (unholyFill) unholyFill.style.width = '0%';
    renderUnholy();
  });
}

/* ---------- init ---------- */
loadTrack(state.index, state.time);
render();
if (state.playing) void attemptPlay();
