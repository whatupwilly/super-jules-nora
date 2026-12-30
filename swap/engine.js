// In a live round, each toy is either in a hand or on the board.
// Once settled, offers are just the two pictures of what was on the board.
(() => {
  'use strict';
  const LIMIT = 4;

  class SwapGame {
    constructor(mode, items, random = Math.random) {
      if (mode !== 'friend' && mode !== 'solo') throw new Error('Unknown game mode');
      if (!Array.isArray(items) || !items.length) throw new Error('Missing toys');
      this.values = new Map();
      for (const {id, value} of items) {
        if (typeof id !== 'string' || !id || this.values.has(id) || ![1, 2, 3].includes(value)) {
          throw new Error('Each toy needs a unique id and a value of 1, 2 or 3');
        }
        this.values.set(id, value);
      }
      this.mode = mode;
      this.random = random;
      this.hands = [[...this.values.keys()], [...this.values.keys()]];
      this.round = 0;
      this.trades = 0;
      this._start();
    }

    _start() {
      this.round++;
      this.starter = this.mode === 'friend' ? (this.round - 1) % 2 : 0;
      this.turn = this.starter;
      this.ready = [false, false];
      this.offers = [[], []];
      this.status = 'playing';
      this.event = 'start';
      if (this.mode === 'solo') {
        // Limit the computer to offers the player can match in four slots.
        this.ceiling = this.hands[0].map(id => this.values.get(id))
          .sort((a, b) => b - a).slice(0, LIMIT).reduce((sum, n) => sum + n, 0);
        const choices = this.hands[1].filter(id => this.values.get(id) <= this.ceiling);
        this._cpuAdd(choices.length ? choices : this.hands[1]);
      }
    }

    _cpuAdd(choices) {
      const id = choices[Math.floor(this.random() * choices.length)];
      const [toy] = this.hands[1].splice(this.hands[1].indexOf(id), 1);
      this.offers[1].push(toy);
    }

    _value(side) {
      return this.offers[side].reduce((sum, id) => sum + this.values.get(id), 0);
    }

    can(action) {
      if (this.status !== 'playing') return false;
      const other = 1 - this.turn;
      const mine = this.offers[this.turn].length;
      const theirs = this.offers[other].length;
      switch (action) {
        case 'decline': return true;
        case 'send': return this.mode === 'friend' && mine > 0 && !this.ready[other];
        case 'trade': return mine > 0 && theirs > 0;
        case 'more': return mine > 0 && theirs > 0 && theirs < LIMIT && this.hands[other].length > 0;
        default: return false;
      }
    }

    add(id) {
      const hand = this.hands[this.turn], offer = this.offers[this.turn];
      const index = hand.indexOf(id);
      if (this.status !== 'playing' || index < 0 || offer.length >= LIMIT) return false;
      offer.push(hand.splice(index, 1)[0]);
      this.ready.fill(false);
      this.event = 'add';
      return true;
    }

    remove(index) {
      const offer = this.offers[this.turn];
      if (this.status !== 'playing' || !Number.isInteger(index) || index < 0 || index >= offer.length) return false;
      this.hands[this.turn].push(offer.splice(index, 1)[0]);
      this.ready.fill(false);
      this.event = 'remove';
      return true;
    }

    send() {
      if (!this.can('send')) return false;
      this.turn = 1 - this.turn;
      this.event = 'send';
      return true;
    }

    more() {
      if (!this.can('more')) return false;
      this.ready.fill(false);
      if (this.mode === 'friend') {
        this.turn = 1 - this.turn;
        this.event = 'more';
      } else if (this._value(0) < this._value(1)) {
        this.event = 'cpuMore';
      } else {
        // One star beyond the player's offer leaves room to negotiate.
        const budget = Math.min(this.ceiling, this._value(0) + 1) - this._value(1);
        const choices = this.hands[1].filter(id => this.values.get(id) <= budget);
        if (choices.length) this._cpuAdd(choices);
        this.event = choices.length ? 'cpuAdd' : 'cpuLimit';
      }
      return true;
    }

    trade() {
      if (!this.can('trade')) return false;
      if (this.mode === 'solo') {
        // If even the cheapest toy is out of reach, accept the player's best offer.
        if (this._value(0) < Math.min(this.ceiling, this._value(1))) {
          this.event = 'cpuMore';
          return true;
        }
      } else {
        this.ready[this.turn] = true;
        if (!this.ready[1 - this.turn]) {
          this.turn = 1 - this.turn;
          this.event = 'ready';
          return true;
        }
      }
      this.ready.fill(true);
      this.trades++;
      this.hands[0].push(...this.offers[1]);
      this.hands[1].push(...this.offers[0]);
      this.status = this.event = 'traded';
      return true;
    }

    decline() {
      if (!this.can('decline')) return false;
      this.ready.fill(false);
      this.hands[0].push(...this.offers[0]);
      this.hands[1].push(...this.offers[1]);
      this.status = this.event = 'declined';
      return true;
    }

    next() {
      if (this.status === 'playing') return false;
      this._start();
      return true;
    }
  }

  if (typeof window !== 'undefined') window.SwapGame = SwapGame;
  if (typeof module !== 'undefined' && module.exports) module.exports = SwapGame;
})();
