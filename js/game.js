// The game loop, Level 1: The Escape From Krampus, and the start of Level 2 (see lagoon.js)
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
  const KF = { stand: 0, walk0: 1, walk1: 2, inhale: 3, roar: 4, windup: 5, swing: 6, lunge: 7 };
  const HOLE_AT = 720, ARENA = 900, END = ARENA + VIEW_W, MEET_AT = 645, BLOCK_AT = 715;
  const PORTAL_X = END - 46;
  // Easy is the default; hard mode is the original balance. "pace" stretches warnings and pauses.
  const EASY = { hp: 8, safe: 2.2, pace: 1.5, rage: 1, krampusHp: 35, stun: 1, jackHp: 1, jackWarn: 1.1,
                 peopleSpeed: 0.55, thirstHp: 40, heartSpeed: 0.7, hearts: 1, squeezeWarn: 1.5, presses: 3, drains: 1 };
  const HARD = { hp: 5, safe: 1.3, pace: 1, rage: 1.35, krampusHp: 80, stun: 2.4, jackHp: 2, jackWarn: 0.7,
                 peopleSpeed: 1, thirstHp: 90, heartSpeed: 1, hearts: 2, squeezeWarn: 1, presses: 5, drains: 2 };
  let hardMode = false;
  const FIRE_DELAY = 0.16, CHARGE_TIME = 3, CHARGE_DAMAGE = 8;

  const images = {};
  const load = (key, src) => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => { images[key] = img; ok(); };
    img.onerror = () => fail(new Error("Could not load " + src));
    img.src = src;
  });

  const keys = { left: false, right: false, jump: false, magic: false };
  const pressed = { jump: false, magic: false };
  const lastTap = { left: -1e9, right: -1e9 };
  let sprint = null;                       // the direction being sprinted in, if any
  const setKey = (k, down) => {
    if (down && !keys[k] && k in pressed) pressed[k] = true;
    if (down && !keys[k] && k in lastTap) {
      const now = performance.now();
      if (now - lastTap[k] < 300) sprint = k;
      lastTap[k] = now;
    }
    if (!down && sprint === k) sprint = null;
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
  addEventListener("blur", () => {
    Object.keys(keys).forEach(k => keys[k] = false);
    sprint = null;
    if (S) S.p.charge = 0;
  });
  document.getElementById("pad").oncontextmenu = e => e.preventDefault();   // long press = charging

  let audio, music;
  const SUNNY = ["title", "street", "crumble", "beaten", "drained", "won"];
  function wakeAudio() {
    if (!window.AudioContext) return;
    if (!audio) {
      audio = new AudioContext();
      music = Music.create(audio);
      setInterval(() => music.schedule(), 40);
    }
    if (!document.hidden) audio.resume();
  }
  addEventListener("pointerdown", wakeAudio);
  addEventListener("keydown", wakeAudio);
  document.addEventListener("visibilitychange", () => audio?.[document.hidden ? "suspend" : "resume"]());
  const mute = document.getElementById("mute");
  const toggleSound = () => { wakeAudio(); if (music) mute.textContent = music.toggle() ? "Sound: off" : "Sound: on"; };
  mute.onclick = () => { mute.blur(); toggleSound(); };
  addEventListener("keydown", e => { if (e.code === "KeyM" && !e.repeat) toggleSound(); });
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
    const d = hardMode ? HARD : EASY;
    S = { d, hero, level: 1, scene: "street", t: 0, sceneT: 0, cam: 0, message: "", messageT: 0, shake: 0,
          p: { x: 100, y: GROUND_Y, vy: 0, face: 1, walk: 0, punch: 0, cool: 0, queued: 0, charge: 0, hp: d.hp, stun: 0, safe: 0, held: false },
          boss: null, bolts: [], shop: Workshop.create(d), lagoon: Lagoon.create() };
    say("A snowy day at home. Let's take a walk!", 3);
  }
  const say = (text, seconds = 2.5) => { S.message = text; S.messageT = seconds; };
  const go = scene => { S.scene = scene; S.sceneT = 0; };

  function startFight() {
    go("fight");
    S.cam = ARENA;
    Object.assign(S.p, { charge: 0, x: ARENA + 50, y: GROUND_Y, vy: 0, face: 1, hp: S.d.hp, stun: 0, safe: 1 });
    S.boss = { x: ARENA + 250, y: GROUND_Y, face: -1, hp: S.d.krampusHp, state: "wait", timer: 1.6,
               hurt: 0, walk: 0, turn: 0 };
    S.bolts = [];
    say("When Krampus lunges to scare you, face AWAY from him!", 4);
  }

  function movePlayer(dt, minX, maxX) {
    const p = S.p, hero = HEROES[S.hero];
    S.minX = minX; S.maxX = maxX;
    p.cool -= dt; p.punch -= dt; p.safe -= dt;
    const flyBolts = () => {
      for (const b of S.bolts) b.x += b.dir * 210 * dt;
      S.bolts = S.bolts.filter(b => b.x > S.cam - 10 && b.x < S.cam + VIEW_W + 10);
    };
    if (p.held) { p.charge = 0; p.queued = 0; return flyBolts(); }   // caught: no moving or magic
    const stunned = p.stun > 0;
    p.stun -= dt;
    const dir = stunned ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const boost = sprint && dir === (sprint === "right" ? 1 : -1) ? 1.8 : 1;
    if (dir) { p.face = dir; p.walk += dt * (boost > 1 ? 1.6 : 1); } else p.walk = 0;
    p.x = Math.min(maxX, Math.max(minX, p.x + dir * hero.speed * boost * dt));
    if (pressed.jump && !stunned && p.y >= GROUND_Y) { p.vy = -170; sound(260, 520, 0.12); }
    p.vy += 480 * dt;
    p.y = Math.min(GROUND_Y, p.y + p.vy * dt);
    if (p.y >= GROUND_Y) p.vy = 0;
    const underground = S.scene !== "street";
    const shoot = power => {
      p.cool = FIRE_DELAY; p.punch = 0.12; p.queued = 0;
      S.bolts.push({ x: p.x + p.face * 14, y: p.y - hero.magic, dir: p.face, power });
      if (power > 1) { sound(200, 1600, 0.45, "sawtooth", 0.1); S.shake = 0.15; }
      else sound(520, 1400, 0.14, "triangle", 0.09);
    };
    // a press made just before the last shot finishes is remembered, so fast tapping never drops
    if (pressed.magic) p.queued = 0.2; else p.queued -= dt;
    if (p.queued > 0 && !stunned && p.cool <= 0) {
      if (underground) shoot(1);
      else {                                              // just a punch up here
        p.cool = FIRE_DELAY; p.punch = 0.12; p.queued = 0;
        sound(300, 110, 0.09, "triangle", 0.08);
      }
    }
    // hold the button to charge, let go to release
    if (keys.magic && underground) {
      if (p.charge < CHARGE_TIME && p.charge + dt >= CHARGE_TIME) sound(800, 1600, 0.3, "sine", 0.1);
      p.charge += dt;
    } else {
      if (p.charge >= CHARGE_TIME && !stunned && underground) shoot(CHARGE_DAMAGE);
      p.charge = 0;
    }
    flyBolts();
  }

  const follow = max => { S.cam = Math.min(max, Math.max(0, S.p.x - 130)); };

  function hurt(direction) {
    const p = S.p, fighting = S.scene === "fight" || S.scene === "thirst";
    p.safe = S.d.safe; p.stun = 0; p.vy = -110; p.y -= 1;
    p.x = Math.min(S.maxX, Math.max(S.minX, p.x + direction * (fighting ? 34 : 22)));
    drain();
  }

  // lose a heart, without being knocked anywhere
  function drain() {
    const p = S.p;
    p.hp -= 1; S.shake = 0.3;
    sound(180, 50, 0.3, "sawtooth", 0.1);
    if (p.hp > 0) return;
    const [heading, text, retry] = {
      fight: ["Krampus got you!", "Take a deep breath. You can do this.", startFight],
      workshop: ["Those boxes got you!", "Everything you broke stays broken.", restartWorkshop],
      lagoon: ["The blood people got you!", "The ones you splashed stay splashed.", restartLagoon],
      thirst: ["The Bloodthirster got you!", "Jump his hearts and dodge the red circle.", startThirst],
    }[S.scene];
    go("lost");
    show(heading, text, [["Try again", retry]]);
  }

  function restartWorkshop() {
    go("workshop");
    S.cam = 0; S.bolts = [];
    Object.assign(S.p, { charge: 0, x: 40, y: GROUND_Y, vy: 0, face: 1, hp: S.d.hp, stun: 0, safe: 1 });
  }

  function restartLagoon() {
    go("lagoon");
    S.level = 2;
    S.cam = 0; S.bolts = []; S.boss = null;
    Lagoon.reset(S.lagoon);
    Object.assign(S.p, { charge: 0, x: 40, y: GROUND_Y, vy: 0, face: 1, hp: S.d.hp, stun: 0, safe: 1, held: false });
  }

  function startLagoon() {
    restartLagoon();
    S.lagoon = Lagoon.create();
    say("Wrath of the Bloodthirster! The blood people take two hits.", 4.5);
  }

  function startThirst() {
    go("thirst");
    S.cam = Lagoon.START; S.bolts = [];
    Object.assign(S.p, { charge: 0, x: Lagoon.START + 50, y: GROUND_Y, vy: 0, face: 1, hp: S.d.hp,
                         stun: 0, safe: 1, held: false });
    S.boss = Lagoon.createBoss(S.d);
    say("The Bloodthirster! Jump over his purple hearts.", 4);
  }

  function updateBoss(dt) {
    const b = S.boss, p = S.p;
    const angry = b.hp <= S.d.krampusHp / 2 ? S.d.rage : 1, pace = S.d.pace;
    const dist = Math.abs(p.x - b.x);
    b.timer -= dt; b.hurt -= dt;
    const to = (state, time) => { b.state = state; b.timer = time; };
    const track = () => { b.face = p.x < b.x ? -1 : 1; };
    const walk = speed => {
      b.walk += dt;
      b.x = Math.min(END - 30, Math.max(ARENA + 30, b.x + b.face * speed * angry * dt));
    };

    if (b.state === "wait" || b.state === "rest") {
      if (b.timer <= 0) to("stalk", 1.1 * pace / angry);
    } else if (b.state === "stalk") {
      track();
      if (dist > 44) walk(34);
      if (b.timer <= 0) {
        b.turn++;
        if (dist < 52 && b.turn % 2 === 0) to("windup", 0.6 * pace / angry);
        else {
          to("inhale", 0.9 * pace / angry); sound(70, 140, 0.8, "sawtooth");
          say("He's going to scare you... turn around!", 1);
        }
      }
    } else if (b.state === "inhale") {
      track();
      if (b.timer <= 0) { to("lunge", 0.7); b.checked = false; sound(260, 90, 0.45, "sawtooth", 0.09); }
    } else if (b.state === "lunge") {
      if (b.timer > 0.52 && dist > 40) b.x = Math.min(END - 30, Math.max(ARENA + 30, b.x + b.face * 260 * dt));
      else if (!b.checked) {
        b.checked = true;
        const looking = (b.x - p.x) * p.face > 0;
        if (looking && p.safe <= 0) { p.stun = S.d.stun; p.punch = 0; say("You're frozen with fright!", 1.8); }
        else if (!looking) say("You didn't look! He can't scare you.", 1.8);
      }
      if (b.timer <= 0) to("charge", 3);
    } else if (b.state === "charge") {
      // he only rushes in if the scare worked
      if (p.stun <= 0) to("rest", 1.6 * pace / angry);
      else {
        track();
        if (dist > 40) walk(150); else to("windup", 0.3 * pace);
      }
    } else if (b.state === "windup") {
      if (b.timer <= 0) {
        to("swing", 0.35);
        sound(400, 90, 0.2, "square", 0.08);
        const ahead = (p.x - b.x) * b.face;
        if (ahead > -10 && ahead < 62 && p.y > GROUND_Y - 30 && p.safe <= 0) hurt(b.face);
      }
    } else if (b.state === "swing") {
      if (b.timer <= 0) to("rest", 1.3 * pace / angry);
    }

    S.bolts = S.bolts.filter(bolt => {
      if (Math.abs(bolt.x - b.x) > 18 || bolt.y < GROUND_Y - 70) return true;
      b.hp -= bolt.power; b.hurt = bolt.power > 1 ? 0.4 : 0.1;
      sound(900, 200, 0.15, "square", 0.07);
      return false;
    });
    if (b.hp <= 0) { go("beaten"); p.stun = 0; say("Krampus is beaten!", 2.5); }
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
        say("A flooded workshop! Free the children and smash the jack-in-the-boxes.", 4.5);
      }
    } else if (S.scene === "workshop") {
      const ready = Workshop.done(S.shop);
      movePlayer(dt, 14, ready ? MEET_AT : BLOCK_AT);
      Workshop.update(S, dt, { sound, hurt, say });
      follow(ARENA);
      if (ready && p.x >= MEET_AT) {
        go("meet");
        S.boss = { x: 772, y: GROUND_Y + 62, face: -1, hp: S.d.krampusHp, state: "stand", hurt: 0, walk: 0 };
        say("Someone is slowly standing up...", 2);
      }
    } else if (S.scene === "meet") {
      // no jump scare: he rises slowly, grumbles, and strolls off to his lair
      const b = S.boss;
      S.bolts = []; p.punch = 0; p.walk = 0; p.face = 1;
      Workshop.update(S, dt, { sound, hurt, say });
      p.y = Math.min(GROUND_Y, p.y + 200 * dt);
      S.cam += (Math.min(ARENA, b.x - 200) - S.cam) * Math.min(1, dt * 2);
      if (T < 2.5) b.y = GROUND_Y + 62 * (1 - T / 2.5);
      else {
        b.y = GROUND_Y;
        if (!b.spoke) {
          b.spoke = true;
          say("Krampus: Ho, ho... who let my children go?", 2.6);
          sound(130, 95, 0.5, "triangle", 0.05);
        }
        if (T > 5) {
          b.face = 1; b.walk += dt; b.state = "stalk";
          b.x = Math.min(ARENA + 250, b.x + 130 * dt);
          if (b.x >= ARENA + 250) {
            go("chase"); b.state = "stand";
            S.cam = Math.max(0, p.x - 130);
            say("He went into his lair. Follow him!", 3);
          }
        }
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
        if (!S.portal) {
          S.portal = true;
          say("A black portal opened... step inside!", 4);
          sound(60, 500, 1.2, "sawtooth", 0.1);
        }
        if (T > 3.5 && Math.abs(p.x - PORTAL_X) < 10) {
          go("portal"); S.bolts = []; p.charge = 0; S.messageT = 0;
          sound(600, 40, 1.8, "sawtooth", 0.1);
        }
      }
    } else if (S.scene === "portal") {
      if (T > 2) startLagoon();
    } else if (S.scene === "lagoon") {
      const clear = !Lagoon.left(S.lagoon);
      movePlayer(dt, 14, clear ? Lagoon.START + 60 : Lagoon.START - 40);
      Lagoon.update(S, dt, { sound, hurt, say });
      if (S.scene === "lagoon") {                          // not just lost
        follow(clear ? Lagoon.START : Lagoon.START - 40);
        if (clear && p.x >= Lagoon.START + 50) startThirst();
      }
    } else if (S.scene === "thirst") {
      const struggle = pressed.jump || pressed.magic;
      movePlayer(dt, Lagoon.START + 12, Lagoon.END - 12);
      Lagoon.updateBoss(S, dt, { sound, hurt, say, drain, struggle });
      if (S.boss.hp <= 0 && S.scene === "thirst") {
        go("drained"); p.held = false; S.boss.hearts = []; S.boss.state = "rest";
        say("The Bloodthirster is beaten!", 3);
      }
    } else if (S.scene === "drained") {
      movePlayer(dt, Lagoon.START + 12, Lagoon.END - 12);
      if (T > 2.8) {
        go("won");
        show("You beat the Bloodthirster!", "Level 2 complete. The road to Jasperkine continues soon.",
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
    if (p.charge > 0.3) {                                  // energy gathering at the hand
      const k = Math.min(1, p.charge / CHARGE_TIME), full = k >= 1;
      const hx = x - S.cam + p.face * 11, hy = y - HEROES[S.hero].magic;
      const r = 1 + Math.round(k * 4) + (full ? Math.round(Math.sin(S.t * 25)) : 0);
      box(g, hx - r, hy - r, r * 2, r * 2, full ? "#ffe36a" : "#7a5cff");
      box(g, hx - 1, hy - 1, 2, 2, "#ffffff");
      box(g, x - S.cam - 11, y - 52, 22, 4, "#0d0b14");
      box(g, x - S.cam - 10, y - 51, Math.round(20 * k), 2, full ? "#ffe36a" : "#9fe8ff");
    }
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

  function drawPortal(x, y, size) {
    const oval = (rx, color) => {
      g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx * size, rx * 1.5 * size, 0, 0, 7); g.fill();
    };
    oval(19 + Math.sin(S.t * 7), "#7a3ad8");
    oval(16, "#050208");
    for (let i = 0; i < 30; i++) {
      const k = (i / 30 + S.t * 0.4) % 1, a = i * 2.4 + S.t * 4;
      box(g, x + Math.cos(a) * 15 * (1 - k) * size, y + Math.sin(a) * 22 * (1 - k) * size, 2, 2,
          i % 3 ? "#4a1a8a" : "#b88aff");
    }
  }

  function draw() {
    g.save();
    if (S.shake > 0) g.translate(Math.round(Math.sin(S.t * 90) * 2), Math.round(Math.cos(S.t * 70)));
    const p = S.p;
    if (S.scene === "street" || S.scene === "crumble") {
      const hole = S.scene === "crumble" && S.sceneT > 0.9 ? { x: HOLE_AT - 24, w: 48 } : null;
      drawStreet(g, S.cam, hole, S.t);
      if (S.scene === "crumble" && !hole) {                 // cracks
        for (let i = 0; i < S.sceneT * 30; i++) box(g, p.x - S.cam - 14 + i, 151 + (i * 7) % 6, 2, 2, "#2a1c18");
      }
      drawHero(p.x, p.y);
      drawSnow(g, S.cam, S.t);
    } else if (S.scene === "falling") {
      box(g, 0, 0, VIEW_W, VIEW_H, "#1a1016");
      for (let i = 0; i < 40; i++) {
        const y = ((i * 47 - S.sceneT * 260) % 220 + 220) % 220 - 20;
        const left = i % 2 === 0;
        box(g, left ? 0 : VIEW_W - 60 - (i % 5) * 8, y, 60 + (i % 5) * 8, 16, i % 3 ? "#4a3026" : "#2f1f1c");
      }
      sprite(images[S.hero], FRAME.jump, 32, 48, S.cam + 160 + Math.sin(S.sceneT * 4) * 14, 112, 47,
             Math.floor(S.sceneT * 3) % 2);
    } else if (S.level === 2) {
      Lagoon.drawBack(g, S.cam, S.t);
      const fade = S.scene === "drained" ? Math.max(0, 1 - S.sceneT / 2) : S.scene === "won" ? 0 : 1;
      if (S.boss) Lagoon.drawBoss(g, S.cam, S.t, S.boss, images, fade);
      Lagoon.drawThings(g, S.cam, S.t, S.lagoon, images);
      drawHero(p.x, p.y);
      Lagoon.drawFront(g, S.cam, S.t, p);
      if (S.boss) Lagoon.drawAttacks(g, S.cam, S.t, S.boss, p, S.d);
    } else {
      Workshop.drawBack(g, S.cam, S.t);
      drawLair(g, S.cam, S.t);
      if (S.boss) {
        g.save();
        g.beginPath(); g.rect(0, 0, VIEW_W, GROUND_Y + 2); g.clip();     // hides him below the floor
        drawBoss();
        g.restore();
      }
      if (!S.boss || S.boss.x < 815) drawHidingBench(g, S.cam, S.t);
      Workshop.drawThings(g, S.cam, S.t, S.shop);
      const open = S.scene === "portal" ? 1 : S.scene === "beaten" ? Math.min(1, S.sceneT - 2.5) : 0;
      if (open > 0) drawPortal(PORTAL_X - S.cam, GROUND_Y - 26, open);
      if (S.scene !== "portal") drawHero(p.x, p.y);
      Workshop.drawFront(g, S.cam, S.t, p);
      if (S.scene === "portal") {                           // swallowed up
        const k = Math.min(1, S.sceneT / 2);
        drawPortal(PORTAL_X - S.cam + (160 - PORTAL_X + S.cam) * k, GROUND_Y - 26 - 34 * k, 1 + k * k * 9);
      }
    }
    for (const b of S.bolts) {
      const x = b.x - S.cam;
      if (b.power > 1) {                                  // the charged blast
        box(g, x - b.dir * 22 - 6, b.y - 3, 12, 6, "#7a5cff");
        box(g, x - 9, b.y - 6, 18, 12, "#ffe36a");
        box(g, x - 6, b.y - 9, 12, 18, "#ffe36a");
        box(g, x - 5, b.y - 5, 10, 10, "#9fe8ff");
        box(g, x - 2, b.y - 2, 4, 4, "#ffffff");
        continue;
      }
      box(g, x - b.dir * 9, b.y - 1, 6, 2, "#7a5cff");
      box(g, x - 3, b.y - 3, 6, 6, "#9fe8ff");
      box(g, x - 1, b.y - 1, 2, 2, "#ffffff");
    }
    g.restore();

    if (["workshop", "fight", "lagoon", "thirst"].includes(S.scene)) {
      for (let i = 0; i < S.d.hp; i++) {
        const c = i < S.p.hp ? "#e8435a" : "#4a3a44";
        box(g, 6 + i * 11, 6, 3, 3, c); box(g, 11 + i * 11, 6, 3, 3, c);
        box(g, 6 + i * 11, 8, 8, 3, c); box(g, 8 + i * 11, 11, 4, 2, c);
      }
    }
    if (S.scene === "workshop") {
      const kids = 6 - 2 * Workshop.cagesLeft(S.shop), boxes = 5 - Workshop.jacksLeft(S.shop);
      g.font = "8px monospace";
      g.textAlign = "right";
      box(g, 180, 3, 137, 13, "#0d0b14dd");
      g.fillStyle = "#f4efe6";
      g.fillText(`Freed ${kids}/6  Boxes ${boxes}/5`, 312, 12);
    }
    if (S.scene === "lagoon") {
      g.font = "8px monospace";
      g.textAlign = "right";
      box(g, 208, 3, 109, 13, "#0d0b14dd");
      g.fillStyle = "#f4efe6";
      g.fillText(`Blood people ${8 - Lagoon.left(S.lagoon)}/8`, 312, 12);
    }
    if (S.scene === "fight" || S.scene === "thirst") {
      const full = S.scene === "fight" ? S.d.krampusHp : S.d.thirstHp;
      box(g, 208, 6, 104, 8, "#f4efe6");
      box(g, 210, 8, 100, 4, "#3a2230");
      box(g, 210, 8, Math.round(100 * Math.max(0, S.boss.hp) / full), 4, "#c0304a");
    }
    if (S.messageT > 0) {
      g.font = "8px monospace";
      g.textAlign = "center";
      // wrap long messages so they stay on screen
      const lines = [""];
      for (const word of S.message.split(" ")) {
        const next = (lines.at(-1) + " " + word).trim();
        if (g.measureText(next).width > 290) lines.push(word); else lines[lines.length - 1] = next;
      }
      const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 10;
      box(g, 160 - w / 2, 22, w, 3 + lines.length * 10, "#0d0b14dd");
      g.fillStyle = "#f4efe6";
      lines.forEach((line, i) => g.fillText(line, 160, 31 + i * 10));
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

  let startLevel = 1;
  const LEVELS = { 1: "The Escape From Krampus", 2: "Wrath of the Bloodthirster" };
  function title() {
    newRun("jasper");
    S.scene = "title"; S.messageT = 0;
    const heading = () => `Level ${startLevel}: ${LEVELS[startLevel]}<br>Who will you play?`;
    show("The Journey to Jasperkine", heading(),
      Object.entries(HEROES).map(([id, h]) => [h.name, () => {
        wakeAudio();
        newRun(id);
        if (startLevel === 2) startLagoon();
      }]));
    const mode = document.createElement("button");
    const modeLabel = () => {
      mode.textContent = hardMode ? "Hard mode: on" : "Hard mode: off";
      mode.setAttribute("aria-pressed", hardMode);
    };
    mode.onclick = () => { hardMode = !hardMode; modeLabel(); };
    modeLabel();
    const pick = document.createElement("button");
    const label = () => { pick.textContent = `Switch to Level ${3 - startLevel}`; };
    pick.onclick = () => {
      startLevel = 3 - startLevel;
      overlay.querySelector("p").innerHTML = heading();
      label();
    };
    label();
    const options = document.createElement("div");
    options.className = "picks";
    options.append(pick, mode);
    overlay.append(options);
  }

  let last;
  function loop(now) {
    const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
    last = now;
    music?.set(S.scene === "fight" || S.scene === "thirst" ? "boss" : SUNNY.includes(S.scene) ? "jolly" : "creepy");
    if (S.scene === "title") { S.t += dt; drawStreet(g, 0, null, S.t); drawSnow(g, 0, S.t); }
    else {
      if (S.scene !== "lost" && S.scene !== "won") update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  Promise.all([...Object.keys(HEROES).map(n => load(n, `assets/characters/${n}.png`)),
               load("krampus", "assets/krampus.png"),
               load("bloodfolk", "assets/bloodfolk.png"), load("bloodthirster", "assets/bloodthirster.png")])
    .then(() => {
      title();
      requestAnimationFrame(loop);
      window.jasperkine = { get state() { return S; }, get track() { return music?.track; } };     // for testing
    })
    .catch(err => { overlay.textContent = err.message; });
})();
