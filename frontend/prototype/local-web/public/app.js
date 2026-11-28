const root = document.getElementById('jarvis-design');
const app = root.querySelector('.jr-app');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function drawCore(canvas, color, angle, energy) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2 - 6);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const [radius, opacity] of [[238,.15],[220,.33],[188,.18],[150,.32],[121,.12]]) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = radius === 220 ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let tick = 0; tick < 96; tick++) {
    const a = tick * Math.PI / 48;
    const inner = tick % 8 === 0 ? 224 : 231;
    ctx.globalAlpha = tick % 8 === 0 ? .6 : .21;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * 238, Math.sin(a) * 238);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const [radius, start, length, opacity] of [[220,-2.8,.44,.85],[220,.38,.68,.9],[188,1.85,.5,.64],[188,-1.44,.73,.62],[150,-.27,.52,.79]]) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start + angle * .26, start + length + angle * .26);
    ctx.stroke();
  }
  ctx.globalAlpha = .18;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-294, 0);
  ctx.lineTo(-250, 0);
  ctx.moveTo(250, 0);
  ctx.lineTo(294, 0);
  ctx.stroke();

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 158);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.globalAlpha = .18 + energy * .21;
  ctx.fillRect(-158, -158, 316, 316);
  ctx.fillStyle = color;
  for (let ring = 1; ring < 29; ring++) {
    const latitude = (ring / 29 - .5) * Math.PI;
    for (let dot = 0; dot < 62; dot++) {
      const longitude = dot * Math.PI / 31 + ring * .09 + angle;
      const ripple = Math.cos(longitude * 5 + latitude * 8 + angle * 2) * (7 + energy * 12);
      const radius = 116 + ripple;
      const x = radius * Math.cos(latitude) * Math.cos(longitude);
      const y = radius * Math.sin(latitude);
      const z = radius * Math.cos(latitude) * Math.sin(longitude);
      const scale = 1 + z / 580;
      const depth = (z + 130) / 260;
      ctx.globalAlpha = Math.max(.07, Math.min(.95, .12 + depth * .72 + ripple * .016));
      ctx.beginPath();
      ctx.arc(x * scale, (y * .92 + z * .37) * scale, .8 + depth * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const find = (selector) => app.querySelector(selector);
const canvas = find('canvas');
const stateText = find('.jr-state span');
const response = find('.jr-response');
const message = response.querySelector('p');
const form = find('form');
const input = find('input');
const send = find('.jr-send');
const log = find('.jr-log');
const empty = find('.jr-empty');
const timer = find('.jr-timer');
const timerDisplay = timer.querySelector('[role="timer"]');
const colorFields = [...root.querySelectorAll('[data-setting]')];
const colorOutputs = [...root.querySelectorAll('[data-value]')];
let orbColor = '#dedede';
let busy = false;
let frame = 0;
let countdown = 0;
let deadline = 0;

function chosenColors() {
  return Object.fromEntries(colorFields.map((field) => [field.dataset.setting, field.value]));
}

function channels(hex) {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}

function luminance(hex) {
  const [red, green, blue] = channels(hex).map((value) => {
    const fraction = value / 255;
    return fraction <= .04045 ? fraction / 12.92 : ((fraction + .055) / 1.055) ** 2.4;
  });
  return .2126 * red + .7152 * green + .0722 * blue;
}

function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
}

function readable(color) {
  return contrast(color, "#ffffff") >= contrast(color, "#000000") ? "#ffffff" : "#000000";
}

function mix(from, toward, weight) {
  const target = channels(toward);
  const values = channels(from).map((value, index) => Math.round(value + (target[index] - value) * weight));
  return "#" + values.map((value) => value.toString(16).padStart(2, "0")).join("");
}

function updateColors() {
  const colors = chosenColors();
  const { background, orb, accent } = colors;
  const ink = readable(background);
  const surfaceTone = contrast(background, ink) >= 6 ? ink : readable(ink);
  const panel = mix(background, surfaceTone, .05);
  const field = mix(background, surfaceTone, .075);

  function contrasting(color) {
    for (let step = 0; step <= 10; step++) {
      const candidate = mix(color, ink, step / 10);
      if ([background, panel, field].every((surface) => contrast(candidate, surface) >= 4.5)) return candidate;
    }
    return ink;
  }

  const tokens = {
    bg:background, panel, input:field, line:mix(background, ink, .19), ink,
    muted:contrasting(mix(background, ink, .69)),
    orb, "orb-text":contrasting(orb), accent,
    "accent-ink":readable(accent), "accent-text":contrasting(accent)
  };
  Object.entries(tokens).forEach(([name, value]) => app.style.setProperty("--" + name, value));
  colorOutputs.forEach((output) => { output.value = colors[output.dataset.value]; });
  orbColor = orb;
  if (!busy || reduceMotion.matches) drawCore(canvas, orbColor, .65, 0);
}

function restoreColors(saved) {
  if (!saved) return;
  for (const field of colorFields) {
    const color = saved[field.dataset.setting];
    if (/^#[0-9a-f]{6}$/i.test(color)) field.value = color;
  }
  updateColors();
}

function show(text) {
  message.textContent = text;
  response.hidden = false;
}

function record(title, status, icon) {
  empty.hidden = true;
  const entry = document.createElement('li');
  entry.className = 'jr-entry';
  const mark = document.createElement('span');
  mark.className = 'jr-entry-mark';
  const symbol = document.createElement('i');
  symbol.dataset.lucide = icon;
  symbol.setAttribute('aria-hidden', 'true');
  mark.append(symbol);
  const detail = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = title;
  const note = document.createElement('small');
  const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  note.textContent = `${status} · ${time}`;
  detail.append(name, note);
  entry.append(mark, detail);
  log.prepend(entry);
  if (log.children.length > 5) log.lastElementChild.remove();
  globalThis.lucide?.createIcons();
}

function setBusy(active) {
  busy = active;
  send.disabled = active;
  app.dataset.state = active ? 'thinking' : 'idle';
  stateText.textContent = active ? 'Working' : 'Standing by';
  cancelAnimationFrame(frame);
  const start = performance.now();

  function draw(now) {
    const elapsed = (now - start) / 1000;
    drawCore(canvas, orbColor, .65 + elapsed * .65, busy ? .35 : 0);
    if (busy && !reduceMotion.matches) frame = requestAnimationFrame(draw);
  }
  draw(start);
}

async function openCode() {
  setBusy(true);
  try {
    const result = await fetch('/api/open-vscode', { method: 'POST' });
    const { message: reply } = await result.json();
    show(reply);
    record('Open VS Code', result.ok ? 'Completed' : 'Failed', 'terminal');
  } catch {
    show('Jarvis could not reach the local server. Check that it is running and try again.');
    record('Open VS Code', 'Failed', 'terminal');
  } finally {
    setBusy(false);
  }
}

function startTimer(seconds, description) {
  clearInterval(countdown);
  deadline = Date.now() + seconds * 1000;
  timer.hidden = false;
  show(`Focus timer set for ${description}.`);
  record('Focus timer', 'Started', 'timer');

  function updateTimer() {
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const minutes = Math.floor(remaining / 60);
    timerDisplay.textContent = `${minutes}:${String(remaining % 60).padStart(2, '0')}`;
    if (remaining === 0) {
      clearInterval(countdown);
      timer.hidden = true;
      show('Your focus timer finished.');
      record('Focus timer', 'Finished', 'timer');
    }
  }
  updateTimer();
  countdown = setInterval(updateTimer, 250);
}

function runCommand(command) {
  if (busy) return;
  const normalized = command.trim().toLowerCase().replace(/[.!?]$/, '');
  if (/^open (vs ?code|visual studio code)$/.test(normalized)) {
    void openCode();
    return;
  }

  const duration = normalized.match(/^(?:set (?:a )?|start (?:a )?)?(\d+)[ -]+(seconds?|secs?|minutes?|mins?)(?: (?:focus )?timer)?$/)
    ?? normalized.match(/^(?:focus )?timer (\d+)[ -]+(seconds?|secs?|minutes?|mins?)$/);
  if (duration) {
    const amount = Number(duration[1]);
    const inMinutes = duration[2].startsWith('m');
    const seconds = inMinutes ? amount * 60 : amount;
    if (seconds < 1 || seconds > 7200) {
      show('Choose a timer between 1 second and 2 hours.');
      return;
    }
    const unit = inMinutes ? 'minute' : 'second';
    startTimer(seconds, `${amount} ${unit}${amount === 1 ? '' : 's'}`);
    return;
  }
  show('Try “Open VS Code” or “Set a 5-minute timer.”');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const command = input.value.trim();
  if (!command || busy) return;
  input.value = '';
  runCommand(command);
});

for (const button of app.querySelectorAll('[data-command]')) {
  button.addEventListener('click', () => runCommand(button.dataset.command));
}

const preferenceKey = 'jarvis-colors';
try {
  restoreColors(JSON.parse(localStorage.getItem(preferenceKey)));
} catch {
  // The default palette also works if browser storage is disabled.
}
for (const field of colorFields) {
  field.addEventListener('input', updateColors);
  field.addEventListener('change', () => {
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(chosenColors()));
    } catch {
      // Keep the colors applied to the current page.
    }
  });
}

const wave = find('.jr-wave');
[3,6,8,4,9,12,8,15,19,10,17,23,13,20,15,8,13,10,6,9,5,3].forEach((height, index) => {
  const bar = document.createElement('span');
  bar.style.setProperty('--amplitude', `${height}px`);
  bar.style.setProperty('--delay', `${index * -47}ms`);
  wave.append(bar);
});
updateColors();
setBusy(false);
globalThis.lucide?.createIcons();
