// 39a-models-pcw.js: Postal Code Wars, workwear and street crews on the border.
(window.MODEL_DEFS = window.MODEL_DEFS || []).push((M, K) => {
  const { biped, hull, legs, arms, chest, both, PI } = K;
  const SK = [0xc98d65, 0x895638, 0xe2af89, 0xad7352];
  const BLACK = 0x232426, RUBBER = 0x292a29, IRON = 0x45494b, STEEL = 0x848786, SILVER = 0xc5c9c4;
  const DENIM = 0x405b77, JEANS = 0x354b64, GREY = 0x85878a, DARK = 0x55595d, WOOL = 0x383b40;
  const CANVAS = 0xa46e38, DUCK = 0x80502c, LEATHER = 0x49362b, BOOT = 0x493b31, GLOVE = 0x39322c;
  const WOOD = 0xb47c44, ASH = 0xd1a36b, WALNUT = 0x804523, RED = 0x9e3930, CREAM = 0xe4ddc9;
  const ORANGE = 0xdf6828, YELLOW = 0xe6b638, OCHRE = 0xb68225, MUD = 0x625446;

  const face = (m, skin, beard) => {
    m.on('head').ink(skin, 0, .12).lathe([[1.25, -.65], [1.75, .5], [1.96, 2.5], [1.55, 3.65]], 8, { sx: 1.03 });
    m.ink(skin, 0, .1).box(.56, .7, .54, { x: 1.82, y: 1.48, tx: .65 });
    both((s, z) => m.ink(0x392b24, 0, .1).box(.28, .23, .48, { x: 1.68, y: 2.05, z: z * .68, rx: z * .12 }));
    if (beard) m.ink(beard, 0, .12).lathe([[1.15, -.5], [1.85, .36], [1.87, .92]], 8, { x: .12, sx: 1.04 });
  };

  const worklegs = (m, D, r, pants) => {
    legs(m, D, { thigh: pants || DENIM, shin: pants || JEANS, boot: BOOT, toe: 0x383431, r, flare: .94 });
    both((s, z) => m.on('shin' + s).ink(BOOT, 0, .2).bar([0, -D.shin + 1.3, 0], [0, -D.shin, 0], r * .98, r * .94, 6));
  };

  const band = (m, r) => {
    m.on('armR').team(.2).bar([0, -.62, 0], [0, -1.72, 0], r, r * .98, 6);
  };

  // Shields. Folded hood, ribbed toque and a battered plywood barricade.
  M.def('zai_riot', { scale: 1.12, plan: () => biped({ hold: 'shield', wide: .95, hunch: .08, muzzle: [7, 0, 0] }), build(m, D) {
    worklegs(m, D, 1.38);
    chest(m, D, { c: GREY, low: DARK, hips: JEANS, w: 1.13, belly: 2.55, shine: .16 });
    arms(m, D, { upper: GREY, fore: GREY, hand: GLOVE, r: 1.2, flare: .93, shine: .16 });
    m.on('chest').ink(DARK, 0, .12).ball(2.45, { x: -1.45, y: 6.55, n: 7, k: 3, sy: .83, sz: 1.13 });
    m.ink(GREY, 0, .15).lathe([[2.35, 6.3], [2.65, 7.15], [2.1, 7.85]], 8, { x: -.4, sx: .9, sz: 1.12 });
    m.ink(0x707377, 0, .12).box(.42, 1.65, 3.8, { x: 2.03, y: 2.25, tz: .72 });
    both((s, z) => m.ink(CREAM, 0, .1).bar([1.62, 7.05, z * .72], [2.58, 4.65, z * .85], .11, .13, 4));
    face(m, SK[0], 0x51392b);
    m.ink(WOOL, 0, .12).lathe([[2.08, 2.45], [2.13, 3.65], [1.5, 4.65], [.52, 4.95]], 8, { sx: 1.06 });
    m.team(.2).lathe([[2.22, 2.48], [2.24, 3.42]], 8, { sx: 1.06, open: true });

    // A taped hardwood club in the right hand.
    m.on('weapon').ink(WOOD, 0, .25).bar([-1.45, 0, 0], [5.65, 0, 0], .38, .62, 6);
    m.ink(BLACK, 0, .15).bar([-1.25, 0, 0], [1.1, 0, 0], .46, .48, 6);
    m.ink(ASH, 0, .2).bar([5.4, 0, 0], [5.9, 0, 0], .64, .54, 6);

    // Clipped corners, bolted handle, worn edges and a painted double chevron.
    m.on('off').ink(IRON, 0, .3).box(1.35, .55, 3.1, { x: .45 });
    m.ink(0x987044, 0, .16).plate([[-4.25, -5.8], [-3.35, -6.8], [3.35, -6.8], [4.25, -5.8], [4.25, 4.15], [3.25, 5.2], [-3.25, 5.2], [-4.25, 4.15]], .72, { x: 1.28, ry: PI / 2 });
    m.ink(0x494e50, 0, .22).plate([[-4, -5.65], [-3.2, -6.5], [3.2, -6.5], [4, -5.65], [4, 4], [3.1, 4.93], [-3.1, 4.93], [-4, 4]], .16, { x: 1.67, ry: PI / 2 });
    m.ink(IRON, 0, .3).box(.32, .62, 7.25, { x: 1.77, y: -5.6 }).box(.32, .56, 7.65, { x: 1.77, y: 3.85 });
    both((s, z) => {
      m.ink(CREAM, 0, .12).bar([1.83, 2.1, 0], [1.83, -.15, z * 2.55], .38, .38, 4)
        .bar([1.83, -.4, 0], [1.83, -2.65, z * 2.55], .38, .38, 4);
      m.ink(STEEL, 0, .35).box(.24, .38, .38, { x: 1.98, y: 3.85, z: z * 3.1 });
    });
    m.ink(0xb39c78, 0, .12).bar([1.79, -4.7, -3.4], [1.79, -3.55, -1.4], .14, .06, 3)
      .bar([1.79, 2.7, 1.9], [1.79, 1.8, 3.5], .16, .05, 3)
      .bar([1.79, -4.9, 2.5], [1.79, -4.4, 3.7], .09, .17, 3);
  } });

  // Bikers. Two ground wheels, a battered trail bike and a one-handed bat swing.
  M.def('run_riders', { scale: 1.32, pace: 1.1, plan: () => hull({ h: 4.6, muzzle: [8, 0, 0], ram: 7, stride: [30, 50], tip: 1.3, wheels: [[6.5, 3.25, 0], [-6.5, 3.25, 0]], extra: [['rider', 'root', -1.4, 3.6, 0], ['armR', 'rider', .8, 5, 2.2], ['bat', 'armR', 3, -1.6, .6]], more(P, c, t, w) {
    const a = c[0] === 'a', v = c === 'a2' ? -1 : 1;
    P.r('rider', c === 'run' ? -.55 : c === 'walk' ? -.35 : a ? -.2 : -.2 + Math.sin(w) * .03, c === 'walk' || c === 'run' ? Math.sin(w) * .08 : 0);
    P.r('armR', a ? K.key(t, [[0, .4], [.26, 2.4], [.44, -.3], [.6, -.6], [1, .4]]) : c[0] === 'd' ? 1.4 : .5, 0, a ? K.key(t, [[0, 0], [.26, -.8 * v], [.44, .3], [1, 0]]) : 0);
  } }), build(m) {
    // Each mirrored pair shares a centreline. Draw one complete tire per axle.
    const tread = Array.from({ length: 36 }, (_, i) => {
      const a = i * PI / 18, r = i % 3 === 1 ? 2.94 : 3.25;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    for (let i = 0; i < 2; i++) {
      m.on('wL' + i).ink(RUBBER, 0, .12).plate(tread, i ? 2.02 : 1.65);
      m.ink(IRON, 0, .32).lathe([[2.08, -1.04], [2.08, 1.04]], 10, { rx: PI / 2 });
      m.ink(0x74746b, 0, .35).lathe([[1.62, -1.09], [1.62, 1.09]], 8, { rx: PI / 2 });
      m.ink(IRON, 0, .3).lathe([[.68, -1.23], [.68, 1.23]], 6, { rx: PI / 2 });
    }

    m.on('root').ink(IRON, 0, .35).bar([-6.5, -1.35, 0], [.4, -.55, 0], .48, .55, 5)
      .bar([-.6, -.7, 0], [4.3, 3.4, 0], .57, .46, 5);
    m.ink(0x565652, 0, .35).box(4.3, 3.25, 2.8, { x: -.2, y: .15, bv: .55, tx: .78 });
    m.ink(IRON, 0, .35).box(3.05, 1.85, 3.15, { x: .3, y: .6, rz: -.2, bv: .25 });
    m.ink(RED, 0, .28).box(5.5, 2.5, 3.35, { x: 2, y: 2.2, tx: .72, tz: .8, bv: .52 });
    m.ink(BLACK, 0, .18).box(7.7, 1.12, 2.85, { x: -2.45, y: 2.65, tx: .88, bv: .3 });
    m.ink(RED, 0, .25).box(5.8, .48, 2.5, { x: -6.6, y: 2.55, rz: -.18 })
      .box(6.6, .48, 2.1, { x: 6.65, y: 2.4, rz: -.06 });
    both((s, z) => m.ink(STEEL, 0, .42).bar([6.5, -1.35, z * 1.2], [4.45, 4.2, z * 1.03], .31, .38, 5));
    m.ink(IRON, 0, .3).bar([4.3, 3.65, 0], [3.75, 5.05, 0], .38, .32, 5)
      .bar([3.75, 5.05, -2.85], [3.75, 5.05, 2.85], .27, .27, 5);
    m.ink(CREAM, 0, .2).box(.55, 2.25, 2.5, { x: 5.05, y: 3.7, rz: .25, tz: .8 });
    m.ink(MUD, 0, .15).box(3.8, .55, 2.5, { x: -.2, y: -1.55, tx: .8 });

    m.on('rider').ink(LEATHER, 0, .28).lathe([[1.95, -.65], [2.35, 1.9], [2.85, 4.8], [1.45, 6.55]], 7, { sx: .84, sz: 1.08 });
    m.ink(0x302a25, 0, .22).lathe([[1.7, 5.85], [1.84, 6.6]], 7, { sx: .9 });
    both((s, z) => {
      m.ink(DENIM, 0, .16).bar([0, 0, z * 1.2], [3, -2.4, z * 2.35], 1.15, 1, 5)
        .bar([3, -2.4, z * 2.35], [.6, -4.8, z * 2.35], 1, .88, 5);
      m.ink(BOOT, 0, .2).box(2.8, 1.35, 1.8, { x: 1.25, y: -4.95, z: z * 2.35, tx: .76 });
    });
    m.ink(LEATHER, 0, .25).bar([.4, 5, -2.4], [2.6, 2.6, -3.2], .95, .85, 5)
      .bar([2.6, 2.6, -3.2], [5.2, 1.4, -2.4], .85, .74, 5);
    m.ink(GLOVE, 0, .15).box(1.45, 1.35, 1.45, { x: 5.2, y: 1.4, z: -2.4, bv: .22 });

    // Open-face helmet with a broad painted band and exposed cheeks.
    m.ink(SK[3], 0, .12).lathe([[1.15, 6.15], [1.7, 7.1], [1.85, 8.95], [1.35, 9.7]], 7, { x: .65 });
    m.ink(BLACK, 0, .23).lathe([[2.24, 8.65], [2.32, 9.35], [1.8, 10.4], [.7, 10.95]], 8, { x: .42, sx: 1.08 });
    m.team(.2).lathe([[2.36, 8.72], [2.39, 9.5]], 8, { x: .42, sx: 1.08, open: true });
    both((s, z) => m.ink(BLACK, 0, .2).box(2.65, 2.2, .54, { x: -.12, y: 8.1, z: z * 1.78, bv: .2 }));
    m.ink(0x35271f, 0, .1).box(.55, .8, 2.45, { x: 2.04, y: 7.05, tz: .8 });

    m.on('armR').ink(LEATHER, 0, .25).bar([0, 0, 0], [1.6, -1.6, .6], .96, .88, 5)
      .bar([1.6, -1.6, .6], [3.2, -1.6, .6], .88, .78, 5);
    m.on('bat').ink(GLOVE, 0, .15).box(1.45, 1.55, 1.45, { bv: .25 });
    m.ink(ASH, 0, .22).lathe([[.5, -1.4], [.32, -1.1], [.34, 1.5], [.65, 5.9], [.69, 8.45], [.48, 8.85]], 6);
    m.ink(BLACK, 0, .15).bar([0, -.95, 0], [0, 1.5, 0], .4, .4, 6);
  } });

  // Shooters. Oilfield coveralls, reflective tape and a walnut hunting rifle.
  M.def('zai_merc', { scale: 1.18, plan: () => biped({ hold: 'rifle', muzzle: [7, .4, 0] }), build(m, D) {
    legs(m, D, { thigh: ORANGE, shin: 0xc75a25, boot: BOOT, toe: BLACK, r: 1.27, flare: .96 });
    chest(m, D, { c: ORANGE, low: ORANGE, hips: ORANGE, belt: LEATHER, w: 1.06, shine: .18 });
    arms(m, D, { upper: ORANGE, fore: ORANGE, cuff: SILVER, hand: GLOVE, r: 1.06, flare: .92, shine: .16 });
    both((s, z) => {
      m.on('shin' + s).ink(SILVER, 0, .42).bar([0, -1.65, 0], [0, -2.37, 0], 1.19, 1.24, 6);
      m.on('chest').ink(SILVER, 0, .4).bar([1.4, 6.92, z * 1.55], [2.27, 3.35, z * 1.55], .34, .34, 4)
        .bar([-1.45, 6.92, z * 1.55], [-2.32, 3.32, z * 1.55], .34, .34, 4);
    });
    m.on('chest').ink(SILVER, 0, .42).lathe([[3.02, 2.9], [3.34, 3.62]], 8, { sx: .81, sz: 1.08, open: true });
    m.ink(0x9a4222, 0, .15).box(.3, 3.3, .26, { x: 2.58, y: 4.85 });
    m.ink(0xb54b23, 0, .15).box(.34, 1.25, 1.45, { x: 2.35, y: 4.8, z: -1.1 });
    face(m, SK[2], 0x714832);
    m.ink(LEATHER, 0, .15).box(1.4, 1.7, 3.25, { x: -1.07, y: 1.85, bv: .3 });
    m.team(.2).lathe([[2.06, 2.65], [2.12, 3.62], [1.64, 4.32], [.75, 4.52]], 8, { sx: 1.07 });
    m.ink(BLACK, 0, .15).box(2.6, .34, 3.75, { x: 2.18, y: 2.72, rz: -.1, tx: .86, bv: .12 });

    m.on('weapon').ink(WALNUT, 0, .28).plate([[-3.65, .74], [-1.25, .75], [.55, .42], [.65, -.38], [-1.4, -.4], [-3.65, -1.05]], 1.05, { edge: .12 });
    m.ink(BLACK, 0, .22).box(.36, 1.95, 1.15, { x: -3.65, y: -.15, rz: -.08 });
    m.ink(IRON, 0, .48).box(3.1, 1.05, 1.05, { x: 1.12, y: .34, bv: .14 })
      .bar([2.35, .4, 0], [7, .4, 0], .31, .23, 6);
    m.ink(WALNUT, 0, .28).box(3.2, .72, 1.08, { x: 3.01, y: -.04, tx: .88, bv: .13 });
    m.ink(BLACK, 0, .32).box(1.12, 1.12, .82, { x: 1.32, y: -.54, rz: -.12 })
      .bar([-.65, 1.38, 0], [2.5, 1.38, 0], .38, .37, 6)
      .box(.56, .55, .55, { x: .95, y: .98 });
    m.on('fx').flash(0xffdf9a, 1.4, 5);
  } });

  // Bruisers. Heavy duck canvas, corduroy collar and a forged steel sledge.
  M.def('run_bruiser', { scale: 1.36, pace: .85, plan: () => biped({ hold: 'hammer', wide: 1.2, hunch: .1, muzzle: [6, 0, 0], D: { shoZ: 4.6, legZ: 2, sho: 6.6, arm: 3.8, fore: 3.8, neck: 7.6, neckX: .8 } }), build(m, D) {
    worklegs(m, D, 1.6, JEANS);
    chest(m, D, { c: CANVAS, low: DUCK, hips: JEANS, belt: LEATHER, w: 1.42, t: .99, belly: 2.85, hw: 1.18, shine: .18 });
    arms(m, D, { upper: CANVAS, fore: CANVAS, hand: LEATHER, cuff: DUCK, r: 1.47, flare: 1.02, shine: .17 });
    band(m, 1.77);
    m.on('chest').ink(LEATHER, 0, .16).lathe([[2.35, 6.65], [2.65, 7.35], [2.3, 8.05]], 8, { sx: .97, sz: 1.32 });
    m.ink(DUCK, 0, .16).box(.5, 4.15, .55, { x: 3.41, y: 4.25, rz: -.03 });
    both((s, z) => {
      m.ink(DUCK, 0, .17).box(.65, 1.85, 2.2, { x: 2.75, y: 3.85, z: z * 2.12, rx: z * .07, bv: .18 });
      m.ink(0xb77f46, 0, .16).box(.7, .48, 2.32, { x: 2.83, y: 4.65, z: z * 2.12 });
    });
    m.ink(CREAM, 0, .12).box(.25, .62, .68, { x: 3.18, y: 4.04, z: 2.12 });

    face(m, SK[1], 0x30251e);
    m.ink(YELLOW, 0, .32).lathe([[2.28, 2.55], [2.36, 3.25], [2.03, 4.25], [1.28, 4.85], [.55, 4.96]], 8, { sx: 1.1 });
    m.ink(OCHRE, 0, .3).lathe([[2.8, 2.48], [2.68, 2.82]], 9, { x: .28, sx: 1.13 });
    m.ink(YELLOW, 0, .32).box(4.1, .42, .78, { x: -.1, y: 4.65, tx: .65, bv: .16 });

    m.on('weapon').ink(ASH, 0, .24).bar([-2.6, 0, 0], [10.5, 0, 0], .46, .53, 6);
    m.ink(GLOVE, 0, .14).bar([-2.45, 0, 0], [.85, 0, 0], .52, .51, 6);
    m.ink(RED, 0, .2).bar([6.45, 0, 0], [8.3, 0, 0], .55, .57, 6);
    m.ink(IRON, 0, .42).box(3.45, 5.8, 3.05, { x: 9.35, bv: .52 });
    both((s, z) => m.ink(STEEL, 0, .48).box(3.14, .56, 2.8, { x: 9.35, y: z * 2.83, bv: .18 }));
    m.ink(WOOD, 0, .2).box(.28, 1.04, .92, { x: 11.12, bv: .1 });
  } });
});