import { countdownText } from './countdown.js';
import { playOpeningSound } from './opening-sound.js';

const byId = id => document.getElementById(id);
const envelope = byId('envelope');
const invitation = byId('invitation');
const openButton = byId('open-invitation');
const music = byId('music');
const musicButton = byId('music-toggle');
const scrollButton = byId('scroll-toggle');
const dialog = byId('rsvp-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let scrolling = false;
let frame = 0;
let previousTime = 0;
let scrollPosition = 0;
let opened = false;

for (let index = 0; index < 12; index++) {
  const petal = document.createElement('span');
  petal.className = 'petal';
  petal.textContent = '🌸';
  petal.style.left = `${(12 + index * 17) % 100}%`;
  petal.style.animationDelay = `${-index * 1.7}s`;
  petal.style.animationDuration = `${11 + index % 5}s`;
  byId('petals').append(petal);
}

function updateCountdown() {
  byId('countdown').textContent = countdownText();
}
updateCountdown();
setInterval(updateCountdown, 1000);

function updateMusicButton() {
  const playing = !music.paused;
  musicButton.classList.toggle('playing', playing);
  musicButton.setAttribute('aria-pressed', String(playing));
  musicButton.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
}
music.addEventListener('play', updateMusicButton);
music.addEventListener('pause', updateMusicButton);
music.addEventListener('error', updateMusicButton);
musicButton.addEventListener('click', async () => {
  if (music.paused) {
    await playMusic();
  } else {
    music.pause();
  }
});

async function playMusic() {
  try {
    if (music.currentTime < 2 || music.currentTime >= 232) music.currentTime = 2;
    await music.play();
  } catch {
    updateMusicButton();
  }
}
music.addEventListener('timeupdate', () => {
  if (music.currentTime >= 232) music.currentTime = 2;
});
music.addEventListener('ended', () => {
  music.currentTime = 2;
  playMusic();
});

function setScrolling(active) {
  scrolling = active;
  cancelAnimationFrame(frame);
  previousTime = 0;
  scrollPosition = window.scrollY;
  scrollButton.classList.toggle('running', active);
  scrollButton.setAttribute('aria-pressed', String(active));
  const label = active ? 'Pause automatic scrolling' : 'Resume automatic scrolling';
  scrollButton.setAttribute('aria-label', label);
  scrollButton.title = label;
  if (active) frame = requestAnimationFrame(scrollFrame);
}

function scrollFrame(time) {
  if (!scrolling) return;
  if (document.hidden) {
    setScrolling(false);
    return;
  }
  if (previousTime) scrollPosition += Math.min(time - previousTime, 50) * 0.03888;
  previousTime = time;
  window.scrollTo(0, scrollPosition);
  const end = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollPosition >= end) {
    setScrolling(false);
    return;
  }
  frame = requestAnimationFrame(scrollFrame);
}

scrollButton.addEventListener('click', () => setScrolling(!scrolling));
for (const event of ['wheel', 'touchstart', 'pointerdown']) {
  window.addEventListener(event, e => {
    const isToggle = e.target instanceof Element && e.target.closest('#scroll-toggle');
    if (scrolling && !isToggle) setScrolling(false);
  }, { passive: true });
}
window.addEventListener('keydown', event => {
  if (scrolling && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(event.key)) {
    setScrolling(false);
  }
});
document.addEventListener('focusin', event => {
  if (scrolling && event.target instanceof Element &&
      event.target.matches('input,textarea,select,[contenteditable="true"]')) setScrolling(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scrolling) setScrolling(false);
});
reducedMotion.addEventListener('change', event => {
  if (event.matches && scrolling) setScrolling(false);
});

function addOpeningDecoration() {
  const burst = document.createElement('div');
  burst.className = 'opening-burst';
  burst.setAttribute('aria-hidden', 'true');
  for (const flower of envelope.querySelectorAll('.cover-flower')) {
    const holder = document.createElement('div');
    holder.className = flower.className + ' opening-flower';
    const image = flower.cloneNode();
    image.removeAttribute('class');
    holder.append(image);
    burst.append(holder);
  }
  for (let index = 0; index < 14; index++) {
    const petal = document.createElement('span');
    const angle = index * Math.PI * 2 / 14;
    petal.className = 'opening-petal';
    petal.textContent = index % 3 ? '❀' : '✧';
    petal.style.setProperty('--dx', `${Math.cos(angle) * (95 + index % 3 * 25)}px`);
    petal.style.setProperty('--dy', `${Math.sin(angle) * (90 + index % 3 * 30)}px`);
    petal.style.setProperty('--turn', `${index * 37}deg`);
    burst.append(petal);
  }
  envelope.querySelector('.cover-card').append(burst);
}

function openInvitation(withMusic = true) {
  if (opened) return;
  opened = true;
  envelope.inert = true;
  document.body.classList.remove('closed');
  invitation.inert = false;
  musicButton.hidden = false;
  scrollButton.hidden = false;
  window.scrollTo(0, 0);
  byId('invitation-heading').focus({ preventScroll: true });
  if (!withMusic) {
    envelope.hidden = true;
    return;
  }
  if (!reducedMotion.matches) addOpeningDecoration();
  envelope.classList.add('opening');
  playOpeningSound();
  playMusic();
  if (!reducedMotion.matches) setScrolling(true);
  if (reducedMotion.matches) envelope.hidden = true;
  else setTimeout(() => {
    envelope.hidden = true;
    envelope.querySelector('.opening-burst')?.remove();
  }, 1750);
}
openButton.addEventListener('click', () => openInvitation());
if (new URLSearchParams(location.search).get('open') === '1') openInvitation(false);

byId('show-rsvp').addEventListener('click', () => {
  setScrolling(false);
  const status = byId('rsvp-form').querySelector('.form-status');
  status.textContent = '';
  status.classList.remove('error');
  dialog.showModal();
  byId('rsvp-name').focus();
});
byId('close-rsvp').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

function attachSubmission(form, endpoint, successMessage) {
  const status = form.querySelector('.form-status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const submit = form.querySelector('[type="submit"]');
    const values = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Sending…';
    try {
      const netlify = form.dataset.submitMode === 'netlify';
      const response = await fetch(netlify ? '/' : endpoint, {
        method: 'POST',
        headers: { 'Content-Type': netlify ? 'application/x-www-form-urlencoded' : 'application/json' },
        body: netlify ? new URLSearchParams(new FormData(form)).toString() : JSON.stringify(values),
        signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) throw new Error('Submission failed');
      form.reset();
      status.textContent = successMessage;
    } catch {
      status.classList.add('error');
      status.textContent = 'Your response could not be saved. Please try again.';
    } finally {
      submit.disabled = false;
    }
  });
}
attachSubmission(byId('rsvp-form'), '/api/rsvp', 'Thank you. Your attendance response has been received privately.');
