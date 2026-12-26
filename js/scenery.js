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

const BULBS = ["#ff4a4a", "#4ade6a", "#ffd23f", "#4aa8ff"];
const SNOW = "#f4f8ff", SNOW_D = "#cfdcee";

function dot(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

function bulb(g, x, y, i, t) {
  const color = BULBS[i % BULBS.length];
  if ((i + Math.floor(t * 2)) % 3) dot(g, x + 1, y + 1, 3.5, color + "55");   // glow as they twinkle
  box(g, x, y, 2, 3, color);
}

function wreath(g, x, y) {
  dot(g, x, y, 7, "#2f6b3a");
  dot(g, x, y, 3, "#00000066");
  for (const [dx, dy] of [[-5, -1], [2, -5], [5, 2], [-2, 4]]) box(g, x + dx, y + dy, 2, 2, "#d8303f");
  box(g, x - 3, y + 5, 6, 3, "#d8303f");
}

function house(g, x, wall, roof, door, t) {
  box(g, x, 80, 130, 60, wall);
  for (let y = 86; y < 140; y += 7) box(g, x, y, 130, 1, "#00000022");   // siding
  box(g, x + 92, 46, 12, 24, "#7a4038");                                  // chimney
  box(g, x + 90, 43, 16, 4, SNOW);
  tri(g, roof, x - 8, 80, x + 65, 44, x + 138, 80);
  tri(g, SNOW, x - 8, 80, x + 65, 41, x + 138, 80, x + 126, 79, x + 65, 49, x + 4, 79);
  box(g, x - 8, 79, 146, 3, SNOW_D);
  for (let i = 6; i < 140; i += 13) tri(g, "#e6f0ff", x - 8 + i, 81, x - 6 + i, 86 + (i % 3) * 2, x - 4 + i, 81);
  box(g, x + 56, 106, 18, 34, door);
  box(g, x + 70, 123, 2, 2, "#f2c14e");
  wreath(g, x + 65, 115);
  for (const wx of [14, 96]) {
    box(g, x + wx - 2, 94, 24, 22, "#f4efe6");
    box(g, x + wx, 96, 20, 18, "#ffe9a8");                                // warm light inside
    box(g, x + wx + 9, 96, 2, 18, "#f4efe6");
    box(g, x + wx, 104, 20, 2, "#f4efe6");
    box(g, x + wx - 3, 116, 26, 3, SNOW);
    for (let i = 0; i < 4; i++) bulb(g, x + wx + i * 7 - 2, 91, i + wx, t);
  }
  for (let i = 0; i < 12; i++) bulb(g, x - 2 + i * 12, 83, i, t);         // eaves
  for (let i = 1; i < 6; i++) {                                           // gable
    bulb(g, x - 8 + i * 12, 80 - i * 6, i, t);
    bulb(g, x + 136 - i * 12, 80 - i * 6, i + 2, t);
  }
  dot(g, x + 65, 41, 3, "#ffd23f");
}

function wheel(g, x, y) {
  dot(g, x, y, 6, "#17141c");
  box(g, x - 2, y - 2, 4, 4, "#9aa0ac");
}

// the family's tall black station wagon, with a cargo box on the roof
function wagon(g, x) {
  const body = "#262430", glass = "#a9d3ee";
  tri(g, body, x + 2, 146, x + 2, 120, x + 6, 117, x + 36, 117, x + 45, 130, x + 56, 133, x + 58, 138, x + 58, 146);
  box(g, x + 7, 120, 11, 10, glass);
  box(g, x + 20, 120, 10, 10, glass);
  tri(g, glass, x + 32, 120, x + 36, 120, x + 42, 130, x + 32, 130);
  box(g, x + 3, 134, 54, 1, "#5a586e");
  box(g, x + 1, 141, 57, 5, "#46434f");                                   // rugged lower trim
  box(g, x + 55, 135, 3, 3, "#ffe9a0");
  box(g, x + 2, 130, 2, 5, "#d8415a");
  box(g, x + 7, 115, 30, 1, "#9aa0ac");                                   // roof rails
  box(g, x + 11, 113, 2, 3, "#9aa0ac"); box(g, x + 30, 113, 2, 3, "#9aa0ac");
  tri(g, "#0e0c12", x + 8, 113, x + 10, 106, x + 33, 106, x + 39, 110, x + 38, 113);
  box(g, x + 11, 108, 21, 1, "#55525f");
  wheel(g, x + 13, 145); wheel(g, x + 46, 145);
}

// the white minivan, a little taller than the wagon
function minivan(g, x) {
  const body = "#f4f3f0", glass = "#8fbcd8";
  tri(g, body, x + 1, 146, x + 1, 117, x + 6, 112, x + 36, 112, x + 50, 128, x + 59, 133, x + 60, 138, x + 60, 146);
  box(g, x + 6, 116, 11, 11, glass);
  box(g, x + 19, 116, 13, 11, glass);
  tri(g, glass, x + 34, 116, x + 38, 116, x + 47, 128, x + 34, 128);
  box(g, x + 18, 128, 1, 16, "#b9b7b2"); box(g, x + 33, 128, 1, 16, "#b9b7b2");   // sliding door
  box(g, x + 8, 131, 24, 1, "#b9b7b2");
  box(g, x + 1, 141, 59, 3, "#c6c4c0");
  box(g, x + 57, 135, 3, 3, "#ffe9a0");
  box(g, x + 1, 128, 2, 6, "#d8415a");
  box(g, x + 8, 110, 27, 2, SNOW_D);
  wheel(g, x + 13, 145); wheel(g, x + 47, 145);
}

function pine(g, x, t) {                              // a yard tree dressed for Christmas
  box(g, x - 3, 138, 6, 12, "#6b4630");
  for (const [y, w] of [[140, 22], [124, 18], [108, 13]]) {
    tri(g, "#2f6b45", x - w, y, x, y - 28, x + w, y);
    box(g, x - w + 2, y - 2, 8, 2, SNOW); box(g, x + w - 11, y - 2, 8, 2, SNOW);
  }
  [[-12, 134], [3, 130], [13, 136], [-6, 119], [8, 114], [-3, 102], [1, 93]].forEach(([dx, dy], i) => bulb(g, x + dx, dy, i, t));
  tri(g, "#ffd23f", x - 4, 82, x, 74, x + 4, 82);
  tri(g, "#ffd23f", x - 4, 77, x, 85, x + 4, 77);
}

function snowman(g, x) {
  dot(g, x, 142, 10, SNOW); dot(g, x, 128, 7, SNOW); dot(g, x, 117, 5, SNOW);
  box(g, x - 5, 109, 10, 4, "#1d1b26"); box(g, x - 7, 112, 14, 2, "#1d1b26");
  box(g, x - 6, 121, 12, 3, "#d8303f");
  box(g, x - 2, 115, 1, 2, "#1d1b26"); box(g, x + 2, 115, 1, 2, "#1d1b26");
  tri(g, "#f08a30", x, 118, x + 8, 120, x, 121);
  for (const y of [127, 131, 140]) box(g, x, y, 2, 2, "#1d1b26");
}

function candyCane(g, x) {
  for (let y = 134; y < 150; y += 3) box(g, x, y, 3, 3, (y / 3) % 2 < 1 ? "#d8303f" : SNOW);
  box(g, x, 131, 8, 3, "#d8303f"); box(g, x + 5, 134, 3, 3, SNOW);
}

// hole: null, or {x, w} for where the street has given way
function drawStreet(g, cam, hole, t) {
  box(g, 0, 0, VIEW_W, VIEW_H, "#8fb4d6");
  box(g, 0, 90, VIEW_W, 60, "#b4cde4");
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 97 - cam * 0.2) % 420 + 420) % 420 - 50;
    box(g, cx, 20 + (i * 13) % 34, 36, 8, "#e8eef8");
    box(g, cx + 8, 15 + (i * 13) % 34, 18, 6, "#e8eef8");
  }
  g.save();
  g.translate(-Math.round(cam), 0);
  box(g, -20, 137, 1200, 13, SNOW);                          // snowy lawns
  house(g, 30, "#77803f", "#4a3a34", "#7a4a2c", t);          // the family's olive green house
  box(g, 168, 140, 126, 10, "#b9bec8");                      // shoveled driveway
  wagon(g, 170);
  minivan(g, 232);
  pine(g, 322, t);
  house(g, 360, "#d9b98a", "#8a4a3c", "#3f5f7a", t);
  snowman(g, 530);
  house(g, 565, "#8fa9bd", "#48505e", "#8a2f36", t);
  pine(g, 740, t);
  house(g, 790, "#c98f86", "#5a3c40", "#3f6a4a", t);
  snowman(g, 960);
  for (const x of [14, 160, 298, 346, 500, 555, 707, 772, 930]) candyCane(g, x);
  box(g, -20, GROUND_Y, 1200, 8, "#dde6f2");                 // snowy sidewalk
  for (let x = 0; x < 1100; x += 28) box(g, x, GROUND_Y + 3, 1, 5, "#aebbd0");
  box(g, -20, 158, 1200, 22, "#585a66");                     // plowed road
  box(g, -20, 158, 1200, 3, SNOW_D);
  for (let x = 0; x < 1100; x += 40) box(g, x, 168, 20, 2, "#f2d45c");
  for (let x = 6; x < 1100; x += 47) box(g, x, 176 + (x % 3), 16, 3, SNOW_D);
  if (hole) {
    box(g, hole.x, GROUND_Y - 2, hole.w, 32, "#120b12");
    for (let i = 0; i < hole.w; i += 8) {
      tri(g, "#6b4630", hole.x + i, 150, hole.x + i + 4, 156 + (i % 3) * 3, hole.x + i + 8, 150);
    }
  }
  g.restore();
}

// falling snow, drawn in front of everything on the street
function drawSnow(g, cam, t) {
  for (let i = 0; i < 90; i++) {
    const x = ((i * 67 + Math.sin(t + i) * 8 - cam * 0.6) % 330 + 330) % 330 - 5;
    const y = (i * 29 + t * (16 + (i % 4) * 7)) % 185 - 3;
    box(g, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, "#ffffff");
  }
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
  nailToy(g, x + 6, 128);
  nailToy(g, x + 30, 128);
}

// Krampus's lair, at the right-hand end of the cave (x = 900 on)
function drawLair(g, cam, t) {
  const lair = Math.min(1, Math.max(0, (cam - 740) / 160));
  g.save();
  g.translate(-Math.round(cam), 0);
  box(g, 880, 0, 360, GROUND_Y, "#14121f");
  box(g, 880, 0, 360, GROUND_Y, `rgba(60, 8, 24, ${0.55 * lair})`);
  for (let x = 940; x < 1220; x += 92) {
    cage(g, x, 112, 30, 36);
    box(g, x + 12, 96, 2, 2, "#f4efe6"); box(g, x + 18, 96, 2, 2, "#f4efe6"); // peeking teddy
    box(g, x + 10, 99, 12, 12, "#5a3a40");
    const f = Math.round(Math.sin(t * 9 + x) * 3);
    tri(g, "#e8602a", x + 46, 150, x + 52, 128 + f, x + 58, 150);
    tri(g, "#ffc85a", x + 49, 150, x + 52, 138 - f, x + 55, 150);
  }
  box(g, 880, GROUND_Y, 360, 30, "#2b1a24");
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
