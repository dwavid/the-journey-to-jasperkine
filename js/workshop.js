// The flooded swamp workshop: scenery, attacking jack-in-the-boxes and caged children.
const Workshop = (() => {
  const CAGES_X = [215, 430, 625], JACKS_X = [140, 305, 365, 530, 700];
  const KID_LOOKS = [["#6b3f24", "#e8a33a"], ["#1c1114", "#4aa3d8"], ["#d9a441", "#d8607a"],
                     ["#7a4a2b", "#59b36a"], ["#a5492a", "#8a6ad0"], ["#2e1d1c", "#e06a3a"]];

  const create = d => ({
    cages: CAGES_X.map((x, i) => ({ x, hp: 3, flash: 0, freed: 0, kids: [KID_LOOKS[i * 2], KID_LOOKS[i * 2 + 1]] })),
    jacks: JACKS_X.map(x => ({ x, hp: d.jackHp, flash: 0, state: "shut", timer: 0, reach: 0, dir: -1 })),
    bits: [],
  });
  const jacksLeft = w => w.jacks.filter(j => j.hp > 0).length;
  const cagesLeft = w => w.cages.filter(c => c.hp > 0).length;
  const done = w => !jacksLeft(w) && !cagesLeft(w);

  function burst(w, x, y, colors) {
    for (let i = 0; i < 16; i++) {
      w.bits.push({ x, y, vx: Math.cos(i * 2.4) * (30 + i * 4), vy: -40 - (i % 5) * 25,
                    life: 0.8, color: colors[i % colors.length] });
    }
  }

  // api: { sound(from, to, seconds, type, volume), hurt(direction), say(text, seconds) }
  function update(S, dt, api) {
    const w = S.shop, p = S.p;
    for (const j of w.jacks) {
      j.flash -= dt; j.timer -= dt;
      if (j.hp <= 0) continue;
      const near = Math.abs(p.x - j.x) < 68;
      if (j.state === "shut") {
        if (near && j.timer <= 0) { j.state = "shake"; j.timer = S.d.jackWarn; api.sound(500, 700, 0.1, "triangle", 0.04); }
      } else if (j.state === "shake") {
        j.dir = p.x < j.x ? -1 : 1;
        if (j.timer <= 0) { j.state = "pop"; j.timer = 0.9; api.sound(200, 800, 0.2, "square", 0.05); }
      } else {
        j.reach = Math.sin(Math.min(1, (0.9 - j.timer) / 0.45) * Math.PI / 2) * 30;
        const headX = j.x + j.dir * j.reach;
        if (Math.abs(headX - p.x) < 10 && p.y > GROUND_Y - 14 && p.safe <= 0) api.hurt(j.dir);
        if (j.timer <= 0) { j.state = "shut"; j.timer = 1.4 * S.d.pace; j.reach = 0; }
      }
    }
    for (const c of w.cages) {
      c.flash -= dt;
      if (c.hp <= 0) c.freed += dt;
    }
    // magic stops at the first jack-in-the-box or chained cage it meets
    S.bolts = S.bolts.filter(bolt => {
      const jack = w.jacks.find(j => j.hp > 0 &&
        (Math.abs(bolt.x - j.x) < 10 || (j.state === "pop" && Math.abs(bolt.x - j.x - j.dir * j.reach) < 8)));
      if (jack) {
        jack.hp -= bolt.power; jack.flash = 0.15;
        api.sound(900, 200, 0.15, "square", 0.06);
        if (jack.hp <= 0) burst(w, jack.x, GROUND_Y - 12, ["#7a2e3a", "#c9a14a", "#d8d2c0"]);
        check();
        return false;
      }
      const cage = w.cages.find(c => c.hp > 0 && Math.abs(bolt.x - c.x) < 18);
      if (!cage) return true;
      cage.hp -= bolt.power; cage.flash = 0.15;
      api.sound(1500, 600, 0.12, "square", 0.05);
      if (cage.hp <= 0) {
        burst(w, cage.x, GROUND_Y - 24, ["#c8ced8", "#f2c14e", "#9fe8ff"]);
        api.sound(400, 1200, 0.5, "triangle", 0.08);
        api.say("The chain broke! The children are free!", 2);
      }
      check();
      return false;
    });
    function check() {
      if (done(w) && !w.cleared) {
        w.cleared = true;
        api.say("Everyone is free! ...tap, tap... what's over there?", 4);
        api.sound(220, 180, 0.12, "sine", 0.05);
      }
    }
    for (const b of w.bits) { b.life -= dt; b.vy += 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    w.bits = w.bits.filter(b => b.life > 0);
  }

  // ---------- drawing ----------
  const wrap = (v, span) => ((v % span) + span) % span;
  const disc = (g, x, y, r, color) => {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };

  function gear(g, x, y, r, angle, color) {
    for (let i = 0; i < 8; i++) {
      const a = angle + i * Math.PI / 4;
      box(g, x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 2, 4, 4, color);
    }
    disc(g, x, y, r, color);
    disc(g, x, y, r / 3, "#14121f");
  }

  function shelf(g, x, y, t) {
    box(g, x, y, 46, 3, "#5a3d2a");
    box(g, x + 3, y + 3, 2, 6, "#3d2a20"); box(g, x + 41, y + 3, 2, 6, "#3d2a20");
    disc(g, x + 8, y - 4, 4, "#7a5a4a");                              // one-eyed doll head
    box(g, x + 6, y - 6, 2, 2, "#f4efe6"); box(g, x + 10, y - 5, 2, 1, "#1a1016");
    box(g, x + 17, y - 9, 8, 9, "#4f3a6a");                           // lidded box of pranks
    box(g, x + 16, y - 11, 10, 2, "#c9a14a");
    disc(g, x + 34, y - 5, 5, "#8a2f36");                             // spiked ball
    for (const [dx, dy] of [[0, -7], [-7, 0], [6, 0], [-5, -5], [4, -5]]) box(g, x + 34 + dx, y - 5 + dy, 2, 2, "#c8ced8");
    box(g, x + 42, y - 7 + Math.round(Math.sin(t * 2 + x)), 3, 7, "#59a05a");
  }

  function toolRack(g, x) {
    box(g, x, 62, 54, 34, "#2a2030");
    box(g, x + 2, 64, 50, 30, "#3a2a2e");
    box(g, x + 7, 68, 2, 20, "#8a5c36"); box(g, x + 4, 68, 8, 5, "#8a8f9a");      // hammer
    box(g, x + 18, 68, 6, 6, "#8a5c36");                                          // saw
    for (let i = 0; i < 16; i += 2) box(g, x + 19, 74 + i, 7 - i / 3, 2, i % 4 ? "#c8ced8" : "#8a8f9a");
    box(g, x + 33, 70, 2, 18, "#8a8f9a"); box(g, x + 30, 68, 8, 3, "#8a8f9a");    // wrench
    for (let i = 0; i < 4; i++) box(g, x + 43 + (i % 2) * 3, 70 + i * 5, 1, 4, "#c8ced8");  // nails
  }

  function cauldron(g, x, t) {
    disc(g, x, 134, 17, "#1a1820");
    box(g, x - 19, 118, 38, 5, "#35323e");
    box(g, x - 15, 119, 30, 3, "#7ad86a");
    for (let i = 0; i < 5; i++) {
      const k = wrap(t * 0.6 + i * 0.21, 1);
      disc(g, x - 11 + i * 5 + Math.sin(t * 2 + i) * 2, 118 - k * 26, 3 * (1 - k) + 0.5, "#7ad86a99");
    }
  }

  function vine(g, x, len, t) {
    for (let y = 0; y < len; y += 3) {
      const sway = Math.round(Math.sin(t * 1.2 + x + y * 0.12) * (y / len) * 3);
      box(g, x + sway, y, 2, 3, "#3f6b34");
      if (y % 12 === 6) box(g, x + sway + 2, y, 3, 2, "#5c9a44");
    }
  }

  function cattails(g, x, t) {
    for (let i = 0; i < 5; i++) {
      const sway = Math.round(Math.sin(t * 1.5 + x + i) * 1.5), h = 16 + (i * 7) % 14;
      box(g, x + i * 4, GROUND_Y - h, 1, h, "#5c8a3c");
      if (i % 2 === 0) box(g, x + i * 4 - 1 + sway, GROUND_Y - h - 6, 3, 7, "#6b4630");
    }
  }

  function drawBack(g, cam, t) {
    box(g, 0, 0, VIEW_W, VIEW_H, "#121a1c");
    for (let i = 0; i < 14; i++) {                                      // far cave
      const x = wrap(i * 53 - cam * 0.25, 742) - 60;
      tri(g, "#1a2628", x - 24, 140, x + (i % 3) * 8, 40 + (i * 29) % 50, x + 30, 140);
    }
    for (let i = 0; i < 16; i++) {                                      // dead swamp trees
      const x = wrap(i * 71 - cam * 0.45, 1136) - 40;
      box(g, x, 40, 5, 100, "#22302a");
      box(g, x - 9, 58 + (i % 3) * 8, 11, 2, "#22302a"); box(g, x + 4, 48 + (i % 4) * 9, 12, 2, "#22302a");
    }
    g.save();
    g.translate(-Math.round(cam), 0);
    for (let x = 20; x < 860; x += 170) {                               // rotting workshop walls
      box(g, x, 46, 130, 100, "#2c2224");
      for (let i = 0; i < 130; i += 11) box(g, x + i, 46 + (i * 7) % 9, 1, 100, "#1c1418");
      box(g, x - 4, 42, 138, 6, "#4a3428");
      box(g, x, 46, 6, 104, "#4a3428"); box(g, x + 124, 46, 6, 104, "#4a3428");
      for (let i = 0; i < 9; i++) box(g, x + (i * 37) % 124, 128 + (i * 5) % 14, 7, 3, "#33502f");  // moss
    }
    for (const x of [50, 385, 560]) shelf(g, x, 80, t);
    shelf(g, 700, 66, t);
    for (const x of [210, 725]) toolRack(g, x);
    for (const [x, r, s] of [[152, 11, 1], [170, 7, -1.6], [482, 13, -0.8], [503, 8, 1.3]]) {
      gear(g, x, 60 + r, r, t * s, "#5a4a3a");
    }
    box(g, -20, 30, 920, 4, "#3a4a48");                                 // leaking pipe
    for (const x of [95, 265, 410, 590, 760]) {
      box(g, x, 28, 6, 8, "#55696a");
      const fall = wrap(t * 70 + x, 130);
      box(g, x + 2, 36 + fall, 2, 4, "#7ad8c8");
    }
    for (const x of [110, 340, 500, 680, 845]) {                        // lanterns
      box(g, x + 3, 30, 1, 26, "#2a2430");
      disc(g, x + 4, 62, 24 + Math.sin(t * 9 + x) * 2, "#d8e86a14");
      box(g, x, 56, 8, 11, "#2a2430"); box(g, x + 2, 58, 4, 7, "#d8e86a");
    }
    cauldron(g, 262, t); cauldron(g, 665, t + 1);
    for (const x of [80, 480]) {                                        // workbenches
      box(g, x, 126, 58, 5, "#7a5034"); box(g, x, 131, 58, 2, "#4a3022");
      box(g, x + 4, 131, 4, 19, "#5a3a28"); box(g, x + 50, 131, 4, 19, "#5a3a28");
      nailToy(g, x + 6, 126);
      cage(g, x + 30, 126, 22, 16);
    }
    for (const x of [28, 175, 335, 575, 815]) cattails(g, x, t);
    g.restore();
    for (let i = 0; i < 24; i++) {                                      // stalactites
      const x = wrap(i * 37 - cam * 0.8, 888) - 40;
      tri(g, "#231c2c", x - 9, 0, x, 12 + (i * 23) % 22, x + 9, 0);
    }
  }

  function drawCage(g, c, t) {
    const x = c.x - 18, open = c.hp <= 0;
    box(g, x, 100, 36, 50, "#0d0b1499");
    c.kids.forEach(([hair, shirt], i) => {
      let kx = x + 5 + i * 17, ky = 150, alpha = 1;
      if (open) {
        const run = Math.max(0, c.freed - 1.2 - i * 0.25);              // hop with joy, then run home
        kx -= run * 70;
        ky -= c.freed < 1.2 + i * 0.25 ? Math.abs(Math.sin(c.freed * 9 + i)) * 9 : Math.abs(Math.sin(run * 14)) * 3;
        alpha = Math.max(0, 1 - run / 2);
      }
      g.globalAlpha = alpha;
      box(g, kx + 1, ky - 6, 3, 6, "#4a4c6a"); box(g, kx + 6, ky - 6, 3, 6, "#4a4c6a");
      box(g, kx, ky - 15, 10, 10, shirt);
      box(g, kx, ky - 25, 10, 10, "#f2bc94");
      box(g, kx, ky - 27, 10, 4, hair); box(g, kx - 1, ky - 25, 2, 5, hair);
      box(g, kx + 3, ky - 21, 1, 2, "#2a1c1c"); box(g, kx + 7, ky - 21, 1, 2, "#2a1c1c");
      box(g, kx + 4, ky - 17, 3, 1, "#9a4a48");
      if (open) { box(g, kx - 2, ky - 19, 2, 6, "#f2bc94"); box(g, kx + 10, ky - 19, 2, 6, "#f2bc94"); }
      g.globalAlpha = 1;
    });
    const wood = c.flash > 0 ? "#d8a878" : "#8a5c36";
    box(g, x - 2, 98, 40, 4, wood);
    if (open) {
      box(g, x - 2, 98, 3, 52, wood); box(g, x + 35, 98, 3, 52, wood);
      for (let i = 0; i < 5; i++) box(g, x - 8 + i * 11, 148 + (i % 2) * 2, 5, 3, "#8a8f9a");  // broken chain
    } else {
      for (let i = 0; i <= 36; i += 7) box(g, x + i, 100, 2, 50, wood);
      const metal = c.flash > 0 ? "#ffffff" : "#aeb6c4";
      for (let i = 0; i < 40; i += 5) {                                  // crossed chains
        box(g, x - 2 + i, 108 + i * 0.75, 4, 3, metal);
        box(g, x - 2 + i, 137 - i * 0.75, 4, 3, metal);
      }
      box(g, x + 13, 118, 11, 10, "#f2c14e"); box(g, x + 15, 114, 7, 4, "#aeb6c4");  // padlock
      box(g, x + 17, 121, 3, 4, "#3a2a10");
      for (let i = 0; i < c.hp; i++) box(g, x + 10 + i * 6, 91, 4, 3, "#f2c14e");
    }
  }

  function drawJack(g, j, t) {
    const x = j.x - 8;
    if (j.hp <= 0) {                                                     // smashed
      box(g, x, 145, 16, 5, "#4a1c24"); box(g, x - 4, 147, 6, 3, "#c9a14a"); box(g, x + 14, 144, 5, 4, "#8a8f9a");
      return;
    }
    const jitter = j.state === "shake" ? Math.round(Math.sin(t * 55) * 2) : 0;
    box(g, x + jitter, 134, 16, 16, j.flash > 0 ? "#ffffff" : "#8a2e3a");
    box(g, x + jitter + 6, 134, 4, 16, "#c9a14a");
    box(g, x + jitter, 134, 16, 2, "#c9a14a");
    box(g, x + j.dir * 10 + 6, 141, 4, 2, "#c8ced8");                    // crank
    if (j.state !== "pop") {
      box(g, x + jitter - 1, 131, 18, 3, "#5a1c28");
      return;
    }
    const hx = j.x + j.dir * j.reach;
    for (let i = 1; i <= 7; i++) {                                       // the spring
      box(g, j.x + (hx - j.x) * i / 8 - 2 + (i % 2 ? 2 : -2), 134 - i * 1.5, 4, 2, "#aeb6c4");
    }
    box(g, hx - 7, 116, 14, 13, "#e8e2d0");
    tri(g, "#4f3a6a", hx - 8, 117, hx - j.dir * 5, 103, hx + 8, 117);
    disc(g, hx - j.dir * 5, 103, 2, "#f2c14e");
    box(g, hx - 5, 119, 3, 3, "#d8203a"); box(g, hx + 2, 119, 3, 3, "#d8203a");
    box(g, hx - 5, 125, 10, 2, "#1a1016");
    for (let i = -4; i < 5; i += 3) box(g, hx + i, 125, 1, 1, "#ffffff");
    box(g, hx - 7, 129, 14, 3, "#59a05a");
  }

  function drawThings(g, cam, t, w) {
    g.save();
    g.translate(-Math.round(cam), 0);
    for (const c of w.cages) drawCage(g, c, t);
    for (const j of w.jacks) drawJack(g, j, t);
    for (const b of w.bits) box(g, b.x, b.y, 3, 3, b.color);
    g.restore();
  }

  // Swamp water, vines and fireflies, drawn over the characters' feet
  function drawFront(g, cam, t, p) {
    g.save();
    g.translate(-Math.round(cam), 0);
    box(g, -20, 145, 900, 35, "#2c6a4ab0");
    box(g, -20, 156, 900, 24, "#12302ab0");
    for (let i = 0; i < 70; i++) {
      const x = wrap(i * 61 + Math.sin(t + i) * 7, 880);
      box(g, x, 145 + (i * 13) % 32, 5 + (i % 4) * 4, 1, i % 3 ? "#4a9a6a" : "#9ad8a0");
    }
    for (let x = 60; x < 860; x += 97) {                                 // lily pads
      const y = 160 + (x % 13);
      box(g, x, y, 14, 3, "#4f8a3a"); box(g, x + 3, y - 1, 8, 1, "#6aaa4a");
      if (x % 2) box(g, x + 6, y - 3, 3, 3, "#e89ac0");
    }
    for (let i = 0; i < 12; i++) {                                       // bubbles
      const k = wrap(t * 0.5 + i * 0.37, 1);
      disc(g, 30 + i * 73, 176 - k * 26, 1 + (i % 2), "#bfe8c8aa");
    }
    if (p.x < 870) {                                                     // ripples at your feet
      box(g, p.x - 11 - Math.sin(t * 7) * 2, 145, 8, 1, "#cdeed8");
      box(g, p.x + 4 + Math.sin(t * 7) * 2, 146, 8, 1, "#cdeed8");
    }
    for (let x = 36; x < 880; x += 66) vine(g, x, 26 + (x * 7) % 40, t);
    for (let i = 0; i < 26; i++) {                                       // fireflies
      const x = wrap(i * 89 + Math.sin(t * 0.7 + i) * 24, 880);
      const y = 56 + (i * 31) % 76 + Math.sin(t * 1.3 + i * 2) * 8;
      if (Math.sin(t * 3 + i) > -0.3) box(g, x, y, 2, 2, "#e8f87a");
    }
    g.restore();
  }

  return { create, update, done, jacksLeft, cagesLeft, drawBack, drawThings, drawFront };
})();
