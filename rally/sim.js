// Rally Rush match logic. Court coordinates are shared by both players.
// The near side is +Z. Heights and flight times are independent of frame rate.
(function (global) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const side = i => i === 0 ? 1 : -1;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const energy = (p, amount) => { p.energy = clamp(p.energy + amount, 0, 100); };
  const shot = k => k.drop ? 'drop' : k.lob ? 'lob' : k.slice ? 'slice' :
    k.flat ? 'flat' : k.hit ? 'topspin' : '';
  const isPower = type => type === 'star' || type === 'super';
  const TOSS = .9, AIM = .9, BLOCK = .20, BALL_RADIUS = .13, REACH = 1.65;

  // Horizontal speed, rise above the chord, side spin, bounce height,
  // bounce duration and retained horizontal speed.
  const strokes = {
    serve:   [16, 1.3,  0,   1.38, .74, .62],
    topspin: [16, 1.95, 0,   1.66, .70, .64],
    flat:    [19, 1.18, 0,   1.10, .62, .69],
    slice:   [15, 1.45, 1.1,  .84, .58, .60],
    drop:    [13, 1.35, .25,  .64, .48, .29],
    lob:     [12, 5.9,  .15, 1.96, .86, .46],
    star:    [24, 1.0,  0,   1.08, .61, .61],
    fox:     [33,  .9,  0,   1.16, .54, .60],
    bunny:   [24, 1.4,  0,   3.75, .90, .49],
    panda:   [27,  .9,  0,    .86, .55, .59],
    cat:     [26, 1.3,  2.1, 1.33, .66, .59]
  };
  const levels = {
    easy:   {speed:4.8, wait:.31, error:1.34, aim:2.9, pace:.84, skill:.26},
    normal: {speed:6.0, wait:.21, error: .85, aim:4.1, pace:.97, skill:.54},
    hard:   {speed:7.4, wait:.12, error: .46, aim:4.6, pace:1.07, skill:.83}
  };

  function player(hero) {
    return {hero, energy:35, racket:3, x:0, z:0, run:0, charge:0, swing:0,
      side:-1, dash:0, serve:false, win:false, lose:false, super:false, impact:null,
      ready:false, toss:0, power:false, target:null, stroke:'', cooldown:0,
      recent:10, dashBonus:false, buffered:0, previous:{}};
  }

  function path(f, seconds) {
    const t = Math.min(1, seconds / f.duration), arc = 4 * t * (1 - t);
    return {
      x:mix(f.x, f.end.x, t) + f.curve * arc,
      y:mix(f.y, BALL_RADIUS, t) + f.rise * arc,
      z:mix(f.z, f.end.z, t)
    };
  }

  // A low shot from close to the net still has to clear the tape.
  function flight(ball, end, stats, pace, bend) {
    const [speed, rise, spin, rebound, duration, retention] = stats;
    const time = Math.max(.34, distance(ball, end) / (speed * pace));
    const t = ball.z / (ball.z - end.z);
    const minRise = (1.29 - mix(ball.y, BALL_RADIUS, t)) / (4 * t * (1 - t));
    const curve = bend * spin;
    const dx = end.x - ball.x, dz = end.z - ball.z;
    const travel = duration * retention / time;
    return {
      x:ball.x, y:ball.y, z:ball.z, end, duration:time,
      rise:Math.max(rise, minRise), curve, elapsed:0,
      next:{x:end.x, y:BALL_RADIUS, z:end.z, duration, rise:rebound,
        end:{x:end.x + (dx - 1.4 * curve) * travel, z:end.z + dz * travel},
        curve:-.2 * curve, elapsed:0}
    };
  }

  class TennisMatch {
    static get speeds() { return [60, 80, 100]; }
    static speedPercent(value) {
      return TennisMatch.speeds.includes(Number(value)) ? Number(value) : 80;
    }

    constructor(options = {}, onEvent = () => {}) {
      const {heroes = ['fox', 'bunny'], mode = 'cpu', difficulty = 'normal',
        format = 'quick', random = Math.random} = options;
      this.players = heroes.map(player);
      this.cpu = mode === 'cpu' ? levels[difficulty] || levels.normal : null;
      this.speed = TennisMatch.speedPercent(options.speed);
      this.format = format;
      this.limit = format === 'classic' ? 4 : format === 'long' ? 11 : 7;
      this.random = random;
      this.onEvent = onEvent;
      this.score = [0, 0];
      this.points = [0, 0];
      this.server = 0;
      this.ball = {};
      this.bestRally = 0;
      this.resetPoint();
    }

    emit(type, i, details) {
      const {x, y, z} = this.ball;
      this.onEvent({type, player:i, x, y, z, ...details});
    }

    resetPoint() {
      this.phase = 'serve';
      this.rally = this.timer = 0;
      this.winner = this.aim = this.star = this.landing = this.slow = this.flight = null;
      this.reason = '';
      const total = this.points[0] + this.points[1];
      this.server = this.format === 'classic' ? 0 : Math.floor(total / 2) % 2;
      this.box = total % 2 ? -1 : 1;
      this.players.forEach((p, i) => {
        const serve = this.server === i;
        Object.assign(p, player(p.hero), {energy:p.energy, racket:p.racket || 3,
          previous:p.previous, serve, x:side(i) * this.box * (serve ? 1.35 : 2.1),
          z:side(i) * (serve ? 9.1 : 8.55)});
      });
      const p = this.players[this.server];
      Object.assign(this.ball, {x:p.x - .65 * side(this.server), y:1, z:p.z - .35 * side(this.server),
        hero:p.hero, owner:this.server, type:'serve', bounces:0});
      if (this.cpu && this.server === 1) {
        this.plan = {delay:.65 + this.random() * .35, release:.34 + this.random() * .26,
          x:2 * this.random() - 1, z:0};
      }
    }

    step(dt, inputs = []) {
      // Subdivide long frames to keep narrow volleys and bounce checks reliable.
      const n = Math.ceil(dt * 120);
      for (let j = 0; j < n && this.phase !== 'over'; ++j) {
        const keys = [inputs[0] || {}, this.cpu ? this.computer() : inputs[1] || {}];
        this.tick(dt / n, keys);
        for (let i=0; i<2; ++i) {
          const k = keys[i];
          this.players[i].previous = {shot:shot(k), power:k.power, dash:k.dash};
        }
      }
    }

    tick(dt, keys) {
      this.timer += dt;
      if (this.phase === 'point') {
        if (this.timer >= 1.65) {
          if (this.finished) {
            this.phase = 'over';
            this.emit('over', this.winner);
          } else {
            this.resetPoint();
            this.emit('ready', this.server);
          }
        }
        return;
      }
      if (this.phase === 'aim') {
        this.steer(dt, keys[this.aim.player]);
        return;
      }

      const receiver = 1 - this.ball.owner, p = this.players[receiver];
      this.slow = null;
      if (this.phase === 'rally' && keys[receiver].slow && p.energy > 0 && !p.power) {
        energy(p, -30 * dt);
        this.slow = receiver;
      }
      // Only flight and CPU reactions use the speed setting. Human movement,
      // serving, power aiming and between-point delays stay in real time.
      const rate = this.speed / 100;
      const elapsed = this.slow === null ? dt : dt * .37;
      for (let i=0; i<2; ++i) {
        const q = this.players[i];
        const d = i === receiver ? dt : elapsed;
        if (q.swing) {
          q.swing += d * 2.35;
          if (q.swing >= 1) {
            q.swing = 0;
            q.super = false;
            q.impact = null;
          }
        }
        q.cooldown = Math.max(0, q.cooldown - d);
        q.ready = false;
      }
      if (this.phase === 'serve') {
        this.move(receiver, keys[receiver], dt);
        this.serve(dt, keys[this.server]);
        return;
      }

      const hitter = this.ball.owner, k = keys[hitter];
      // Keeping a shot held preserves its aim across the follow-through.
      // Recover to the middle in that case so aiming doesn't run you off court.
      const recovery = this.cpu && hitter === 1 ? elapsed * rate : elapsed;
      if (shot(k)) this.move(hitter, k, recovery, {x:0, z:7.3 * side(hitter)}, 4.2);
      else this.move(hitter, k, recovery);
      this.advance(elapsed * rate);
      if (this.phase !== 'rally') return;
      this.receive(receiver, keys[receiver], this.cpu && receiver === 1 ? dt * rate : dt);
    }

    move(i, k, dt, target, speed) {
      const p = this.players[i], dir = side(i);
      let x = target ? target.x - p.x : k.x || 0;
      let z = target ? target.z - p.z : k.z || 0;
      const dist = Math.hypot(x, z);
      const step = (speed || 7.4) * dt;
      const frac = target ? Math.min(1, step / Math.max(.001, dist)) : step / Math.max(1, dist);
      p.x = clamp(p.x + frac*x, -5.8, 5.8);
      p.z = dir * clamp(dir * (p.z + frac*z), 1.1, 9.8);
      p.run = mix(p.run, Math.min(1, dist * (target ? 3 : 1)), Math.min(1, dt * 18));
    }

    serve(dt, k) {
      const i = this.server, p = this.players[i];
      if (!p.toss && (!shot(k) || p.previous.shot)) return;
      if (!p.toss) {
        this.autoToss = false;
        this.emit('toss', i);
      }
      p.toss = Math.min(1, p.toss + dt / TOSS);
      if (!shot(k) && p.toss < .19) this.autoToss = true;
      p.charge = 1 - Math.abs(2 * p.toss - 1);
      this.ball.x = p.x + mix(-.65, .9, Math.min(1, 2 * p.toss)) * side(i);
      this.ball.y = 1 + 8.1 * p.toss * (1 - p.toss);
      p.target = this.target(i, k, 'serve');
      if ((this.autoToss ? p.toss >= .65 : !shot(k)) || p.toss >= .86) {
        p.serve = false;
        p.toss = 0;
        this.strike(i, 'serve', p.target, p.charge > .84);
      }
    }

    target(i, k, type) {
      // Lifting an aiming finger releases both the shot and the direction.
      // Keep its last target through the serve toss or buffered return.
      const p = this.players[i];
      if (p.target && !shot(k) && !k.x && !k.z) return p.target;
      const dir = -side(i), x = clamp(k.x || 0, -1, 1), z = clamp(k.z || 0, -1, 1);
      if (type === 'serve') {
        const diagonal = dir * this.box;
        const width = 1.75 + .57 * p.charge;
        return {x:diagonal * 2.35 + x * width, z:dir * 4.55 + .65 * z};
      }
      const center = type === 'drop' ? 2.3 : type === 'lob' ? 7.85 : 6.55;
      const depth = clamp(center + dir * z * (type === 'drop' ? .9 : 2), 1.55, 8.55);
      // As rallies heat up, unsteered shots alternate wider angles.
      const angle = clamp((this.rally - 6) * .67, 0, 4.65);
      const cross = this.rally % 4 < 2 ? -angle : angle;
      return {x:x ? 4.42*x : cross || -.3 * p.x, z:dir * depth};
    }

    advance(dt) {
      const f = this.flight;
      f.elapsed += dt;
      Object.assign(this.ball, path(f, f.elapsed));
      if (f.elapsed < f.duration) return;
      this.ball.bounces++;
      this.emit('bounce', this.ball.owner);
      if (!f.next) {
        this.point(this.ball.owner, this.rally === 1 ? 'Ace' : 'Double bounce');
        return;
      }
      this.flight = f.next;
      this.landing = null;
      this.advance(f.elapsed - f.duration);
    }

    // The marker is the best playable spot, including a volley on a high lob.
    intercept(i) {
      const f = this.flight, end = f.end, after = f.next;
      const goal = this.ball.type === 'serve' ? path(after, after.duration * .47) :
        path(f, f.duration * .91);
      const front = Math.min(9.3, side(i) * end.z + .25);
      return {x:clamp(goal.x, -5.6, 5.6),
        z:side(i) * clamp(Math.min(front + 3.8, Math.abs(goal.z) + .83), 1.35, 9.3)};
    }

    atLanding(i) {
      if (!this.landing) return false;
      const p = this.players[i], behind = (this.landing.z - p.z) * side(i);
      // Leave a small margin for movement between the bounce and next tick.
      return behind <= .7 && Math.hypot((this.landing.x - p.x) / 1.45, behind / 1.25) <= 1;
    }

    receive(i, k, dt) {
      const p = this.players[i], b = this.ball, ai = this.cpu && i === 1;
      p.recent += dt;
      p.buffered = Math.max(0, p.buffered - dt);
      if (shot(k) && shot(k) !== p.previous.shot) p.recent = 0;
      if (shot(k)) {
        p.stroke = shot(k);
        p.buffered = .32;
        p.charge = Math.min(1, p.charge + dt / .73);
      } else {
        p.charge = Math.max(0, p.charge - dt * 1.65);
      }
      if (k.power && (this.star && p.energy >= 25 || p.energy >= 100)) p.power = true;
      if (k.dash && !p.previous.dash && !p.cooldown) {
        const f = this.flight;
        const eta = f.next ? f.duration - f.elapsed + (b.type === 'serve' ? .24 : 0) : 0;
        p.dashBonus = eta < .55 * (ai ? 1 : this.speed / 100);
        p.dash = 1;
        p.cooldown = .76;
        p.buffered = .62;
        p.stroke = shot(k) || 'topspin';
        p.recent = 0;
        p.dashTarget = this.contact;
        if (!p.dashBonus) energy(p, -10);
        this.emit('dash', i, {x:p.x, y:.2, z:p.z, perfect:p.dashBonus});
      }

      const prepared = p.buffered > 0 || p.power;
      if (prepared) {
        const x = b.z * side(i) > 0 ? b.x : this.contact.x;
        p.side = x > p.x ? -side(i) : side(i);
      }
      if (p.dash > 0) {
        this.move(i, k, dt, p.dashTarget, 21);
        p.dash = Math.max(0, p.dash - dt / .24);
      } else if (p.power && p.energy >= 100) {
        this.move(i, k, dt, this.contact, 18);
      } else if (ai) {
        this.move(i, k, dt, this.plan.goal, this.cpu.speed);
      } else if (prepared) {
        // Once a shot is held the stick aims. Short footwork remains assisted.
        const goal = this.star && p.power ? this.star : this.contact;
        const speed = p.power ? 6.8 : this.cpu === levels.easy ? 5.2 : 3.9;
        this.move(i, k, dt, goal, speed);
      } else {
        this.move(i, k, dt);
      }
      p.target = prepared ? this.target(i, k, p.stroke) : null;
      const behind = (b.z - p.z) * side(i);
      const reach = p.dash || p.power ? 2.02 : REACH;
      p.ready = side(i) * b.z > .28 && b.y <= (p.power || this.star ? 3.3 : 2.34) &&
        (b.type !== 'serve' || b.bounces > 0) && behind <= .89 &&
        Math.hypot((b.x - p.x) / reach, behind / 1.45) <= 1;
      if (!p.ready) return;
      // A human already covering the bounce can return without a button.
      // After it bounces, allow a late catch anywhere still in racket reach.
      // Don't chase the ball or reuse a previous shot on the player's behalf.
      if (!prepared) {
        if (ai || (!b.bounces && !this.atLanding(i))) return;
        p.stroke = 'topspin';
        p.target = this.target(i, k, p.stroke);
        p.charge = .4;
      }

      const perfect = prepared && p.recent <= BLOCK;
      if (isPower(b.type)) {
        if (perfect) {
          this.emit('block', i);
          energy(p, 15);
        } else {
          p.racket = Math.max(0, p.racket - (b.type === 'super' && b.hero === 'panda' ? 2 : 1));
          this.emit('damage', i);
          if (!p.racket) {
            this.point(1 - i, 'Racket break');
            return;
          }
          p.charge = 0;
        }
      }
      if (p.dashBonus && p.cooldown > .17) energy(p, 15);
      if (p.power && (p.energy >= 100 || this.star && p.energy >= 25 && distance(this.star, p) <= 2.2)) {
        const type = p.energy >= 100 ? 'super' : 'star';
        energy(p, type === 'super' ? -100 : -25);
        this.aim = {x:0, z:-side(i)*6.7, time:1, type, player:i};
        this.star = this.slow = p.target = null;
        p.super = type === 'super';
        p.charge = 1;
        this.phase = 'aim';
        this.emit('aim', i, {shot:type});
      } else {
        this.strike(i, p.stroke || 'topspin', p.target, perfect);
      }
    }

    steer(dt, k) {
      const a = this.aim, i = a.player, p = this.players[i];
      a.time = Math.max(0, a.time - dt / AIM);
      a.x = clamp(a.x + (k.x || 0) * dt * 8.5, -4.72, 4.72);
      a.z = -side(i) * clamp(-side(i) * (a.z + (k.z || 0) * dt * 7), 1.55, 8.72);
      if (!a.time || (a.time < .85 && shot(k) && !p.previous.shot)) {
        this.strike(i, a.type, {x:a.x, z:a.z}, true);
      }
    }

    strike(i, type, end, perfect) {
      const b = this.ball, p = this.players[i], dir = side(i);
      const charge = p.charge;
      const power = isPower(type);
      const stats = strokes[type === 'super' ? p.hero : type];
      const heat = clamp((this.rally - 6) * .035, 0, .34);
      const bonus = perfect ? type === 'serve' ? .28 : .07 : 0;
      const pace = (i === 1 && this.cpu ? this.cpu.pace : 1) *
        (power ? 1 : .82 + .26 * charge + bonus + heat);
      if (!power) energy(p, 7 + 12 * charge + (perfect ? 6 : 0));
      if (power) b.y = Math.max(b.y, 2.35);
      p.side = b.x > p.x ? -dir : dir;
      p.impact = {x:Math.abs(b.x-p.x), y:b.y, z:(p.z-b.z)*dir, type};
      p.swing = .27;
      p.charge = p.dash = p.buffered = 0;
      p.recent = 10;
      p.ready = p.power = p.dashBonus = false;
      p.target = this.aim = this.star = this.slow = null;
      this.phase = 'rally';
      this.rally++;
      this.bestRally = Math.max(this.rally, this.bestRally);
      Object.assign(b, {type, owner:i, hero:p.hero, bounces:0});
      this.landing = end;
      this.flight = flight(b, end, stats, pace, end.x >= 0 ? -1 : 1);
      this.contact = this.intercept(1 - i);
      this.emit('hit', i, {shot:type, perfect, charge});
      if (type === 'lob' || (!power && charge < .32 && !perfect)) {
        this.star = {...this.contact, player:1-i};
        this.emit('star', 1-i, {...this.contact, y:0});
      }
      if (this.cpu && i === 0) this.planReturn();
    }

    point(i, reason) {
      this.phase = 'point';
      this.winner = i;
      this.reason = reason;
      this.timer = 0;
      this.landing = this.star = this.aim = this.slow = null;
      for (let j=0; j<2; ++j) {
        const p = this.players[j];
        p.win = i === j;
        p.lose = i !== j;
        p.run = p.swing = p.charge = p.dash = 0;
        p.ready = p.power = p.super = false;
        p.target = null;
      }
      energy(this.players[1-i], 12);
      this.points[i]++;
      this.score = this.points.slice();
      this.finished = this.points[i] >= this.limit;
      if (this.format === 'classic') {
        const diff = this.points[i] - this.points[1-i];
        this.finished = this.finished && diff >= 2;
        this.score = this.points.map(n => [0, 15, 30, 40][Math.min(3, n)]);
        if (this.finished) this.score[i] = 'G';
        else if (this.points[i] >= 4 && diff === 1) this.score[i] = 'AD';
      }
      this.emit('point', i, {reason});
    }

    planReturn() {
      const cpu = this.cpu, r = this.random, p = this.players[1];
      // The opponent reads clean drives well. Greater spin and longer
      // exchanges make it easier to wrong-foot them, even from midcourt.
      const spin = ['drop','slice'].includes(this.ball.type) ? .48 : 0;
      const fatigue = Math.min(1.65, Math.max(0, this.rally - 3) * .11);
      const error = cpu.error + spin + fatigue;
      const x = clamp(this.contact.x + (r() * 2 - 1) * error, -5.5, 5.5);
      const z = this.contact.z;
      const away = this.players[0].x >= 0 ? -1 : 1;
      const direction = r() < cpu.skill ? away : -away;
      const aim = direction * cpu.aim * (.37 + .63 * r());
      const toss = r();
      const type = toss < .14 ? 'lob' : toss < .21 ? 'drop' : toss < .42 ? 'slice' :
        toss < .64 ? 'flat' : 'hit';
      const tough = isPower(this.ball.type);
      const late = r() < (tough ? cpu.skill : .16);
      const power = (p.energy >= 100 || this.star && p.energy >= 25) && r() < cpu.skill;
      this.plan = {x:aim / 4.42, z:r() * 1.3 - .45, type, power,
        delay:cpu.wait * (.8 + r()*.55), late, goal:{x:p.x, z:p.z}, target:{x,z},
        dash:r() < cpu.skill, slow:tough && p.energy >= 20 && r() < cpu.skill};
    }

    computer() {
      const plan = this.plan;
      if (this.phase === 'serve' && this.server === 1) {
        return {x:plan.x, hit:this.timer > plan.delay && this.timer < plan.delay + plan.release};
      }
      if (this.phase === 'aim' && this.aim.player === 1) {
        return {x:clamp((plan.x * 4.6 - this.aim.x) * 4, -1, 1), z:plan.z * .23};
      }
      if (this.phase !== 'rally') return {};
      const f = this.flight, p = this.players[1];
      if (this.ball.owner === 1) return {x:clamp(-p.x, -1, 1) * .63, z:clamp(-7.8-p.z, -1, 1) * .65};
      if (f.next && f.elapsed < plan.delay) return {};
      plan.goal = plan.target;
      const eta = f.duration - f.elapsed + (this.ball.type === 'serve' ? .25 : 0);
      const close = distance(this.ball, p) < 3.5 || !f.next;
      const dash = plan.dash && eta < .44 && distance(p, plan.target) > 2.65;
      return {x:plan.x, z:plan.z, [plan.type]:!plan.late || close, dash,
        power:plan.power, slow:plan.slow && !plan.power};
    }
  }
  global.TennisMatch = TennisMatch;
})(globalThis);
