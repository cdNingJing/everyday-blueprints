// Geometry and colours adapted from everyday-blueprints-logo-motion-15s.html.
// The homepage and the animated drawing share the same contours and colour stops.
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => x * x * (3 - 2 * x),
  q = (t, a, b) => clamp((t - a) / (b - a)),
  TAU = 2 * Math.PI
const f = (x) => Number(x.toFixed(3)),
  xy = (p) => p.map(f).join(' '),
  wrap = (a) => ((a % TAU) + TAU) % TAU

// A true compass arc: its center and radius are derived from the endpoints
// and signed sagitta. The very same circle is used for guide and final ink.
function arc(name, A, B, s, w = 1.38) {
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    chord = Math.hypot(dx, dy)
  if (!s || Math.abs(s) >= chord / 2) throw Error('Invalid sagitta ' + name)
  const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
    N = [-dy / chord, dx / chord]
  const R = (chord * chord) / (8 * Math.abs(s)) + Math.abs(s) / 2
  const off = s - Math.sign(s) * R
  const C = [M[0] + off * N[0], M[1] + off * N[1]]
  const a = Math.atan2(A[1] - C[1], A[0] - C[0]),
    b = Math.atan2(B[1] - C[1], B[0] - C[0]),
    delta = wrap(b - a),
    d = delta > Math.PI ? delta - TAU : delta
  const point = (t) => [C[0] + R * Math.cos(a + d * t), C[1] + R * Math.sin(a + d * t)]
  const path = (t) =>
    t <= 0
      ? ''
      : 'M' +
        xy(A) +
        ' A' +
        f(R) +
        ' ' +
        f(R) +
        ' 0 0 ' +
        (d > 0 ? 1 : 0) +
        ' ' +
        xy(t >= 1 ? B : point(t))
  return { name, A, B, C, R, a, d, length: R * Math.abs(d), w, point, path }
}
// Landmark coordinates traced against the supplied 1610 x 977 drawing.
// Each list contains start, through, end ... . Only visible contours are
// described. Junctions share coordinates so no rear contour crosses a front one.
const contours = [
  [
    '花苞外缘',
    3.1,
    [
      [62, 310],
      [173, 378],
      [314, 433],
      [498, 507],
      [654, 575],
      [762, 633],
      [859, 699],
    ],
  ],
  [
    '花苞下缘',
    3.1,
    [
      [62, 310],
      [242, 477],
      [421, 608],
      [625, 730],
      [811, 824],
      [950, 903],
      [994, 949],
    ],
  ],
  [
    '茎杆外侧',
    2.9,
    [
      [974, 738],
      [1032, 849],
      [1080, 977],
    ],
  ],
  [
    '茎杆内侧',
    2.9,
    [
      [945, 717],
      [961, 752],
      [972, 793],
      [973, 876],
      [994, 949],
      [998, 963],
      [1001, 977],
    ],
  ],
  [
    '花苞回折',
    2.1,
    [
      [923, 751],
      [949, 770],
      [972, 793],
    ],
  ],
  [
    '花苞细弧',
    1.45,
    [
      [198, 400],
      [435, 500],
      [654, 600],
      [770, 657],
      [859, 720],
    ],
  ],
  [
    '花苞小尖',
    2,
    [
      [280, 419],
      [260, 396],
      [245, 375],
      [273, 398],
      [314, 433],
    ],
  ],
  // Tall left sepal, behind the central thin folded structures.
  [
    '左后花瓣外缘',
    2.55,
    [
      [803, 21],
      [785, 81],
      [755, 160],
    ],
  ],
  [
    '左后花瓣内缘',
    2.55,
    [
      [803, 21],
      [818, 120],
      [857, 245],
    ],
  ],
  [
    '左后瓣细脊',
    1.2,
    [
      [803, 33],
      [800, 145],
      [815, 294],
    ],
  ],
  [
    '左花瓣弧面',
    2.65,
    [
      [747, 193],
      [709, 321],
      [698, 445],
      [710, 520],
      [729, 591],
      [744, 616],
      [767, 634],
    ],
  ],
  [
    '左瓣明折线',
    1.25,
    [
      [734, 350],
      [729, 456],
      [729, 591],
    ],
  ],
  // The foreground pointed petaloid tongue at the left.
  [
    '左细尖外缘',
    2.6,
    [
      [318, 225],
      [377, 265],
      [438, 322],
      [551, 402],
      [670, 437],
    ],
  ],
  [
    '左细尖内缘',
    2.6,
    [
      [318, 225],
      [363, 267],
      [412, 312],
      [484, 390],
      [558, 450],
      [583, 457],
      [606, 459],
      [645, 455],
      [670, 437],
    ],
  ],
  [
    '左瓣翻边',
    2.15,
    [
      [412, 312],
      [424, 318],
      [438, 322],
    ],
  ],
  [
    '左舌瓣卷曲',
    2.3,
    [
      [670, 437],
      [661, 460],
      [621, 476],
      [589, 465],
      [558, 450],
    ],
  ],
  [
    '左舌瓣凹面',
    1.28,
    [
      [451, 340],
      [524, 405],
      [594, 451],
    ],
  ],
  [
    '左舌瓣后缘',
    2.65,
    [
      [558, 450],
      [635, 513],
      [695, 565],
      [713, 604],
      [767, 634],
    ],
  ],
  [
    '左舌瓣内侧弧',
    1.4,
    [
      [621, 476],
      [668, 515],
      [716, 552],
      [724, 570],
      [729, 591],
    ],
  ],
  [
    '左舌瓣根部搭接',
    1.72,
    [
      [632, 567],
      [670, 574],
      [698, 581],
    ],
  ],
  [
    '左舌瓣暗层',
    2.05,
    [
      [621, 476],
      [658, 490],
      [698, 465],
    ],
  ],
  // Two narrow upper accents, and the unique curved central petal.
  [
    '细立瓣外缘',
    2.25,
    [
      [728, 92],
      [738, 148],
      [747, 193],
      [748, 207],
      [750, 219],
      [780, 288],
      [818, 346],
    ],
  ],
  [
    '细立瓣折返',
    2.05,
    [
      [728, 92],
      [755, 166],
      [769, 240],
    ],
  ],
  [
    '高挑瓣外缘',
    2.55,
    [
      [818, 346],
      [882, 185],
      [941, 48],
    ],
  ],
  [
    '高挑瓣回缘',
    2.55,
    [
      [941, 48],
      [912, 165],
      [869, 286],
    ],
  ],
  [
    '高挑瓣隐内折',
    1.15,
    [
      [867, 307],
      [860, 343],
      [851, 380],
    ],
  ],
  [
    '中央卷瓣左缘',
    2.6,
    [
      [869, 286],
      [871, 318],
      [858, 379],
      [833, 447],
      [818, 502],
      [823, 575],
      [839, 648],
      [850, 678],
      [859, 699],
    ],
  ],
  [
    '中央卷瓣右缘',
    2.6,
    [
      [869, 286],
      [882, 343],
      [879, 402],
      [883, 466],
      [914, 502],
      [891, 521],
      [875, 525],
      [872, 552],
      [890, 578],
      [883, 601],
      [871, 622],
    ],
  ],
  [
    '中央卷瓣内折',
    1.45,
    [
      [869, 310],
      [866, 378],
      [856, 453],
      [857, 527],
      [873, 581],
      [865, 624],
      [859, 664],
    ],
  ],
  [
    '中央卷瓣回卷副线',
    1.35,
    [
      [875, 348],
      [867, 425],
      [869, 481],
      [883, 518],
      [914, 502],
    ],
  ],
  [
    '中央卷瓣下折',
    1.24,
    [
      [873, 529],
      [883, 563],
      [877, 601],
    ],
  ],
  [
    '左窄瓣边缘',
    2.15,
    [
      [750, 219],
      [767, 340],
      [779, 458],
      [793, 511],
      [814, 542],
    ],
  ],
  [
    '左窄瓣内脊',
    1.2,
    [
      [760, 242],
      [785, 346],
      [810, 438],
    ],
  ],
  [
    '左窄瓣卷缘',
    1.85,
    [
      [818, 346],
      [834, 369],
      [847, 388],
    ],
  ],
  [
    '左瓣内折面',
    1.85,
    [
      [847, 417],
      [829, 436],
      [810, 443],
      [804, 457],
      [818, 474],
    ],
  ],
  [
    '左瓣卷曲内缘',
    1.18,
    [
      [821, 446],
      [812, 460],
      [820, 477],
    ],
  ],
  [
    '左瓣下垂',
    2.0,
    [
      [794, 522],
      [785, 554],
      [788, 581],
      [805, 608],
      [827, 626],
    ],
  ],
  [
    '左瓣下部折线',
    1.25,
    [
      [789, 581],
      [804, 598],
      [817, 613],
    ],
  ],
  // Upper-right sepal and the pointed central foreground sepal.
  [
    '右后花瓣外缘',
    2.75,
    [
      [879, 402],
      [956, 281],
      [1066, 181],
      [1111, 135],
      [1147, 93],
    ],
  ],
  [
    '右后花瓣内缘',
    2.75,
    [
      [1147, 93],
      [1103, 211],
      [1067, 328],
    ],
  ],
  [
    '右后瓣斜折',
    1.3,
    [
      [1122, 159],
      [1060, 259],
      [1011, 380],
    ],
  ],
  [
    '右后瓣长脊',
    1.25,
    [
      [1124, 156],
      [1038, 230],
      [940, 329],
    ],
  ],
  [
    '背侧细长花蕊外',
    1.85,
    [
      [1157, 279],
      [1200, 215],
      [1237, 143],
    ],
  ],
  [
    '背侧细长花蕊内',
    1.85,
    [
      [1237, 143],
      [1208, 229],
      [1146, 313],
    ],
  ],
  [
    '主右花瓣外缘',
    3.05,
    [
      [914, 502],
      [951, 445],
      [1011, 380],
      [1104, 292],
      [1174, 211],
    ],
  ],
  [
    '主右花瓣回折',
    3.05,
    [
      [1174, 211],
      [1146, 312],
      [1124, 425],
      [1116, 448],
      [1109, 468],
      [1093, 502],
      [1073, 529],
      [1020, 564],
      [921, 609],
    ],
  ],
  [
    '主右花瓣折线',
    1.45,
    [
      [1150, 288],
      [1086, 422],
      [921, 609],
    ],
  ],
  // The right-hand long sepals have unequal lengths and overlapping tips.
  [
    '水平花瓣上缘',
    2.75,
    [
      [1109, 468],
      [1261, 403],
      [1392, 360],
      [1450, 335],
      [1504, 311],
    ],
  ],
  [
    '水平花瓣下缘',
    2.75,
    [
      [1504, 311],
      [1419, 386],
      [1344, 448],
      [1282, 493],
      [1210, 537],
    ],
  ],
  [
    '水平花瓣折线',
    1.3,
    [
      [1115, 486],
      [1252, 422],
      [1416, 366],
    ],
  ],
  [
    '第二长花瓣上缘',
    2.55,
    [
      [1344, 448],
      [1453, 437],
      [1560, 426],
    ],
  ],
  [
    '第二长花瓣下缘',
    2.55,
    [
      [1560, 426],
      [1446, 484],
      [1296, 550],
    ],
  ],
  [
    '第二长花瓣折线',
    1.15,
    [
      [1518, 448],
      [1402, 489],
      [1210, 537],
    ],
  ],
  [
    '下方花瓣回缘',
    2.35,
    [
      [974, 614],
      [1010, 631],
      [1082, 626],
      [1170, 596],
      [1263, 564],
    ],
  ],
  [
    '前方长条瓣上缘',
    2.6,
    [
      [1073, 529],
      [1181, 536],
      [1296, 550],
      [1345, 562],
      [1389, 575],
    ],
  ],
  [
    '前方长条瓣下缘',
    2.6,
    [
      [1389, 575],
      [1273, 561],
      [1162, 556],
      [1014, 568],
      [921, 609],
    ],
  ],
  [
    '前方下瓣折线',
    1.45,
    [
      [1162, 556],
      [1069, 598],
      [974, 614],
    ],
  ],
  [
    '下瓣根部连接',
    2.0,
    [
      [921, 609],
      [950, 616],
      [974, 614],
    ],
  ],
  // Largest overlap at the bottom is deliberately preserved.
  [
    '前垂花瓣左缘',
    3.0,
    [
      [921, 609],
      [893, 604],
      [867, 633],
      [858, 678],
      [863, 730],
      [873, 776],
      [884, 823],
    ],
  ],
  [
    '前垂花瓣右缘',
    3.0,
    [
      [921, 609],
      [958, 634],
      [966, 672],
      [944, 716],
      [912, 763],
      [897, 790],
      [884, 823],
    ],
  ],
  [
    '前垂花瓣折线',
    1.4,
    [
      [921, 609],
      [899, 654],
      [893, 720],
      [889, 769],
      [884, 823],
    ],
  ],
  [
    '前垂瓣根内弧',
    1.14,
    [
      [922, 621],
      [938, 637],
      [943, 664],
    ],
  ],
  [
    '右下细瓣外缘',
    2.6,
    [
      [963, 680],
      [1026, 720],
      [1099, 767],
      [1064, 772],
      [1004, 751],
      [973, 737],
      [944, 716],
    ],
  ],
  [
    '右下细瓣折线',
    1.3,
    [
      [963, 694],
      [1037, 746],
      [1099, 767],
    ],
  ],
]

// A route is reconstructed from three measured image landmarks at a time.
// Fit a true circle through A/M/B; the auxiliary circle and final arc share
// exactly the same center and radius. Nearly straight sections remain straight.
function measuredArc(name, A, M, B, w) {
  // Compute signed sagitta from the measured middle landmark, then solve
  // through the three landmarks, not through a decorative guide.
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    L = Math.hypot(dx, dy)
  const det = 2 * (A[0] * (M[1] - B[1]) + M[0] * (B[1] - A[1]) + B[0] * (A[1] - M[1]))
  if (Math.abs(det) < L * 0.24) {
    const point = (t) => [A[0] + dx * t, A[1] + dy * t]
    return {
      name,
      A,
      B,
      w,
      length: L,
      R: Infinity,
      point,
      path: (t) => (t <= 0 ? '' : 'M' + xy(A) + ' L' + xy(point(t))),
    }
  }
  const aa = A[0] ** 2 + A[1] ** 2,
    mm = M[0] ** 2 + M[1] ** 2,
    bb = B[0] ** 2 + B[1] ** 2
  const C = [
    (aa * (M[1] - B[1]) + mm * (B[1] - A[1]) + bb * (A[1] - M[1])) / det,
    (aa * (B[0] - M[0]) + mm * (A[0] - B[0]) + bb * (M[0] - A[0])) / det,
  ]
  const R = Math.hypot(A[0] - C[0], A[1] - C[1]),
    a = Math.atan2(A[1] - C[1], A[0] - C[0]),
    b = Math.atan2(B[1] - C[1], B[0] - C[0]),
    m = Math.atan2(M[1] - C[1], M[0] - C[0])
  const forward = wrap(b - a),
    d = wrap(m - a) <= forward + 1e-8 ? forward : forward - TAU
  const point = (t) => [C[0] + R * Math.cos(a + d * t), C[1] + R * Math.sin(a + d * t)]
  const path = (t) =>
    t <= 0
      ? ''
      : 'M' +
        xy(A) +
        ' A' +
        f(R) +
        ' ' +
        f(R) +
        ' 0 ' +
        (Math.abs(d * t) > Math.PI ? 1 : 0) +
        ' ' +
        (d > 0 ? 1 : 0) +
        ' ' +
        xy(t >= 1 ? B : point(t))
  return { name, A, B, C, R, a, d, w, length: R * Math.abs(d), point, path }
}
// For smooth contours, choose the starting tangent that best fits all
// measured middle points while sharing the tangent at each arc junction.
// Explicit corners (tips, folds) form separate runs.
const signedAngle = (x) => wrap(x + Math.PI) - Math.PI
const angleOf = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0])
function tangentOf(s, end) {
  return Number.isFinite(s.R)
    ? s.a + s.d * (end ? 1 : 0) + (Math.sign(s.d) * Math.PI) / 2
    : angleOf(s.A, s.B)
}
function fromTangent(name, A, B, heading, w) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    theta = angleOf(A, B),
    diff = signedAngle(theta - heading)
  if (Math.abs(diff) > 0.95) return null
  const sag = (-L / 2) * Math.tan(diff / 2)
  if (Math.abs(sag) < 0.03)
    return measuredArc(name, A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], B, w)
  return arc(name, A, B, sag, w)
}
function smoothRun(run) {
  if (run.length < 2) return run.map((x) => x.original)
  const base = tangentOf(run[0].original, false)
  let best = null
  for (let k = -55; k <= 55; k++) {
    let heading = base + (k * Math.PI) / 720,
      score = 0,
      max = 0,
      curves = [],
      valid = true
    for (const item of run) {
      const { original: o, M } = item,
        s = fromTangent(o.name, o.A, o.B, heading, o.w)
      if (!s) {
        valid = false
        break
      }
      const err = Number.isFinite(s.R)
        ? Math.abs(Math.hypot(M[0] - s.C[0], M[1] - s.C[1]) - s.R)
        : Math.abs((M[0] - s.A[0]) * (s.B[1] - s.A[1]) - (M[1] - s.A[1]) * (s.B[0] - s.A[0])) /
          s.length
      score += err * err
      max = Math.max(max, err)
      curves.push(s)
      heading = tangentOf(s, true)
    }
    if (valid && (!best || score < best.score)) best = { score, max, curves }
  }
  // Keep the measured geometry instead of smoothing away a real fold.
  if (best && best.max < 8) return best.curves
  let at = 1,
    largest = 0
  for (let i = 1; i < run.length; i++) {
    const d = Math.abs(
      signedAngle(tangentOf(run[i - 1].original, true) - tangentOf(run[i].original, false)),
    )
    if (d > largest) {
      largest = d
      at = i
    }
  }
  return [...smoothRun(run.slice(0, at)), ...smoothRun(run.slice(at))]
}
const strokes = contours.flatMap(([name, w, pts]) => {
  if (pts.length % 2 !== 1) throw Error('Odd points required: ' + name)
  const runs = []
  let run = []
  for (let i = 0; i < pts.length - 2; i += 2) {
    const original = measuredArc(name, pts[i], pts[i + 1], pts[i + 2], w)
    if (
      run.length &&
      Math.abs(signedAngle(tangentOf(run.at(-1).original, true) - tangentOf(original, false))) > 0.7
    ) {
      runs.push(run)
      run = []
    }
    run.push({ original, M: pts[i + 1] })
  }
  if (run.length) runs.push(run)
  return runs.flatMap(smoothRun)
})
// One construction circle per complete traced contour. The supporting
// circle is the real circle of the contour's longest non-linear arc;
// the remaining connected arcs follow without any extra guide flashes.
const groups = []
for (const segment of strokes) {
  let g = groups.at(-1)
  if (!g || g.name !== segment.name) {
    g = { name: segment.name, parts: [], length: 0 }
    groups.push(g)
  }
  g.parts.push(segment)
  g.length += segment.length
}
// When all source arcs lie on one circle within two drawing units, merge
// them into that single circle. Keep the original compound geometry where
// curvature truly changes, rather than distorting the reference silhouette.
function fitWhole(g) {
  if (g.parts.length === 1) return g
  const samples = []
  let traveled = 0
  for (const p of g.parts) {
    for (let j = 0; j <= 10; j++)
      samples.push({ p: p.point(j / 10), l: traveled + (p.length * j) / 10 })
    traveled += p.length
  }
  const mid = samples.reduce((a, b) =>
    Math.abs(a.l - g.length / 2) < Math.abs(b.l - g.length / 2) ? a : b,
  ).p
  const s = measuredArc(g.name, g.parts[0].A, mid, g.parts.at(-1).B, g.parts[0].w)
  if (!Number.isFinite(s.R) || Math.abs(s.d) > Math.PI * 1.03) return g
  const startAngle = s.a
  const error = Math.max(
    ...samples.map((x) => Math.abs(Math.hypot(x.p[0] - s.C[0], x.p[1] - s.C[1]) - s.R)),
  )
  let last = -1
  for (const x of samples) {
    const ang = Math.atan2(x.p[1] - s.C[1], x.p[0] - s.C[0]),
      prog = (s.d > 0 ? wrap(ang - startAngle) : wrap(startAngle - ang)) / Math.abs(s.d)
    if (x.l < 0.01) continue
    if (prog < last - 0.012 || prog > 1.012) return g
    last = prog
  }
  return error <= 2 ? { ...g, parts: [s], length: s.length, merged: true } : g
}
// Interlocking branches unfold in a staggered wave from the shared flower heart. Each part still
// uses the original measured arcs; only direction and choreography change.
const heart = [870, 615],
  distance = (p) => Math.hypot(p[0] - heart[0], p[1] - heart[1])
const tracks = [
  [58, 59, 61, 3, 2, 60, 62, 63], // front petal and stem emerge together
  [26, 27, 28, 29, 30, 34, 35, 36, 37, 32], // central folded volume
  [57, 44, 45, 46, 54, 55, 56], // main right petal and ribbon
  [4, 0, 1, 5, 6], // bract extends from the heart
  [31, 33, 21, 22, 25, 23, 24], // folded narrow upper petals
  [17, 18, 19, 20, 12, 13, 15, 16, 14], // left tongue extends after its root
  [38, 39, 40, 41, 42, 43], // rear right crown
  [53, 47, 48, 49, 50, 51, 52], // outer right fan
  [10, 7, 8, 9, 11], // tall left rear petal
]
const openings = [0, 0, 0, 0.48, 0.72, 0.92, 1.16, 1.38, 1.58]
function reversed(s) {
  const A = s.B,
    B = s.A,
    point = (t) => s.point(1 - t)
  if (!Number.isFinite(s.R))
    return {
      ...s,
      A,
      B,
      point,
      path: (t) => (t <= 0 ? '' : 'M' + xy(A) + ' L' + xy(t >= 1 ? B : point(t))),
    }
  const a = s.a + s.d,
    d = -s.d
  return {
    ...s,
    A,
    B,
    a,
    d,
    point,
    path: (t) =>
      t <= 0
        ? ''
        : 'M' +
          xy(A) +
          ' A' +
          f(s.R) +
          ' ' +
          f(s.R) +
          ' 0 ' +
          (Math.abs(d * t) > Math.PI ? 1 : 0) +
          ' ' +
          (d > 0 ? 1 : 0) +
          ' ' +
          xy(t >= 1 ? B : point(t)),
  }
}
const ticks = 1.35,
  clocks = [...openings]
const steps = tracks
  .flatMap((track, lane) =>
    track.map((index, order) => {
      const g = fitWhole(groups[index])
      // Preserve source order for surface edges; the pen may traverse in reverse.
      const reverse = distance(g.parts.at(-1).B) < distance(g.parts[0].A)
      const drawParts = reverse ? [...g.parts].reverse().map(reversed) : g.parts
      const circular = drawParts.filter((s) => Number.isFinite(s.R))
      const anchor = (circular.length ? circular : drawParts).reduce((a, b) =>
        a.length >= b.length ? a : b,
      )
      const guide = (0.26 + Math.min(0.18, g.length / 2300)) * ticks,
        ink = (0.17 + Math.min(1.5, g.length / 1000)) * ticks,
        fade = 0.65
      const start = clocks[lane]
      // Smooth handoff: next compass stroke begins as the current ink resolves.
      // Short curves overlap less; no two long ink strokes on one track compete.
      clocks[lane] += guide + ink - Math.min(0.19, ink * 0.24)
      return {
        ...g,
        drawParts,
        anchor,
        start,
        guide,
        ink,
        fade,
        lane,
        index,
        end: start + guide + ink + fade,
      }
    }),
  )
  .sort((a, b) => a.index - b.index)
if (new Set(steps.map((s) => s.index)).size !== groups.length)
  throw Error('Incomplete unfolding tracks')
const drawingDuration = (Math.max(...steps.map((s) => s.end)) + 0.32) * 1000
function pathMarkup(d, w, op = 1) {
  return d
    ? '<path d="' +
        d +
        '" fill="none" stroke="var(--wire)" stroke-width="' +
        w +
        '" stroke-linecap="round" stroke-linejoin="round" opacity="' +
        op +
        '"/>'
    : ''
}
function dashed(d, w, opacity) {
  return d
    ? '<path d="' +
        d +
        '" fill="none" stroke="var(--wire)" stroke-width="' +
        w +
        '" stroke-dasharray="7 11" stroke-linecap="round" opacity="' +
        opacity +
        '"/>'
    : ''
}
function circlePath(s, progress) {
  if (!Number.isFinite(s.R)) return s.path(progress)
  const d = TAU * progress
  if (d <= 0) return ''
  const at = (a) => [s.C[0] + s.R * Math.cos(a), s.C[1] + s.R * Math.sin(a)],
    sign = s.d > 0 ? 1 : -1,
    sweep = sign > 0 ? 1 : 0
  if (progress >= 0.999)
    return (
      'M' +
      xy(s.A) +
      ' A' +
      f(s.R) +
      ' ' +
      f(s.R) +
      ' 0 1 ' +
      sweep +
      ' ' +
      xy(at(s.a + Math.PI * sign)) +
      ' A' +
      f(s.R) +
      ' ' +
      f(s.R) +
      ' 0 1 ' +
      sweep +
      ' ' +
      xy(s.A)
    )
  return (
    'M' +
    xy(s.A) +
    ' A' +
    f(s.R) +
    ' ' +
    f(s.R) +
    ' 0 ' +
    (d > Math.PI ? 1 : 0) +
    ' ' +
    sweep +
    ' ' +
    xy(at(s.a + sign * d))
  )
}
function groupInk(g, p) {
  let remain = g.length * (0.55 * p + 0.45 * ease(p)),
    out = ''
  for (const s of g.drawParts) {
    if (remain <= 0) break
    const local = clamp(remain / s.length)
    out += pathMarkup(s.path(local), s.w)
    remain -= s.length
  }
  return out
}
// Keep completed circles: the active circle becomes dashed, then fades into
// the paper at a stable nonzero opacity. Older circles do not flash away.
const restOpacity = 0.12
function guideMarkup(g, local) {
  const s = g.anchor,
    progress = ease(clamp(local / g.guide)),
    inkProgress = clamp((local - g.guide) / g.ink),
    age = Math.max(0, local - g.guide - g.ink)
  if (progress <= 0) return ''
  const change = ease(q(inkProgress, 0, 0.42))
  const fade = 1 - ease(clamp(age / g.fade)),
    rest = restOpacity + (0.4 - restOpacity) * fade
  let marks = pathMarkup(circlePath(s, progress), 1.38, 0.44 * (1 - change))
  if (change > 0) marks += dashed(circlePath(s, 1), 1.18, rest * change)
  // Anchor dot only while the corresponding contour is being constructed.
  if (progress > 0.38 && fade > 0.001 && Number.isFinite(s.R))
    marks +=
      '<circle cx="' +
      f(s.C[0]) +
      '" cy="' +
      f(s.C[1]) +
      '" r="2.1" fill="var(--wire)" opacity="' +
      0.34 * fade +
      '"/>'
  return '<g>' + marks + '</g>'
}
// Color surfaces are reconstructed from the existing contour geometry.
// Closed shapes run behind overlapping petals; the visible edges stay tied
// to the measured outline paths rather than a new flower silhouette.
const byName = new Map(steps.map((g) => [g.name, g]))
function edge(name, reverse = false, from = 0, to = 1) {
  const g = byName.get(name)
  if (!g) throw Error('Missing surface edge ' + name)
  const ps = []
  for (const p of g.parts) {
    for (let j = 0; j <= 24; j++) {
      if (j === 0 && ps.length) continue
      ps.push(p.point(j / 24))
    }
  }
  let points = ps.slice(Math.round((ps.length - 1) * from), Math.round((ps.length - 1) * to) + 1)
  if (reverse) points.reverse()
  return points
}
const E = (name, reverse = false, from = 0, to = 1) => edge(name, reverse, from, to)
function face(...parts) {
  const pts = parts.flatMap((x) => (Array.isArray(x[0]) ? x : [x]))
  return 'M' + pts.map(xy).join(' L') + ' Z'
}
function grad(id, x1, y1, x2, y2, stops) {
  return (
    '<linearGradient id="' +
    id +
    '" gradientUnits="userSpaceOnUse" x1="' +
    x1 +
    '" y1="' +
    y1 +
    '" x2="' +
    x2 +
    '" y2="' +
    y2 +
    '">' +
    stops
      .map(
        ([p, color, op = 1]) =>
          '<stop offset="' + p + '" stop-color="' + color + '" stop-opacity="' + op + '"/>',
      )
      .join('') +
    '</linearGradient>'
  )
}
const paints = [
  grad('stem', 930, 800, 1061, 850, [
    [0, '#102e44'],
    [0.25, '#447b8b'],
    [0.48, '#a2c6bc'],
    [0.68, '#2e647b'],
    [1, '#122e4c'],
  ]),
  grad('bract', 385, 405, 320, 644, [
    [0, '#2f6178'],
    [0.2, '#8fb9ba'],
    [0.39, '#436f86'],
    [0.62, '#29435e'],
    [0.84, '#172b4b'],
    [1, '#637f94'],
  ]),
  grad('bractRim', 140, 330, 880, 720, [
    [0, '#f4dfb2'],
    [0.26, '#c39572'],
    [0.55, '#d8b08a'],
    [0.83, '#ab7b82'],
    [1, '#f0c7a4'],
  ]),
  grad('rearIvory', 688, 163, 877, 210, [
    [0, '#9e88a5'],
    [0.24, '#e6d1c8'],
    [0.48, '#fff4d9'],
    [0.71, '#dbb49a'],
    [1, '#a27078'],
  ]),
  grad('rearLilac', 748, 180, 771, 330, [
    [0, '#f1e4d2'],
    [0.4, '#ad91c2'],
    [0.75, '#685684'],
    [1, '#e4cbd2'],
  ]),
  grad('pearl', 989, 260, 1094, 363, [
    [0, '#a79cb9'],
    [0.22, '#d9cedd'],
    [0.48, '#fff5e1'],
    [0.72, '#ead0b3'],
    [1, '#a98b94'],
  ]),
  grad('mainPearl', 975, 375, 1129, 472, [
    [0, '#816b96'],
    [0.18, '#b8a6c7'],
    [0.36, '#e5d4d6'],
    [0.58, '#fff1d7'],
    [0.77, '#e9c5ab'],
    [1, '#b18187'],
  ]),
  grad('warmOuter', 1300, 386, 1377, 553, [
    [0, '#fff4db'],
    [0.18, '#e8c7a8'],
    [0.39, '#c3979b'],
    [0.64, '#bda5c6'],
    [0.83, '#8b82a9'],
    [1, '#534d78'],
  ]),
  grad('warmBack', 1380, 425, 1450, 558, [
    [0, '#dbb69e'],
    [0.22, '#f3dec4'],
    [0.46, '#bea3b5'],
    [0.72, '#81759e'],
    [1, '#5e597b'],
  ]),
  grad('ribbon', 1114, 536, 1123, 592, [
    [0, '#a59aba'],
    [0.26, '#fdf2df'],
    [0.48, '#e0c7b9'],
    [0.76, '#b0859b'],
    [1, '#645781'],
  ]),
  grad('blueTongue', 413, 312, 534, 462, [
    [0, '#f3e0ca'],
    [0.14, '#8b96b7'],
    [0.37, '#566d9d'],
    [0.58, '#a7b8c7'],
    [0.78, '#3f527d'],
    [1, '#253957'],
  ]),
  grad('blueUnder', 570, 461, 700, 560, [
    [0, '#b5bacb'],
    [0.35, '#647a9e'],
    [0.65, '#354663'],
    [1, '#9f91b2'],
  ]),
  grad('central', 817, 415, 902, 452, [
    [0, '#514c77'],
    [0.17, '#796d9d'],
    [0.36, '#e4d1d1'],
    [0.55, '#fff2d7'],
    [0.75, '#c99b96'],
    [1, '#755781'],
  ]),
  grad('downPearl', 860, 682, 962, 718, [
    [0, '#826c95'],
    [0.19, '#c9a9b4'],
    [0.4, '#f5e5d6'],
    [0.63, '#fff1d3'],
    [0.83, '#d4abab'],
    [1, '#946d8c'],
  ]),
  grad('sheen', 850, 100, 839, 750, [
    [0, '#fff9e6', 0.67],
    [0.3, '#fff7e4', 0.14],
    [0.68, '#5c426e', 0],
    [1, '#392d60', 0.43],
  ]),
  grad('rootshade', 900, 425, 860, 720, [
    [0, '#31244e', 0],
    [0.57, '#31244e', 0],
    [1, '#31244e', 0.35],
  ]),
  grad('fineGold', 1199, 142, 1142, 314, [
    [0, '#fff4cc'],
    [0.38, '#d4ad91'],
    [1, '#835e8a'],
  ]),
].join('')
const paletteColors = {
  silver: {
    stem: ['#172c45', '#52758b', '#c0d7e4', '#53748d', '#233653'],
    bract: ['#263c56', '#99b8cb', '#587c98', '#394b69', '#1b2b45', '#687d99'],
    bractRim: ['#eaf7ff', '#8ca8bc', '#c3dce9', '#7a8ca8', '#d5e8f3'],
    rearIvory: ['#8799b3', '#bed0e2', '#f4fbff', '#d1e3ee', '#8195b9'],
    rearLilac: ['#ecf7ff', '#a3b9d5', '#526b96', '#d6e5f2'],
    pearl: ['#8ea4bf', '#c3d4e6', '#f4faff', '#dbe8f4', '#899bb7'],
    mainPearl: ['#62789c', '#9fb6d4', '#d5e4f4', '#f5fbff', '#c1d9e8', '#8a9ebc'],
    warmOuter: ['#f1faff', '#d1e7f0', '#909ebf', '#a4b8d8', '#697da5', '#424e75'],
    warmBack: ['#b3c9de', '#ecf6ff', '#b2c4e0', '#718aae', '#485d81'],
    ribbon: ['#9cb3cf', '#f1faff', '#d7e6f4', '#8ba1c2', '#52698f'],
    blueTongue: ['#e4f6ff', '#8eaed3', '#446caa', '#c4daed', '#3f588c', '#203353'],
    blueUnder: ['#c4d9f0', '#688fb9', '#334c79', '#9eaccd'],
    central: ['#3c527d', '#6988b4', '#d6e6f8', '#f4faff', '#a8bfd6', '#5d769c'],
    downPearl: ['#6a82ac', '#acc1db', '#eff6fe', '#f3fbff', '#b3cce2', '#718bad'],
    sheen: ['#f7fdff', '#e8faff', '#5576a6', '#2d416c'],
    rootshade: ['#253553', '#253553', '#253553'],
    fineGold: ['#e9f8ff', '#9fbbd4', '#6682aa'],
  },
  rose: {
    stem: ['#40232f', '#98636d', '#e8b9a5', '#94606c', '#46273b'],
    bract: ['#483044', '#b88a91', '#8b576b', '#56334e', '#302034', '#806073'],
    bractRim: ['#ffe2bc', '#d39b83', '#f0bfa0', '#975e78', '#f2b8aa'],
    rearIvory: ['#ad6677', '#e5a995', '#fff0dc', '#e7ae97', '#b56a7f'],
    rearLilac: ['#fbe0cf', '#c18aa7', '#704263', '#ebc2ca'],
    pearl: ['#ad7393', '#e8b6ba', '#ffead5', '#f4c2a9', '#ae688a'],
    mainPearl: ['#864a70', '#c17e92', '#f0b4aa', '#ffe7ce', '#f1b39a', '#a7607a'],
    warmOuter: ['#fff0d6', '#f2c09f', '#c77c83', '#d5a0b7', '#9c5d89', '#5e365f'],
    warmBack: ['#e3a38e', '#ffe2c5', '#d39dad', '#8f577b', '#56334f'],
    ribbon: ['#ba85a4', '#ffe8d4', '#e9b7b4', '#bf7896', '#704367'],
    blueTongue: ['#ffe3cc', '#c491a8', '#8c527f', '#e5b6bb', '#6c426b', '#482842'],
    blueUnder: ['#e2bbc8', '#a7759d', '#563450', '#b98da9'],
    central: ['#59304f', '#955e88', '#edb7bb', '#ffe6d0', '#d48f98', '#754367'],
    downPearl: ['#a06282', '#d99aa9', '#ffe5d2', '#fff0dc', '#e6a5a2', '#9e5778'],
    sheen: ['#fff1df', '#ffe0d1', '#914c6b', '#4c2950'],
    rootshade: ['#47243b', '#47243b', '#47243b'],
    fineGold: ['#fff0cf', '#e2a27f', '#9b5579'],
  },
  jade: {
    stem: ['#17382f', '#568f80', '#bce0c5', '#4b8276', '#1c463f'],
    bract: ['#28634f', '#95c7ae', '#5a9486', '#2c6158', '#143e38', '#638f81'],
    bractRim: ['#f5edcb', '#b6a36d', '#d9d3a7', '#789a84', '#e6dfb6'],
    rearIvory: ['#8ea99a', '#d5e0c4', '#f7fae5', '#d7dfb7', '#819f8b'],
    rearLilac: ['#edf3d9', '#a5c9b5', '#5d8a7b', '#d4dfc8'],
    pearl: ['#98b5a8', '#d2e5d4', '#f5fae6', '#e3e9cc', '#8fae9e'],
    mainPearl: ['#668f80', '#a6c6b1', '#d9e8ce', '#f6f9e0', '#dce9c7', '#8eab97'],
    warmOuter: ['#f4f8df', '#d9e6be', '#97b49b', '#aacdb4', '#739f8d', '#456b66'],
    warmBack: ['#c0d5b3', '#f3f5d6', '#b4cbb6', '#769d89', '#456c61'],
    ribbon: ['#a2c3b2', '#f4f9e0', '#d8e9cf', '#93b7a4', '#5b8276'],
    blueTongue: ['#f0edce', '#9accb8', '#448f84', '#c1dfcf', '#39796f', '#1c514d'],
    blueUnder: ['#abd1c2', '#639d92', '#2c605c', '#a0b8a8'],
    central: ['#365f5a', '#699c89', '#d8e6cc', '#f3f8df', '#b2d0b5', '#608c7d'],
    downPearl: ['#699785', '#b5d3ba', '#eff6df', '#f7f9e3', '#c9dfbf', '#82ac96'],
    sheen: ['#fbfff1', '#f3f8dd', '#527d76', '#254e49'],
    rootshade: ['#233e3b', '#233e3b', '#233e3b'],
    fineGold: ['#fbf6cf', '#c9c68e', '#739d89'],
  },
}
function makeColorDefs(palette, light) {
  const colors = paletteColors[palette]
  const gradients = colors
    ? paints.replace(
        /<linearGradient id="([^"]+)"[^>]*>[\s\S]*?<\/linearGradient>/g,
        (block, id) => {
          let i = 0
          return block.replace(/stop-color="#[0-9a-fA-F]{6}"/g, (m) =>
            colors[id]?.[i] ? 'stop-color="' + colors[id][i++] + '"' : m,
          )
        },
      )
    : paints
  const mid = { pearl: 'c19a83', silver: '92aaca', rose: 'c48b91', jade: '9db39a' }[palette]

  const enriched = gradients.replace(/stop-color="#([0-9a-fA-F]{6})"/g, (m, h) => {
    const [r, g, b] = h.match(/../g).map((x) => parseInt(x, 16))
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const amount = ease(q(lum, 149, 249)) * (light ? 0.34 : 0.23)
    return 'stop-color="' + tintHex(h, mid, amount) + '"'
  })
  return '<defs>' + enriched + '</defs>'
}

const surfaces = []
function addSurface(id, paint, d, extra = '') {
  surfaces.push({ id, paint, d, extra })
}
function overlay(d, paint, opacity) {
  return '<path d="' + d + '" fill="url(#' + paint + ')" opacity="' + opacity + '"/>'
}
function lineTint(d, c, w, op) {
  return (
    '<path d="' +
    d +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" fill="none" stroke-linecap="round" opacity="' +
    op +
    '"/>'
  )
}
addSurface(
  'stem',
  'stem',
  face(E('茎杆外侧'), [1001, 977], E('茎杆内侧', true)),
  lineTint('M1001 965 Q998 895 975 797', '#d1d9cc', 2, 0.31),
)
addSurface(
  'bract',
  'bract',
  face(
    E('花苞外缘'),
    [923, 751],
    E('花苞回折'),
    E('茎杆内侧', false, 0.5, 0.78),
    [994, 949],
    E('花苞下缘', true),
  ),
  overlay(face(E('花苞外缘'), [859, 720], E('花苞细弧', true), [62, 310]), 'bractRim', 0.92),
)
addSurface('smallPoint', 'bractRim', face(E('花苞小尖')))
addSurface(
  'leftTongueBack',
  'blueUnder',
  face(E('左舌瓣后缘'), [731, 591], [698, 465], E('左舌瓣暗层', true), [558, 450]),
)
addSurface(
  'leftTongue',
  'blueTongue',
  face(E('左细尖外缘'), E('左细尖内缘', true)),
  overlay(face(E('左舌瓣卷曲'), [606, 459], [670, 437]), 'blueUnder', 0.74),
)
addSurface(
  'tallLeft',
  'rearIvory',
  face(
    E('左后花瓣外缘'),
    [747, 193],
    E('左花瓣弧面'),
    [859, 699],
    [818, 346],
    [857, 245],
    E('左后花瓣内缘', true),
  ),
  overlay(
    face([803, 21], [800, 145], [815, 294], [818, 346], [857, 245], E('左后花瓣内缘', true)),
    'sheen',
    0.65,
  ),
)
addSurface('thinLeft', 'rearLilac', face(E('细立瓣外缘'), [769, 240], E('细立瓣折返', true)))
addSurface(
  'leftFold',
  'rearLilac',
  face(E('左窄瓣边缘'), [827, 626], [850, 678], [818, 346], [769, 240]),
  overlay(
    face([750, 219], [780, 340], [804, 457], [814, 542], E('左窄瓣边缘', true)),
    'sheen',
    0.4,
  ),
)
addSurface('tallNeedle', 'fineGold', face(E('高挑瓣外缘'), E('高挑瓣回缘'), [847, 388]))
addSurface('backStamen', 'fineGold', face(E('背侧细长花蕊外'), E('背侧细长花蕊内')))
addSurface(
  'rightBack',
  'pearl',
  face(E('右后花瓣外缘'), E('右后花瓣内缘'), [1011, 380], [914, 502]),
  overlay(
    face([879, 402], [940, 329], [1038, 230], [1124, 156], [1147, 93], E('右后花瓣外缘', true)),
    'sheen',
    0.5,
  ),
)
addSurface(
  'rightOuterBack',
  'warmBack',
  face(E('第二长花瓣上缘'), E('第二长花瓣下缘'), [1210, 537]),
)
addSurface(
  'rightOuter',
  'warmOuter',
  face(E('水平花瓣上缘'), E('水平花瓣下缘'), [1073, 529]),
  overlay(
    face([1109, 468], [1115, 486], [1252, 422], [1416, 366], [1504, 311], E('水平花瓣上缘', true)),
    'sheen',
    0.62,
  ),
)
addSurface(
  'rightUnder',
  'warmBack',
  face(E('下方花瓣回缘'), [1162, 556], [921, 609]),
  overlay(
    face([974, 614], [1069, 598], [1162, 556], [1263, 564], E('下方花瓣回缘', true)),
    'sheen',
    0.55,
  ),
)
addSurface(
  'mainRight',
  'mainPearl',
  face(E('主右花瓣外缘'), E('主右花瓣回折'), [871, 622], [889, 549]),
  overlay(
    face(
      [914, 502],
      E('主右花瓣外缘'),
      [1150, 288],
      [1086, 422],
      [921, 609],
      [871, 622],
      [889, 549],
    ),
    'sheen',
    0.38,
  ),
)
addSurface('longRibbon', 'ribbon', face(E('前方长条瓣上缘'), E('前方长条瓣下缘'), [1020, 564]))
addSurface(
  'centralFold',
  'central',
  face(E('中央卷瓣左缘'), [871, 622], E('中央卷瓣右缘', true)),
  overlay(face(E('中央卷瓣左缘'), [859, 664], E('中央卷瓣内折', true)), 'sheen', 0.52),
)
addSurface('lowerBlade', 'warmOuter', face(E('右下细瓣外缘'), [963, 680]))
addSurface(
  'drooping',
  'downPearl',
  face(E('前垂花瓣左缘'), E('前垂花瓣右缘', true)),
  overlay(face(E('前垂花瓣折线'), E('前垂花瓣右缘', true)), 'sheen', 0.54),
)
// Apply one continuous pigment wash to the whole silhouette. Layer compositing
// stays intact, while the gradients themselves grow in chroma and contrast.
const glintNames = [
  '主右花瓣折线',
  '右后瓣斜折',
  '水平花瓣折线',
  '前垂花瓣折线',
  '左后瓣细脊',
  '中央卷瓣内折',
  '花苞细弧',
]
const glints = glintNames
  .map((name) => {
    const g = byName.get(name)
    return (
      '<g transform="translate(1.15 -1)">' +
      g.parts.map((p) => lineTint(p.path(1), 'var(--glint)', 1.65, 0.41)).join('') +
      '</g>'
    )
  })
  .join('')
const paintDuration = 4.35
function evolvingDefs(local, colorDefs, light) {
  const pigment = ease(q(local, 0, 3.85)),
    contrast = ease(q(local, 0.12, 4.06))
  if (pigment >= 1 && contrast >= 1) return colorDefs
  const wash = light ? 'e0dad1' : 'b9b4ad'
  return colorDefs.replace(
    /<linearGradient id="([^"]+)"[^>]*>[\s\S]*?<\/linearGradient>/g,
    (block, id) => {
      const stops = [...block.matchAll(/stop-color="#([0-9a-fA-F]{6})"/g)].map((m) => m[1])
      if (!stops.length) return block
      const values = stops.map((h) => h.match(/../g).map((x) => parseInt(x, 16)))
      const avg = [0, 1, 2]
        .map((i) =>
          Math.round(values.reduce((a, c) => a + c[i], 0) / values.length)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
      const base = tintHex(wash, avg, 0.58).slice(1)
      return block.replace(/stop-color="#([0-9a-fA-F]{6})"/g, (m, h) => {
        const shaded = tintHex(avg, h, 0.3 + 0.7 * contrast).slice(1)
        return 'stop-color="' + tintHex(base, shaded, pigment) + '"'
      })
    },
  )
}
function paintMarkup(local, colorDefs, light) {
  if (local <= 0) return ''
  // Coverage and optical depth rise together instead of a flat fill then shine.
  const coverage = ease(q(local, 0, 1.95)),
    sheen = 0.28 + 0.72 * ease(q(local, 0.3, 4.0))
  let out = evolvingDefs(local, colorDefs, light) + '<g opacity="' + coverage + '">'
  for (const s of surfaces) {
    out += '<g><path d="' + s.d + '" fill="url(#' + s.paint + ')"/>'
    if (s.extra) out += '<g opacity="' + sheen + '">' + s.extra + '</g>'
    out += '</g>'
  }
  out += '</g>'
  const gleam = ease(q(local, 0.75, 4.11))
  if (gleam > 0) out += '<g opacity="' + gleam + '">' + glints + '</g>'
  return out
}

export const duration = drawingDuration + paintDuration * 1000
function tintHex(a, b, p) {
  const aa = a.match(/../g).map((x) => parseInt(x, 16)),
    bb = b.match(/../g).map((x) => parseInt(x, 16))
  return (
    '#' +
    aa
      .map((x, i) =>
        Math.round(x + (bb[i] - x) * p)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

export function createLogoArtwork(palette, light) {
  const colorDefs = makeColorDefs(palette, light)
  const glint = { pearl: '#fff4de', silver: '#eefaff', rose: '#ffe5d7', jade: '#f5ffe8' }[palette]
  const initial = light ? '30363c' : 'd8dadd'
  const wire = { pearl: '2e2b49', silver: '273747', rose: '47243b', jade: '25483d' }[palette]
  return function drawLogoFrame(progress) {
    const sec = (clamp(progress) * duration) / 1000
    const colorTime = Math.max(0, sec - drawingDuration / 1000)
    const colored = ease(q(colorTime, 0.08, 4.0))
    const guideOpacity = 1 - ease(q(colorTime, 0, paintDuration * 0.96))
    let guides = '',
      ink = ''
    for (const g of steps) {
      if (sec < g.start) continue
      const local = sec - g.start,
        pr = clamp((local - g.guide) / g.ink)
      if (pr > 0) ink += groupInk(g, pr)
      if (guideOpacity > 0) guides += guideMarkup(g, local)
    }
    return {
      paint: paintMarkup(colorTime, colorDefs, light),
      glint,
      guides,
      guideOpacity,
      ink,
      inkOpacity: 1 - (light ? 0.37 : 0.48) * colored,
      inkColor: tintHex(initial, wire, colored),
    }
  }
}
