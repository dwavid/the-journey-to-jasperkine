// Level 2: Wrath of the Bloodthirster. The blood lagoon, its goopy blood people and the boss.
const Lagoon = (() => {
  const START = 1100, END = START + VIEW_W;           // the Bloodthirster's arena
  const SPAWNS = [230, 340, 470, 560, 690, 780, 890, 970];

  const person = (home, i) => ({ home, x: home, speed: 22 + (i % 3) * 6, hp: 2, flash: 0, state: "pool", timer: 0, face: -1 });
  const create = () => ({ people: SPAWNS.map(person), bits: [] });
  const left = w => w.people.filter(e => e.hp > 0).length;

  // after losing, the survivors sink back into their pools; beaten ones stay beaten
  const reset = w => w.people.forEach(e => {
    if (e.hp > 0) Object.assign(e, { x: e.home, hp: 2, state: "pool", flash: 0 });
  });

  function splat(w, x, y) {
    for (let i = 0; i < 18; i++) {
      w.bits.push({ x, y, vx: Math.cos(i * 2.4) * (20 + i * 4), vy: -30 - (i % 5) * 28,
                    life: 0.7, color: ["#a81524", "#6e0a16", "#d8303c"][i % 3] });
    }
  }

  function moveBits(w, dt) {
    for (const b of w.bits) { b.life -= dt; b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    w.bits = w.bits.filter(b => b.life > 0);
  }

  // api: { sound, hurt(direction), say, drain(), struggle }
  function update(S, dt, api) {
    const w = S.lagoon, p = S.p;
    for (const e of w.people) {
      if (e.hp <= 0) continue;
      e.flash -= dt; e.timer -= dt;
      if (e.state === "pool") {
        if (Math.abs(p.x - e.x) < 120) { e.state = "rise"; e.timer = 0.9; api.sound(90, 260, 0.5, "sine", 0.09); }
        continue;
      }
      e.face = p.x < e.x ? -1 : 1;
      if (e.state === "rise") {
        if (e.timer <= 0) e.state = "walk";
        continue;
      }
      const dist = Math.abs(p.x - e.x);
      e.near = dist < 34;
      if (dist > 10 && dist < 200 && e.flash <= 0) e.x += e.face * e.speed * S.d.peopleSpeed * dt;
      if (dist < 14 && p.y > GROUND_Y - 24 && p.safe <= 0) api.hurt(e.face);
    }
    S.bolts = S.bolts.filter(bolt => {
      const e = w.people.find(e => e.hp > 0 && e.state !== "pool" && Math.abs(bolt.x - e.x) < 9);
      if (!e || bolt.y < GROUND_Y - 44) return true;
      e.hp -= bolt.power; e.flash = 0.2; e.x += bolt.dir * 7;
      api.sound(300, 80, 0.15, "square", 0.07);
      if (e.hp <= 0) {
        splat(w, e.x, GROUND_Y - 20);
        api.sound(160, 40, 0.35, "sawtooth", 0.09);
        if (!left(w)) api.say("The lagoon goes quiet... someone is waiting up ahead.", 4);
      }
      return false;
    });
    moveBits(w, dt);
  }

  // ---------- the Bloodthirster ----------
  const createBoss = d => ({ x: START + 250, face: -1, hp: d.thirstHp, state: "wait", timer: 1.8,
                              hurt: 0, walk: 0, turn: 0, hearts: [], shots: 0, ring: 0 });

  function updateBoss(S, dt, api) {
    const b = S.boss, p = S.p, d = S.d;
    const angry = d.rage > 1 && b.hp <= d.thirstHp / 2;
    const lock = 0.55 * d.squeezeWarn;                        // time to run once the circle stops
    const dist = Math.abs(p.x - b.x);
    const to = (state, time) => { b.state = state; b.timer = time; };
    const track = () => { b.face = p.x < b.x ? -1 : 1; };
    b.timer -= dt; b.hurt -= dt;
    moveBits(S.lagoon, dt);

    if (b.state === "wait" || b.state === "rest") {
      if (b.timer <= 0) to("stalk", (angry ? 0.8 : 1.2) * d.pace);
    } else if (b.state === "stalk") {
      track();
      // he likes to keep his distance
      const step = dist > 130 ? b.face : dist < 80 ? -b.face : 0;
      if (step) {
        b.walk += dt;
        b.x = Math.min(END - 26, Math.max(START + 26, b.x + step * (angry ? 48 : 34) * dt));
      }
      if (b.timer <= 0) {
        b.turn++;
        if (b.turn % 3 === 0 || (dist < 50 && b.turn % 2 === 0)) {
          to("raise", (angry ? 0.95 : 1.15) * d.squeezeWarn); b.ring = p.x; api.sound(90, 300, 0.9, "sawtooth", 0.08);
          api.say("He's going to squeeze you. Get out of the red circle!", 1.6);
        } else {
          to("charge", (angry ? 0.55 : 0.8) * d.pace); b.shots = d.hearts + (angry ? 1 : 0);
          api.sound(400, 900, 0.5, "sine", 0.07);
        }
      }
    } else if (b.state === "charge") {
      track();
      if (b.timer <= 0) to("shoot", 0);
    } else if (b.state === "shoot") {
      if (b.timer <= 0) {
        if (b.shots > 0) {
          b.shots--; b.timer = 0.85 / d.heartSpeed;
          b.hearts.push({ x: b.x + b.face * 12, y: GROUND_Y - 48, dir: b.face });
          api.sound(700, 350, 0.2, "triangle", 0.09);
        } else to("rest", (angry ? 1 : 1.5) * d.pace);
      }
    } else if (b.state === "raise") {
      track();
      if (b.timer > lock) b.ring = p.x;                       // the circle follows, then stops
      if (b.timer <= 0) {
        if (Math.abs(p.x - b.ring) < 18 && p.safe <= 0) {
          to("squeeze", 2.1 * d.squeezeWarn); b.drained = 0; b.presses = 0;
          Object.assign(p, { held: true, vy: 0, charge: 0, punch: 0, walk: 0, stun: 0 });
          api.sound(300, 60, 0.8, "sawtooth", 0.1);
          api.say("He's squeezing you! Tap Jump or Attack fast!", 2);
        } else to("rest", (angry ? 0.9 : 1.4) * d.pace);
      }
    } else if (b.state === "squeeze") {
      track();
      p.y += (GROUND_Y - 30 - p.y) * Math.min(1, dt * 8);
      if (api.struggle) { b.presses++; api.sound(500, 800, 0.05, "square", 0.04); }
      const free = b.presses >= d.presses;
      if (!free && b.drained < d.drains && b.timer < [1.3, 0.3][b.drained]) { b.drained++; api.drain(); }
      if (free || b.timer <= 0) {
        p.held = false; p.safe = d.safe;
        if (free) api.say("You broke free!", 1.5);
        to("rest", (angry ? 1.2 : 1.7) * d.pace);
      }
    }

    for (const h of b.hearts) {
      h.x += h.dir * (angry ? 125 : 105) * d.heartSpeed * dt;
      h.y += (GROUND_Y - 8 - h.y) * Math.min(1, dt * 6);      // dips low enough to jump over
    }
    b.hearts = b.hearts.filter(h => {
      if (h.x < START - 10 || h.x > END + 10) return false;
      if (Math.abs(h.x - p.x) < 9 && h.y > p.y - 34 && h.y < p.y + 3 && p.safe <= 0 && !p.held) {
        api.hurt(h.dir);
        return false;
      }
      // a charged blast pops his hearts
      return !S.bolts.some(bolt => bolt.power > 1 && Math.abs(bolt.x - h.x) < 14);
    });

    S.bolts = S.bolts.filter(bolt => {
      if (Math.abs(bolt.x - b.x) > 12 || bolt.y < GROUND_Y - 90) return true;
      b.hp -= bolt.power; b.hurt = bolt.power > 1 ? 0.4 : 0.1;
      api.sound(900, 200, 0.15, "square", 0.07);
      return false;
    });
  }

  // ---------- drawing ----------
  const wrap = (v, span) => ((v % span) + span) % span;
  const RUST = "#8a4a26", RUST_D = "#5a2c18", RUST_L = "#b86a34";

  function pipeMouth(g, x, y) {                        // a rusty pipe poking down from above
    box(g, x - 8, 0, 16, y, RUST);
    box(g, x - 8, 0, 3, y, RUST_L); box(g, x + 4, 0, 4, y, RUST_D);
    for (let j = 8; j < y - 8; j += 22) box(g, x - 10, j, 20, 4, RUST_D);
    box(g, x - 11, y - 6, 22, 7, RUST); box(g, x - 11, y - 6, 22, 2, RUST_L);
    for (const [dx, dy] of [[-6, 14], [2, 27], [-2, 41]]) if (dy < y - 8) box(g, x + dx, dy, 3, 2, "#c87a2a");
    box(g, x - 8, y + 1, 16, 2, "#3a060c");
  }

  function waterfall(g, x, y, t) {
    box(g, x - 7, y, 14, GROUND_Y - y, "#8a0e1c");
    box(g, x - 4, y, 3, GROUND_Y - y, "#b81a2a");
    for (let i = 0; i < 10; i++) {
      const k = wrap(t * 1.1 + i * 0.137, 1);
      box(g, x - 6 + (i * 5) % 12, y + k * (GROUND_Y - y - 6), 2, 6, i % 3 ? "#d8303c" : "#ff7a7a");
    }
    for (let i = 0; i < 7; i++) {                       // foam where it lands
      dot(g, x - 14 + i * 5, GROUND_Y - 4 + Math.sin(t * 9 + i * 2) * 2, 3 + (i % 3), "#c8323e");
    }
    pipeMouth(g, x, y);
  }

  function fountain(g, x, t) {
    box(g, x - 30, 58, 8, 92, RUST_D);                  // the pipe feeding it
    box(g, x - 30, 58, 3, 92, RUST);
    box(g, x - 30, 132, 26, 7, RUST); box(g, x - 30, 132, 26, 2, RUST_L);
    box(g, x - 34, 56, 16, 6, RUST);
    for (let i = 0; i < 18; i++) {                      // the spray
      const k = wrap(t * 0.9 + i / 18, 1), side = i % 2 ? 1 : -1;
      box(g, x + side * k * (10 + (i % 4) * 4), 108 - Math.sin(k * Math.PI * 0.8) * 34 + k * k * 26, 2, 3, "#e8404a");
    }
    box(g, x - 2, 92 + Math.round(Math.sin(t * 8) * 2), 4, 26, "#d8303c");
    box(g, x - 4, 114, 8, 26, "#4a3a40");
    box(g, x - 14, 116, 28, 6, "#6a5660"); box(g, x - 12, 116, 24, 2, "#d8303c");
    box(g, x - 22, 138, 44, 12, "#6a5660"); box(g, x - 20, 137, 40, 3, "#a81524");
    for (const dx of [-13, 11]) box(g, x + dx, 122, 2, 4 + wrap(t * 14 + dx, 12), "#a81524");
  }

  function drawBack(g, cam, t) {
    box(g, 0, 0, VIEW_W, VIEW_H, "#200a14");
    box(g, 0, 60, VIEW_W, 90, "#341020");
    dot(g, 250 - cam * 0.05, 34, 15, "#e8a0a022"); dot(g, 250 - cam * 0.05, 34, 11, "#d86a6a");
    for (let i = 0; i < 18; i++) {                                       // jagged cliffs
      const x = wrap(i * 67 - cam * 0.25, 1206) - 60;
      tri(g, "#4a1a2a", x - 40, 150, x + (i % 3) * 9, 56 + (i * 31) % 48, x + 44, 150);
    }
    for (let i = 0; i < 16; i++) {                                       // far-off blood falls
      const x = wrap(i * 101 - cam * 0.5, 1616) - 60, top = 42 + (i * 23) % 40;
      box(g, x - 6, top - 5, 14, 6, "#4a2a24");
      box(g, x - 2, top, 5, GROUND_Y - top, "#6a1422");
      box(g, x - 1 + (i % 2), top + wrap(t * 50 + i * 17, GROUND_Y - top - 8), 2, 8, "#a82838");
    }
    g.save();
    g.translate(-Math.round(cam), 0);
    box(g, -20, 18, END + 60, 10, RUST_D);                               // long overhead pipe
    box(g, -20, 18, END + 60, 3, RUST);
    for (let x = 30; x < END; x += 90) box(g, x, 16, 6, 14, RUST);
    for (const [x, y] of [[90, 50], [390, 64], [640, 44], [920, 58], [1120, 48], [1380, 54]]) waterfall(g, x, y, t + x);
    for (const x of [245, 520, 800, 1045, 1255]) fountain(g, x, t + x);
    g.restore();
  }

  const flip = (g, img, frame, fw, fh, x, footY, footRow, left) => {
    g.save();
    g.translate(Math.round(x), Math.round(footY - footRow));
    if (left) g.scale(-1, 1);
    g.drawImage(img, frame * fw, 0, fw, fh, -fw / 2, 0, fw, fh);
    g.restore();
  };

  function drawThings(g, cam, t, w, images) {
    g.save();
    g.translate(-Math.round(cam), 0);
    for (const [i, e] of w.people.entries()) {
      if (e.hp <= 0) { box(g, e.x - 12, GROUND_Y - 2, 24, 3, "#6e0a16"); continue; }
      if (e.state === "pool") {                                          // a suspicious bubbling puddle
        box(g, e.x - 11, GROUND_Y - 6, 22, 4, "#d8303c");
        dot(g, e.x - 3, GROUND_Y - 6, 2 + Math.sin(t * 5 + i), "#e8505a");
        continue;
      }
      g.save();
      g.beginPath(); g.rect(e.x - 24, 0, 48, GROUND_Y + 2); g.clip();
      const sunk = e.state === "rise" ? Math.max(0, e.timer / 0.9) * 44 : 0;
      const frame = e.state === "walk" && e.near ? 2 : Math.floor(t * 4 + i) % 2;
      if (e.flash > 0) g.filter = "brightness(2.6)";
      flip(g, images.bloodfolk, frame, 40, 48, e.x, GROUND_Y + sunk, 46, e.face < 0);
      g.restore();
      if (e.hp < 2) box(g, e.x - 4, GROUND_Y - 49 + sunk, 8, 2, "#ffd23f");
    }
    for (const b of w.bits) box(g, b.x, b.y, 3, 3, b.color);
    g.restore();
  }

  const FRAMES = { wait: 0, rest: 0, stalk: 0, charge: 3, shoot: 4, raise: 5, squeeze: 6 };

  function drawBoss(g, cam, t, b, images, fade) {
    let f = FRAMES[b.state];
    if (b.state === "stalk") f = [1, 0, 2, 0][Math.floor(b.walk * 6) % 4];
    g.save();
    g.globalAlpha = fade;
    if (b.hurt > 0) g.filter = "brightness(1.9)";
    flip(g, images.bloodthirster, f, 80, 96, b.x - cam, GROUND_Y, 94, b.face < 0);
    g.restore();
  }

  function heart(g, x, y, t) {
    const s = Math.sin(t * 12 + x * 0.1) > 0 ? 1 : 0;
    dot(g, x, y, 8 + s, "#b44cf040");
    for (const [dx, dy, w, h] of [[-6, -4, 5, 2], [1, -4, 5, 2], [-7, -2, 14, 3], [-5, 1, 10, 2], [-3, 3, 6, 2], [-1, 5, 2, 1]]) {
      box(g, x + dx, y + dy, w, h, "#b44cf0");
    }
    box(g, x - 4, y - 3, 2, 2, "#f0d0ff");
  }

  // hearts, the target circle and the blood being squeezed out of you
  function drawAttacks(g, cam, t, b, p, d) {
    for (const h of b.hearts) heart(g, h.x - cam, h.y, t);
    if (b.state === "raise") {
      const x = b.ring - cam, color = b.timer > 0.55 * d.squeezeWarn || Math.floor(t * 14) % 2 ? "#ff3048" : "#ffffff";
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2 + t * 3;
        box(g, x + Math.cos(a) * 18, GROUND_Y - 1 + Math.sin(a) * 5, 2, 2, color);
      }
    }
    if (b.state !== "squeeze") return;
    const x = p.x - cam, y = p.y - 22;
    for (let i = 0; i < 20; i++) {                                       // the crushing grip
      const a = i / 20 * Math.PI * 2 - t * 5, r = 17 + Math.sin(t * 14) * 3;
      box(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 1.5, 2, 2, "#b44cf0");
    }
    for (let i = 0; i < 12; i++) {                                       // drops streaming to his hand
      const k = wrap(t * 1.4 + i / 12, 1), hx = b.x - cam + b.face * 30, hy = GROUND_Y - 56;
      box(g, x + (hx - x) * k, y + (hy - y) * k - Math.sin(k * Math.PI) * 14, 3, 3, "#e8233a");
    }
    for (let i = 0; i < d.presses; i++) box(g, Math.max(2, x - 14) + i * 6, p.y - 56, 4, 4, i < b.presses ? "#ffe36a" : "#4a3a44");
  }

  // the lagoon of blood, drawn over everyone's feet
  function drawFront(g, cam, t, p) {
    g.save();
    g.translate(-Math.round(cam), 0);
    box(g, -20, 145, END + 40, 35, "#a01020c8");
    box(g, -20, 158, END + 40, 22, "#4a0410b0");
    for (let i = 0; i < 100; i++) {
      const x = wrap(i * 61 + Math.sin(t + i) * 8, END);
      box(g, x, 145 + (i * 13) % 32, 5 + (i % 4) * 4, 1, i % 3 ? "#d83040" : "#ff8088");
    }
    for (let i = 0; i < 18; i++) {                                       // bubbles
      const k = wrap(t * 0.45 + i * 0.37, 1);
      dot(g, 30 + i * 79, 176 - k * 26, 1 + (i % 2), "#ff9aa0aa");
    }
    if (p.y > GROUND_Y - 4) {                                            // ripples at your feet
      box(g, p.x - 11 - Math.sin(t * 7) * 2, 145, 8, 1, "#ffb0b0");
      box(g, p.x + 4 + Math.sin(t * 7) * 2, 146, 8, 1, "#ffb0b0");
    }
    g.restore();
  }

  return { START, END, create, reset, left, update, createBoss, updateBoss,
           drawBack, drawThings, drawBoss, drawAttacks, drawFront };
})();
