'use strict';

// Keep each physical tile on one line. Each player has their own copy.
const tiles = ['At birth', '6 weeks', '6 months', 'Yes', 'No', 'A clinician', 'A travel agent', 'ACWY', 'ABWY'];
const rehearsal = [
  ['How long is 42 days in weeks?', '6 weeks'],
  ['Is a week made up of seven days?', 'Yes'],
  ['Does every month have 31 days?', 'No'],
  ['Who would you visit for a medical checkup?', 'A clinician'],
  ['What are the 1st, 3rd, 23rd and 25th letters of the alphabet?', 'ACWY']
];
const eventDrafts = [
  ['Under the EU label, when can MenQuadfi vaccination begin?', '6 weeks'],
  ['Did MenQuadfi studies include adults aged 65 and over?', 'Yes'],
  ['Do seven years of antibody data guarantee seven years of protection?', 'No'],
  ['Before Umrah, who can review your vaccination history with you?', 'A clinician'],
  ['Which four serogroups does MenQuadfi target?', 'ACWY']
];

const tileCount = tiles.length * 2;
function validTags(list) {
  if (!Array.isArray(list) || list.length !== tileCount) return false;
  const assigned = list.filter(id => id !== null);
  return assigned.every(id => typeof id === 'string' && /^\d{10}$/.test(id))
    && new Set(assigned).size === assigned.length;
}

// The first complete, recognized answer wins. A wrong attempt locks that
// player until their opponent answers. A new attempt needs a new scan.
class Match {
  constructor(questions = rehearsal) {
    this.questions = questions;
    this.reset();
  }
  reset() {
    this.index = 0;
    this.scores = [0, 0];
    this.prepare();
  }
  prepare() {
    this.phase = 'ready';
    this.winner = null;
    this.locked = [false, false];
    this.lastScan = new Map();
  }
  get current() { return this.questions[this.index]; }
  start() {
    if (this.phase === 'ready') this.phase = 'running';
  }
  scan(tags, id, now) {
    if (typeof id !== 'string' || !/^\d{10}$/.test(id)) return;
    const slot = tags.indexOf(id);
    if (slot < 0 || this.phase !== 'running') return;
    // A sticker in range of two neighboring readers is still one tile.
    if (now - (this.lastScan.get(id) ?? -Infinity) < 500) return;
    this.lastScan.set(id, now);
    return this.answer(Math.floor(slot / tiles.length), tiles[slot % tiles.length]);
  }
  answer(player, tile) {
    if (this.phase !== 'running' || this.locked[player]) return;
    if (tile === this.current[1]) {
      this.phase = 'result';
      this.winner = player;
      this.scores[player]++;
      return 'win';
    }
    this.locked[player] = true;
    if (this.locked.every(Boolean)) {
      this.locked.fill(false);
      return 'retry';
    }
  }
  next() {
    if (this.phase !== 'result') return;
    this.prepare();
    if (++this.index === this.questions.length) this.phase = 'finished';
  }
}
if (typeof module !== 'undefined') module.exports = {Match, tiles, validTags, rehearsal, eventDrafts};
