// Clawberry's little shopper. Poses are in a 200-unit local space, feet at y = 200.
const outlines = new Map();
const ink = '#774059', seam = '#b95572', milk = '#fffdf2', sides = [-1, 1];

export function drawBunny(ctx, x, y, height, facing = 1, stride = 0, moving = false, time = 0, happy = false) {
  const {sin, cos} = Math;
  const step = moving ? sin(stride) : 0;
  const breath = sin(time * 2.7);
  const bounce = happy ? 19 * Math.abs(sin(time * 6)) : moving ? 5 * step ** 2 : 0;
  const turn = facing * (moving ? 1 : .42);

  function paint(path, fill, stroke, weight) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }
  function shape(d, fill, stroke, weight = 3) {
    if (!outlines.has(d)) outlines.set(d, new Path2D(d));
    paint(outlines.get(d), fill, stroke, weight);
  }
  function oval(cx, cy, rx, ry, fill, stroke, weight = 3, angle = 0) {
    const path = new Path2D();
    path.ellipse(cx, cy, rx, ry, angle, 0, 2 * Math.PI);
    paint(path, fill, stroke, weight);
  }
  function tint(gradient, colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }
  const light = (cx, cy, r, ...colors) => tint(ctx.createRadialGradient(cx, cy, 0, cx, cy, r), colors);
  const shade = (y1, y2, ...colors) => tint(ctx.createLinearGradient(0, y1, 0, y2), colors);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(height / 200, height / 200);
  ctx.translate(0, -200 - bounce);
  ctx.lineCap = ctx.lineJoin = 'round';

  // Mint backpack and pompom
  ctx.save();
  ctx.translate(-facing * (27 + 7 * Math.abs(turn)), 151 + breath * 1.6);
  ctx.rotate(-.14 * facing);
  oval(0, 2, 19, 23, light(-8, -6, 32, '#c9fff3', '#64dfcc', '#5192ae'), ink, 3.2);
  oval(-6 * facing, 3, 12, 9, '#a2f3db', '#428d9b', 2.5);
  oval(-8 * facing, 3, 3, 3, '#fff780', ink, 1.8);
  oval(-5 * facing, 20, 12, 11, light(-7 * facing, 15, 16, '#fff', milk, '#efb1bd'), ink);
  ctx.restore();

  // The supporting leg stays planted as the moving foot swings past it.
  for (const side of sides) {
    const lift = moving ? Math.max(0, cos(stride) * side) : 0;
    ctx.save();
    ctx.translate(side * (16 + 7 * step * facing) + 3 * turn,
      189 + (happy ? 0 : bounce) - lift * 12);
    ctx.rotate(.1 * side - lift * .32 * facing);
    oval(0, -12, 10, 16, milk, ink);
    ctx.scale(side, 1);
    shape('M-14 1 Q-14-11-9-12 Q-1-15 8-12 L16-5 Q22 0 17 6 Q15 9-2 9 Q-14 9-14 1Z',
      shade(-12, 9, '#ffacca', '#fc668f', '#e9417a'), ink);
    shape('M3 6 Q-1-6 12-7 Q22-4 19 4 L16 7Z', milk, seam, 1.6);
    shape('M-14 1 Q-2 5 19 1 Q22 10 12 10 L-6 10 Q-16 10-14 1Z', '#fff1db', ink, 2.4);
    shape('M-4-8 L1-6 M-6-4 L-2-3', null, milk, 2.4);
    ctx.restore();
  }

  function paws() {
    for (const side of sides) {
      ctx.save();
      ctx.translate((happy ? 29 : 24) * side, happy ? 151 : 139);
      ctx.scale(side, 1);
      ctx.rotate(happy ? -1.93 + sin(time * 13) * .15 : -.2 - .52 * step * side + .07 * breath);
      oval(7, 18, 11, 17, light(5, 17, 18, '#fff', milk, '#efb4bd'), ink, 3, -.18);
      oval(8, 5, 12, 11, shade(-5, 16, '#fff9ba', '#ffb463'), ink);
      shape('M0 9 Q10 14 18 5', null, milk, 2);
      if (happy) {
        oval(7, 22, 4.5, 3.6, '#ff91aa');
        for (const toe of [-1, 0, 1]) oval(9 + 4.6 * toe, 29 - Math.abs(toe), 1.7, 2, '#ff91aa');
      }
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(2 * step + turn * 3, breath * .9);
  if (!happy) paws();

  // Dungarees
  shape('M-21 126 Q-33 147-31 166 Q-30 185-14 185 Q-5 185 0 181 Q6 185 14 185 Q30 185 31 166 Q33 147 21 126Z',
    shade(142, 186, '#e93370', '#ff94b2', '#fb568e', '#df3769'), ink, 3.6);
  ctx.translate(turn * 5, 0);
  shape('M-11 133 L-10 151 Q0 157 10 151 L11 133Z', '#ffd582', seam, 2);
  for (const side of sides) {
    oval(side * 17, 151, 4.4, 4.4, shade(147, 156, '#ffffab', '#ffac36'), ink, 2);
    oval(side * 17 - 1, 150, 1.6, 1.5, '#fff');
  }
  shape('M-13 158 H13 V165 Q13 174 0 176 Q-13 174-13 165Z', '#ffb4cc', seam, 2);
  shape('M0 172 C-17 163-6 156 0 162 C6 156 17 163 0 172', '#fffbe2');
  ctx.restore();

  // Head and ears, with a slight delay in the flex of the ears.
  ctx.save();
  ctx.translate(step * 3 + turn * 4, 134 + breath * 1.8);
  ctx.rotate(step * .05 + sin(time * 1.7) * .028 + (happy ? sin(time * 6) * .07 : 0));
  ctx.translate(0, -134);
  const sway = moving ? .14 * sin(stride - .8) : .045 * sin(time * 2.7 - .6);
  ctx.save();
  ctx.translate(-28, 60);
  ctx.rotate(sway - turn * .08);
  shape('M-16 5 C-30-20-33-51-14-56 C5-61 14-21 12-3Z',
    light(-15, -39, 46, '#fff', milk, '#f6c8ca'), ink, 3.8);
  shape('M-10-4 C-21-26-22-44-13-46 C-4-47 3-24 3-9Z',
    shade(-44, -4, '#ff8aa5', '#ffccd4', '#ffa6bd'));
  shape('M-22-33 Q-22-44-16-47', null, '#fff', 3.5);
  ctx.restore();

  ctx.save();
  ctx.translate(23, 54);
  ctx.rotate(-sway - turn * .08);
  shape('M-12-3 C-11-45 15-61 32-39 C40-29 30-4 17 7Z',
    light(10, -34, 44, '#fff', milk, '#f1bdc6'), ink, 3.8);
  shape('M-3-1 Q3-32 18-33 Q28-27 11 3Z', '#ffb2c2');
  shape('M-2-34 Q12-62 32-42 C46-29 43-12 31-11 C18-10 23-33-2-34Z',
    light(18, -42, 36, '#fff', milk, '#f9ccd0'), ink, 3.4);
  ctx.restore();

  // Soft cheeks, a cool reflected rim and a warm highlight above the eyes.
  shape('M-68 87 C-64 56-39 41 0 41 C38 41 64 56 68 87 C82 124 53 144 0 144 C-53 144-82 124-68 87Z',
    light(-10, 68, 83, '#fff', '#fffef8', '#fff8e9', '#efb7c6'), ink, 4.1);
  shape('M-64 88 C-59 56-23 41 11 45 C-30 49-48 62-64 88Z', '#fff');
  shape('M-55 94 Q-52 76-39 67', null, '#fff', 4.5);
  ctx.save();
  ctx.translate(turn * 10, 0);
  const blink = (time + .5) % 4.4;
  const openness = Math.min(1, Math.abs(blink - .1) * 11);
  for (const side of sides) {
    ctx.save();
    ctx.translate(45 * side - turn * 3, 114);
    ctx.scale(1, .67);
    oval(0, 0, 18, 18, light(0, 0, 18, '#ff92a0', '#ffacb0', '#ffadba00'));
    oval(-3, -2, 2.6, 2.4, '#fff3ee');
    oval(2, -3, 1.5, 1.5, '#fff3ee');
    ctx.restore();
    ctx.save();
    ctx.translate(26 * side, 101);
    if (happy) {
      shape('M-9 2 Q0-13 9 2', null, '#552c42', 5);
    } else if (openness < .27) {
      shape('M-8 0 Q0 4 8 0', null, '#552c42', 3.2);
    } else {
      ctx.scale(1, openness);
      oval(0, 0, 9.2, 11.6, shade(-9, 10, '#391f34', '#54273d', '#9a5356'), '#482538', 1.6);
      oval(0, 7, 4, 1.8, '#ffc69f');
      oval(-3, -4, 3.45, 3.45, '#fff');
      oval(3, 1, 1.8, 1.8, '#fff');
    }
    ctx.restore();
  }
  if (happy) {
    shape('M-9 112 Q0 115 9 112 C10 129-10 129-9 112Z', '#6c314b', '#6c314b', 2);
    oval(0, 121, 5.2, 3.4, '#ff97ab');
  } else {
    shape('M-8 113 Q-4 120 0 112 Q4 120 8 113 M0 109 L0 112', null, '#6b3945', 2.7);
  }
  shape('M0 111 Q-8 107-3 105 Q0 104 3 105 Q8 107 0 111', '#784053');
  ctx.restore();

  // Strawberry barrette
  ctx.save();
  ctx.translate(42 + turn * 4, 57);
  ctx.rotate(.57 + sway * .25);
  oval(0, 4, 18, 18, '#c353672b');
  shape('M0-13 C14-18 23-5 13 8 Q0 26-13 8 C-23-5-14-18 0-13Z',
    light(-8, -8, 26, '#ffaeac', '#ff526d', '#de2258'), ink, 3);
  shape('M0-13 Q-8-24-13-17 Q-16-13-7-11 Q-16-6-10-4 Q-4-4 0-9 Q7 0 11-5 Q13-8 7-12 Q18-16 11-19 Q5-20 0-13Z',
    shade(-20, -4, '#ccf58f', '#57c896'), '#52725e', 2.4);
  for (const [sx, sy] of [[-9, 0], [0, -2], [9, 0], [-4, 7], [4, 7]]) {
    oval(sx, sy, 1.5, 2.2, '#fff3a4');
  }
  ctx.restore();
  ctx.restore();
  if (happy) paws();
  ctx.restore();
}
