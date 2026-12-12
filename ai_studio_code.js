let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playTone(freq, duration = 0.14, type = 'triangle', vol = 0.07) {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function playUnlockChime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
    setTimeout(() => playTone(note, 0.2, 'sine', 0.08), i * 75);
  });
}

const bdayNotes = [
  [392, 320], [392, 180], [440, 450], [392, 450], [523.25, 450], [493.88, 850],
  [392, 320], [392, 180], [440, 450], [392, 450], [587.33, 450], [523.25, 850],
  [392, 320], [392, 180], [783.99, 450], [659.25, 450], [523.25, 450], [493.88, 450], [440, 750],
  [698.46, 320], [698.46, 180], [659.25, 450], [523.25, 450], [587.33, 450], [523.25, 950]
];
let fallbackRunning = false;
let noteIdx = 0;

function startFallbackMelody() {
  if (fallbackRunning) return;
  fallbackRunning = true;
  function nextNote() {
    if (!fallbackRunning) return;
    const [freq, ms] = bdayNotes[noteIdx % bdayNotes.length];
    playTone(freq, (ms / 1000) * 0.9, 'sine', 0.045);
    noteIdx++;
    setTimeout(nextNote, ms);
  }
  nextNote();
}

const bgMusic = document.getElementById('bg-music');
let musicStarted = false;

function ensureMusicPlaying() {
  if (musicStarted) return;
  bgMusic.play().then(() => {
    musicStarted = true;
    fallbackRunning = false;
  }).catch(() => {
    if (bgMusic.error || bgMusic.networkState === 3) {
      musicStarted = true;
      startFallbackMelody();
    }
  });
}

window.addEventListener('DOMContentLoaded', ensureMusicPlaying);
['pointerdown', 'keydown', 'touchstart'].forEach(evt => {
  window.addEventListener(evt, () => {
    if (!musicStarted) {
      bgMusic.play().then(() => {
        musicStarted = true;
        fallbackRunning = false;
      }).catch(() => {
        musicStarted = true;
        startFallbackMelody();
      });
    }
  }, { once: true });
});

function switchScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.getElementById('start-btn').addEventListener('click', () => {
  ensureMusicPlaying();
  playUnlockChime();
  switchScreen('screen-quest');
});

let unlocked = 0;
const totalLevels = 4;

function unlockCard(cardId) {
  const card = document.getElementById(cardId);
  if (card.classList.contains('unlocked')) return;
  card.classList.add('unlocked');
  unlocked++;
  playUnlockChime();
  fireConfetti(50);

  document.getElementById('unlocked-count').textContent = unlocked;
  document.getElementById('xp-count').textContent = unlocked * 250;
  document.getElementById('progress-fill').style.width = (unlocked / totalLevels) * 100 + '%';

  if (unlocked === totalLevels) {
    setTimeout(() => {
      document.getElementById('finale-cta').classList.add('visible');
      fireConfetti(90);
    }, 450);
  }
}

let giftTaps = 3;
document.getElementById('gift-tap-btn').addEventListener('click', () => {
  giftTaps--;
  playTone(440 + (3 - giftTaps) * 100, 0.1);
  if (giftTaps > 0) {
    document.getElementById('gift-tap-status').textContent = `Taps left: ${giftTaps}`;
  } else {
    unlockCard('card-1');
  }
});

let tilesLeft = 4;
window.clearTile = function(btn) {
  if (btn.classList.contains('cleared')) return;
  btn.classList.add('cleared');
  tilesLeft--;
  playTone(520 + (4 - tilesLeft) * 80, 0.1);
  document.getElementById('tile-status').textContent = tilesLeft > 0 ? `${tilesLeft} left` : 'Cleared!';
  if (tilesLeft === 0) setTimeout(() => unlockCard('card-2'), 220);
};

let balloonsLeft = 3;
window.popBalloon = function(el) {
  if (el.classList.contains('popped')) return;
  el.classList.add('popped');
  playTone(640, 0.08, 'square', 0.05);
  balloonsLeft--;
  document.getElementById('balloon-status').textContent = balloonsLeft > 0 ? `${balloonsLeft} left!` : 'Popped!';
  if (balloonsLeft === 0) setTimeout(() => unlockCard('card-3'), 250);
};

let charge = 0;
document.getElementById('charge-btn').addEventListener('click', () => {
  charge = Math.min(100, charge + 25);
  playTone(300 + charge * 4, 0.1);
  document.getElementById('charge-fill').style.width = charge + '%';
  document.getElementById('charge-btn').textContent = `⚡ Charge! (${charge}%)`;
  if (charge >= 100) setTimeout(() => unlockCard('card-4'), 200);
});

document.getElementById('go-finale-btn').addEventListener('click', () => switchScreen('screen-finale'));

let cakeBlown = false;
document.getElementById('cake-btn').addEventListener('click', () => {
  if (cakeBlown) return;
  cakeBlown = true;
  document.getElementById('cake-btn').textContent = '🍰✨';
  document.getElementById('cake-prompt').textContent = 'Wish sent to the universe! 🎉';
  document.getElementById('final-letter').classList.add('visible');
  playUnlockChime();
  fireConfetti(140);
});

const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

window.fireConfetti = function(count = 70) {
  const colors = ['#ff6b6b', '#ffd166', '#4ecdc4', '#a882ff', '#ffffff'];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 100,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 8
    });
  }
};

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter(p => p.y < canvas.height + 30);
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  });
  requestAnimationFrame(animateConfetti);
}
animateConfetti();