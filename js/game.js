// Level 1: The Escape From Krampus
(() => {
  const canvas = document.querySelector("canvas");
  const g = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");

  const HEROES = {                       // magic: height of the hand above the feet
    jasper: { name: "Jasper", speed: 55, magic: 8 },
    milo: { name: "Milo", speed: 68, magic: 18 },
    david: { name: "David", speed: 72, magic: 27 },
    natalia: { name: "Natalia", speed: 72, magic: 25 },
  };
  const FRAME = { idle: [0, 1], walk: [2, 3, 4, 5], punch: 6, jump: 7 };
  const KF = { stand: 0, walk0: 1, walk1: 2, inhale: 3, roar: 4, windup: 5, swing: 6 };
  const HOLE_AT = 720, ARENA = 900, END = ARENA + VIEW_W, NOISE_AT = 560, SPRING_AT = 660;
  const MAX_HP = 5, BOSS_HP = 24;

  const images = {};
  const load = (key, src) => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => { images[key] = img; ok(); };
    img.onerror = () => fail(new Error("Could not load " + src));
    img.src = src;
  });

  const keys = { left: false, right: false, jump: false, magic: false };
  const pressed = { jump: false, magic: false };
  const setKey = (k, down) => {
    if (down && !keys[k] && k in pressed) pressed[k] = true;
    keys[k] = down;
  };
  const KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
                   Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyJ: "magic", KeyX: "magic" };
  for (const type of ["keydown", "keyup"]) {
    addEventListener(type, e => {
      if (!KEYMAP[e.code] || e.target.closest?.("#overlay")) return;
      e.preventDefault();
      setKey(KEYMAP[e.code], type === "keydown");
    });
  }
  document.querySelectorAll("#pad button").forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); setKey(b.dataset.key, true); };
    b.onpointerup = b.onpointercancel = b.onpointerleave = () => setKey(b.dataset.key, false);
  });
  addEventListener("blur", () => Object.keys(keys).forEach(k => keys[k] = false));

  let audio;
  function sound(freq, to, seconds, type = "square", volume = 0.05) {
    if (!audio) return;
    const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  let S;                                 // everything about the current run
  function newRun(hero) {
    S = { hero, scene: "street", t: 0, sceneT: 0, cam: 0, message: "", messageT: 0, shake: 0,
          p: { x: 100, y: GROUND_Y, vy: 0, face: 1, walk: 0, punch: 0, cool: 0, hp: MAX_HP, stun: 0, safe: 0 },
          boss: null, bolts: [], wave: null, paused: false };
    say("A sunny day at home. Let's take a walk!", 3);
  }
  const say = (text, seconds = 2.5) => { S.message = text; S.messageT = seconds; };
  const go = scene => { S.scene = scene; S.sceneT = 0; };

  function startFight() {
    go("fight");
    S.cam = ARENA;
    Object.assign(S.p, { x: ARENA + 50, y: GROUND_Y, vy: 0, face: 1, hp: MAX_HP, stun: 0, safe: 1 });
    S.boss = { x: ARENA + 250, y: GROUND_Y, face: -1, hp: BOSS_HP, state: "wait", timer: 1.6,
               hurt: 0, walk: 0, turn: 0 };
    S.bolts = []; S.wave = null;
    say("Krampus! Blast him with magic. Jump over his scary roar!", 3.5);
  }

  function movePlayer(dt, minX, maxX) {
    const p = S.p, hero = HEROES[S.hero];
    p.cool -= dt; p.punch -= dt; p.safe -= dt;
    const stunned = p.stun > 0;
    p.stun -= dt;
    const dir = stunned ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) { p.face = dir; p.walk += dt; } else p.walk = 0;
    p.x = Math.min(maxX, Math.max(minX, p.x + dir * hero.speed * dt));
    if (pressed.jump && !stunned && p.y >= GROUND_Y) { p.vy = -170; sound(260, 520, 0.12); }
    p.vy += 480 * dt;
    p.y = Math.min(GROUND_Y, p.y + p.vy * dt);
    if (p.y >= GROUND_Y) p.vy = 0;
    if (pressed.magic && !stunned && p.cool <= 0) {
      p.cool = 0.5; p.punch = 0.22;
      S.bolts.push({ x: p.x + p.face * 14, y: p.y - hero.magic, dir: p.face });
      sound(520, 1400, 0.18, "triangle", 0.09);
    }
    for (const b of S.bolts) b.x += b.dir * 210 * dt;
    S.bolts = S.bolts.filter(b => b.x > S.cam - 10 && b.x < S.cam + VIEW_W + 10);
  }

  const follow = max => { S.cam = Math.min(max, Math.max(0, S.p.x - 130)); };

  function hitPlayer() {
    const p = S.p, b = S.boss;
    p.hp -= 1; p.safe = 1.3; p.stun = 0; p.vy = -110; p.y -= 1;
    p.x = Math.min(END - 12, Math.max(ARENA + 12, p.x + b.face * 34));
    S.shake = 0.3;
    sound(180, 50, 0.3, "sawtooth", 0.12);
    if (p.hp <= 0) {
      go("lost");
      show("Krampus got you!", "Take a deep breath. You can do this.", [["Try again", startFight]]);
    }
  }

  function updateBoss(dt) {
    const b = S.boss, p = S.p;
    const angry = b.hp <= BOSS_HP / 2 ? 1.35 : 1;
    const dist = Math.abs(p.x - b.x);
    b.timer -= dt; b.hurt -= dt;
    const to = (state, time) => { b.state = state; b.timer = time; };
    const track = () => { b.face = p.x < b.x ? -1 : 1; };
    const walk = speed => {
      b.walk += dt;
      b.x = Math.min(END - 30, Math.max(ARENA + 30, b.x + b.face * speed * angry * dt));
    };

    if (b.state === "wait" || b.state === "rest") {
      if (b.timer <= 0) to("stalk", 1.1 / angry);
    } else if (b.state === "stalk") {
      track();
      if (dist > 44) walk(34);
      if (b.timer <= 0) {
        b.turn++;
        if (dist < 52 && b.turn % 2 === 0) to("windup", 0.6 / angry);
        else { to("inhale", 0.85 / angry); sound(70, 140, 0.8, "sawtooth"); }
      }
    } else if (b.state === "inhale") {
      if (b.timer <= 0) {
        to("roar", 0.5);
        S.wave = { x: b.x + b.face * 20, dir: b.face, left: 200 };
        S.shake = 0.4;
        sound(320, 60, 0.6, "sawtooth", 0.14);
      }
    } else if (b.state === "roar") {
      if (b.timer <= 0) to("charge", 3);
    } else if (b.state === "charge") {
      // he only rushes in if the scare worked
      if (p.stun <= 0) { if (!S.wave) to("rest", 1.6 / angry); }
      else {
        track();
        if (dist > 40) walk(150); else to("windup", 0.3);
      }
    } else if (b.state === "windup") {
      if (b.timer <= 0) {
        to("swing", 0.35);
        sound(400, 90, 0.2, "square", 0.08);
        const ahead = (p.x - b.x) * b.face;
        if (ahead > -10 && ahead < 62 && p.y > GROUND_Y - 30 && p.safe <= 0) hitPlayer();
      }
    } else if (b.state === "swing") {
      if (b.timer <= 0) to("rest", 1.3 / angry);
    }

    const w = S.wave;
    if (w) {
      const step = 160 * dt;
      w.x += w.dir * step; w.left -= step;
      if (Math.abs(w.x - p.x) < 9 && p.y > GROUND_Y - 14 && p.safe <= 0 && p.stun <= 0) {
        p.stun = 2.4; p.punch = 0;
        say("You're frozen with fright!", 1.8);
        S.wave = null;
      } else if (w.left <= 0) S.wave = null;
    }

    S.bolts = S.bolts.filter(bolt => {
      if (Math.abs(bolt.x - b.x) > 18 || bolt.y < GROUND_Y - 70) return true;
      b.hp -= 1; b.hurt = 0.15;
      sound(900, 200, 0.15, "square", 0.07);
      return false;
    });
    if (b.hp <= 0) { go("beaten"); S.wave = null; p.stun = 0; say("Krampus is beaten!", 3); }
  }

  function update(dt) {
    S.t += dt; S.sceneT += dt; S.messageT -= dt; S.shake -= dt;
    const p = S.p, T = S.sceneT;
    if (S.scene === "street") {
      movePlayer(dt, 14, 1000);
      follow(1000 - VIEW_W);
      if (p.x >= HOLE_AT && p.y >= GROUND_Y) {
        go("crumble");
        say("Uh oh... the ground is cracking!", 2);
        sound(90, 30, 1.2, "sawtooth", 0.14);
      }
    } else if (S.scene === "crumble") {
      S.shake = 0.1; S.bolts = [];
      if (T > 0.9) { p.vy += 380 * dt; p.y += p.vy * dt; }
      if (T > 2.2) { go("falling"); say("Aaaaaaah!", 2.5); sound(700, 80, 2.4, "triangle", 0.08); }
    } else if (S.scene === "falling") {
      if (T > 3) {
        go("workshop");
        S.cam = 0;
        Object.assign(p, { x: 40, y: -20, vy: 0, face: 1 });
        say("Where are we? A workshop... in a lagoon?", 3.5);
      }
    } else if (S.scene === "workshop") {
      movePlayer(dt, 14, SPRING_AT);
      follow(ARENA);
      if (p.x >= NOISE_AT && !S.heard) {
        S.heard = true;
        say("*CLATTER!*  What was that noise?", 3);
        sound(1200, 120, 0.25, "square", 0.1);
      }
      if (p.x >= SPRING_AT) {
        go("spring");
        S.boss = { x: 772, y: GROUND_Y, face: -1, hp: BOSS_HP, state: "stand", hurt: 0, walk: 0 };
        say("KRAMPUS!", 1.6);
        S.shake = 0.5;
        sound(300, 50, 0.9, "sawtooth", 0.16);
      }
    } else if (S.scene === "spring") {
      // pops up, then leaps forward into his lair
      const b = S.boss;
      S.bolts = []; p.punch = 0; p.walk = 0;
      p.y = Math.min(GROUND_Y, p.y + 200 * dt);
      if (T < 1.6) {
        b.state = "roar";
        b.y = GROUND_Y - Math.max(0, Math.sin(Math.min(1, T / 0.6) * Math.PI)) * 50;
      } else {
        const k = Math.min(1, (T - 1.6) / 1.4);
        b.state = "stand"; b.face = 1;
        b.x = 772 + (ARENA + 250 - 772) * k;
        b.y = GROUND_Y - Math.sin(k * Math.PI) * 80;
        S.cam += (ARENA - S.cam) * Math.min(1, dt * 1.5);
        if (T > 3.2) { go("chase"); S.cam = Math.max(0, p.x - 130); say("He's getting away! Follow him!", 3); }
      }
    } else if (S.scene === "chase") {
      movePlayer(dt, 14, ARENA + 60);
      follow(ARENA);
      if (p.x >= ARENA + 50) startFight();
    } else if (S.scene === "fight") {
      movePlayer(dt, ARENA + 12, END - 12);
      updateBoss(dt);
    } else if (S.scene === "beaten") {
      movePlayer(dt, ARENA + 12, END - 12);
      if (T > 2.5) {
        go("won");
        show("You escaped Krampus!", "Level 1 complete. The road to Jasperkine continues soon.",
             [["Play again", title]]);
      }
    }
    pressed.jump = pressed.magic = false;
  }

  function sprite(img, frame, fw, fh, x, footY, footRow, flip) {
    g.save();
    g.translate(Math.round(x - S.cam), Math.round(footY - footRow));
    if (flip) g.scale(-1, 1);
    g.drawImage(img, frame * fw, 0, fw, fh, -fw / 2, 0, fw, fh);
    g.restore();
  }

  function drawHero(x, y) {
    const p = S.p;
    let f = FRAME.idle[Math.floor(S.t * 2) % 2];
    if (p.walk) f = FRAME.walk[Math.floor(p.walk * 8) % 4];
    if (p.y < GROUND_Y - 1) f = FRAME.jump;
    if (p.punch > 0) f = FRAME.punch;
    if (p.safe > 0 && Math.floor(S.t * 12) % 2) return;
    const jitter = p.stun > 0 ? Math.round(Math.sin(S.t * 60)) : 0;
    sprite(images[S.hero], f, 32, 48, x + jitter, y, 47, p.face < 0);
    if (p.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = S.t * 6 + i * 2.1;
        box(g, x - S.cam + Math.cos(a) * 9, y - 46 + Math.sin(a) * 3, 2, 2, "#ffe36a");
      }
    }
  }

  function drawBoss() {
    const b = S.boss;
    let f = KF[b.state] ?? KF.stand;
    if (b.state === "stalk" || b.state === "charge") f = Math.floor(b.walk * 6) % 2 ? KF.walk0 : KF.walk1;
    if (b.hurt > 0) g.filter = "brightness(2.4)";
    if (S.scene === "beaten" || S.scene === "won") g.globalAlpha = S.scene === "won" ? 0 : Math.max(0, 1 - S.sceneT / 2);
    sprite(images.krampus, f, 96, 80, b.x, b.y, 78, b.face < 0);
    g.filter = "none"; g.globalAlpha = 1;
    if (b.state === "inhale") box(g, b.x - S.cam - 1, b.y - 92, 3, 7, "#ffdd33"),
                              box(g, b.x - S.cam - 1, b.y - 83, 3, 3, "#ffdd33");
  }

  function draw() {
    g.save();
    if (S.shake > 0) g.translate(Math.round(Math.sin(S.t * 90) * 2), Math.round(Math.cos(S.t * 70)));
    const p = S.p;
    if (S.scene === "street" || S.scene === "crumble") {
      const hole = S.scene === "crumble" && S.sceneT > 0.9 ? { x: HOLE_AT - 24, w: 48 } : null;
      drawStreet(g, S.cam, hole);
      if (S.scene === "crumble" && !hole) {                 // cracks
        for (let i = 0; i < S.sceneT * 30; i++) box(g, p.x - S.cam - 14 + i, 151 + (i * 7) % 6, 2, 2, "#2a1c18");
      }
      drawHero(p.x, p.y);
    } else if (S.scene === "falling") {
      box(g, 0, 0, VIEW_W, VIEW_H, "#1a1016");
      for (let i = 0; i < 40; i++) {
        const y = ((i * 47 - S.sceneT * 260) % 220 + 220) % 220 - 20;
        const left = i % 2 === 0;
        box(g, left ? 0 : VIEW_W - 60 - (i % 5) * 8, y, 60 + (i % 5) * 8, 16, i % 3 ? "#4a3026" : "#2f1f1c");
      }
      sprite(images[S.hero], FRAME.jump, 32, 48, S.cam + 160 + Math.sin(S.sceneT * 4) * 14, 112, 47,
             Math.floor(S.sceneT * 3) % 2);
    } else {
      drawCave(g, S.cam, S.t);
      if (S.boss && S.scene !== "lost" && !(S.scene === "spring" && S.sceneT < 1.6)) {
        drawHidingBench(g, S.cam, S.t);
        drawBoss();
      } else {
        if (S.boss) drawBoss();                             // still behind his bench
        drawHidingBench(g, S.cam, S.t);
      }
      drawHero(p.x, p.y);
      if (S.wave) {
        for (let i = 0; i < 3; i++) {
          const x = S.wave.x - S.wave.dir * i * 7 - S.cam, h = 12 - i * 3;
          box(g, x, GROUND_Y - h, 3, h, ["#ff5a6a", "#c0304a", "#7a1c34"][i]);
        }
      }
    }
    for (const b of S.bolts) {
      const x = b.x - S.cam;
      box(g, x - b.dir * 9, b.y - 1, 6, 2, "#7a5cff");
      box(g, x - 3, b.y - 3, 6, 6, "#9fe8ff");
      box(g, x - 1, b.y - 1, 2, 2, "#ffffff");
    }
    g.restore();

    if (S.scene === "fight") {
      for (let i = 0; i < MAX_HP; i++) {
        const c = i < S.p.hp ? "#e8435a" : "#4a3a44";
        box(g, 6 + i * 11, 6, 3, 3, c); box(g, 11 + i * 11, 6, 3, 3, c);
        box(g, 6 + i * 11, 8, 8, 3, c); box(g, 8 + i * 11, 11, 4, 2, c);
      }
      box(g, 208, 6, 104, 8, "#f4efe6");
      box(g, 210, 8, 100, 4, "#3a2230");
      box(g, 210, 8, Math.round(100 * S.boss.hp / BOSS_HP), 4, "#c0304a");
    }
    if (S.messageT > 0) {
      g.font = "8px monospace";
      g.textAlign = "center";
      const w = Math.ceil(g.measureText(S.message).width) + 10;
      box(g, 160 - w / 2, 22, w, 13, "#0d0b14dd");
      g.fillStyle = "#f4efe6";
      g.fillText(S.message, 160, 31);
    }
  }

  function show(heading, text, buttons) {
    overlay.innerHTML = `<h1>${heading}</h1><p>${text}</p><div class="picks"></div>`;
    for (const [label, action] of buttons) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => { button.blur(); overlay.hidden = true; action(); };
      overlay.querySelector(".picks").append(button);
    }
    overlay.hidden = false;
  }

  function title() {
    newRun("jasper");
    S.scene = "title"; S.messageT = 0;
    show("The Journey to Jasperkine", "Level 1: The Escape From Krampus<br>Who will you play?",
      Object.entries(HEROES).map(([id, h]) => [h.name, () => {
        audio ??= window.AudioContext && new AudioContext();
        newRun(id);
      }]));
  }

  let last;
  function loop(now) {
    const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
    last = now;
    if (S.scene === "title") { S.t += dt; drawStreet(g, 0, null); }
    else {
      if (S.scene !== "lost" && S.scene !== "won") update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  Promise.all([...Object.keys(HEROES).map(n => load(n, `assets/characters/${n}.png`)),
               load("krampus", "assets/krampus.png")])
    .then(() => {
      title();
      requestAnimationFrame(loop);
      window.jasperkine = { get state() { return S; } };     // for testing
    })
    .catch(err => { overlay.textContent = err.message; });
})();
