'use strict';
MINI.register('space', (M) => {
  const { RW, RH, rnd, clamp, once, SPX, IT, snd, msg, tip, flt, easeOf, mp, drawM, pxText, mgDiffuse, tile, ARTG, api } = M;
  // =====================================================================
  // 11) «Космо-Абибян» (PS5 Pro) — Chicken-Invaders-style arcade shmup
  // =====================================================================
  const SP_WEAPS = [
    { id: 'banana', name: 'Банан', col: '#ffd23a', dark: '#a86b10', glow: '#fff2a8' },
    { id: 'energy', name: 'Энергетик', col: '#4ae4ff', dark: '#136d9e', glow: '#d8faff' },
    { id: 'kettle', name: 'Пар-мортира', col: '#ff7b36', dark: '#9e2c14', glow: '#ffd6a8' },
  ];
  const SP_BOSSES = [
    { id: 'fridge', name: 'МЕГА-ХОЛОДИЛЬНИК' },
    { id: 'vacuum', name: 'ПЫЛЕСОС MIJIA' },
    { id: 'micro', name: 'КИБЕР-ПЕЧЬ' },
    { id: 'goomba', name: 'КОРОЛЬ-ГУМБА' },
  ];
  const SP_LOOT_FOODS = ['banana', 'pancake', 'pelmeni', 'shawarma', 'icecream', 'cake', 'watermelon', 'burger'];

  function spFlash(src) {
    if (!src._flash) {
      const cv0 = PX.canvas(src.width, src.height), c = cv0.getContext('2d');
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, src.width, src.height);
      src._flash = cv0;
    }
    return src._flash;
  }

  const SP_BIOMES = [
    {
      name: 'Orion Cyan',
      bg: ['#030612', '#071228', '#0b1c36', '#050a18'],
      n0: ['#0d2a44', '#164266', '#1e5e88'],
      n1: ['#1c1238', '#2b1c54', '#3d2874'],
      starTint: '#9ce0ff',
      dust: ['#38506e', '#263450'],
    },
    {
      name: 'Crimson Supernova',
      bg: ['#0a0412', '#18081c', '#260c20', '#0c0412'],
      n0: ['#381024', '#561a2e', '#782834'],
      n1: ['#1a0e32', '#281648', '#3c2064'],
      starTint: '#ffb4a8',
      dust: ['#5e3848', '#3e2438'],
    },
    {
      name: 'Emerald Rift',
      bg: ['#030a0e', '#07181c', '#0b2426', '#040c10'],
      n0: ['#0e2e2c', '#184842', '#226656'],
      n1: ['#0d1e36', '#163252', '#1e4670'],
      starTint: '#9cf5d8',
      dust: ['#2e5854', '#1e3c40'],
    },
    {
      name: 'Golden Core',
      bg: ['#080610', '#161020', '#24181e', '#0a0812'],
      n0: ['#322014', '#4e321c', '#704824'],
      n1: ['#241432', '#38204c', '#4e2c64'],
      starTint: '#ffe09c',
      dust: ['#5e4c36', '#403428'],
    },
  ];
  const spBiomeIdx = (L) => ((Math.floor((Math.max(1, L) - 1) / 2)) % SP_BIOMES.length);

  function spBg(ch = RH, bi = 0) {
    const b = SP_BIOMES[bi] || SP_BIOMES[0];
    return once('spBg_v143_' + bi + '_' + ch, () => tile(RW, ch, (P) => {
      ROOMS.vgrad(P, 0, 0, RW, ch, b.bg);
    }));
  }
  function spNeb(layer, ch = RH, bi = 0) {
    const b = SP_BIOMES[bi] || SP_BIOMES[0];
    return once('spNeb_v143_' + bi + '_' + layer + '_' + ch, () => tile(RW, ch, (P, x) => {
      const cols = layer === 0 ? b.n0 : b.n1;
      const phase = (layer === 0 ? 0.4 : 2.2) + bi * 1.1;
      const amp = layer === 0 ? 24 : 18, bw = layer === 0 ? 28 : 20;
      for (let y = 0; y < ch; y += 2) {
        const cx = Math.round(RW * 0.5 + Math.sin((y / ch) * Math.PI * 2 + phase) * amp + Math.cos(y / 26 + phase) * 9);
        const w1 = bw + Math.round(Math.sin(y / 19 + phase) * 5);
        x.globalAlpha = layer === 0 ? 0.14 : 0.11;
        P.r(cx - w1, y, w1 * 2, 2, cols[0]);
        x.globalAlpha = layer === 0 ? 0.12 : 0.09;
        P.r(cx - Math.round(w1 * 0.62), y, Math.round(w1 * 1.24), 2, cols[1]);
        x.globalAlpha = layer === 0 ? 0.09 : 0.07;
        P.r(cx - Math.round(w1 * 0.28), y, Math.round(w1 * 0.56), 2, cols[2]);
      }
      // Sparse pixel cloud puffs for painterly cosmic depth
      for (let k = 0; k < 7; k++) {
        const py0 = Math.round(((k + 0.5) / 7) * ch);
        const px0 = Math.round(((k * 53 + layer * 71 + bi * 37) % (RW - 32)) + 16);
        const rx = layer === 0 ? 18 + (k % 3) * 6 : 12 + (k % 3) * 4;
        x.globalAlpha = layer === 0 ? 0.08 : 0.07;
        P.circ(px0, py0, rx, cols[1]);
        x.globalAlpha = layer === 0 ? 0.06 : 0.05;
        P.circ(px0 - 2, py0 - 2, Math.max(4, rx - 6), cols[2]);
      }
      x.globalAlpha = 1;
    }));
  }

  function spPlanetSpr(kind) {
    return once('spPl_v143_' + kind, () => SPX(30, 30, (a) => {
      if (kind === 'ring') {
        a.poly([[1, 17], [10, 12], [20, 12], [29, 17], [20, 20], [10, 20]], IT, a.mat('plRgB', '#986030', 2));
        a.ell(15, 15, 7.6, 7.6, IT, a.mat('plR', '#c86c42', 3));
        a.poly([[1, 18], [10, 15], [20, 15], [29, 18], [20, 21], [10, 21]], IT, a.mat('plRg', '#ffd690', 2));
      } else if (kind === 'lava') {
        a.ell(15, 15, 6.8, 6.8, IT, a.mat('plL', '#461a36', 3));
      } else if (kind === 'gas') {
        a.ell(15, 15, 8.2, 8.2, IT, a.mat('plG', '#2b6a8a', 3));
      } else {
        a.ell(15, 15, 6.2, 6.2, IT, a.mat('plM', '#c8bc82', 3));
      }
    }, (d) => {
      if (kind === 'ring') {
        d.hline(9, 20, 10, '#f4b072'); d.hline(8, 21, 12, '#a85030');
        d.hline(10, 14, 9, '#ffe2b0');
        d.hline(4, 26, 17, '#fff0c8'); d.hline(6, 24, 19, '#c89246');
      } else if (kind === 'lava') {
        d.px(11, 10, '#ff683a'); d.px(12, 11, '#ffd23a'); d.px(13, 12, '#ff683a');
        d.px(16, 13, '#ff4878'); d.px(17, 14, '#ffd23a'); d.px(11, 16, '#ff683a');
        d.px(12, 17, '#ffd23a'); d.px(10, 11, '#8c3252');
      } else if (kind === 'gas') {
        d.hline(9, 21, 10, '#66b8d8'); d.hline(8, 22, 13, '#4290b4');
        d.hline(8, 22, 16, '#1f4f6e'); d.hline(10, 20, 19, '#153852');
        d.px(12, 9, '#b8f0ff'); d.px(13, 9, '#d8f8ff'); d.px(18, 13, '#9ce4ff');
      } else {
        d.px(12, 11, '#988848'); d.px(13, 11, '#7c6c34'); d.px(16, 14, '#988848');
        d.px(17, 15, '#7c6c34'); d.px(13, 17, '#8e7e40'); d.px(11, 12, '#fff8d0');
      }
    }));
  }

  function spUpSpr(kind) {
    return once('spUp_v122_' + kind, () => SPX(14, 14, (a) => {
      const col = kind === 'w0' ? '#ffd23a' : kind === 'w1' ? '#4ae4ff' : kind === 'w2' ? '#ff7b36' : kind === 'shield' ? '#3a90ff' : '#ff3a5c';
      a.rbox(1, 1, 13, 13, 3, IT, a.mat('up_' + kind, col, 2));
    }, (d) => {
      d.hline(4, 9, 2, '#ffffff');
      if (kind === 'w0') {
        d.px(8, 4, '#fff8c8'); d.px(8, 5, '#ffffff'); d.px(7, 6, '#ffffff'); d.px(6, 7, '#ffffff'); d.px(5, 8, '#fff8c8'); d.px(4, 8, '#a86b10');
      } else if (kind === 'w1') {
        d.px(7, 4, '#ffffff'); d.px(6, 5, '#ffffff'); d.px(6, 6, '#d8faff'); d.px(7, 6, '#ffffff'); d.px(7, 7, '#ffffff'); d.px(6, 8, '#ffffff');
      } else if (kind === 'w2') {
        d.hline(5, 8, 5, '#ffffff'); d.hline(4, 9, 6, '#ffffff'); d.hline(4, 9, 7, '#ffd6a8'); d.hline(5, 8, 8, '#ffd6a8'); d.px(6, 4, '#ffffff');
      } else if (kind === 'shield') {
        d.hline(5, 8, 4, '#ffffff'); d.hline(4, 9, 5, '#d8f4ff'); d.hline(4, 9, 6, '#d8f4ff'); d.hline(5, 8, 7, '#ffffff'); d.hline(6, 7, 8, '#ffffff');
      } else {
        d.px(6, 4, '#fff4a8'); d.px(7, 4, '#fff4a8'); d.hline(5, 8, 5, '#ffffff'); d.hline(4, 9, 6, '#fff4a8'); d.hline(5, 8, 7, '#ffffff'); d.px(6, 8, '#ffd23a'); d.px(7, 8, '#ffd23a');
      }
    }));
  }

  function spShipBack(bank, tier) {
    return once('spShB_' + bank + '_' + tier, () => SPX(28, 28, (a) => {
      const wx = bank * 2;
      const wing = a.mat('sbW', '#d83834', 2), hull = a.mat('sbH', '#ffd23a', 2), dark = a.mat('sbD', '#1a2644', 2);
      const mt = a.mat('sbM', '#8cd8ff', 2);
      a.poly([[11 + wx, 10], [2 + Math.max(0, bank), 19], [4 + Math.max(0, bank), 23], [12 + wx, 21]], IT, wing);
      a.poly([[17 + wx, 10], [26 + Math.min(0, bank), 19], [24 + Math.min(0, bank), 23], [16 + wx, 21]], IT, wing);
      if (tier >= 2) {
        a.rbox(1 + Math.max(0, bank), 16, 4 + Math.max(0, bank), 22, 1, IT, mt);
        a.rbox(24 + Math.min(0, bank), 16, 27 + Math.min(0, bank), 22, 1, IT, mt);
      }
      if (tier >= 3) {
        a.rbox(5 + Math.max(0, bank), 12, 8 + Math.max(0, bank), 19, 1, IT, hull);
        a.rbox(20 + Math.min(0, bank), 12, 23 + Math.min(0, bank), 19, 1, IT, hull);
      }
      a.poly([[14 + wx, 1], [19 + wx, 12], [18 + wx, 25], [10 + wx, 25], [9 + wx, 12]], IT, hull);
      a.ell(14 + wx, 12, 4.4, 4.8, IT, dark);
    }, (d) => {
      const wx = bank * 2;
      d.px(14 + wx, 2, '#fff8c8'); d.px(14 + wx, 3, '#fff090');
      d.hline(12 + wx, 16 + wx, 8, '#386098');
      d.hline(5 + Math.max(0, bank), 9 + wx, 19, '#fff4e0'); d.hline(19 + wx, 23 + Math.min(0, bank), 19, '#fff4e0');
      if (tier >= 2) { d.px(2 + Math.max(0, bank), 18, '#ffffff'); d.px(25 + Math.min(0, bank), 18, '#ffffff'); }
      if (tier >= 4) { d.px(2 + Math.max(0, bank), 17, '#fff4a8'); d.px(25 + Math.min(0, bank), 17, '#fff4a8'); }
    }));
  }

  function spShipFront(bank, tier) {
    return once('spShF_' + bank + '_' + tier, () => SPX(28, 28, (a) => {
      const wx = bank * 2;
      const hull = a.mat('sfH', '#ffd23a', 2), rim = a.mat('sfR', '#6ee0ff', 2), eng = a.mat('sfE', '#74829c', 2);
      a.poly([[9 + wx, 15], [19 + wx, 15], [18 + wx, 24], [10 + wx, 24]], IT, hull);
      a.rbox(9 + wx, 14, 19 + wx, 16, 1, IT, rim);
      a.rbox(11 + wx, 22, 17 + wx, 25, 1, IT, eng);
    }, (d) => {
      const wx = bank * 2;
      d.hline(11 + wx, 17 + wx, 15, '#d8f8ff');
      d.hline(11 + wx, 17 + wx, 16, '#26385c');
      d.px(12 + wx, 17, '#ff5a5a'); d.px(14 + wx, 17, '#64ff90'); d.px(16 + wx, 17, '#ffd23a');
      d.hline(12 + wx, 16 + wx, 23, '#b8c4da');
    }));
  }

  function spEnemySpr(kind, fr, dmg) {
    return once('spEn_v122_' + kind + '_' + fr + '_' + (dmg || 0), () => {
      if (kind === 'pigeon') {
        const wy = [0, -2, 0, 2][fr % 4];
        return SPX(18, 16, (a) => {
          const body = a.mat('pgB', '#9ca8ba', 2), wing = a.mat('pgW', '#6e7c92', 2);
          a.poly([[2, 7 + wy], [7, 5], [7, 10], [1, 10 + wy]], IT, wing);
          a.poly([[16, 7 + wy], [11, 5], [11, 10], [17, 10 + wy]], IT, wing);
          a.ell(9, 8, 4.2, 4.8, IT, body);
          a.ell(9, 4.5, 2.8, 2.5, IT, body);
        }, (d) => {
          d.px(8, 6, '#58c898'); d.px(10, 6, '#b868e8');
          d.px(8, 4, '#18141c'); d.px(10, 4, '#18141c'); d.px(9, 5, '#ffb83a');
          d.px(7, 13, '#ff7888'); d.px(11, 13, '#ff7888');
        });
      }
      if (kind === 'washer') {
        return SPX(18, 18, (a) => {
          const cab = a.mat('wsC', dmg ? '#c4d2e0' : '#eef4fa', 2), drum = a.mat('wsD', '#3278b8', 2);
          a.rbox(2, 1, 16, 17, 2, IT, cab);
          a.ell(9, 10, 4.4, 4.4, IT, drum);
        }, (d) => {
          d.hline(4, 13, 3, '#98aac0');
          d.px(4, 2, '#ff5050'); d.px(13, 2, '#50e898');
          const sx = [7, 10, 10, 7][fr % 4], sy = [8, 8, 11, 11][fr % 4];
          d.px(sx, sy, '#c8f0ff'); d.px(9, 10, '#ffffff');
          if (dmg) {
            d.px(5, 6, '#1a2030'); d.px(6, 7, '#1a2030'); d.px(12, 13, '#1a2030');
            if (fr % 2) { d.px(4, 5, '#ffd23a'); d.px(14, 12, '#ffd23a'); }
          }
        });
      }
      if (kind === 'mosq') {
        const wy = fr % 2 ? -2 : 2;
        return SPX(16, 16, (a) => {
          const body = a.mat('mqB', '#5a4458', 2), wing = a.mat('mqW', '#c8e4ff', 2);
          a.ell(4, 5 + wy, 3.2, 1.8, IT, wing);
          a.ell(12, 5 + wy, 3.2, 1.8, IT, wing);
          a.ell(8, 8, 2.6, 4.4, IT, body);
        }, (d) => {
          d.px(7, 5, '#ff4050'); d.px(9, 5, '#ff4050');
          d.px(8, 12, '#ff6878'); d.px(8, 13, '#ffe0e0');
          d.px(5, 11, '#3c2c3a'); d.px(11, 11, '#3c2c3a');
        });
      }
      if (kind === 'kettle') {
        return SPX(18, 16, (a) => {
          const steel = a.mat('ktS', '#6ea4d8', 2), lid = a.mat('ktL', '#2c4260', 2);
          a.poly([[5, 4], [13, 4], [15, 13], [3, 13]], IT, steel);
          a.rbox(5, 2, 13, 5, 1, IT, lid);
          a.poly([[13, 6], [17, 7], [14, 11]], IT, lid);
          a.poly([[4, 6], [1, 5], [4, 9]], IT, steel);
        }, (d) => {
          d.hline(6, 12, 12, '#ff6838');
          d.px(7 + (fr % 2), 9, '#d8f4ff'); d.px(10, 8, '#ffffff');
          if (fr % 2) { d.px(2, 3, '#e8f6ff'); d.px(1, 2, '#b8dcf8'); }
        });
      }
      if (kind === 'coco') {
        const base = once('spCocoBase_' + (dmg || 0), () => SPX(16, 16, (a) => {
          a.ell(8, 8, 6.2, 5.6, IT, a.mat('ccB', '#7b4c28', 3));
        }, (d) => {
          d.px(6, 5, '#462612'); d.px(9, 6, '#462612'); d.px(7, 8, '#462612');
          d.px(11, 10, '#a86c3c');
          if (dmg) {
            d.px(7, 6, '#fff8e8'); d.px(8, 7, '#fff8e8'); d.px(9, 7, '#fff8e8');
            d.px(6, 7, '#2a1608'); d.px(10, 8, '#2a1608');
          }
        }));
        return PX.rot90(base, fr % 4);
      }
      return SPX(18, 14, (a) => {
        const fur = a.mat('msF', '#e6dde6', 2), ear = a.mat('msE', '#ff90b8', 2), sled = a.mat('msS', '#5ae0ff', 2);
        a.rbox(2, 9, 16, 12, 1, IT, sled);
        a.ell(9, 7, 4.8, 3.2, IT, fur);
        a.ell(6, 3.5, 2.2, 2.2, IT, ear);
        a.ell(12, 3.5, 2.2, 2.2, IT, ear);
      }, (d) => {
        d.px(7, 6, '#201828'); d.px(11, 6, '#201828'); d.px(9, 7, '#ff6090');
        d.px(fr % 2 ? 1 : 2, 10, '#ffffff'); d.px(fr % 2 ? 16 : 15, 10, '#ffffff');
      });
    });
  }

  function spBossSpr(id, fr, p2) {
    const f4 = fr & 3;
    return once('spBs_v132_' + id + '_' + f4 + '_' + (p2 ? 1 : 0), () => {
      if (id === 'fridge') {
        const sh = f4 === 1 ? -1 : f4 === 3 ? 1 : 0;
        return SPX(44, 40, (a) => {
          const body = a.mat('bfB', p2 ? '#b4d0ec' : '#d8eaf8', 3), core = a.mat('bfC', p2 ? ((f4 & 1) ? '#ff5078' : '#ff809a') : ((f4 & 1) ? '#4ae4ff' : '#7af0ff'), 2);
          const trim = a.mat('bfT', '#5c7898', 2);
          a.rbox(8, 2, 36, 38, 3, IT, body);
          a.rbox(2, 10 + sh, 9, 26 + sh, 2, IT, trim);
          a.rbox(35, 10 - sh, 42, 26 - sh, 2, IT, trim);
          a.rbox(14, 12, 30, 26, 2, IT, core);
        }, (d) => {
          d.hline(10, 34, 10, '#6a88a8');
          d.hline(11, 13, 13, '#5c7898'); d.hline(11, 13, 15 + (f4 & 1), '#8cb8e0');
          if (f4 === 3) { d.hline(17, 19, 17, '#1a2030'); d.hline(24, 26, 17, '#1a2030'); }
          else { d.px(18, 17, '#ffffff'); d.px(25, 17, '#ffffff'); }
          d.hline(17, 26, 21, p2 ? '#ffccd8' : '#d8f8ff');
          if (f4 === 1 || f4 === 2) { d.px(19, 22, '#ffffff'); d.px(24, 22, '#ffffff'); }
          d.px(14, 5, '#ff98b8'); d.px(16, 5, '#ff98b8'); d.px(15, 6, '#f4eef4');
          if (p2) { d.px(11, 8, '#1a2030'); d.px(12, 9, '#1a2030'); d.px(31, 30, '#1a2030'); d.px(32, 31, '#1a2030'); if (f4 & 1) { d.px(21, 15, '#fff4a8'); d.px(22, 16, '#ff3a68'); } }
        });
      }
      if (id === 'vacuum') {
        return SPX(40, 34, (a) => {
          const shell = a.mat('bvS', p2 ? '#44324e' : '#303848', 3), lid = a.mat('bvL', p2 ? '#ff4a68' : '#44d8ff', 2);
          a.ell(20, 17, 17.5, 13.5, IT, shell);
          a.ell(20, 14, 7.2, 5.2, IT, lid);
        }, (d) => {
          const bx = [0, 1, 2, 1][f4], lx = [16, 19, 23, 20][f4];
          d.hline(4 + bx, 7 + bx, 21 + (f4 & 1), '#a8e8ff'); d.hline(33 - bx, 36 - bx, 21 + ((f4 + 1) & 1), '#a8e8ff');
          d.px(lx, 13, '#ffffff'); d.px(16, 14, f4 === 0 ? '#ffffff' : '#9ce8ff'); d.px(24, 14, f4 === 2 ? '#ffffff' : '#9ce8ff');
          d.hline(16, 24, 21, p2 ? ((f4 & 1) ? '#ff6a80' : '#ffd23a') : ((f4 & 1) ? '#74f0ff' : '#ffffff'));
          if (p2) { d.px(9 + (f4 & 1), 11, '#ffd23a'); d.px(30 - (f4 & 1), 12, '#ffd23a'); }
        });
      }
      if (id === 'micro') {
        return SPX(42, 32, (a) => {
          const box = a.mat('bmB', '#8a96a8', 3), win = a.mat('bmW', p2 ? '#ff5840' : '#ff9838', 2), pnl = a.mat('bmP', '#263040', 2);
          a.rbox(2, 3, 40, 29, 3, IT, box);
          a.rbox(5, 7, 29, 25, 2, IT, win);
          a.rbox(31, 7, 37, 25, 1, IT, pnl);
        }, (d) => {
          d.px(34, 10, p2 ? '#ff4050' : (f4 & 1 ? '#5eff8a' : '#a8ffc0'));
          d.px(34, 14, f4 === 2 ? '#ffffff' : '#ffd23a'); d.px(34, 18, f4 === 0 ? '#ffffff' : '#59c1ff');
          const gx = [10, 14, 19, 15][f4];
          d.hline(gx, gx + 4, 16, '#fff8c8'); d.hline(10, 24, 21, '#ffd690');
          d.hline(9, 11, 9 + (f4 & 1), '#ffe8b8');
          if (p2) { d.px(8, 10, '#18141c'); d.px(9, 11, '#18141c'); d.px(24, 12, '#18141c'); if (f4 === 1) d.px(16, 13, '#fff8c8'); }
        });
      }
      const cy = f4 === 1 || f4 === 3 ? 1 : 0, lfY = f4 === 0 ? 29 : 31, rfY = f4 === 2 ? 29 : 31;
      return SPX(40, 36, (a) => {
        const cap = a.mat('bgC', p2 ? '#a83424' : '#c05828', 3), stem = a.mat('bgS', '#ecc898', 2), cr = a.mat('bgK', '#ffd23a', 2);
        a.poly([[12, 8 + cy], [15, 2 + cy], [20, 6 + cy], [25, 2 + cy], [28, 8 + cy]], IT, cr);
        a.ell(20, 17 + cy, 16.5, 10.5, IT, cap);
        a.rbox(12, 23, 28, 33, 2, IT, stem);
        a.rbox(7, lfY, 16, lfY + 4, 2, IT, a.mat('bgF', '#3a2216', 2));
        a.rbox(24, rfY, 33, rfY + 4, 2, IT, a.mat('bgF2', '#3a2216', 2));
      }, (d) => {
        d.hline(14, 17, 15 + cy, '#ffffff'); d.hline(23, 26, 15 + cy, '#ffffff');
        d.px(16, 16 + cy, p2 ? '#ff3048' : '#18141c'); d.px(24, 16 + cy, p2 ? '#ff3048' : '#18141c');
        d.px(14, 20 + cy - (f4 & 1), '#fff4e0'); d.px(26, 20 + cy - (f4 & 1), '#fff4e0');
        d.px(20, 5 + cy, f4 === 2 ? '#fff4b8' : '#ff4878');
        if (p2 && (f4 & 1)) { d.px(11, 13 + cy, '#ffd23a'); d.px(29, 13 + cy, '#ffd23a'); }
      });
    });
  }
  function Space() {
    let px = 90, py = 264, vx = 0, bank = 0, enemyUid = 1;
    let bullets = [], eBullets = [], enemies = [], ups = [], loots = [], exps = [], stars = [], dust = [], planets = [];
    const bPool = [], ebPool = [], exPool = [];
    for (let i = 0; i < 48; i++) bPool.push({ x: 0, y: 0, vx: 0, vy: 0, dmg: 1, pierceLeft: 0, h0: -1, h1: -1, splash: 0, col: '', glow: '', age: 0 });
    for (let i = 0; i < 68; i++) ebPool.push({ x: 0, y: 0, vx: 0, vy: 0, t: 0, kind: 'dot', waveAmp: 0, waveFreq: 6.5, bounces: 0, grazed: 0 });
    for (let i = 0; i < 28; i++) exPool.push({ x: 0, y: 0, t: 0, dur: 0.28, col: '#ffd23a', big: false });
    const retireB = (i) => { const p = bullets[i], last = bullets.pop(); if (i < bullets.length) bullets[i] = last; bPool.push(p); };
    const clearB = () => { while (bullets.length) bPool.push(bullets.pop()); };
    const retireEB = (i) => { const p = eBullets[i], last = eBullets.pop(); if (i < eBullets.length) eBullets[i] = last; ebPool.push(p); };
    const clearEB = () => { while (eBullets.length) ebPool.push(eBullets.pop()); };
    const retireExp = (i) => { const p = exps[i], last = exps.pop(); if (i < exps.length) exps[i] = last; exPool.push(p); };
    const clearExps = () => { while (exps.length) exPool.push(exps.pop()); };
    let boss = null, finger = null, step = 0, fireT = 0, tipT = 2.5, tipOn = true, bossFlashT = 0, bossWarnT = 0, bossTrailHp = 0;
    const hideTip = () => { if (tipOn) { tipOn = false; tip(null); } };
    let clearActive = false, clearEl = 0, clearMin = 1.1, clearMax = 3.8, warpBurstT = 0;
    let wt = 0, tier = 1, shield = 0, bombs = 1, bombCharge = 0, combo = 0, comboT = 0;
    let cheerT = 0, hurtT = 0, invT = 0, bombFlashT = 0, bombX = 90, bombY = 260, courierT = 0, muzzleT = 0;
    let grazeT = 0, grazeFltT = 0, grazeSfxT = 0, grazeCount = 0;
    let waveIdx = 0, totalWaves = 2;
    let bossCheepsCount = 0, bossCheepsMax = 3, cheepsDrops = [], cheepsSpawned = 0;
    const keys = { L: 0, R: 0, U: 0, D: 0 };
    const ch0 = () => (!M.quiet && typeof cv !== 'undefined' && cv && cv.height > RH) ? cv.height : RH;
    const minY = () => (ch0() > RH ? 64 : 40);
    const maxY = () => (ch0() > RH ? ch0() - 68 : 260);
    const bombBtnPos = () => ({ x: RW - 20, y: ch0() > RH ? ch0() - 36 : ch0() - 30, r: 12 });

    function addExp(x, y, col, big) {
      let ex;
      if (exps.length >= 28) { ex = exps[0]; exps[0] = exps[exps.length - 1]; exps.length--; }
      else ex = exPool.pop() || {};
      ex.x = x; ex.y = y; ex.t = 0; ex.dur = big ? 0.44 : 0.28; ex.col = col || '#ffd23a'; ex.big = !!big;
      exps.push(ex);
      api.dust(x, y, col || '#ff8a3a', big ? 10 : 5);
    }

    function dropPod(x, y, forceKind) {
      if (ups.length >= 8) return;
      let kind = forceKind;
      if (!kind) {
        const r = Math.random();
        if (r < 0.27) kind = 'w0';
        else if (r < 0.54) kind = 'w1';
        else if (r < 0.81) kind = 'w2';
        else if (r < 0.91 && shield === 0) kind = 'shield';
        else kind = 'bomb';
      }
      if (kind === 'shield' && shield > 0) kind = 'w' + ((Math.random() * 3) | 0);
      ups.push({ x: clamp(x, 14, RW - 14), y, vy: 36, ph: rnd(0, 6), kind });
    }

    function dropLoot(x, y, isCoin) {
      if (loots.length >= 26) return;
      const food = isCoin ? null : SP_LOOT_FOODS[(Math.random() * SP_LOOT_FOODS.length) | 0];
      loots.push({ x: clamp(x, 10, RW - 10), y, vx: rnd(-24, 24), vy: rnd(-46, -24), food, t: 0 });
    }

    function startClearWindow(isBoss) {
      clearActive = true;
      clearEl = 0;
      clearMin = isBoss ? 1.6 : 1.1;
      clearMax = isBoss ? 4.4 : 3.8;
      cheerT = isBoss ? 1.8 : 1.1;
    }

    function triggerBomb() {
      if (bombs <= 0 || bombFlashT > 0.1 || api.over_) return false;
      bombs--;
      bombFlashT = 0.55; bombX = px; bombY = py;
      clearEB();
      snd('spBomb');
      api.addTrauma(0.78);
      api.hitStop(0.055);
      api.ring(px, py, 8, 170, '#ffd23a', 0.42);
      api.ring(px, py, 4, 120, '#ffffff', 0.28);
      flt(px, py - 18, 'МЕГА-БОМБА!');
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.hp -= 6;
        e.hitF = 0.14;
        if (e.hp <= 0) killEnemy(i, true);
      }
      if (boss) {
        const bDmg = Math.max(8, Math.min(20, Math.round(boss.maxHp * 0.16)));
        damageBoss(bDmg, boss.x, boss.y);
      }
      return true;
    }

    function damageBoss(dmg, hx, hy) {
      if (!boss || boss.enterT > 0) return;
      if (boss.turrets && boss.turrets.length) {
        for (const t of boss.turrets) {
          if (t.hp > 0 && Math.abs(hx - (boss.x + t.dx)) < 12) {
            t.hp -= dmg; t.hitF = 0.12;
            api.stars(boss.x + t.dx, boss.y + t.dy, '#59c1ff', 4);
            if (t.hp <= 0) {
              snd('spBoom', 1);
              addExp(boss.x + t.dx, boss.y + t.dy, '#59c1ff', true);
              flt(boss.x + t.dx, boss.y - 10, 'Турель!');
              dropPod(boss.x + t.dx, boss.y + 8);
            }
            return;
          }
        }
      }
      const hadP2 = boss.p2;
      boss.hp -= dmg;
      boss.hitF = 0.09;
      api.stars(hx, hy, '#ffd23a', 2);
      api.prog(Math.max(0, Math.min(1, 1 - boss.hp / boss.maxHp)));
      if (!hadP2 && boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
        boss.p2 = true;
        snd('spWarn');
        api.shake(3.5);
        api.hitStop(0.04);
        addExp(boss.x, boss.y, '#ff5c6c', true);
        flt(boss.x, boss.y - 16, 'ФАЗА 2!');
      }
      if (boss.hp <= 0) {
        const bx = boss.x, by = boss.y;
        boss = null;
        bossFlashT = 0.08;
        bossTrailHp = 0;
        bossWarnT = 0;
        clearEB();
        snd('spBoom', 1);
        api.addTrauma(0.95);
        api.hitStop(0.06);
        for (let k = 0; k < 4; k++) addExp(bx + rnd(-16, 16), by + rnd(-12, 12), k % 2 ? '#ffd23a' : '#ff6848', true);
        api.ring(bx, by, 6, 92, '#fff2a8', 0.48);
        api.ring(bx, by, 3, 56, '#ff6848', 0.34);
        api.ring(bx, by, 2, 34, '#ffffff', 0.22);
        for (let k = 0; k < 6; k++) dropLoot(bx + rnd(-16, 16), by + rnd(-8, 8), false);
        for (let k = 0; k < 2; k++) dropLoot(bx + rnd(-14, 14), by + rnd(-6, 6), true);
        dropPod(bx - 12, by, 'w' + ((wt + 1) % 3));
        dropPod(bx + 12, by, 'bomb');
        const bossBonus = Math.min(5, 2 + Math.floor(api.level / 6));
        api.bonus(bossBonus, bx, by);
        flt(bx, by - 14, 'БОСС ПОВЕРЖЕН!');
        startClearWindow(true);
      }
    }

    function killEnemy(idx, fromBomb) {
      const e = enemies[idx];
      if (!e) return;
      enemies.splice(idx, 1);
      snd('spBoom', e.maxHp >= 3 ? 1 : 0);
      const eCol = e.kind === 'washer' ? '#59c1ff' : e.kind === 'coco' ? '#d89048' : '#ffd23a';
      addExp(e.x, e.y, eCol, e.maxHp >= 3);
      if (!fromBomb && e.maxHp >= 3) {
        api.hitStop(0.03);
        api.ring(e.x, e.y, 4, 24, eCol, 0.28);
        if (e.maxHp >= 4) api.ring(e.x, e.y, 2, 14, '#ffffff', 0.2);
      }
      if (e.kind === 'coco' && api.level >= 5 && !fromBomb) {
        const shardSpd = 68 * (1 - easeOf('space') * 0.35);
        spawnEBullet(e.x, e.y, -42, shardSpd, { kind: 'dot' });
        spawnEBullet(e.x, e.y, 42, shardSpd, { kind: 'dot' });
      }
      if (e.kind === 'mouse') {
        dropPod(e.x, e.y, 'w' + ((wt + (Math.random() < 0.5 ? 0 : 1)) % 3));
        dropLoot(e.x, e.y, true);
        flt(e.x, e.y - 8, 'Курьер!');
        api.bonus(2, e.x, e.y);
      } else {
        if (Math.random() < (e.maxHp >= 2 ? 0.28 : 0.11)) dropPod(e.x, e.y);
        if (e.maxHp >= 2 && Math.random() < 0.12) dropLoot(e.x, e.y, true);
        else if (Math.random() < 0.58) dropLoot(e.x, e.y, false);
      }
    }

    function spawnEBullet(x, y, vx0, vy0, opts) {
      if (eBullets.length >= 68) return;
      const o = opts || {};
      const b = ebPool.pop() || {};
      b.x = x; b.y = y; b.vx = vx0; b.vy = vy0; b.t = 0;
      b.kind = o.kind || 'dot';
      b.waveAmp = o.waveAmp || 0;
      b.waveFreq = o.waveFreq || 6.5;
      b.bounces = o.bounces || 0;
      b.grazed = 0;
      eBullets.push(b);
    }

    function spawnWave(L, idx) {
      enemies = [];
      const ez = easeOf('space');
      const patterns = ['grid', 'swoop', 'meteor', 'ring', 'pincer'];
      const pat = patterns[(L - 1 + idx) % patterns.length];
      const baseY = minY() + 20;
      const spdMul = (1 + Math.min(1.5, (L - 1) * 0.065)) * (1 - ez * 0.35);
      const gruntHp = 1 + Math.floor((L - 1) / 3);
      const armorHp = 2 + Math.floor((L - 1) / 2);
      const cocoHp = 2 + Math.floor(L / 2);
      const shootCd = Math.max(0.42, 1 - (L - 1) * 0.038) * (1 + ez * 0.45);

      if (pat === 'grid') {
        const cols = 5, rows = L >= 9 ? 4 : L >= 3 ? 3 : 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const kind = r === 0 ? (L >= 2 ? 'washer' : 'pigeon') : (r === 1 && L >= 4 && c % 2 === 0 ? 'kettle' : (c % 2 ? 'pigeon' : 'mosq'));
          const hp = (kind === 'washer' || kind === 'kettle') ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: 30 + c * 30, y: baseY - 36 - r * 20, tx: 30 + c * 30, ty: baseY + r * 20, vx: 22 * spdMul, vy: 0, hp, maxHp: hp, shootT: rnd(0.9, 2.2) * shootCd, ph: c * 0.5 + r, hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'swoop') {
        const n = Math.min(14, 7 + L);
        for (let i = 0; i < n; i++) {
          const kind = i % 3 === 0 ? 'kettle' : 'mosq';
          const hp = kind === 'kettle' ? armorHp : gruntHp;
          const side = i % 2 ? -1 : 1, k = i >> 1;
          enemies.push({ kind, pat, x: side < 0 ? (-10 - k * 14) : (RW + 10 + k * 14), y: baseY + 12 + (i % 7) * 12, vx: -side * 48 * spdMul, vy: 0, hp, maxHp: hp, shootT: rnd(0.8, 1.9) * shootCd, ph: i * 0.6, hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'meteor') {
        const n = Math.min(14, 6 + L);
        for (let i = 0; i < n; i++) {
          enemies.push({ kind: 'coco', pat, x: rnd(16, RW - 16), y: minY() - 16 - i * 24, vx: rnd(-22, 22), vy: (38 + L * 2.5) * (1 - ez * 0.35), hp: cocoHp, maxHp: cocoHp, shootT: 99, ph: rnd(0, 6), hitF: 0, tel: 0, alt: 0 });
        }
      } else if (pat === 'ring') {
        const n = Math.min(12, 8 + Math.floor(L / 3));
        for (let i = 0; i < n; i++) {
          const kind = i % 2 ? 'pigeon' : 'kettle';
          const hp = kind === 'kettle' ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: 90, y: baseY + 26, ang: (i * Math.PI * 2) / n, rad: 44, hp, maxHp: hp, shootT: rnd(1.0, 2.2) * shootCd, ph: i * 0.4, hitF: 0, tel: 0, alt: 0 });
        }
      } else {
        const n = Math.min(12, 8 + Math.floor(L / 3) * 2);
        const half = n >> 1;
        for (let i = 0; i < n; i++) {
          const side = i < half ? -1 : 1, k = i % half;
          const kind = k === 0 ? 'washer' : k % 2 === 0 ? 'kettle' : 'mosq';
          const hp = (kind === 'washer' || kind === 'kettle') ? armorHp : gruntHp;
          enemies.push({ kind, pat, x: side < 0 ? -12 - k * 16 : RW + 12 + k * 16, y: baseY + (k % 4) * 18, vx: -side * 42 * spdMul, vy: 8 * spdMul, hp, maxHp: hp, shootT: rnd(0.9, 2.0) * shootCd, ph: k * 0.7, hitF: 0, tel: 0, alt: 0 });
        }
      }
    }

    function spawnBoss(L) {
      const bi = (Math.floor(L / 3) - 1) % SP_BOSSES.length;
      const spec = SP_BOSSES[bi];
      const maxHp = Math.round(32 + L * 9 + Math.max(0, L - 6) * 5);
      boss = {
        id: spec.id, name: spec.name,
        x: 90, y: minY() - 24, ty: minY() + 50, enterT: 0.75,
        vx: (36 + L * 1.8), hp: maxHp, maxHp, p2: false,
        shootT: 0.9, hitF: 0, ang: 0,
        atk: 0, atkStep: 0, telT: 0, dashState: 0, dashTx: 90, dashTy: minY() + 50,
        lanes: null, stompX: null, ringDelay: 0,
        turrets: spec.id === 'fridge' ? [{ dx: -18, dy: 4, hp: 6 + L, maxHp: 6 + L, hitF: 0 }, { dx: 18, dy: 4, hp: 6 + L, maxHp: 6 + L, hitF: 0 }] : null,
      };
      bossCheepsCount = 0;
      bossCheepsMax = (Math.floor(L / 3) % 2 === 1) ? 2 : 3;
      cheepsDrops = [];
      bossWarnT = 1.65;
      bossTrailHp = maxHp;
      hideTip();
      snd('spWarn');
      msg('ВНИМАНИЕ! БОСС!', spec.name);
    }

    function firePlayer() {
      const w = SP_WEAPS[wt];
      const sx = Math.round(px) + bank * 2, sy = Math.round(py) - 13;
      const addB = (ox, oy, vx0, vy0, dmg, pierceLeft, splash) => {
        if (bullets.length < 48) {
          const b = bPool.pop() || {};
          b.x = sx + ox; b.y = sy + oy; b.vx = vx0; b.vy = vy0; b.dmg = dmg;
          b.pierceLeft = pierceLeft || 0; b.h0 = -1; b.h1 = -1;
          b.splash = splash || 0; b.col = w.col; b.glow = w.glow; b.age = 0;
          bullets.push(b);
        }
      };
      if (wt === 0) {
        if (tier === 1) addB(0, 0, 0, -235, 1);
        else if (tier === 2) { addB(-5, 2, -16, -235, 1); addB(5, 2, 16, -235, 1); }
        else if (tier === 3) { addB(0, -1, 0, -242, 1); addB(-6, 3, -38, -230, 1); addB(6, 3, 38, -230, 1); }
        else { addB(0, -2, 0, -248, 1); addB(-5, 1, -28, -236, 1); addB(5, 1, 28, -236, 1); addB(-9, 5, -62, -220, 1); addB(9, 5, 62, -220, 1); }
      } else if (wt === 1) {
        if (tier === 1) addB(0, -2, 0, -280, 0.95, 2);
        else if (tier === 2) { addB(-5, 0, 0, -285, 1.0, 2); addB(5, 0, 0, -285, 1.0, 2); }
        else if (tier === 3) { addB(0, -3, 0, -295, 1.1, 2); addB(-7, 2, -12, -285, 0.95, 2); addB(7, 2, 12, -285, 0.95, 2); }
        else { addB(-3, -2, 0, -305, 1.15, 2); addB(3, -2, 0, -305, 1.15, 2); addB(-9, 3, -18, -290, 0.95, 2); addB(9, 3, 18, -290, 0.95, 2); }
      } else {
        const spR = 16 + tier * 4;
        if (tier === 1) addB(0, 0, 0, -195, 1.5, 0, spR);
        else if (tier === 2) { addB(-6, 2, -14, -198, 1.4, 0, spR); addB(6, 2, 14, -198, 1.4, 0, spR); }
        else if (tier === 3) { addB(0, -2, 0, -205, 1.7, 0, spR); addB(-8, 4, -36, -192, 1.3, 0, spR - 4); addB(8, 4, 36, -192, 1.3, 0, spR - 4); }
        else { addB(-4, -1, -10, -210, 1.6, 0, spR); addB(4, -1, 10, -210, 1.6, 0, spR); addB(-10, 4, -46, -195, 1.4, 0, spR - 4); addB(10, 4, 46, -195, 1.4, 0, spR - 4); }
      }
      muzzleT = 0.055;
      snd('spLaser', wt);
    }

    function executeBossAttack(ez) {
      if (!boss) return;
      const L = api.level;
      const bSpd = (92 + Math.min(88, L * 4.5)) * (boss.p2 ? 1.18 : 1) * (1 - ez * 0.38);
      const cdBase = Math.max(0.55, 1 - L * 0.025) * (1 + ez * 0.4);
      const atk = boss.atk % 3;

      if (boss.id === 'fridge') {
        if (atk === 0) {
          const n = boss.p2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const ang = Math.PI * 0.5 + (i - (n - 1) / 2) * 0.28;
            spawnEBullet(boss.x, boss.y + 16, Math.cos(ang) * bSpd, Math.sin(ang) * bSpd, { kind: 'ice' });
          }
          if (boss.turrets) for (const t of boss.turrets) if (t.hp > 0) {
            const a = Math.atan2(py - (boss.y + t.dy), px - (boss.x + t.dx));
            spawnEBullet(boss.x + t.dx, boss.y + t.dy + 6, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'ice' });
          }
          boss.shootT = (boss.p2 ? 0.72 : 1.0) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (!boss.lanes) {
            boss.lanes = [clamp(Math.round(boss.x - 18), 16, RW - 16), clamp(Math.round(boss.x + 18), 16, RW - 16)];
            boss.telT = 0.55;
            boss.atkStep = 0;
            boss.shootT = 0.55;
            return;
          }
          for (const lx of boss.lanes) spawnEBullet(lx, boss.y + 8, 0, bSpd * 1.45, { kind: 'ice' });
          boss.atkStep++;
          if (boss.atkStep < 3) { boss.shootT = 0.14; return; }
          boss.lanes = null;
          boss.shootT = (boss.p2 ? 0.85 : 1.1) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else {
          const dens = boss.p2 ? 12 : 8;
          boss.ang += 0.32;
          for (let i = 0; i < dens; i++) {
            const a = boss.ang + (i * Math.PI * 2) / dens;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.85, Math.sin(a) * bSpd * 0.85, { kind: 'ice' });
          }
          if (boss.p2 && boss.ringDelay <= 0) {
            boss.ringDelay = 0.28;
          }
          boss.shootT = (boss.p2 ? 0.85 : 1.15) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else if (boss.id === 'vacuum') {
        if (atk === 0) {
          const arm = boss.p2 ? 6 : 4;
          boss.ang += 0.42;
          for (let i = 0; i < arm; i++) {
            const a = boss.ang + (i * Math.PI * 2) / arm;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'zap' });
          }
          boss.atkStep++;
          if (boss.atkStep < (boss.p2 ? 4 : 3)) { boss.shootT = 0.14; return; }
          boss.atkStep = 0;
          boss.shootT = (boss.p2 ? 0.78 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (boss.dashState === 0) {
            boss.dashState = 1;
            boss.telT = 0.5;
            boss.dashTx = clamp(px, 26, RW - 26);
            boss.dashTy = Math.max(boss.ty + 40, py - 72);
            boss.shootT = 0.5;
            return;
          }
        } else {
          const dens = boss.p2 ? 14 : 10;
          boss.ang += 0.28;
          for (let i = 0; i < dens; i++) {
            const a = boss.ang + (i * Math.PI * 2) / dens;
            if (Math.sin(a) > 0.1 || boss.p2) spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd * 0.84, Math.sin(a) * bSpd * 0.84, { kind: 'bubble' });
          }
          if (boss.p2) {
            const aim = Math.atan2(py - boss.y, px - boss.x);
            for (let k = -1; k <= 1; k++) spawnEBullet(boss.x, boss.y + 10, Math.cos(aim + k * 0.16) * bSpd * 1.15, Math.sin(aim + k * 0.16) * bSpd * 1.15, { kind: 'zap' });
          }
          boss.shootT = (boss.p2 ? 0.82 : 1.1) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else if (boss.id === 'micro') {
        if (atk === 0) {
          const n = boss.p2 ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const ox = (i - (n - 1) / 2) * 18;
            spawnEBullet(clamp(boss.x + ox, 12, RW - 12), boss.y + 12, 0, bSpd * 0.88, { kind: 'wave', waveAmp: 46, waveFreq: 6.5 });
          }
          boss.shootT = (boss.p2 ? 0.78 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          boss.ang += 0.45;
          for (let k = -2; k <= 2; k++) {
            const a = Math.PI * 0.5 + Math.sin(boss.ang) * 0.28 + k * 0.22;
            spawnEBullet(boss.x + k * 6, boss.y + 12, Math.cos(a) * bSpd, Math.sin(a) * bSpd, { kind: 'wave', waveAmp: boss.p2 ? 26 : 0, waveFreq: 5.5 });
          }
          if (boss.p2) {
            for (let k = -1; k <= 1; k++) {
              const a = Math.PI * 0.5 - Math.sin(boss.ang) * 0.28 + k * 0.28;
              spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 0.92, Math.sin(a) * bSpd * 0.92, { kind: 'wave' });
            }
          }
          boss.shootT = (boss.p2 ? 0.72 : 1.0) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else {
          for (let k = 0; k < (boss.p2 ? 8 : 6); k++) {
            const a = Math.PI * 0.15 + (k / ((boss.p2 ? 8 : 6) - 1)) * Math.PI * 0.7;
            spawnEBullet(boss.x, boss.y + 10, Math.cos(a) * bSpd * 0.9, Math.sin(a) * bSpd * 0.9, { kind: 'steam' });
          }
          if (enemies.length < 4) {
            const mk = boss.p2 ? 'kettle' : 'mosq';
            const hp = mk === 'kettle' ? 2 + Math.floor(L / 3) : 1 + Math.floor(L / 4);
            enemies.push({ kind: mk, pat: 'swoop', x: boss.x - 18, y: boss.y + 10, vx: -34, vy: 18, hp, maxHp: hp, shootT: 1.1, ph: 0, hitF: 0, tel: 0, alt: 0 });
            enemies.push({ kind: mk, pat: 'swoop', x: boss.x + 18, y: boss.y + 10, vx: 34, vy: 18, hp, maxHp: hp, shootT: 1.1, ph: 2, hitF: 0, tel: 0, alt: 0 });
          }
          boss.shootT = (boss.p2 ? 0.9 : 1.2) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      } else {
        // goomba
        if (atk === 0) {
          const n = boss.p2 ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const a = Math.PI * 0.22 + (i / (n - 1)) * Math.PI * 0.56;
            spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 1.04, Math.sin(a) * bSpd * 1.04, { kind: 'spore', bounces: 1 });
          }
          boss.shootT = (boss.p2 ? 0.76 : 1.05) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        } else if (atk === 1) {
          if (boss.dashState === 0) {
            boss.dashState = 1;
            boss.telT = 0.55;
            boss.stompX = boss.x;
            boss.dashTx = boss.x;
            boss.dashTy = Math.max(boss.ty + 50, py - 56);
            boss.shootT = 0.55;
            return;
          }
        } else {
          const aim = Math.atan2(py - boss.y, px - boss.x);
          const cnt = boss.p2 ? 5 : 3;
          for (let i = 0; i < cnt; i++) {
            const a = aim + (i - (cnt - 1) / 2) * 0.2;
            spawnEBullet(boss.x, boss.y + 12, Math.cos(a) * bSpd * 1.08, Math.sin(a) * bSpd * 1.08, { kind: 'dot' });
          }
          if (enemies.length < 4) {
            const mk = boss.p2 ? 'coco' : 'pigeon';
            const hp = 1 + Math.floor(L / 4);
            enemies.push({ kind: mk, pat: mk === 'coco' ? 'meteor' : 'swoop', x: boss.x - 16, y: boss.y + 10, vx: -30, vy: mk === 'coco' ? 46 : 18, hp, maxHp: hp, shootT: 1.2, ph: 0, hitF: 0, tel: 0, alt: 0 });
            enemies.push({ kind: mk, pat: mk === 'coco' ? 'meteor' : 'swoop', x: boss.x + 16, y: boss.y + 10, vx: 30, vy: mk === 'coco' ? 46 : 18, hp, maxHp: hp, shootT: 1.2, ph: 2, hitF: 0, tel: 0, alt: 0 });
          }
          boss.shootT = (boss.p2 ? 0.85 : 1.15) * cdBase;
          boss.atk = (boss.atk + 1) % 3;
        }
      }
    }

    function updateBoss(dt, ez) {
      if (!boss) return;
      if (boss.enterT > 0) {
        boss.enterT = Math.max(0, boss.enterT - dt);
        boss.y += (boss.ty - boss.y) * (1 - Math.exp(-6 * dt));
        return;
      }
      if (boss.hitF > 0) boss.hitF = Math.max(0, boss.hitF - dt);
      if (boss.telT > 0) boss.telT = Math.max(0, boss.telT - dt);
      if (boss.turrets) for (const t of boss.turrets) if (t.hitF > 0) t.hitF = Math.max(0, t.hitF - dt);

      if (boss.ringDelay > 0) {
        boss.ringDelay -= dt;
        if (boss.ringDelay <= 0) {
          const bSpd = (92 + Math.min(88, api.level * 4.5)) * 0.95 * (1 - ez * 0.38);
          for (let i = 0; i < 10; i++) {
            const a = boss.ang + 0.16 + (i * Math.PI * 2) / 10;
            spawnEBullet(boss.x, boss.y + 8, Math.cos(a) * bSpd, Math.sin(a) * bSpd, { kind: 'ice' });
          }
        }
      }

      if (boss.dashState > 0) {
        if (boss.dashState === 1) {
          if (boss.telT <= 0) boss.dashState = 2;
        } else if (boss.dashState === 2) {
          const dx = boss.dashTx - boss.x, dy = boss.dashTy - boss.y, d = Math.hypot(dx, dy);
          const sp = boss.id === 'goomba' ? 240 : 210;
          if (d < 8) {
            boss.x = boss.dashTx; boss.y = boss.dashTy;
            boss.dashState = 3;
            boss.stompX = null;
            if (boss.id === 'goomba') {
              snd('spBoom', 0); api.shake(3.5);
              const bSpd = (92 + Math.min(88, api.level * 4.5)) * (1 - ez * 0.38);
              for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI * 2) / 8;
                spawnEBullet(boss.x, boss.y + 6, Math.cos(a) * bSpd * 0.85, Math.sin(a) * bSpd * 0.85, { kind: 'spore' });
              }
            }
          } else {
            boss.x += (dx / d) * sp * dt;
            boss.y += (dy / d) * sp * dt;
            if (boss.id === 'vacuum' && Math.floor(step * 12) !== Math.floor((step - dt) * 12)) {
              spawnEBullet(boss.x, boss.y + 8, rnd(-25, 25), 75 * (1 - ez * 0.35), { kind: 'dot' });
            }
          }
        } else {
          boss.y += (boss.ty - boss.y) * (1 - Math.exp(-6 * dt));
          if (Math.abs(boss.y - boss.ty) < 3) {
            boss.y = boss.ty;
            boss.dashState = 0;
            boss.shootT = boss.p2 ? 0.72 : 1.0;
            boss.atk = (boss.atk + 1) % 3;
          }
        }
        if (Math.hypot(boss.x - px, boss.y - py) < 22) hitPlayer();
        return;
      }

      if (!boss.lanes) {
        const spMul = (boss.p2 ? 1.32 : 1) * (1 - ez * 0.35);
        boss.x += boss.vx * spMul * dt;
        if (boss.x < 26) { boss.x = 26; boss.vx = Math.abs(boss.vx); }
        if (boss.x > RW - 26) { boss.x = RW - 26; boss.vx = -Math.abs(boss.vx); }
        boss.y = boss.ty + Math.sin(step * 2.1) * 4;
      }

      boss.shootT -= dt;
      if (boss.shootT <= 0) executeBossAttack(ez);

      if (boss.p2 && Math.floor(step * 10) !== Math.floor((step - dt) * 10)) {
        api.dust(boss.x + rnd(-12, 12), boss.y - 6, '#9098aa', 1);
      }
    }

    function hitPlayer() {
      if (invT > 0) return false;
      if (shield > 0) {
        shield = 0; invT = 0.85;
        snd('pop');
        api.ring(px, py, 4, 22, '#59c1ff', 0.32);
        flt(px, py - 14, 'Щит!');
        return false;
      }
      hurtT = 0.65; invT = 1.1; combo = 0;
      if (tier > 1) tier--;
      snd('spBoom', 0);
      api.addTrauma(0.08);
      return api.hurt();
    }

    const g = {
      snapY: 165,
      init(L) { setup(L); },
      onLevel(L) { setup(L, true); if (L > 1 && L % 3 === 1) api.heal(); },
      demo() {
        enemies = [
          { kind: 'pigeon', pat: 'grid', x: 46, y: minY() + 26, tx: 46, ty: minY() + 26, vx: 18, vy: 0, hp: 1, maxHp: 1, shootT: 2, ph: 0, hitF: 0, tel: 0, alt: 0 },
          { kind: 'washer', pat: 'grid', x: 90, y: minY() + 26, tx: 90, ty: minY() + 26, vx: 18, vy: 0, hp: 2, maxHp: 2, shootT: 2, ph: 1, hitF: 0, tel: 0, alt: 0 },
          { kind: 'kettle', pat: 'grid', x: 134, y: minY() + 26, tx: 134, ty: minY() + 26, vx: 18, vy: 0, hp: 2, maxHp: 2, shootT: 2, ph: 2, hitF: 0, tel: 0, alt: 0 },
        ];
        ups = [{ x: 64, y: minY() + 72, vy: 30, ph: 0, kind: 'w1' }];
        loots = [{ x: 118, y: minY() + 84, vx: 0, vy: 28, food: 'banana', t: 0 }];
        clearB();
        const db = bPool.pop() || {};
        db.x = 90; db.y = py - 24; db.vx = 0; db.vy = -220; db.dmg = 1; db.pierceLeft = 0; db.h0 = -1; db.h1 = -1; db.splash = 0; db.col = '#ffd23a'; db.glow = '#fff2a8'; db.age = 0;
        bullets.push(db);
      },
      update(dt) {
        step += dt;
        const ch = ch0(), ez = easeOf('space');
        if (tipOn) {
          tipT -= dt;
          const chAct = !M.quiet && typeof CHEEPS !== 'undefined' && CHEEPS.mg && CHEEPS.mg.state && CHEEPS.mg.state().active;
          if (tipT <= 0 || chAct) hideTip();
        }
        if (cheerT > 0) cheerT = Math.max(0, cheerT - dt);
        if (hurtT > 0) hurtT = Math.max(0, hurtT - dt);
        if (invT > 0) invT = Math.max(0, invT - dt);
        if (bombFlashT > 0) bombFlashT = Math.max(0, bombFlashT - dt);
        if (bossFlashT > 0) bossFlashT = Math.max(0, bossFlashT - dt);
        if (bossWarnT > 0) bossWarnT = Math.max(0, bossWarnT - dt);
        if (warpBurstT > 0) warpBurstT = Math.max(0, warpBurstT - dt);
        if (muzzleT > 0) muzzleT = Math.max(0, muzzleT - dt);
        if (grazeT > 0) grazeT = Math.max(0, grazeT - dt);
        if (grazeFltT > 0) grazeFltT = Math.max(0, grazeFltT - dt);
        if (grazeSfxT > 0) grazeSfxT = Math.max(0, grazeSfxT - dt);
        if (boss) {
          if (bossTrailHp < boss.hp) bossTrailHp = boss.hp;
          else if (bossTrailHp > boss.hp) bossTrailHp = Math.max(boss.hp, bossTrailHp - boss.maxHp * 0.42 * dt);
        }
        if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }

        const warpOn = warpBurstT > 0 || (clearActive && ((loots.length === 0 && ups.length === 0) || clearEl >= clearMax - 0.45));
        const starMul = warpOn ? 3.8 : 1;
        for (const s of stars) {
          s.y += s.sp * starMul * dt;
          if (s.y > ch) { s.y -= ch; s.x = rnd(2, RW - 2); }
        }
        for (const d of dust) {
          d.y += d.sp * starMul * dt;
          if (d.y > ch) { d.y -= ch; d.x = rnd(4, RW - 4); }
        }
        for (const p of planets) {
          p.y += p.sp * dt;
          if (p.y > ch + 22) { p.y = -22; p.x = rnd(20, RW - 20); }
        }

        const ox = px;
        if (finger) {
          const kf = 1 - Math.exp(-16 * dt);
          px += (clamp(finger.x, 14, RW - 14) - px) * kf;
          py += (clamp(finger.y, minY() + 48, maxY()) - py) * kf;
        } else {
          const sp = 128;
          px = clamp(px + (keys.R - keys.L) * sp * dt, 14, RW - 14);
          py = clamp(py + (keys.D - keys.U) * sp * dt, minY() + 48, maxY());
        }
        vx = (px - ox) / Math.max(dt, 0.001);
        bank = vx < -22 ? -1 : vx > 22 ? 1 : 0;

        if (fireT < 0) fireT = 0;
        fireT -= dt;
        if (fireT <= 0 && !clearActive) {
          const rate = wt === 1 ? 0.175 : wt === 2 ? 0.285 : 0.21;
          fireT = Math.max(0, fireT + Math.max(0.13, rate - (tier - 1) * 0.012));
          firePlayer();
        }

        courierT -= dt;
        if (courierT <= 0 && !boss && !clearActive) {
          courierT = rnd(11, 16);
          const dir = Math.random() < 0.5 ? 1 : -1;
          enemies.push({ kind: 'mouse', pat: 'courier', x: dir > 0 ? -12 : RW + 12, y: minY() + 24, vx: dir * 68, vy: 0, hp: 1, maxHp: 1, shootT: 99, ph: 0, hitF: 0, tel: 0, alt: 0 });
        }

        const topCut = minY() - 2;
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.age += dt;
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y < topCut || b.x < -10 || b.x > RW + 10) { retireB(i); continue; }
          let retired = false;
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (!e.uid) e.uid = enemyUid++;
            if (e._dead || b.h0 === e.uid || b.h1 === e.uid) continue;
            if (Math.abs(b.x - e.x) < 11 && Math.abs(b.y - e.y) < 10) {
              e.hp -= b.dmg; e.hitF = 0.08;
              if (b.splash > 0) {
                addExp(b.x, b.y, '#ff9848', false);
                api.ring(b.x, b.y, 2, b.splash, '#ff9848', 0.22);
                for (let k = enemies.length - 1; k >= 0; k--) {
                  const ek = enemies[k];
                  if (k !== j && !ek._dead && Math.hypot(ek.x - b.x, ek.y - b.y) <= b.splash) {
                    ek.hp -= b.dmg * 0.65; ek.hitF = 0.08;
                    if (ek.hp <= 0) ek._dead = true;
                  }
                }
              } else {
                api.stars(b.x, b.y, b.col, 2);
              }
              if (e.hp <= 0) e._dead = true;
              if (b.pierceLeft > 1) {
                b.pierceLeft--;
                if (b.h0 < 0) b.h0 = e.uid;
                else b.h1 = e.uid;
              } else {
                retireB(i);
                retired = true;
                break;
              }
            }
          }
          for (let j = enemies.length - 1; j >= 0; j--) {
            if (enemies[j]._dead) killEnemy(j);
          }
          if (!retired && boss && boss.enterT <= 0 && Math.abs(b.x - boss.x) < 22 && Math.abs(b.y - boss.y) < 19) {
            damageBoss(b.dmg, b.x, b.y);
            retireB(i);
            retired = true;
          }
          if (!retired && !M.quiet && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg) {
            const hz = CHEEPS.mg.hazards();
            for (let hi = hz.length - 1; hi >= 0; hi--) {
              const h = hz[hi];
              if (Math.hypot(b.x - h.x, b.y - h.y) < 9) {
                CHEEPS.mg.hitHazard(hi);
                api.stars(h.x, h.y, '#7cd82a', 4);
                retireB(i);
                retired = true;
                break;
              }
            }
          }
        }
        if (!M.quiet && !api.over_ && !api.duel && api.level > 5 && typeof CHEEPS !== 'undefined' && CHEEPS.mg && invT <= 0) {
          const hz = CHEEPS.mg.hazards();
          for (let hi = hz.length - 1; hi >= 0; hi--) {
            const h = hz[hi];
            if (Math.hypot(h.x - px, h.y - py) < 8) {
              CHEEPS.mg.hitHazard(hi);
              if (hitPlayer()) return;
              break;
            }
          }
        }

        for (let i = eBullets.length - 1; i >= 0; i--) {
          const b = eBullets[i];
          b.t += dt;
          b.x += b.vx * dt + (b.waveAmp ? Math.cos(b.t * (b.waveFreq || 6.5)) * b.waveAmp * dt : 0);
          b.y += b.vy * dt;
          if (b.bounces > 0 && (b.x < 5 || b.x > RW - 5)) {
            b.x = clamp(b.x, 5, RW - 5);
            b.vx = -b.vx;
            b.bounces--;
            api.stars(b.x, b.y, '#c870ff', 2);
          }
          if (b.y > ch + 10 || b.y < minY() - 6 || b.x < -12 || b.x > RW + 12) { retireEB(i); continue; }
          if (invT <= 0) {
            const dxp = b.x - px, dyp = b.y - py;
            const d2 = dxp * dxp + dyp * dyp;
            if (d2 < 30.25) {
              retireEB(i);
              if (hitPlayer()) return;
            } else if (!b.grazed && d2 < 210.25) {
              b.grazed = 1;
              grazeCount++;
              grazeT = 0.14;
              bombCharge++;
              if (bombCharge >= 12) {
                bombCharge = 0;
                if (bombs < 3) { bombs++; flt(px, py - 20, '+БОМБА!'); }
              }
              api.stars(px + dxp * 0.5, py + dyp * 0.5, '#9ce8ff', 2);
              if (grazeSfxT <= 0) { grazeSfxT = 0.12; snd('spLoot', 1); }
              if (grazeFltT <= 0) { grazeFltT = 0.9; flt(px, py - 16, 'РЯДОМ!'); }
            }
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.hitF > 0) e.hitF = Math.max(0, e.hitF - dt);
          e.ph += dt * 3;
          if (e.pat === 'grid') {
            if (e.swoopT > 0) {
              e.swoopT -= dt;
              e.x += (px - e.x) * (1 - Math.exp(-1.4 * dt));
              e.y += 42 * dt;
              if (e.swoopT <= 0 || e.y > py - 42) { e.swoopT = 0; }
            } else {
              if (Math.abs(e.y - e.ty) > 1) e.y += (e.ty - e.y) * (1 - Math.exp(-5 * dt));
              e.tx += e.vx * dt;
              if (e.tx < 16 || e.tx > RW - 16) e.vx = -e.vx;
              e.x = e.tx;
              e.y += Math.sin(e.ph) * 5 * dt;
              if (e.kind === 'pigeon' && api.level >= 3 && !e.didSwoop && Math.random() < dt * 0.08) {
                e.didSwoop = 1;
                e.tel = 0.4;
                e.swoopT = 1.1;
              }
            }
          } else if (e.pat === 'ring') {
            e.ang += 1.4 * dt;
            e.x = 90 + Math.cos(e.ang) * e.rad;
            e.y = minY() + 44 + Math.sin(e.ang) * 24;
          } else if (e.pat === 'courier') {
            e.x += e.vx * dt;
            e.y += Math.sin(e.ph * 2) * 14 * dt;
            if (e.x < -20 || e.x > RW + 20) { enemies.splice(i, 1); continue; }
          } else {
            e.x += e.vx * dt;
            e.y += e.vy * dt + (e.pat === 'swoop' ? Math.sin(e.ph) * 22 * dt : 0);
            if (e.pat === 'swoop') {
              if (e.x < 12 && e.vx < 0) { e.x = 12; e.vx = -e.vx; e.y += 12; }
              else if (e.x > RW - 12 && e.vx > 0) { e.x = RW - 12; e.vx = -e.vx; e.y += 12; }
            }
            if (e.pat === 'pincer') {
              if (e.x < 14 && e.vx < 0) e.vx = -e.vx;
              if (e.x > RW - 14 && e.vx > 0) e.vx = -e.vx;
            }
            if (e.y > ch + 18) { enemies.splice(i, 1); continue; }
          }

          if (e.kind === 'coco' && api.level >= 3 && !e.dived && e.y > minY() + 36 && e.y < py - 50) {
            e.tel = Math.max(e.tel, 0.35);
            if (!e.diveT) e.diveT = 0.35;
          }
          if (e.diveT > 0) {
            e.diveT -= dt;
            if (e.diveT <= 0) { e.dived = 1; e.vy *= 1.65; }
          }

          if (e.kind !== 'coco' && e.kind !== 'mouse') {
            e.shootT -= dt;
            if (e.shootT <= 0.38 && e.tel <= 0) e.tel = 0.38;
            if (e.tel > 0) e.tel = Math.max(0, e.tel - dt);
            if (e.shootT <= 0) {
              const cd = Math.max(0.42, 1 - (api.level - 1) * 0.038) * (1 + ez * 0.45);
              e.shootT = rnd(1.4, 2.7) * cd;
              if (e.y < py - 24) {
                const spd = (92 + Math.min(88, api.level * 4.5)) * (1 - ez * 0.38);
                if (e.kind === 'pigeon') {
                  spawnEBullet(e.x - 3, e.y + 6, -26, spd * 0.9, { kind: 'feather' });
                  spawnEBullet(e.x + 3, e.y + 6, 26, spd * 0.9, { kind: 'feather' });
                } else if (e.kind === 'washer') {
                  if (e.hp <= Math.ceil(e.maxHp * 0.55)) {
                    for (const [vx0, vy0] of [[-spd * 0.65, spd * 0.65], [spd * 0.65, spd * 0.65], [-spd * 0.85, 0], [spd * 0.85, 0]]) {
                      spawnEBullet(e.x, e.y + 6, vx0, vy0, { kind: 'bubble' });
                    }
                  } else {
                    for (let k = -1; k <= 1; k++) {
                      const a = Math.PI * 0.5 + k * 0.3;
                      spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 0.9, Math.sin(a) * spd * 0.9, { kind: 'bubble' });
                    }
                  }
                } else if (e.kind === 'mosq') {
                  const a = Math.atan2(py - e.y, px - e.x);
                  spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 1.18, Math.sin(a) * spd * 1.18, { kind: 'zap' });
                  if (api.level >= 5) spawnEBullet(e.x, e.y + 2, Math.cos(a) * spd * 1.0, Math.sin(a) * spd * 1.0, { kind: 'zap' });
                } else if (e.kind === 'kettle') {
                  e.alt = (e.alt || 0) + 1;
                  if (e.alt % 2 === 1) {
                    const a = Math.atan2(py - e.y, px - e.x);
                    spawnEBullet(e.x - 4, e.y + 6, Math.cos(a - 0.14) * spd, Math.sin(a - 0.14) * spd, { kind: 'steam' });
                    spawnEBullet(e.x + 4, e.y + 6, Math.cos(a + 0.14) * spd, Math.sin(a + 0.14) * spd, { kind: 'steam' });
                  } else {
                    const cnt = api.level >= 6 ? 4 : 3;
                    for (let k = 0; k < cnt; k++) {
                      const a = Math.PI * 0.5 + (k - (cnt - 1) / 2) * 0.28;
                      spawnEBullet(e.x, e.y + 6, Math.cos(a) * spd * 0.92, Math.sin(a) * spd * 0.92, { kind: 'steam' });
                    }
                  }
                }
              }
            }
          }

          if (invT <= 0 && Math.hypot(e.x - px, e.y - py) < 12) {
            if (e.hp <= 2) killEnemy(i, true);
            else { e.hp -= 2; e.hitF = 0.14; addExp(e.x, e.y, '#ff5c6c', false); }
            if (hitPlayer()) return;
          }
        }

        updateBoss(dt, ez);

        for (let i = cheepsDrops.length - 1; i >= 0; i--) {
          const d = cheepsDrops[i];
          d.t += dt;
          const u = clamp(d.t / d.dur, 0, 1);
          d.x = d.x0 + (d.tx - d.x0) * u;
          d.y = d.y0 + (d.ty - d.y0) * u - Math.sin(u * Math.PI) * 18;
          if (u >= 1) {
            cheepsDrops.splice(i, 1);
            enemies.push({
              kind: d.kind,
              pat: d.kind === 'coco' ? 'meteor' : 'swoop',
              x: d.tx, y: d.ty,
              vx: d.tx < 90 ? 34 : -34,
              vy: d.kind === 'coco' ? 46 : 16,
              hp: d.hp, maxHp: d.hp,
              shootT: d.kind === 'coco' ? 99 : 0.95,
              ph: d.tx * 0.08, hitF: 0, tel: 0.35, alt: 0, fromCheeps: 1,
            });
            cheepsSpawned++;
            api.stars(d.tx, d.ty, '#d8ff72', 5);
            api.ring(d.tx, d.ty, 3, 14, '#d8ff72', 0.28);
            snd('pop');
          }
        }

        for (let i = ups.length - 1; i >= 0; i--) {
          const u = ups[i];
          u.ph += dt * 4;
          const isUtil = u.kind === 'shield' || u.kind === 'bomb';
          if (clearActive && clearEl >= 0.45 && isUtil) {
            const dx = px - u.x, dy = py - u.y, d = Math.hypot(dx, dy);
            const pull = 190 + (clearEl - 0.45) * 240;
            if (d > 1) { u.x += (dx / d) * pull * dt; u.y += (dy / d) * pull * dt; }
          } else {
            u.y += (clearActive ? 60 : u.vy) * dt;
          }
          if (u.y > ch + 14) { ups.splice(i, 1); continue; }
          if (Math.hypot(u.x - px, u.y - py) < 16) {
            ups.splice(i, 1);
            snd('spPower');
            api.ring(px, py, 4, 22, '#ffd23a', 0.25);
            if (u.kind === 'shield') {
              shield = 1;
              flt(px, py - 14, 'ЩИТ!');
            } else if (u.kind === 'bomb') {
              bombs = Math.min(3, bombs + 1);
              flt(px, py - 14, '+БОМБА!');
            } else {
              const newWt = u.kind === 'w0' ? 0 : u.kind === 'w1' ? 1 : 2;
              if (newWt === wt) {
                if (tier < 4) { tier++; flt(px, py - 14, SP_WEAPS[wt].name + ' Lv' + tier); }
                else { bombCharge = Math.min(12, bombCharge + 3); api.bonus(1, px, py); flt(px, py - 14, 'MAX +1'); }
              } else {
                wt = newWt;
                flt(px, py - 14, SP_WEAPS[wt].name + '!');
              }
            }
          }
        }

        for (let i = loots.length - 1; i >= 0; i--) {
          const l = loots[i];
          l.t += dt;
          if (clearActive && clearEl >= 0.45) {
            const dx = px - l.x, dy = py - l.y, d = Math.hypot(dx, dy);
            const pull = 190 + (clearEl - 0.45) * 240;
            if (d > 1) { l.x += (dx / d) * pull * dt; l.y += (dy / d) * pull * dt; }
          } else {
            l.vy = Math.min(92, l.vy + 140 * dt);
            l.x = clamp(l.x + l.vx * dt, 8, RW - 8);
            l.y += l.vy * dt;
          }
          if (l.y > ch + 14) { loots.splice(i, 1); continue; }
          if (Math.hypot(l.x - px, l.y - py) < 16) {
            loots.splice(i, 1);
            combo++; comboT = 2.8;
            if (l.food) {
              bombCharge++;
              if (bombCharge >= 12) {
                bombCharge = 0;
                if (bombs < 3) { bombs++; flt(px, py - 18, '+БОМБА!'); }
              }
              if (combo % 5 === 0) api.bonus(1, l.x, l.y);
            } else {
              api.bonus(1, l.x, l.y);
            }
            snd('spLoot', combo);
            api.stars(px, py - 6, '#ffd23a', 2);
            if (combo >= 3 && combo % 3 === 0) flt(px, py - 14, 'Комбо x' + combo);
          }
        }

        for (let i = exps.length - 1; i >= 0; i--) {
          exps[i].t += dt;
          if (exps[i].t >= exps[i].dur) retireExp(i);
        }

        if (!boss) {
          let nonCourier = 0;
          for (let i = 0; i < enemies.length; i++) if (enemies[i].kind !== 'mouse') nonCourier++;
          if (nonCourier === 0 && cheepsDrops.length === 0 && !clearActive) {
            if (waveIdx + 1 < totalWaves) {
              waveIdx++;
              cheerT = 0.65;
              warpBurstT = 0.65;
              spawnWave(api.level, waveIdx);
              api.prog(waveIdx / totalWaves);
            } else {
              api.prog(1);
              warpBurstT = 0.75;
              flt(90, minY() + 60, 'Волна пройдена!');
              startClearWindow(false);
            }
          }
        }
        if (clearActive) {
          clearEl += dt;
          if ((clearEl >= clearMin && loots.length === 0 && ups.length === 0) || clearEl >= clearMax) {
            api.levelUp();
            return;
          }
        }
      },
      render(ctx, P) {
        const ch = ch0(), mY = minY(), bi = spBiomeIdx(api.level);
        // 1) Deep multi-layer cosmic parallax (pre-cached biome backdrop & nebulae)
        ctx.drawImage(spBg(ch, bi), 0, 0);
        const ny0 = Math.floor((step * 5) % ch), ny1 = Math.floor((step * 10) % ch);
        const n0 = spNeb(0, ch, bi), n1 = spNeb(1, ch, bi);
        ctx.drawImage(n0, 0, ny0 - ch); ctx.drawImage(n0, 0, ny0);
        ctx.drawImage(n1, 0, ny1 - ch); ctx.drawImage(n1, 0, ny1);
        ctx.save(); ctx.globalAlpha = 0.78;
        for (const p of planets) ctx.drawImage(spPlanetSpr(p.kind), Math.round(p.x - 15), Math.round(p.y - 15));
        ctx.restore();
        const warpOn = warpBurstT > 0 || (clearActive && ((loots.length === 0 && ups.length === 0) || clearEl >= clearMax - 0.45));
        const stTick = Math.floor(step * 5);
        for (const s of stars) {
          const sx0 = Math.round(s.x), sy0 = Math.round(s.y);
          const tw = ((stTick + Math.floor(s.tw)) & 7) === 0;
          if (tw && s.layer === 0) {
            P.r(sx0, sy0 - 1, 1, 3, s.col);
            P.r(sx0 - 1, sy0, 3, 1, s.col);
            P.p(sx0, sy0, '#ffffff');
          } else {
            P.p(sx0, sy0, tw ? '#ffffff' : s.col);
          }
          if (warpOn && s.sp > 18) P.vl(sx0, sy0 - (s.sp > 40 ? 6 : 3), s.sp > 40 ? 7 : 4, s.col);
        }
        for (const d of dust) P.r(Math.round(d.x), Math.round(d.y), d.sz, d.sz, d.col);

        // 2) Boss active telegraph lanes (aligned to turrets, hex + globalAlpha)
        if (boss && boss.telT > 0) {
          const pulse = (Math.floor(step * 18) % 2) ? 0.34 : 0.16;
          if (boss.lanes) {
            const ly0 = Math.round(boss.y + 8);
            ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = '#50e8ff';
            for (const lx of boss.lanes) ctx.fillRect(Math.round(lx - 4), ly0, 8, ch - ly0);
            ctx.restore();
            for (const lx of boss.lanes) {
              P.vl(Math.round(lx), ly0, ch - ly0, '#d8faff');
              P.circ(Math.round(lx), ly0, 4, '#88f4ff');
              P.p(Math.round(lx), ly0, '#ffffff');
            }
          }
          if (boss.stompX !== null) {
            ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = '#ff4060';
            ctx.fillRect(Math.round(boss.stompX - 16), Math.round(boss.y + 10), 32, ch - Math.round(boss.y + 10));
            ctx.restore();
          }
          if (boss.id === 'vacuum' && boss.dashState === 1) {
            mgDiffuse(ctx, boss.x, boss.y, 26, 22, '#ff3a5c', 0.45);
          }
        }

        // 3) Dimmed secondary food loot (danger always wins hierarchy!)
        for (const l of loots) {
          const sp = l.food ? ART.food(l.food) : ARTG.gold();
          ctx.save(); ctx.globalAlpha = 0.42; P.circ(Math.round(l.x), Math.round(l.y), 7, '#0c1022'); ctx.restore();
          ctx.save(); ctx.globalAlpha = l.food ? 0.88 : 0.96;
          ctx.drawImage(sp, Math.round(l.x - sp.width / 2), Math.round(l.y - sp.height / 2));
          ctx.restore();
        }

        // 4) Weapon / utility capsules
        for (const u of ups) {
          const sp = spUpSpr(u.kind), ux = Math.round(u.x - 7), uy = Math.round(u.y - 7 + Math.sin(u.ph) * 1.5);
          mgDiffuse(ctx, u.x, u.y, 11, 11, u.kind === 'w0' ? '#ffd23a' : u.kind === 'w1' ? '#4ae4ff' : u.kind === 'w2' ? '#ff7b36' : '#3a90ff', 0.24);
          ctx.drawImage(sp, ux, uy);
        }

        // 5) Enemies & Cheeps drops (dark contrast rim)
        for (const e of enemies) {
          const fr = Math.floor(step * 7 + e.ph) % 4;
          const dmgState = (e.hp < e.maxHp && e.hp <= Math.ceil(e.maxHp * 0.55)) ? 1 : 0;
          const sp = spEnemySpr(e.kind, fr, dmgState);
          if (e.tel > 0) {
            mgDiffuse(ctx, e.x, e.y, 11, 11, '#ff4060', 0.35);
            if (e.kind === 'coco' || e.kind === 'pigeon') {
              const ex = Math.round(e.x), ey = Math.round(e.y - 12);
              P.r(ex - 1, ey - 4, 2, 3, '#ffd23a'); P.p(ex, ey, '#ff4060');
            }
          }
          ctx.drawImage(e.hitF > 0 ? spFlash(sp) : sp, Math.round(e.x - sp.width / 2), Math.round(e.y - sp.height / 2));
        }

        if (cheepsDrops.length) {
          const fr = Math.floor(step * 10) % 4;
          for (const d of cheepsDrops) {
            const dx0 = Math.round(d.x0), dy0 = Math.round(d.y0);
            const tx = Math.round(d.tx), ty = Math.round(d.ty);
            for (let k = 1; k < 7; k++) {
              const q = k / 7;
              P.p(Math.round(dx0 + (tx - dx0) * q), Math.round(dy0 + (ty - dy0) * q - Math.sin(q * Math.PI) * 18), '#d8ff72');
            }
            const blink = (Math.floor(step * 18) & 1) ? '#ff5c6c' : '#d8ff72';
            P.r(tx - 7, ty - 2, 15, 3, '#0c1408'); P.r(tx - 2, ty - 7, 3, 15, '#0c1408');
            P.r(tx - 6, ty - 1, 13, 1, blink);
            P.r(tx, ty - 6, 1, 13, blink);
            P.r(tx - 2, ty - 2, 5, 5, '#2b3a0e');
            P.r(tx - 1, ty - 1, 3, 3, blink);
            const sp = spEnemySpr(d.kind, fr, 0);
            mgDiffuse(ctx, d.x, d.y, 11, 11, '#d8ff72', 0.42);
            ctx.drawImage(sp, Math.round(d.x - sp.width / 2), Math.round(d.y - sp.height / 2));
          }
        }

        // 6) Boss sprite & turrets (HP bar drawn strictly AFTER bullets below!)
        if (boss) {
          const sp = spBossSpr(boss.id, Math.floor(step * 4), boss.p2);
          ctx.drawImage(boss.hitF > 0 ? spFlash(sp) : sp, Math.round(boss.x - sp.width / 2), Math.round(boss.y - sp.height / 2));
          if (boss.turrets) for (const t of boss.turrets) if (t.hp > 0) {
            const tx = Math.round(boss.x + t.dx), ty = Math.round(boss.y + t.dy);
            P.r(tx - 5, ty - 4, 10, 7, '#142038');
            P.r(tx - 4, ty - 3, 8, 5, t.hitF > 0 ? '#ffffff' : '#4a98e0');
            P.p(tx - 3, ty - 2, '#b8ecff');
            P.r(tx - 2, ty + 2, 4, 3, '#1c3252'); P.r(tx - 1, ty + 2, 2, 2, '#7ab8f0');
          }
        }

        // 7) Player ship (never vanish on invT!), twin ion thrusters, muzzle flash & hitbox core
        const sx = Math.round(px), sy = Math.round(py);
        const shipInv = invT > 0 && (Math.floor(step * 14) & 1);
        if (shipInv) { ctx.save(); ctx.globalAlpha = 0.45; }
        const fl = Math.floor(step * 26) & 3;
        const thrustBoost = keys.U ? 2 : (finger && finger.y < py - 4 ? 1 : 0);
        const fLen = [4, 6, 5, 7][fl] + thrustBoost;
        const fx0 = sx + bank * 2;
        // Pulsing twin ion thrusters
        for (const txOff of [-3, 2]) {
          const tx = fx0 + txOff;
          P.r(tx - 1, sy + 11, 3, fLen - 1, '#1e6eff');
          P.r(tx, sy + 11, 1, fLen, '#6ce4ff');
          P.p(tx, sy + 11 + (fl & 1), '#ffffff');
          if (fl === 1 || fl === 3) P.p(tx, sy + 11 + fLen, muzzleT > 0 ? '#ffd23a' : '#80f0ff');
        }
        if (muzzleT > 0) {
          const mw = SP_WEAPS[wt];
          const mx = sx + bank * 2, my = sy - 16;
          P.r(mx - 3, my - 2, 7, 4, mw.col);
          P.r(mx - 1, my - 4, 3, 7, mw.glow);
          P.r(mx - 1, my - 1, 3, 3, '#ffffff');
          if (tier >= 2) {
            P.r(mx - 7, my + 2, 3, 3, mw.glow);
            P.r(mx + 5, my + 2, 3, 3, mw.glow);
          }
        }

        const recY = muzzleT > 0 ? 1 : 0;
        ctx.save(); ctx.translate(sx, sy + recY); ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spShipBack(bank, tier), -14, -14);

        const pilot = mp(0.30, {
          back: 0, tail: -1, pose: cheerT > 0 ? 'up' : 'idle', legs: 'stand',
          hatDx: -bank, ear: bank !== 0 ? 1 : 0,
        }, 1);
        pilot.hx = bank;
        if (hurtT > 0) {
          pilot.eyes = { mode: 'closed' }; pilot.mouth = 'frown';
        } else if (cheerT > 0) {
          pilot.eyes = { mode: 'happy' }; pilot.mouth = 'open';
          const w = Math.sin(step * 10) * 3;
          pilot.armL = [-22, -88 + w]; pilot.armR = [22, -84 - w];
        } else if (pilot.eyes) {
          pilot.eyes.look = [bank, 0];
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(-18, -32, 36, 35);
        ctx.clip();
        drawM(ctx, pilot, bank * 2, 12);
        ctx.restore();

        ctx.drawImage(spShipFront(bank, tier), -14, -14);
        ctx.restore();
        if (shipInv) ctx.restore();

        // Crisp 2x2 glowing cyan/white hitbox core dot inside fighter
        P.r(sx - 2, sy - 2, 4, 4, grazeT > 0 ? '#ffffff' : '#59c1ff');
        P.r(sx - 1, sy - 1, 2, 2, '#ffffff');
        if (grazeT > 0) {
          P.p(sx - 5, sy - 3, '#a8f0ff'); P.p(sx + 5, sy - 3, '#a8f0ff');
          P.p(sx - 4, sy + 4, '#ffffff'); P.p(sx + 4, sy + 4, '#ffffff');
        }

        if (shield > 0) {
          mgDiffuse(ctx, sx, sy, 18, 18, '#59c1ff', 0.20);
          const off = Math.floor(step * 14);
          for (let a = 0; a < 32; a++) {
            if (((a + off) & 3) === 3) continue;
            const ang = (a * Math.PI) / 16;
            const ex = Math.round(sx + Math.cos(ang) * 14), ey = Math.round(sy + Math.sin(ang) * 15);
            P.p(ex, ey, ((a + off) & 7) === 0 ? '#ffffff' : '#59c1ff');
          }
        }

        // 8) Player bullets (Kettle mortars have ember orbs + trailing smoke puffs)
        for (const b of bullets) {
          const bx = Math.round(b.x), by = Math.round(b.y);
          if (b.splash > 0) {
            P.r(bx - 1, by + 5, 3, 2, '#786c84'); P.p(bx, by + 8, '#524860');
            P.r(bx - 2, by - 2, 5, 5, '#ff5a22');
            P.r(bx - 1, by - 1, 3, 3, '#ffb838');
            P.p(bx, by, '#ffffff');
          } else {
            P.r(bx - 1, by - 4, 2, 6, b.col);
            P.p(bx, by - 4, b.glow);
          }
        }

        // 9) Enemy bullets (high-contrast dark outline + vivid neon rim + hot white core, strictly UNDER Boss HP bar!)
        const bBlink = (Math.floor(step * 14) & 1);
        for (const b of eBullets) {
          const bx = Math.round(b.x), by = Math.round(b.y);
          if (b.kind === 'feather') {
            P.r(bx - 3, by - 3, 6, 7, '#1a0618'); P.r(bx - 2, by - 2, 4, 5, '#ff2e88'); P.r(bx - 1, by - 2, 2, 4, bBlink ? '#ffa8e8' : '#ff78d8'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'bubble') {
            P.r(bx - 4, by - 4, 9, 9, '#1a0624'); P.r(bx - 3, by - 3, 7, 7, '#ff2e88'); P.r(bx - 2, by - 2, 5, 5, '#2b0d38'); P.r(bx - 1, by - 1, 3, 3, '#ff98e0'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'zap') {
            P.r(bx - 3, by - 4, 6, 9, '#1c0614'); P.r(bx - 2, by - 3, 4, 7, '#ff2868'); P.r(bx - 1, by - 2, 2, 5, bBlink ? '#ffe078' : '#ff9848'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'steam') {
            P.r(bx - 4, by - 4, 8, 8, '#1e080e'); P.r(bx - 3, by - 3, 6, 6, '#ff2e54'); P.r(bx - 2, by - 2, 4, 4, '#ff7838'); P.r(bx - 1, by - 1, 2, 2, '#ffffff');
          } else if (b.kind === 'ice') {
            P.r(bx - 4, by - 2, 9, 5, '#08182e'); P.r(bx - 2, by - 4, 5, 9, '#08182e');
            P.r(bx - 3, by - 1, 7, 3, '#2ec8ff'); P.r(bx - 1, by - 3, 3, 7, '#2ec8ff');
            P.r(bx - 1, by - 1, 3, 3, bBlink ? '#ffffff' : '#c8f6ff'); P.p(bx, by, '#ffffff');
          } else if (b.kind === 'wave') {
            P.r(bx - 4, by - 3, 9, 6, '#1c0620'); P.r(bx - 3, by - 2, 7, 4, '#ff2e88'); P.r(bx - 2, by - 1, 5, 2, '#ff98e8'); P.r(bx - 1, by - 1, 2, 2, '#ffffff');
          } else if (b.kind === 'spore') {
            P.r(bx - 4, by - 4, 8, 8, '#140620'); P.r(bx - 3, by - 3, 6, 6, '#c842ff'); P.r(bx - 2, by - 2, 4, 4, bBlink ? '#f0a8ff' : '#8020c8'); P.p(bx, by, '#ffffff');
          } else {
            P.r(bx - 3, by - 3, 7, 7, '#1a0614'); P.r(bx - 2, by - 2, 5, 5, '#ff2e63'); P.r(bx - 1, by - 1, 3, 3, '#ff98b8'); P.p(bx, by, '#ffffff');
          }
        }

        // 10) Explosions & boss-kill peak white flash
        for (const ex of exps) {
          const p = ex.t / ex.dur, x0 = Math.round(ex.x), y0 = Math.round(ex.y);
          const rad = Math.max(2, Math.round((ex.big ? 15 : 9) * (0.35 + p * 0.75)));
          mgDiffuse(ctx, x0, y0, rad * 1.4, rad * 1.4, ex.col, 0.36 * (1 - p));
          if (p < 0.18) {
            P.r(x0 - rad, y0 - 1, rad * 2 + 1, 3, '#ffffff');
            P.r(x0 - 1, y0 - rad, 3, rad * 2 + 1, '#fff6a8');
          } else if (p < 0.42) {
            P.circ(x0, y0, Math.max(2, rad - 1), '#ff8a3a');
            P.circ(x0, y0, Math.max(1, rad - 3), ex.col);
            for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.r(x0 + dx * rad, y0 + dy * rad, 2, 2, '#fff088');
          } else if (p < 0.66) {
            const rr = Math.max(2, rad - 2), steps = ex.big ? 16 : 12;
            for (let s = 0; s < steps; s++) {
              const a = (s / steps) * Math.PI * 2;
              P.r(Math.round(x0 + Math.cos(a) * rr), Math.round(y0 + Math.sin(a) * rr), s % 2 ? 1 : 2, s % 2 ? 1 : 2, s % 3 === 0 ? '#ffd23a' : '#ff6838');
            }
          } else if (p < 0.84) {
            for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.r(x0 + dx * (rad - 2), y0 + dy * (rad - 2), 2, 2, '#ff7840');
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.p(x0 + dx * (rad - 1), y0 + dy * (rad - 1), '#6a5878');
          } else {
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.r(x0 + dx * (rad - 2), y0 + dy * (rad - 2), 2, 2, '#9a8ca8');
          }
        }
        if (bossFlashT > 0) {
          ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, RW, ch); ctx.restore();
        }

        // 11) Dramatic Boss Warning Banner & red hazard vignette
        if (boss && (boss.enterT > 0 || bossWarnT > 0)) {
          const va = 0.24 * (0.5 + 0.5 * Math.sin(step * 18));
          ctx.save(); ctx.globalAlpha = va; ctx.fillStyle = '#ff2848';
          ctx.fillRect(0, mY, RW, 4); ctx.fillRect(0, ch - 4, RW, 4);
          ctx.fillRect(0, mY, 4, ch - mY); ctx.fillRect(RW - 4, mY, 4, ch - mY);
          ctx.restore();
          if (bossWarnT > 0 && !M.quiet) {
            const wy = Math.round(ch * 0.36);
            P.r(0, wy - 14, RW, 28, '#140610');
            const shOff = Math.floor(step * 36) & 7;
            for (let sx0 = -8; sx0 < RW + 8; sx0 += 8) {
              const bx0 = sx0 + shOff;
              P.r(bx0, wy - 14, 4, 3, '#ffd23a');
              P.r(bx0 + 4, wy - 14, 4, 3, '#ff2848');
              P.r(bx0, wy + 11, 4, 3, '#ff2848');
              P.r(bx0 + 4, wy + 11, 4, 3, '#ffd23a');
            }
            const warnCol = (Math.floor(step * 12) & 1) ? '#ffe868' : '#ff4868';
            pxText(P, 'ВНИМАНИЕ: БОСС!', 90, wy - 8, warnCol, 'center', { shadow: '#08040c' });
            pxText(P, boss.name, 90, wy + 1, '#ffffff', 'center', { font: '57', shadow: '#08040c' });
          }
        }

        // 12) Boss HP bar (metallic beveled frame, trailing damage bar, pulsing edge, ABOVE all bullets!)
        if (boss) {
          const by = mY + 2;
          const pPulse = (boss.p2 || boss.hp <= boss.maxHp * 0.25) && (Math.floor(step * 12) & 1);
          P.r(9, by, 162, 19, '#080c18');
          P.r(10, by + 1, 160, 17, boss.p2 ? (pPulse ? '#ff4878' : '#a82048') : '#4e5c78');
          P.r(11, by + 2, 158, 15, '#141226');
          P.hl(11, by + 2, 158, boss.p2 ? '#ff88a8' : '#7a8ca8');
          const label = boss.name + (boss.p2 ? ' · ФАЗА 2' : '');
          pxText(P, label, 90, by + 3, boss.p2 ? (pPulse ? '#fff088' : '#ff88a8') : '#fff4d0', 'center', { font: '57', shadow: '#080614' });
          P.r(14, by + 11, 152, 5, '#261830');
          const trailW = Math.max(0, Math.round(152 * (Math.max(boss.hp, bossTrailHp) / boss.maxHp)));
          const bw = Math.max(0, Math.round(152 * (boss.hp / boss.maxHp)));
          if (trailW > bw) P.r(14, by + 11, trailW, 4, '#ffe898');
          P.r(14, by + 11, bw, 4, boss.p2 ? (pPulse ? '#ff6888' : '#ff2e5c') : '#ff6b4a');
          P.r(14, by + 11, bw, 1, boss.p2 ? '#fff4d0' : '#ffd8d8');
          P.vl(14 + 38, by + 11, 5, '#141226');
          P.vl(14 + 76, by + 11, 5, '#ffd23a');
          P.vl(14 + 114, by + 11, 5, '#141226');
        }

        if (bombFlashT > 0) {
          const bk = 1 - bombFlashT / 0.55;
          ctx.save();
          ctx.globalAlpha = (bombFlashT / 0.55) * 0.15;
          ctx.fillStyle = '#b4ebff';
          ctx.fillRect(0, 0, RW, ch);
          ctx.restore();
          ROOMS.pool(ctx, bombX, bombY, Math.round(16 + bk * 110), Math.round(16 + bk * 110), '#7ad8ff', (1 - bk) * 0.35);
        }

        // 13) Sleek metallic bottom HUD (Weapon Level gauge + glowing animated MEGA-BOMB rune button)
        if (!M.quiet) {
          const w = SP_WEAPS[wt], bb = bombBtnPos(), hy = bb.y;
          if (ch > RH) {
            // Metallic cockpit bottom tray (clear of playfield)
            P.r(0, ch - 56, RW, 1, '#4c6282');
            P.r(0, ch - 55, RW, 55, '#0b1020');
            P.r(0, ch - 54, RW, 1, '#263650');
            P.p(3, ch - 52, '#627a9c'); P.p(RW - 4, ch - 52, '#627a9c');
          }
          // Left: beveled metallic Weapon Level gauge
          P.r(5, hy - 11, 68, 22, '#060a14');
          P.r(6, hy - 10, 66, 20, '#3a4c68');
          P.r(7, hy - 9, 64, 18, '#141e34');
          P.hl(7, hy - 9, 64, '#6a82a4');
          P.r(9, hy - 7, 14, 14, '#0c1222');
          ctx.drawImage(spUpSpr('w' + wt), 9, hy - 7);
          const maxPulse = tier === 4 && (Math.floor(step * 10) & 1);
          pxText(P, 'LV' + tier + (tier === 4 ? '!' : ''), 26, hy - 7, maxPulse ? '#ffffff' : w.glow, 'left', { font: '57', shadow: '#060812' });
          for (let k = 0; k < 4; k++) {
            const bx0 = 26 + k * 10;
            P.r(bx0, hy + 1, 8, 6, '#0a0e1a');
            P.r(bx0 + 1, hy + 2, 6, 4, k < tier ? (maxPulse ? '#ffffff' : w.col) : '#26324c');
            if (k < tier) P.hl(bx0 + 1, hy + 2, 6, '#ffffff');
          }
          if (combo >= 2) {
            P.r(77, hy - 8, 26, 15, '#1e1034');
            P.hl(77, hy - 8, 26, '#8450c8');
            pxText(P, 'X' + combo, 90, hy - 3, '#ffd23a', 'center', { shadow: '#0a0614' });
          }

          // Right: glowing animated MEGA-BOMB rune button (>= 44x44 screen px)
          const rdy = bombs > 0;
          const pulse = rdy && (Math.floor(step * 8) & 1);
          if (rdy) {
            const spk = Math.floor(step * 10) % 4;
            const haloCol = pulse ? '#ffd23a' : '#4ae4ff';
            P.p(bb.x + (spk === 0 ? -bb.r - 2 : spk === 2 ? bb.r + 2 : 0), bb.y + (spk === 1 ? -bb.r - 2 : spk === 3 ? bb.r + 2 : 0), haloCol);
          }
          P.circ(bb.x, bb.y, bb.r + 1, rdy ? (pulse ? '#ffe066' : '#ff4068') : '#1c2438');
          P.circ(bb.x, bb.y, bb.r, rdy ? '#6a1a2e' : '#2a364e');
          P.circ(bb.x, bb.y, bb.r - 2, rdy ? '#a8223c' : '#182032');
          P.circ(bb.x, bb.y, bb.r - 4, rdy ? '#261428' : '#141a2a');
          // Glowing rune star emblem inside
          const rCol = rdy ? (pulse ? '#ffffff' : '#ffd23a') : '#4e5c78';
          P.r(bb.x - 1, bb.y - 5, 3, 11, rCol);
          P.r(bb.x - 5, bb.y - 1, 11, 3, rCol);
          P.r(bb.x - 2, bb.y - 2, 5, 5, rdy ? '#ff5838' : '#3a4660');
          P.p(bb.x, bb.y, rdy ? '#ffffff' : '#6e7c98');
          // Bomb count pips + charge progress bar
          for (let k = 0; k < 3; k++) {
            const px0 = bb.x - 7 + k * 6;
            P.r(px0, bb.y + bb.r + 2, 4, 2, k < bombs ? '#ffd23a' : '#2a344c');
          }
          if (bombs < 3) {
            P.r(bb.x - 9, bb.y + bb.r + 6, 18, 2, '#182238');
            if (bombCharge > 0) P.r(bb.x - 9, bb.y + bb.r + 6, Math.round(18 * (bombCharge / 12)), 2, '#59c1ff');
          }
        }
      },
      down(x, y) {
        hideTip();
        const bb = bombBtnPos();
        if (Math.hypot(x - bb.x, y - bb.y) <= bb.r + 6) { triggerBomb(); return; }
        finger = { x, y: y - 18 };
      },
      secondTap() { triggerBomb(); },
      move(x, y) { if (finger) finger = { x, y: y - 18 }; },
      up() { finger = null; },
      key(k, d) {
        if (d) hideTip();
        if (k === 'ArrowLeft' || k === 'KeyA') keys.L = d;
        if (k === 'ArrowRight' || k === 'KeyD') keys.R = d;
        if (k === 'ArrowUp' || k === 'KeyW') keys.U = d;
        if (k === 'ArrowDown' || k === 'KeyS') keys.D = d;
        if (d && (k === 'Space' || k === 'KeyB')) triggerBomb();
      },
      probe(cmd) {
        if (!cmd) return g.st();
        if (cmd.setWeapon !== undefined) wt = clamp(cmd.setWeapon | 0, 0, 2);
        if (cmd.setTier !== undefined) tier = clamp(cmd.setTier | 0, 1, 4);
        if (cmd.setBombs !== undefined) bombs = clamp(cmd.setBombs | 0, 0, 3);
        if (cmd.setShield !== undefined) shield = cmd.setShield ? 1 : 0;
        if (cmd.forceBossAtk !== undefined && boss) {
          boss.enterT = 0; boss.atk = cmd.forceBossAtk | 0; boss.shootT = 0; boss.lanes = null; boss.dashState = 0; boss.stompX = null;
        }
        if (cmd.damageBoss && boss) { boss.enterT = 0; damageBoss(cmd.damageBoss, boss.x, boss.y); }
        if (cmd.setBossHp !== undefined && boss) { boss.enterT = 0; boss.hp = clamp(cmd.setBossHp, 1, boss.maxHp); }
        if (cmd.spawnPod) dropPod(px, py - 24, cmd.spawnPod);
        if (cmd.spawnLoot) loots.push({ x: px, y: py - 24, vx: 0, vy: 28, food: 'pancake', t: 0 });
        if (cmd.spawnCourier) enemies.push({ kind: 'mouse', pat: 'courier', x: 30, y: minY() + 24, vx: 60, vy: 0, hp: 1, maxHp: 1, shootT: 99, ph: 0, hitF: 0, tel: 0, alt: 0 });
        if (cmd.bomb) triggerBomb();
        if (cmd.clearWave) { enemies = []; boss = null; }
        if (cmd.skipClear && clearActive) { clearEl = clearMax; }
        return g.st();
      },
      cheepsCanTrigger() {
        if (clearActive) return false;
        if (boss && (boss.enterT > 0 || bossCheepsCount >= bossCheepsMax)) return false;
        return true;
      },
      cheepsCooldown() {
        return boss ? rnd(6.5, 9.0) : rnd(3.0, 4.4);
      },
      cheepsEdge(side, ch, minYVal) {
        const my = minYVal || minY();
        if (boss) return { edge: 'top', x: 148, y: my + 44, ox: 148, oy: my - 34 };
        const px0 = side < 0 ? 28 : 152;
        return { edge: 'top', x: px0, y: my + 38, ox: px0, oy: my - 34 };
      },
      cheepsAnchor(ev) {
        if (boss && boss.enterT <= 0 && boss.hp > 0) {
          const bw = Math.max(0, Math.round(152 * (boss.hp / boss.maxHp)));
          return { x: 14 + bw, y: minY() + 13 };
        }
        if (cheepsDrops.length) {
          const d = cheepsDrops[cheepsDrops.length - 1];
          return { x: Math.round(d.x), y: Math.round(d.y) };
        }
        return { x: (ev && ev.side < 0) ? 56 : 124, y: minY() + 42 };
      },
      cheepsApply(ev) {
        if (boss && boss.enterT <= 0 && boss.hp > 0 && !clearActive) {
          if (bossCheepsCount >= bossCheepsMax) return { pawTarget: { x: 148, y: minY() + 13 } };
          bossCheepsCount++;
          const heal = Math.max(4, Math.round(boss.maxHp * 0.14));
          boss.hp = Math.min(boss.maxHp, boss.hp + heal);
          api.prog(clamp(1 - boss.hp / boss.maxHp, 0, 1));
          const bw = Math.max(0, Math.round(152 * (boss.hp / boss.maxHp)));
          const px0 = 14 + bw, py0 = minY() + 13;
          api.stars(px0, py0, '#ff6868', 5);
          flt(Math.max(30, Math.min(150, px0)), minY() + 34, '+' + heal + ' HP!');
          return { pawTarget: { x: px0, y: py0 } };
        }
        if (!boss && !clearActive && enemies.length + cheepsDrops.length < 18) {
          const side = (ev && ev.side) || (Math.random() < 0.5 ? -1 : 1);
          const fx0 = side < 0 ? 32 : 148, fy0 = minY() + 28;
          const cnt = api.level >= 8 ? 3 : 2;
          const hp = 1 + Math.floor((api.level - 1) / 3);
          const kinds = ['mosq', 'pigeon', 'coco'];
          const spots = [34, 90, 146];
          let added = 0;
          for (let k = 0; k < cnt && enemies.length + cheepsDrops.length < 18; k++) {
            const tx = spots[(k + (side < 0 ? 0 : 1)) % spots.length] + (k === 2 ? (side < 0 ? 6 : -6) : 0);
            const ty = minY() + 34 + (k % 2) * 20;
            cheepsDrops.push({
              x: fx0, y: fy0, x0: fx0, y0: fy0,
              tx: clamp(tx, 24, RW - 24), ty,
              t: -k * 0.08, dur: 0.42,
              kind: kinds[(cheepsSpawned + k) % kinds.length],
              hp, side,
            });
            added++;
          }
          if (added > 0) {
            snd('whoosh');
            api.stars(fx0, fy0, '#d8ff72', 5);
            flt(90, minY() + 26, 'Подмога!');
            return { pawTarget: { x: Math.round(cheepsDrops[0].tx), y: Math.round(cheepsDrops[0].ty) } };
          }
        }
        return { pawTarget: { x: 90, y: minY() + 18 } };
      },
      st: () => ({
        px, py, bank, wt, tier, shield, bombs, combo,
        coins: M.st ? M.st.coins : 0,
        clearActive, clearEl,
        enemies: enemies.length, bullets: bullets.length, eBullets: eBullets.length,
        eBulletKinds: Array.from(new Set(eBullets.map((b) => b.kind))),
        enemyHpSample: enemies.length ? enemies[0].maxHp : 0,
        ups: ups.length, loots: loots.length,
        boss: !!boss, bossId: boss ? boss.id : null, bossName: boss ? boss.name : null,
        bossAtk: boss ? boss.atk : 0,
        bossHp: boss ? boss.hp : 0, bossMaxHp: boss ? boss.maxHp : 0, bossP2: boss ? !!boss.p2 : false,
        bossCheepsCount, bossCheepsMax, cheepsDrops: cheepsDrops.length, cheepsSpawned,
        waveIdx, totalWaves, bombBtnY: bombBtnPos().y,
      }),
    };

    function setup(L, keepLoadout) {
      const ch = ch0();
      px = 90; py = ch > RH ? ch - 76 : 254; vx = 0; bank = 0;
      clearB(); clearEB(); clearExps(); enemies = []; ups = []; loots = []; boss = null;
      cheepsDrops = []; cheepsSpawned = 0; bossCheepsCount = 0;
      step = 0; fireT = 0.08; cheerT = 0; hurtT = 0; invT = 0; bombFlashT = 0; bossFlashT = 0; bossWarnT = 0; bossTrailHp = 0; warpBurstT = 0; muzzleT = 0;
      grazeT = 0; grazeFltT = 0; grazeSfxT = 0; grazeCount = 0;
      tipT = 2.5; tipOn = true;
      clearActive = false; clearEl = 0;
      finger = null; courierT = rnd(9, 14);
      if (!keepLoadout) { wt = 0; tier = 1; shield = 0; bombs = 1; bombCharge = 0; combo = 0; comboT = 0; }
      waveIdx = 0;
      totalWaves = L % 3 === 0 ? 1 : (L >= 7 ? 3 : 2);
      if (L % 3 === 0) spawnBoss(L);
      else spawnWave(L, 0);

      const bPal = SP_BIOMES[spBiomeIdx(L)];
      stars = [];
      for (let i = 0; i < 48; i++) {
        const layer = i % 3;
        stars.push({
          x: rnd(2, RW - 2), y: rnd(0, ch),
          sp: layer === 0 ? 52 : layer === 1 ? 28 : 13,
          tw: (i * 1.7) % 8,
          layer,
          col: i % 5 === 0 ? bPal.starTint : i % 7 === 0 ? '#ffd88a' : (layer === 2 ? '#8090b4' : '#dce4ff'),
        });
      }
      dust = [];
      for (let i = 0; i < 12; i++) dust.push({ x: rnd(4, RW - 4), y: rnd(0, ch), sp: 16 + (i % 3) * 10, sz: i % 4 === 0 ? 2 : 1, col: bPal.dust[i % 2] });
      planets = [
        { x: 34, y: minY() + 48, sp: 6, kind: 'ring' },
        { x: 146, y: minY() + 148, sp: 9, kind: 'gas' },
        { x: 64, y: minY() + 228, sp: 12, kind: 'moon' },
        { x: 132, y: minY() - 18, sp: 8, kind: 'lava' },
      ];
      api.prog(0);
      if (L === api.st0 && !keepLoadout && !boss) tip('Веди пальцем, лови капсулы пушек! 2-й тап — бомба');
    }
    return g;
  }
  return Space;
});
