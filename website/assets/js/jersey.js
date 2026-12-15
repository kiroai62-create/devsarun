/*
 * Nepthread Sportswear — concept jersey renderer
 * Generates original, dimensional SVG jersey illustrations offline.
 * These are illustrative concept visuals, not photographs of real products.
 */
(function (global) {
  'use strict';

  var uid = 0;

  /* ---------- colour helpers ---------- */
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? '0' : '') + v.toString(16);
    }).join('');
  }
  function shade(hex, amt) { // amt -1..1
    var c = hexToRgb(hex);
    var t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return rgbToHex(c[0] + (t - c[0]) * p, c[1] + (t - c[1]) * p, c[2] + (t - c[2]) * p);
  }
  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrastInk(bg, light, dark) {
    return luminance(bg) > 0.33 ? (dark || '#101114') : (light || '#F5F2EB');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- deterministic random ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function smoothPath(pts) { // Catmull-Rom to cubic bezier
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }

  /* ---------- silhouettes (viewBox 0 0 400 460) ---------- */
  var HEM = 'C230,442 170,442 110,428';
  var SHAPES = {
    football: {
      front: 'M152,40 L200,102 L248,40 C262,44 286,50 300,56 L288,160 C286,230 292,330 290,428 ' + HEM + ' C108,330 114,230 112,160 L100,56 C114,50 138,44 152,40 Z',
      back: 'M152,40 C170,50 230,50 248,40 C262,44 286,50 300,56 L288,160 C286,230 292,330 290,428 ' + HEM + ' C108,330 114,230 112,160 L100,56 C114,50 138,44 152,40 Z',
      innerFront: 'M152,40 C172,52 228,52 248,40 L200,102 Z',
      innerBack: 'M152,40 C172,30 228,30 248,40 C230,50 170,50 152,40 Z',
      sleeves: [
        'M102,54 C76,64 50,92 26,150 L66,184 C78,170 94,162 112,160 C106,124 104,88 102,54 Z',
        'M298,54 C324,64 350,92 374,150 L334,184 C322,170 306,162 288,160 C294,124 296,88 298,54 Z'
      ],
      cuffs: ['M26,150 L66,184', 'M374,150 L334,184'],
      collarFront: 'M152,40 L200,102 L248,40',
      collarBack: 'M152,40 C170,50 230,50 248,40',
      seams: ['M112,160 C114,230 108,330 110,428', 'M288,160 C286,230 292,330 290,428'],
      folds: [['M118,170 C140,200 150,230 156,262', 'M282,170 C262,204 252,232 246,262'], ['M128,392 C170,404 230,404 272,392']]
    },
    other: {
      front: 'M156,40 C172,60 228,60 244,40 C262,46 284,54 300,62 L288,160 C286,230 292,330 290,428 ' + HEM + ' C108,330 114,230 112,160 L100,62 C116,54 138,46 156,40 Z',
      back: 'M156,40 C172,52 228,52 244,40 C262,46 284,54 300,62 L288,160 C286,230 292,330 290,428 ' + HEM + ' C108,330 114,230 112,160 L100,62 C116,54 138,46 156,40 Z',
      innerFront: 'M156,40 C176,32 224,32 244,40 C228,60 172,60 156,40 Z',
      innerBack: 'M156,40 C176,30 224,30 244,40 C228,52 172,52 156,40 Z',
      sleeves: [
        'M156,40 C138,46 112,56 92,68 C66,86 46,116 28,152 L68,186 C80,172 96,164 112,160 C126,120 140,76 162,48 Z',
        'M244,40 C262,46 288,56 308,68 C334,86 354,116 372,152 L332,186 C320,172 304,164 288,160 C274,120 260,76 238,48 Z'
      ],
      cuffs: ['M28,152 L68,186', 'M372,152 L332,186'],
      collarFront: 'M156,40 C172,60 228,60 244,40',
      collarBack: 'M156,40 C172,52 228,52 244,40',
      seams: ['M112,160 C114,230 108,330 110,428', 'M288,160 C286,230 292,330 290,428'],
      folds: [['M118,170 C140,200 150,230 156,262', 'M282,170 C262,204 252,232 246,262'], ['M128,392 C170,404 230,404 272,392']]
    },
    cricket: {
      front: 'M156,40 L200,60 L244,40 C262,44 286,50 300,56 L290,170 C288,240 292,330 290,428 ' + HEM + ' C108,330 112,240 110,170 L100,56 C114,50 138,44 156,40 Z',
      back: 'M156,40 C176,48 224,48 244,40 C262,44 286,50 300,56 L290,170 C288,240 292,330 290,428 ' + HEM + ' C108,330 112,240 110,170 L100,56 C114,50 138,44 156,40 Z',
      innerFront: 'M156,40 C176,32 224,32 244,40 L200,60 Z',
      innerBack: 'M156,40 C176,28 224,28 244,40 C224,48 176,48 156,40 Z',
      sleeves: [
        'M102,54 C70,66 48,110 38,190 C32,260 28,320 24,372 L62,380 C70,320 82,250 94,200 C100,180 106,172 110,170 C106,130 104,90 102,54 Z',
        'M298,54 C330,66 352,110 362,190 C368,260 372,320 376,372 L338,380 C330,320 318,250 306,200 C300,180 294,172 290,170 C294,130 296,90 298,54 Z'
      ],
      cuffs: ['M24,372 L62,380', 'M376,372 L338,380'],
      collarFront: null,
      collarBack: 'M156,40 C176,30 224,30 244,40',
      polo: true,
      seams: ['M110,170 C112,240 108,330 110,428', 'M290,170 C288,240 292,330 290,428'],
      folds: [['M116,180 C138,210 148,236 152,266', 'M284,180 C262,210 252,236 248,266', 'M50,250 C60,270 64,300 62,330', 'M350,250 C340,270 336,300 338,330'], ['M128,392 C170,404 230,404 272,392']]
    },
    basketball: {
      front: 'M150,34 C160,82 240,82 250,34 L276,34 C282,96 300,138 322,156 C316,240 318,340 316,430 C240,444 160,444 84,430 C82,340 84,240 78,156 C100,138 118,96 124,34 Z',
      back: 'M150,34 C162,58 238,58 250,34 L276,34 C282,96 300,138 322,156 C316,240 318,340 316,430 C240,444 160,444 84,430 C82,340 84,240 78,156 C100,138 118,96 124,34 Z',
      innerFront: 'M150,34 C175,44 225,44 250,34 C240,82 160,82 150,34 Z',
      innerBack: 'M150,34 C175,26 225,26 250,34 C238,58 162,58 150,34 Z',
      sleeves: [],
      cuffs: ['M124,34 C118,96 100,138 78,156', 'M276,34 C282,96 300,138 322,156'],
      collarFront: 'M150,34 C160,82 240,82 250,34',
      collarBack: 'M150,34 C162,58 238,58 250,34',
      seams: ['M78,156 C84,240 82,340 84,430', 'M322,156 C316,240 318,340 316,430'],
      folds: [['M96,180 C120,210 134,240 140,272', 'M304,180 C280,210 266,240 260,272'], ['M108,394 C160,408 240,408 292,394']],
      hem: 'M88,418 C160,432 240,432 312,418'
    }
  };

  /* ---------- pattern layers ---------- */
  function patternLayer(p, o, id) {
    var s = o.secondary, t = o.trim, out = '';
    var r = rng(o.seed || 7);
    switch (p) {
      case 'contour': {
        var peaks = [{ c: 110 + r() * 30, h: 70, w: 90 }, { c: 250 + r() * 30, h: 120, w: 130 }, { c: 360, h: 60, w: 80 }];
        for (var i = 0; i < 17; i++) {
          var base = 120 + i * 21, pts = [];
          var sc = 1 - i * 0.035;
          for (var x = -20; x <= 420; x += 20) {
            var y = base;
            peaks.forEach(function (pk) { y -= Math.max(0, pk.h * sc * (1 - Math.abs(x - pk.c) / pk.w)); });
            y += (r() - 0.5) * 6;
            pts.push([x, y]);
          }
          out += '<path d="' + smoothPath(pts) + '" fill="none" stroke="' + s + '" stroke-width="' + (i % 4 === 0 ? 2.6 : 1.4) + '" opacity="' + (i % 4 === 0 ? 0.85 : 0.5) + '"/>';
        }
        break;
      }
      case 'dhaka': {
        out += '<defs><pattern id="' + id + 'dk" width="32" height="36" patternUnits="userSpaceOnUse">' +
          '<path d="M0,18 L16,0 L32,18 L16,36 Z" fill="none" stroke="' + s + '" stroke-width="2"/>' +
          '<path d="M16,8 L24,18 L16,28 L8,18 Z" fill="' + s + '"/>' +
          '<path d="M0,0 L6,0 L0,7 Z M32,0 L26,0 L32,7 Z M0,36 L6,36 L0,29 Z M32,36 L26,36 L32,29 Z" fill="' + t + '"/>' +
          '<circle cx="16" cy="18" r="2.2" fill="' + t + '"/></pattern></defs>';
        [[150, 36], [306, 36]].forEach(function (b) {
          out += '<rect x="0" y="' + (b[0] - 10) + '" width="400" height="4" fill="' + s + '"/>';
          out += '<rect x="0" y="' + b[0] + '" width="400" height="' + b[1] + '" fill="url(#' + id + 'dk)"/>';
          out += '<rect x="0" y="' + (b[0] + b[1] + 6) + '" width="400" height="4" fill="' + s + '"/>';
          out += '<rect x="0" y="' + (b[0] + b[1] + 14) + '" width="400" height="1.6" fill="' + t + '" opacity=".8"/>';
        });
        out += '<rect x="0" y="110" width="400" height="1.6" fill="' + t + '" opacity=".8"/>';
        break;
      }
      case 'stripes': {
        for (var sx = 40; sx < 380; sx += 40) {
          out += '<rect x="' + sx + '" y="0" width="16" height="460" fill="' + s + '"/>';
          out += '<rect x="' + (sx + 22) + '" y="0" width="2" height="460" fill="' + t + '" opacity=".7"/>';
        }
        break;
      }
      case 'fade': {
        out += '<defs><linearGradient id="' + id + 'fd" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="' + s + '" stop-opacity="0"/><stop offset="1" stop-color="' + s + '" stop-opacity=".95"/></linearGradient></defs>';
        out += '<rect x="0" y="0" width="400" height="460" fill="url(#' + id + 'fd)"/>';
        for (var row = 0; row < 18; row++) {
          var yy = 190 + row * 14, rad = 0.4 + Math.pow(row / 17, 1.3) * 6.2;
          for (var cx = (row % 2 ? 7 : 0); cx <= 400; cx += 14) {
            out += '<circle cx="' + cx + '" cy="' + yy + '" r="' + rad.toFixed(2) + '" fill="' + s + '"/>';
          }
        }
        break;
      }
      case 'sash': {
        out += '<path d="M40,70 L150,30 L380,420 L270,470 Z" fill="' + s + '"/>';
        out += '<path d="M166,30 L392,412" stroke="' + t + '" stroke-width="5"/>';
        out += '<path d="M28,78 L256,470" stroke="' + t + '" stroke-width="2"/>';
        break;
      }
      case 'peaks': {
        out += '<path d="M0,470 L0,330 L46,300 L84,318 L132,250 L166,282 L214,200 L252,256 L288,232 L330,290 L366,268 L400,300 L400,470 Z" fill="' + shade(s, -0.25) + '" opacity=".55"/>';
        out += '<path d="M0,470 L0,370 L60,334 L104,352 L160,280 L196,318 L240,262 L282,316 L322,296 L366,338 L400,322 L400,470 Z" fill="' + s + '"/>';
        out += '<path d="M160,280 L176,300 L168,298 L160,310 L150,296 L144,300 Z M240,262 L258,284 L248,282 L240,294 L232,282 L224,286 Z" fill="' + t + '"/>';
        out += '<path d="M0,402 L400,402" stroke="' + t + '" stroke-width="1.5" opacity=".7"/>';
        break;
      }
      case 'raglan':
      default:
        break;
    }
    return out;
  }

  /* ---------- main renderer ---------- */
  function jersey(opt) {
    var o = Object.assign({
      sport: 'football', view: 'front', primary: '#111214', secondary: '#FF9F1C', trim: '#F3F0E9',
      pattern: 'contour', team: 'NEPTHREAD', name: 'YOUR NAME', number: '10', crest: true,
      sleeveColor: null, label: null, seed: 7, shadow: true
    }, opt || {});
    var id = 'nj' + (++uid) + '_';
    var shape = SHAPES[o.sport] || SHAPES.football;
    var front = o.view !== 'back';
    var body = front ? shape.front : shape.back;
    var inner = front ? shape.innerFront : shape.innerBack;
    var ink = o.ink || contrastInk(o.primary);
    var sleeveFill = o.sleeveColor || (o.pattern === 'raglan' || o.sport === 'other' && o.pattern === 'none' ? o.secondary : o.primary);
    var label = o.label || ('Illustrative ' + o.sport + ' jersey concept, ' + (front ? 'front' : 'back') + ' view');
    var parts = [body].concat(shape.sleeves);
    var clipPaths = parts.map(function (d) { return '<path d="' + d + '"/>'; }).join('');

    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 470" role="img" aria-label="' + esc(label) + '" class="jersey-svg">';
    svg += '<defs>' +
      '<clipPath id="' + id + 'clip">' + clipPaths + '</clipPath>' +
      '<filter id="' + id + 'blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>' +
      '<filter id="' + id + 'soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>' +
      '<linearGradient id="' + id + 'lx" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".16" stop-color="#000" stop-opacity=".18"/>' +
      '<stop offset=".36" stop-color="#fff" stop-opacity=".13"/><stop offset=".52" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset=".78" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".58"/></linearGradient>' +
      '<linearGradient id="' + id + 'ly" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset=".8" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>' +
      '<radialGradient id="' + id + 'spec" cx=".36" cy=".26" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<pattern id="' + id + 'mesh" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".9" fill="#000" opacity=".35"/><circle cx="4" cy="4" r=".6" fill="#fff" opacity=".25"/></pattern>' +
      '</defs>';

    if (o.shadow) svg += '<ellipse cx="200" cy="452" rx="150" ry="14" fill="#000" opacity=".45" filter="url(#' + id + 'soft)"/>';

    // inner back of garment visible through the neck
    svg += '<path d="' + inner + '" fill="' + shade(o.primary, -0.55) + '"/>';
    // body + sleeves
    svg += '<path d="' + body + '" fill="' + o.primary + '"/>';
    shape.sleeves.forEach(function (d) { svg += '<path d="' + d + '" fill="' + sleeveFill + '"/>'; });

    // printed graphics (clipped to garment)
    svg += '<g clip-path="url(#' + id + 'clip)">';
    svg += patternLayer(o.pattern, o, id);

    // personalisation
    var teamTxt = esc((o.team || '').toUpperCase().slice(0, 16));
    var nameTxt = esc((o.name || '').toUpperCase().slice(0, 14));
    var numTxt = esc(String(o.number || '').replace(/[^0-9]/g, '').slice(0, 2));
    var font = "font-family=\"'NT Sans','Noto Sans',Arial,sans-serif\" font-style=\"italic\" font-weight=\"900\"";
    var bx = o.sport === 'basketball' ? 200 : 200;
    if (front) {
      if (teamTxt) {
        var fs = Math.min(30, 150 / Math.max(1, teamTxt.length * 0.7));
        svg += '<text x="' + bx + '" y="' + (o.sport === 'basketball' ? 150 : 196) + '" text-anchor="middle" ' + font + ' font-size="' + fs.toFixed(1) + '" letter-spacing="1" fill="' + ink + '">' + teamTxt + '</text>';
      }
      if (numTxt) {
        svg += '<text x="' + bx + '" y="' + (o.sport === 'basketball' ? 280 : 292) + '" text-anchor="middle" ' + font + ' font-size="' + (o.sport === 'basketball' ? 112 : 72) + '" fill="' + ink + '" stroke="' + o.secondary + '" stroke-width="3" paint-order="stroke">' + numTxt + '</text>';
      }
      if (o.crest) {
        var cx = o.sport === 'basketball' ? 0 : 1;
        if (cx) {
          svg += '<g transform="translate(238,92)"><path d="M0,0 H30 V18 C30,31 15,38 15,38 C15,38 0,31 0,18 Z" fill="' + o.secondary + '" stroke="' + o.trim + '" stroke-width="2"/>' +
            '<polyline points="8,27 8,10 22,27 22,10" fill="none" stroke="' + contrastInk(o.secondary) + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>';
          svg += '<g transform="translate(140,98)" opacity=".9"><polyline points="0,18 8,6 14,13 22,0 30,18" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>';
        }
      }
    } else {
      if (nameTxt) {
        var nfs = Math.min(28, 170 / Math.max(1, nameTxt.length * 0.7));
        svg += '<text x="200" y="' + (o.sport === 'basketball' ? 118 : 120) + '" text-anchor="middle" ' + font + ' font-size="' + nfs.toFixed(1) + '" letter-spacing="2" fill="' + ink + '">' + nameTxt + '</text>';
      }
      if (numTxt) {
        svg += '<text x="200" y="' + (o.sport === 'basketball' ? 292 : 300) + '" text-anchor="middle" ' + font + ' font-size="' + (numTxt.length > 1 ? 150 : 170) + '" fill="' + ink + '" stroke="' + o.secondary + '" stroke-width="4" paint-order="stroke">' + numTxt + '</text>';
      }
      svg += '<g transform="translate(185,52)" opacity=".85"><polyline points="0,14 7,4 12,10 19,0 26,14" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" transform="scale(1.15)"/></g>';
    }

    // fabric mesh + lighting
    svg += '<rect x="0" y="0" width="400" height="470" fill="url(#' + id + 'mesh)" opacity=".5"/>';
    svg += '<rect x="0" y="0" width="400" height="470" fill="url(#' + id + 'lx)"/>';
    svg += '<rect x="0" y="0" width="400" height="470" fill="url(#' + id + 'ly)"/>';
    svg += '<rect x="0" y="0" width="400" height="470" fill="url(#' + id + 'spec)"/>';
    // folds: shadow then highlight offset
    (shape.folds[0] || []).forEach(function (d) {
      svg += '<path d="' + d + '" stroke="#000" stroke-width="16" fill="none" opacity=".32" filter="url(#' + id + 'blur)"/>';
      svg += '<path d="' + d + '" stroke="#fff" stroke-width="6" fill="none" opacity=".10" transform="translate(-9,2)" filter="url(#' + id + 'blur)"/>';
    });
    (shape.folds[1] || []).forEach(function (d) {
      svg += '<path d="' + d + '" stroke="#000" stroke-width="10" fill="none" opacity=".16" filter="url(#' + id + 'blur)"/>';
    });
    // sleeve seams shadow
    shape.sleeves.forEach(function (d) {
      svg += '<path d="' + d + '" fill="none" stroke="#000" stroke-width="10" opacity=".22" filter="url(#' + id + 'blur)"/>';
    });
    svg += '</g>';

    // trims
    var collar = front ? shape.collarFront : shape.collarBack;
    if (collar) svg += '<path d="' + collar + '" fill="none" stroke="' + o.secondary + '" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="' + collar + '" fill="none" stroke="' + o.trim + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>';
    if (shape.polo && front) {
      svg += '<rect x="192" y="58" width="16" height="74" rx="2" fill="' + shade(o.primary, -0.12) + '" stroke="' + o.secondary + '" stroke-width="2"/>' +
        '<circle cx="200" cy="82" r="3.4" fill="' + o.trim + '"/><circle cx="200" cy="108" r="3.4" fill="' + o.trim + '"/>' +
        '<path d="M200,60 L156,40 L146,48 L172,92 Z" fill="' + o.secondary + '"/><path d="M200,60 L244,40 L254,48 L228,92 Z" fill="' + o.secondary + '"/>' +
        '<path d="M200,60 L156,40 L146,48 L172,92 Z M200,60 L244,40 L254,48 L228,92 Z" fill="url(#' + id + 'lx)" opacity=".8"/>' +
        '<path d="M172,92 L146,48 M228,92 L254,48" stroke="' + o.trim + '" stroke-width="2"/>';
    }
    if (shape.polo && !front) {
      svg += '<path d="M156,40 C176,30 224,30 244,40" fill="none" stroke="' + o.secondary + '" stroke-width="14" stroke-linecap="round"/>';
    }
    shape.cuffs.forEach(function (d) {
      svg += '<path d="' + d + '" fill="none" stroke="' + o.secondary + '" stroke-width="' + (o.sport === 'basketball' ? 9 : 10) + '" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + o.trim + '" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>';
    });
    // stitching
    var hem = shape.hem || 'M114,418 C170,430 230,430 286,418';
    svg += '<path d="' + hem + '" fill="none" stroke="' + o.trim + '" stroke-width="1.4" stroke-dasharray="4 4" opacity=".55"/>';
    shape.seams.forEach(function (d) {
      svg += '<path d="' + d + '" fill="none" stroke="#000" stroke-width="1.2" opacity=".35"/>';
    });
    svg += '</svg>';
    return svg;
  }

  global.NTJersey = { render: jersey, shade: shade, contrastInk: contrastInk, esc: esc };
})(window);
