// Backgrounds for Level 1, drawn in code on the 320x180 canvas.
const VIEW_W = 320, VIEW_H = 180, GROUND_Y = 150;

function box(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function tri(g, color, ...pts) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.fill();
}

function house(g, x, wall, roof, door) {
  box(g, x, 80, 130, 60, wall);
  for (let y = 86; y < 140; y += 7) box(g, x, y, 130, 1, "#00000022");   // siding
  tri(g, roof, x - 8, 80, x + 65, 44, x + 138, 80);
  box(g, x - 8, 79, 146, 3, "#00000055");
  box(g, x + 56, 106, 18, 34, door);
  box(g, x + 70, 123, 2, 2, "#f2c14e");
  for (const wx of [14, 96]) {
    box(g, x + wx - 2, 94, 24, 22, "#f4efe6");
    box(g, x + wx, 96, 20, 18, "#8fc4e8");
    box(g, x + wx + 9, 96, 2, 18, "#f4efe6");
    box(g, x + wx, 104, 20, 2, "#f4efe6");
  }
}

function car(g, x, body, shine) {
  box(g, x, 134, 54, 11, body);
  tri(g, body, x + 10, 135, x + 17, 123, x + 38, 123, x + 46, 135);
  box(g, x + 18, 126, 9, 8, "#a9d3ee");
  box(g, x + 29, 126, 10, 8, "#a9d3ee");
  box(g, x + 1, 136, 52, 1, shine);
  box(g, x + 51, 138, 3, 3, "#ffe9a0");
  box(g, x, 138, 2, 3, "#d8415a");
  for (const wx of [11, 42]) {
    g.fillStyle = "#17141c";
    g.beginPath(); g.arc(x + wx, 145, 6, 0, 7); g.fill();
    box(g, x + wx - 2, 143, 4, 4, "#9aa0ac");
  }
}

function tree(g, x) {
  box(g, x - 3, 114, 6, 36, "#6b4630");
  for (const [dx, dy, r] of [[0, 100, 18], [-12, 110, 12], [12, 110, 12]]) {
    g.fillStyle = "#3f8a4a";
    g.beginPath(); g.arc(x + dx, dy, r, 0, 7); g.fill();
  }
}

// hole: null, or {x, w} for where the street has given way
function drawStreet(g, cam, hole) {
  box(g, 0, 0, VIEW_W, VIEW_H, "#9fd0ee");
  box(g, 0, 90, VIEW_W, 60, "#bfe0f2");
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 97 - cam * 0.2) % 420 + 420) % 420 - 50;
    box(g, cx, 20 + (i * 13) % 34, 36, 8, "#ffffff");
    box(g, cx + 8, 15 + (i * 13) % 34, 18, 6, "#ffffff");
  }
  g.save();
  g.translate(-Math.round(cam), 0);
  box(g, -20, 138, 1200, 12, "#5f9a4a");                    // lawns
  house(g, 30, "#77803f", "#4a3a34", "#7a4a2c");            // the family's olive green house
  box(g, 168, 140, 126, 10, "#b9b4ad");                     // driveway
  car(g, 170, "#23212b", "#55536a");
  car(g, 232, "#f2f1ee", "#c6c4c0");
  tree(g, 318);
  house(g, 360, "#d9b98a", "#8a4a3c", "#3f5f7a");
  tree(g, 530);
  house(g, 565, "#8fa9bd", "#48505e", "#8a2f36");
  tree(g, 735);
  house(g, 790, "#c98f86", "#5a3c40", "#3f6a4a");
  tree(g, 965);
  box(g, -20, GROUND_Y, 1200, 8, "#c9c4bc");                // sidewalk
  for (let x = 0; x < 1100; x += 28) box(g, x, GROUND_Y, 1, 8, "#9a958e");
  box(g, -20, 158, 1200, 22, "#55525c");                    // road
  for (let x = 0; x < 1100; x += 40) box(g, x, 168, 20, 2, "#f2d45c");
  if (hole) {
    box(g, hole.x, GROUND_Y - 2, hole.w, 32, "#120b12");
    for (let i = 0; i < hole.w; i += 8) {
      tri(g, "#6b4630", hole.x + i, 150, hole.x + i + 4, 156 + (i % 3) * 3, hole.x + i + 8, 150);
    }
  }
  g.restore();
}

function jackInTheBox(g, x, y, t) {
  const up = 5 + Math.round(Math.sin(t * 3 + x) * 2);
  box(g, x, y - 11, 13, 11, "#7a2e3a");
  box(g, x + 5, y - 11, 3, 11, "#c9a14a");
  for (let i = 0; i < up; i += 2) box(g, x + 5 + (i % 4 ? 1 : -1), y - 12 - i, 3, 1, "#8a8f9a");
  const h = y - 12 - up;
  box(g, x + 3, h - 7, 8, 7, "#d8d2c0");
  tri(g, "#4f3a6a", x + 2, h - 7, x + 7, h - 15, x + 12, h - 7);
  box(g, x + 4, h - 5, 2, 2, "#c0203a"); box(g, x + 8, h - 5, 2, 2, "#c0203a");
  box(g, x + 4, h - 2, 6, 1, "#1a1016");
}

function nailToy(g, x, y) {                         // a wooden toy horse bristling with nails
  box(g, x + 2, y - 9, 14, 5, "#9a6a40");
  box(g, x + 13, y - 15, 5, 8, "#9a6a40");
  box(g, x + 3, y - 4, 2, 4, "#6b4630"); box(g, x + 13, y - 4, 2, 4, "#6b4630");
  for (const [dx, dy] of [[4, -14], [8, -13], [11, -14], [17, -19]]) {
    box(g, x + dx, y + dy, 1, 5, "#c8ced8"); box(g, x + dx - 1, y + dy, 3, 1, "#c8ced8");
  }
}

function cage(g, x, y, w, h) {
  box(g, x, y - h, w, 3, "#8a5c36");
  box(g, x, y - 3, w, 3, "#8a5c36");
  for (let i = 0; i < w; i += 5) box(g, x + i, y - h, 2, h, "#6b4630");
}

function bench(g, x, t) {
  box(g, x, 128, 58, 5, "#7a5034");
  box(g, x, 133, 58, 2, "#4a3022");
  box(g, x + 4, 133, 4, 17, "#5a3a28"); box(g, x + 50, 133, 4, 17, "#5a3a28");
  jackInTheBox(g, x + 6, 128, t);
  nailToy(g, x + 30, 128);
}

function lantern(g, x, t) {
  const flick = Math.sin(t * 11 + x) * 2;
  box(g, x + 3, 0, 1, 56, "#2a2430");
  g.fillStyle = "#e8a03018";
  g.beginPath(); g.arc(x + 4, 62, 26 + flick, 0, 7); g.fill();
  box(g, x, 56, 8, 11, "#2a2430");
  box(g, x + 2, 58, 4, 7, "#ffc85a");
}

// The workshop in the lagoon, then Krampus's lair from x = 900
function drawCave(g, cam, t) {
  const lair = Math.min(1, Math.max(0, (cam - 740) / 160));
  box(g, 0, 0, VIEW_W, VIEW_H, "#14121f");
  for (let i = 0; i < 14; i++) {                             // distant rock
    const x = ((i * 53 - cam * 0.3) % 742 + 742) % 742 - 60;
    tri(g, "#1d1a2c", x - 24, 122, x + (i % 3) * 8, 46 + (i * 29) % 50, x + 30, 122);
  }
  box(g, 0, 112, VIEW_W, 38, "#12363a");                     // the lagoon
  for (let i = 0; i < 26; i++) {
    const x = ((i * 41 - cam * 0.5 + Math.sin(t + i) * 6) % 360 + 360) % 360 - 20;
    box(g, x, 115 + (i * 17) % 32, 8 + (i % 4) * 4, 1, i % 3 ? "#2f6a66" : "#5fae8e");
  }
  for (let i = 0; i < 3; i++) {                              // eyes in the water
    if (Math.sin(t * 0.7 + i * 2.1) > 0.3) {
      const x = ((i * 190 - cam * 0.6) % 480 + 480) % 480 - 40;
      box(g, x, 124 + i * 5, 2, 2, "#c9e85a"); box(g, x + 6, 124 + i * 5, 2, 2, "#c9e85a");
    }
  }
  for (let i = 0; i < 24; i++) {                             // stalactites
    const x = ((i * 37 - cam * 0.8) % 888 + 888) % 888 - 40;
    tri(g, "#2a2136", x - 9, 0, x, 14 + (i * 23) % 30, x + 9, 0);
  }
  g.save();
  g.translate(-Math.round(cam), 0);
  for (const x of [70, 250, 450, 640, 830]) lantern(g, x, t);
  cage(g, 120, 150, 34, 40);
  bench(g, 180, t);
  cage(g, 300, 78 + Math.round(Math.sin(t) * 2), 24, 30);    // hanging cage
  box(g, 311, 0, 1, 48, "#5a5560");
  bench(g, 340, t);
  cage(g, 430, 150, 28, 30);
  bench(g, 500, t);
  cage(g, 590, 150, 40, 46);
  box(g, -20, GROUND_Y, 940, 5, "#6b4a34");                  // plank dock
  for (let x = 0; x < 920; x += 16) box(g, x, GROUND_Y, 1, 5, "#2e1e16");
  box(g, -20, 155, 940, 25, "#241a20");
  for (let x = 8; x < 920; x += 46) box(g, x, 155, 5, 25, "#3d2a20");
  // lair
  box(g, 900, 0, 340, GROUND_Y, `rgba(60, 8, 24, ${0.55 * lair})`);
  for (let x = 940; x < 1220; x += 92) {
    cage(g, x, 112, 30, 36);
    box(g, x + 12, 96, 2, 2, "#f4efe6"); box(g, x + 18, 96, 2, 2, "#f4efe6"); // peeking teddy
    box(g, x + 10, 99, 12, 12, "#5a3a40");
    const f = Math.round(Math.sin(t * 9 + x) * 3);
    tri(g, "#e8602a", x + 46, 150, x + 52, 128 + f, x + 58, 150);
    tri(g, "#ffc85a", x + 49, 150, x + 52, 138 - f, x + 55, 150);
  }
  box(g, 896, GROUND_Y, 344, 30, "#2b1a24");
  for (let x = 900; x < 1240; x += 22) box(g, x, GROUND_Y + 2, 14, 3, "#4a2a36");
  g.restore();
}

// The bench Krampus hides behind, drawn over him
function drawHidingBench(g, cam, t) {
  g.save();
  g.translate(-Math.round(cam), 0);
  box(g, 742, 100, 64, 50, "#3d2a20");
  for (let x = 746; x < 804; x += 12) box(g, x, 102, 1, 46, "#2a1c16");
  bench(g, 745, t);
  g.restore();
}
