'use strict';

const $ = id => document.getElementById(id);
const stage = document.querySelector('main');
const settings = $('settings');
const params = new URLSearchParams(location.search);
const match = new Match(params.has('event') ? eventDrafts : rehearsal);
const station = location.hostname === 'magnet-moments.example' && window.chrome?.webview;
const storageKey = 'magnet-moments-nfc-v1:' + location.pathname.replace(/index\.html$/, '');
let tags = Array(tileCount).fill(null);
let draft, selected, demo = params.has('demo'), notice = '';
let capture = 0, burst = '', timeout, lastDigit = -Infinity;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (validTags(saved)) tags = saved;
} catch { notice = 'Storage unavailable. Export your setup before closing.'; }

function resetBurst() {
  clearTimeout(timeout);
  burst = '';
}

function listen() {
  resetBurst();
  capture++;
  // The Windows host separates simultaneous digit bursts by physical device.
  if (station) station.postMessage({capture, enabled: settings.open || (!demo && match.phase === 'running')});
}

function button(label, fn, id, primary = false) {
  const b = document.createElement('button');
  b.textContent = label;
  b.id = id;
  if (primary) b.className = 'go';
  b.onclick = fn;
  return b;
}

function add(tag, text, css) {
  const el = document.createElement(tag);
  if (css) el.className = css;
  el.textContent = text;
  stage.append(el);
  return el;
}

function render() {
  listen();
  stage.replaceChildren();
  const {phase, index, winner, scores} = match;
  if (phase === 'running') {
    add('h1', match.current[0]);
    return;
  }
  const ready = phase === 'ready', result = phase === 'result';
  const count = tags.filter(Boolean).length;
  const canPlay = demo || count === tileCount;
  if (ready) {
    add('div', demo ? 'Rehearsal · Demo' : (station ? 'R20C · Windows station' : 'NFC · USB reader'), 'eyebrow');
    add('h1', index === 0 ? 'Magnet Moments NFC' : 'Round ' + (index + 1));
    let detail = count + ' of ' + tileCount + ' tiles paired. Assign nine stickers to each player.';
    if (canPlay) detail = 'Round ' + (index + 1) + ' of ' + match.questions.length + ' · Clear both walls before starting.';
    if (demo) detail = 'Tap the left or right half to simulate a win. Keys 1 and 2 answer correctly, Q and P answer incorrectly.';
    add('p', notice || detail);
    notice = '';
    const row = add('div', '', 'row');
    if (canPlay) row.append(button('Start round', () => { match.start(); render(); }, 'start', true));
    row.append(button('Set up tiles', openSetup, 'setup', !canPlay));
    if (!index && !demo) row.append(button('Try demo', () => { demo = true; render(); }, 'demo'));
    if (demo) row.append(button('Exit demo', () => { demo = false; match.reset(); render(); }, 'exitDemo'));
    row.append(button('Full screen', fullscreen, 'full'));
    return;
  }
  if (result) {
    add('h1', 'Player ' + (winner + 1) + ' wins!');
    add('p', 'Correct answer · ' + match.current[1]);
  } else {
    add('h1', scores[0] === scores[1] ? 'Draw' : 'Player ' + (scores[0] > scores[1] ? 1 : 2) + ' wins the match!');
    add('p', 'Final score');
  }
  const scoreboard = add('div', '', 'score');
  scoreboard.innerHTML = 'Player 1 &nbsp; <b>' + scores[0] + '</b> &nbsp; – &nbsp; <b>' + scores[1] + '</b> &nbsp; Player 2';
  const label = !result ? 'New match' : index + 1 === match.questions.length ? 'Final score' : 'Next round →';
  stage.append(button(label, () => {
    if (result) match.next();
    else match.reset();
    render();
  }, 'start', true));
}

const tagLabel = slot => 'Player ' + (slot < tiles.length ? 1 : 2) + ' · ' + tiles[slot % tiles.length];
const cells = [];
for (const player of [0, 1]) {
  const col = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = 'Player ' + (player + 1);
  col.append(heading);
  tiles.forEach((name, i) => {
    const slot = player * tiles.length + i;
    const cell = button(name, () => {
      selected = selected === slot ? -1 : slot;
      listen();
      refresh();
    }, 'tile' + slot);
    cell.className = 'tile';
    cell.append(document.createElement('small'));
    cells.push(cell);
    col.append(cell);
  });
  document.querySelector('.boards').append(col);
}

function refresh(message) {
  cells.forEach((cell, i) => {
    cell.setAttribute('aria-pressed', String(i === selected));
    cell.classList.toggle('paired', !!draft[i]);
    cell.lastChild.textContent = selected === i ? 'Scan now' : draft[i] || 'Unpaired';
  });
  $('remove').disabled = !draft[selected];
  $('message').textContent = message || (selected < 0
    ? draft.filter(Boolean).length + ' of ' + tileCount + ' paired'
    : 'Waiting for ' + tagLabel(selected) + '. Scan the sticker or select the tile again to cancel.');
}
function openSetup() {
  if (settings.open) return;
  if (match.phase === 'running') match.prepare();
  draft = tags.slice();
  selected = -1;
  $('readerMode').textContent = station
    ? 'Windows station · R20C readers are processed separately.'
    : 'R20C · Use 10-digit decimal output. For simultaneous USB scans, use the Windows station.';
  settings.showModal();
  listen();
  refresh();
}
$('close').onclick = () => settings.close();
settings.onclose = render;
$('remove').onclick = () => {
  if (selected < 0) return;
  draft[selected] = null;
  selected = -1;
  listen();
  refresh();
};
$('save').onclick = () => {
  let warning = '';
  try { localStorage.setItem(storageKey, JSON.stringify(draft)); }
  catch { warning = 'Saved for this session only. Export your tile setup before closing.'; }
  tags = draft.slice();
  if (demo) match.reset();
  demo = false;
  notice = warning;
  settings.close();
};
$('backup').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({version:1, tags:draft}, null, 2)], {type:'application/json'}));
  a.download = 'magnet-moments-tiles.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('restore').onclick = () => $('file').click();
$('file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    if (file.size > 8192) throw Error();
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || !validTags(data.tags)) throw Error();
    draft = data.tags;
    selected = -1;
    listen();
    refresh('Imported ' + draft.filter(Boolean).length + ' tiles. Select Save setup to use them.');
  } catch { refresh('Invalid setup file. The existing tiles have been kept.'); }
};

function receive(id) {
  if (settings.open) {
    const old = draft.indexOf(id);
    if (selected < 0) return refresh(old < 0 ? 'Unpaired sticker · ' + id : 'Detected ' + tagLabel(old));
    if (old >= 0 && old !== selected) return refresh('Already assigned to ' + tagLabel(old) + '. Scan a different sticker.');
    const slot = selected;
    draft[slot] = id;
    selected = -1;
    refresh('Paired ' + tagLabel(slot) + ' · ' + draft.filter(Boolean).length + ' of ' + tileCount);
  } else if (!demo) {
    const outcome = match.scan(tags, id, performance.now());
    if (outcome) render();
  }
}

// A browser exposes a single keyboard stream. Never split a mixed burst
// into guessed IDs. The native host delivers complete per-reader IDs instead.
function finishBurst() {
  const code = burst;
  resetBurst();
  if (/^\d{10}$/.test(code)) receive(code);
  else if (code && settings.open) refresh('Incomplete scan. Check the 10-digit format and scan again.');
}
if (station) station.addEventListener('message', e => {
  const data = e.data;
  if (data.capture !== capture) return;
  if (data.interrupted) return pause();
  if (data.setup) return openSetup();
  if (typeof data.id === 'string' && /^\d{10}$/.test(data.id)) receive(data.id);
});
function pause() {
  resetBurst();
  if (!demo && match.phase === 'running') {
    match.prepare();
    notice = 'Round paused. Clear both walls and restart this question.';
    render();
  }
}
// In the Windows app, the foreground form takes keyboard focus for Raw Input.
// The host explicitly notifies us when the whole window loses focus.
if (!station) window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function demoAnswer(player, correct) {
  if (!demo || settings.open || match.phase !== 'running') return;
  const tile = correct ? match.current[1] : tiles.find(name => name !== match.current[1]);
  if (match.answer(player, tile)) render();
}
function fullscreen() {
  if (station) station.postMessage({fullscreen:true});
  else if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (!demo || settings.open) {
    if (/^[0-9]$/.test(key)) {
      e.preventDefault();
      lastDigit = performance.now();
      if (station || (!settings.open && match.phase !== 'running')) return;
      if (burst.length < 11) burst += key;
      clearTimeout(timeout);
      timeout = setTimeout(finishBurst, 120);
      return;
    }
    if (key === 'enter' || key === 'tab') {
      if (burst || performance.now() - lastDigit < 500 || key === 'enter') {
        e.preventDefault();
        if (burst) finishBurst();
        return;
      }
    }
  }
  if (e.repeat || settings.open) return;
  if (key === 's') openSetup();
  if (key === 'f') fullscreen();
  if (key === ' ' && !e.target.closest('button')) { e.preventDefault(); $('start')?.click(); }
  if (demo && ['1','2','q','p'].includes(key)) demoAnswer(['1','q'].includes(key) ? 0 : 1, key === '1' || key === '2');
});
stage.addEventListener('click', e => {
  if (!e.target.closest('button')) demoAnswer(e.clientX < innerWidth / 2 ? 0 : 1, true);
});
let hold;
stage.addEventListener('pointerdown', e => {
  if (!e.target.closest('button')) hold = setTimeout(openSetup, 1800);
});
for (const event of ['pointerup','pointercancel','pointerleave']) stage.addEventListener(event, () => clearTimeout(hold));
render();
if (params.has('setup')) openSetup();
