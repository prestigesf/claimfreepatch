/* DeadlineSF free custom patch: Cal. Civ. Code sec. 3111(a)(1)-(12) disclosure,
 * built in this browser from your answers. Nothing is uploaded: this file makes
 * no network requests, and the site's CSP sets connect-src 'none'.
 * A folder scan only reads files locally to suggest evidence; it never writes
 * disclosure text. Not legal advice. No compliance promise. */
(function (root) {
  'use strict';
  var HINTS = {
    'ctl-dataset-sources-owners': 'Name each source or owner, or the kind of source.',
    'ctl-purpose-description': 'Say how the data serves what the system is for.',
    'ctl-datapoint-count': 'Ranges are fine. Give an estimate for datasets that keep growing.',
    'ctl-datapoint-types': 'Labeled data: the label types. Unlabeled data: its general characteristics.',
    'ctl-ip-protected-content': 'Copyright, trademark, patent, or entirely public domain.',
    'ctl-dataset-licensing': 'Purchased, licensed, both, or neither.',
    'ctl-personal-information': 'Yes or no, as defined in Civ. Code sec. 1798.140(v).',
    'ctl-aggregate-consumer-information': 'Yes or no, as defined in Civ. Code sec. 1798.140(b).',
    'ctl-cleaning-and-processing': 'What you changed and why it serves the system.',
    'ctl-collection-period': 'Start and end. Say so if collection is ongoing.',
    'ctl-first-use-dates': 'When each dataset was first used in development.',
    'ctl-synthetic-data': 'Yes or no. You may add the purpose of the synthetic data.'
  };
  var FIELDS = [
    ['ctl-dataset-sources-owners', '(a)(1)', 'Sources or owners of the datasets'],
    ['ctl-purpose-description', '(a)(2)', 'How the datasets further the intended purpose of the system'],
    ['ctl-datapoint-count', '(a)(3)', 'Number of data points (general ranges allowed)'],
    ['ctl-datapoint-types', '(a)(4)', 'Types of data points (label types if labeled; general characteristics if unlabeled)'],
    ['ctl-ip-protected-content', '(a)(5)', 'Copyright, trademark, or patent protected data, or entirely public domain'],
    ['ctl-dataset-licensing', '(a)(6)', 'Whether the datasets were purchased or licensed'],
    ['ctl-personal-information', '(a)(7)', 'Personal information (Civ. Code sec. 1798.140(v))'],
    ['ctl-aggregate-consumer-information', '(a)(8)', 'Aggregate consumer information (Civ. Code sec. 1798.140(b))'],
    ['ctl-cleaning-and-processing', '(a)(9)', 'Cleaning, processing, or other modification, and its intended purpose'],
    ['ctl-collection-period', '(a)(10)', 'Time period of data collection (note if ongoing)'],
    ['ctl-first-use-dates', '(a)(11)', 'Dates the datasets were first used in development'],
    ['ctl-synthetic-data', '(a)(12)', 'Whether the system used or continuously uses synthetic data generation']
  ].map(function (f) { return { id: f[0], sub: f[1], label: f[2], hint: HINTS[f[0]] || '' }; });
  var FIELD_BY_ID = Object.create(null);
  FIELDS.forEach(function (f) { FIELD_BY_ID[f.id] = f; });

  var STATUTE = {
    citation: 'Cal. Civ. Code sec. 3111',
    amendment: 'sec. 3111 as amended by AB 1170 (Stats. 2025, ch. 67), effective 2026-01-01',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=3111.',
    definitionsUrl: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=3110.'
  };
  var EXEMPTIONS = [
    'a system or service whose sole purpose is security and integrity (sec. 3111(b)(1))',
    'a system or service whose sole purpose is the operation of aircraft in the national airspace (sec. 3111(b)(2))',
    'a system or service built for national security, military, or defense and made available only to a federal entity (sec. 3111(b)(3))'
  ];
  var MANIFEST_SCHEMA = 'deadlinesf.ab2013.disclosure/1';

  var QUOTED = '[rRuUbBfF]{0,2}["\']([^"\']+)["\']';
  var SIGNALS = [
    ['hf-dataset', new RegExp('\\bload_dataset\\(\\s*(?:(?:path|name)\\s*=\\s*)?' + QUOTED, 'g'), ['ctl-dataset-sources-owners', 'ctl-datapoint-types', 'ctl-dataset-licensing']],
    ['base-model', new RegExp('\\.from_pretrained\\(\\s*(?:pretrained_model_name_or_path\\s*=\\s*)?' + QUOTED, 'g'), ['ctl-dataset-sources-owners']],
    ['fine-tune-job', /\b(?:fine_tuning\.jobs\.create|fineTuning\.jobs\.create|FineTune\.create|fine_tunes\.create)\b/g, ['ctl-dataset-sources-owners']],
    ['training-file', /\btraining_file\s*[=:]\s*[rRuUbBfF]{0,2}["']([^"']+)["']/g, ['ctl-dataset-sources-owners']],
    ['trainer', /\b(SFTTrainer|DPOTrainer|RewardTrainer|Seq2SeqTrainer|Trainer)\s*\(/g, ['ctl-cleaning-and-processing']],
    ['adapter-training', /\b(LoraConfig|get_peft_model|prepare_model_for_kbit_training)\s*\(/g, ['ctl-cleaning-and-processing']],
    ['synthetic-data', /\b(synthetic[_-]?data|generate_synthetic\w*|SyntheticDataGenerator)\b/gi, ['ctl-synthetic-data']]
  ];
  var CODE_EXT = /\.(py|ipynb|js|mjs|cjs|ts|tsx|jsx|yaml|yml|toml|json|sh|r|scala|java|go|rs)$/i;
  var DATA_EXT = /\.(jsonl|csv|tsv)$/i;
  var SKIP_DIR = /(^|\/)(node_modules|\.git|\.hg|\.svn|\.venv|venv|__pycache__|\.mypy_cache|\.pytest_cache|\.tox|\.cache|\.next|\.nuxt|site-packages|bower_components|dist|build)\//;
  var MAX_BYTES = 2 * 1024 * 1024;
  var SCAN_CONCURRENCY = 4;
  var SCAN_FILE_CAP = 5000;
  var PLACEHOLDER = /\[\[|\]\]|\b(TBD|TODO|FIXME|lorem ipsum)\b/i;

  var CREDIT_HREF = 'https://deadlinesf.net';
  var CREDIT_LABEL = 'Made with DeadlineSF';
  var QR_EC = 'M';
  var QR_QUIET = 4;
  var QR_DARK = '#111111';
  var QR_LIGHT = '#ffffff';
  var QR_PX = 96;
  var LOGO_MAX_BYTES = 512 * 1024;
  var LOGO_TYPES = { 'image/png': 1, 'image/jpeg': 1, 'image/webp': 1, 'image/gif': 1 };
  var LOGO_DATAURL = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
  var HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  var GENERIC_FONTS = {
    serif: 1, 'sans-serif': 1, cursive: 1, fantasy: 1, monospace: 1,
    'system-ui': 1, 'ui-sans-serif': 1, 'ui-serif': 1, 'ui-monospace': 1,
    'ui-rounded': 1, emoji: 1, math: 1, fangsong: 1
  };
  var FONT_PRESETS = {
    'system-sans': 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    'system-serif': 'ui-serif, Georgia, "Times New Roman", serif',
    georgia: 'Georgia, "Times New Roman", serif',
    times: '"Times New Roman", Times, serif',
    'system-mono': 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
  };
  var DEFAULT_BRAND = {
    primary: '#111111',
    text: '#111111',
    background: '#ffffff',
    accent: '#444444',
    headingFont: FONT_PRESETS['system-sans'],
    bodyFont: FONT_PRESETS['system-sans']
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function isPlaceholder(v) { return PLACEHOLDER.test(String(v)); }

  function lineStarts(text) {
    var starts = [0];
    for (var i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
    return starts;
  }

  function lineAt(starts, index) {
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  }

  function countJsonl(text) {
    var n = 0, start = 0;
    for (var i = 0; i <= text.length; i++) {
      var code = i === text.length ? 10 : text.charCodeAt(i);
      if (code !== 10 && code !== 13) continue;
      if (text.slice(start, i).trim()) n++;
      if (code === 13 && text.charCodeAt(i + 1) === 10) i++;
      start = i + 1;
    }
    return n;
  }

  function countDelimited(text) {
    var rows = 0, inQuote = false, rowHas = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (inQuote) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { i++; rowHas = true; }
          else inQuote = false;
        } else rowHas = true;
      } else if (ch === '"') {
        inQuote = true;
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text.charAt(i + 1) === '\n') i++;
        if (rowHas) rows++;
        rowHas = false;
      } else if (ch !== ' ' && ch !== '\t') rowHas = true;
    }
    if (rowHas) rows++;
    return rows ? rows - 1 : 0;
  }

  function notebookCells(text) {
    var nb;
    try { nb = JSON.parse(text); } catch (e) { return null; }
    if (!nb || typeof nb !== 'object' || Array.isArray(nb) || !Array.isArray(nb.cells)) return null;
    var cells = [];
    nb.cells.forEach(function (cell, idx) {
      if (!cell || typeof cell !== 'object' || Array.isArray(cell)) return;
      if (cell.cell_type && cell.cell_type !== 'code') return;
      var src = cell.source;
      var s = '';
      if (Array.isArray(src)) s = src.filter(function (part) { return typeof part === 'string'; }).join('');
      else if (typeof src === 'string') s = src;
      cells.push({ source: s, cell: idx + 1 });
    });
    return cells;
  }

  function scanSignals(path, text, out, cell) {
    var starts = null;
    SIGNALS.forEach(function (s) {
      var re = s[1];
      re.lastIndex = 0;
      try {
        var m;
        while ((m = re.exec(text))) {
          if (m[0].length === 0) { re.lastIndex++; continue; }
          if (!starts) starts = lineStarts(text);
          var hit = { kind: s[0], path: path, line: lineAt(starts, m.index), value: m[1] || m[0], items: s[2] };
          if (cell) hit.cell = cell;
          out.push(hit);
        }
      } finally {
        re.lastIndex = 0;
      }
    });
  }

  function scanText(path, text) {
    var out = [];
    path = String(path || '').replace(/\\/g, '/');
    if (SKIP_DIR.test(path)) return out;
    if (text == null) return out;
    text = String(text);
    if (DATA_EXT.test(path)) {
      var n = /\.jsonl$/i.test(path) ? countJsonl(text) : countDelimited(text);
      if (n > 0) out.push({ kind: 'training-data-file', path: path, line: 1, value: n + ' records', items: ['ctl-datapoint-count', 'ctl-datapoint-types', 'ctl-dataset-sources-owners'] });
      return out;
    }
    if (/\.ipynb$/i.test(path)) {
      var cells = notebookCells(text);
      if (cells) {
        cells.forEach(function (cell) { scanSignals(path, cell.source, out, cell.cell); });
        return out;
      }
    }
    if (!CODE_EXT.test(path)) return out;
    scanSignals(path, text, out, 0);
    return out;
  }

  function scanSummary(res) {
    res = res || {};
    var note = (res.scanned || 0) + ' of ' + (res.total || 0) + ' files · ' + ((res.found && res.found.length) || 0) + ' signals · on this device';
    if (res.failed) note += ' · ' + res.failed + ' unreadable';
    if (res.capped) note += ' · stopped at ' + (res.cap || SCAN_FILE_CAP);
    return note;
  }

  function scanFileList(files, readText, done, isCancelled, cap) {
    files = files || [];
    var limit = cap || SCAN_FILE_CAP;
    var found = [], skipped = 0, failed = 0, started = 0, capped = false, queue = [];
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var p = file ? String(file.webkitRelativePath || file.name || '').replace(/\\/g, '/') : '';
      if (!file || file.size > MAX_BYTES || SKIP_DIR.test(p) || !(CODE_EXT.test(p) || DATA_EXT.test(p))) { skipped++; continue; }
      if (queue.length >= limit) { capped = true; skipped++; continue; }
      queue.push({ file: file, path: p });
    }
    var active = 0, pending = 0, settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      if (isCancelled && isCancelled()) return;
      done({ found: found, scanned: started - failed, skipped: skipped, failed: failed, total: files.length, capped: capped, cap: limit });
    }
    function pump() {
      if (settled) return;
      if (isCancelled && isCancelled()) { settled = true; return; }
      while (active < SCAN_CONCURRENCY && queue.length) {
        var item = queue.shift();
        active++;
        pending++;
        started++;
        (function (path, file) {
          Promise.resolve().then(function () { return readText(file); }).then(function (t) {
            if (!settled) found = found.concat(scanText(path, t));
          }).catch(function () { failed++; }).then(function () {
            active--;
            pending--;
            if (settled) return;
            if (isCancelled && isCancelled()) { settled = true; return; }
            if (!queue.length && pending === 0) finish();
            else pump();
          });
        })(item.path, item.file);
      }
      if (!queue.length && pending === 0) finish();
    }
    pump();
  }

  function validate(answers) {
    var bad = [];
    if (!answers || typeof answers !== 'object') return bad;
    FIELDS.forEach(function (f) {
      var v = answers[f.id];
      if (v != null && String(v).trim() && isPlaceholder(v)) bad.push(f.id);
    });
    return bad;
  }

  function normalizeHex(s) {
    if (s == null) return '';
    var t = String(s).trim();
    if (t && t.charAt(0) !== '#') t = '#' + t;
    var m = HEX.exec(t);
    if (!m) return '';
    var h = m[1].toLowerCase();
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return '#' + h;
  }

  function channelLin(c) {
    var s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function luminance(hex) {
    var h = normalizeHex(hex).slice(1);
    if (h.length !== 6) return 0;
    return 0.2126 * channelLin(parseInt(h.slice(0, 2), 16)) +
      0.7152 * channelLin(parseInt(h.slice(2, 4), 16)) +
      0.0722 * channelLin(parseInt(h.slice(4, 6), 16));
  }

  function contrastRatio(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function contrastReport(brand) {
    var b = normalizeBrand(brand);
    var pairs = {
      text: contrastRatio(b.text, b.background),
      primary: contrastRatio(b.primary, b.background),
      accent: contrastRatio(b.accent, b.background)
    };
    var min = Math.min(pairs.text, pairs.primary, pairs.accent);
    return { text: pairs.text, primary: pairs.primary, accent: pairs.accent, min: min, pass: min >= 4.5 };
  }

  function sanitizeFontName(name) {
    var n = String(name).trim().replace(/^["']|["']$/g, '').trim();
    if (!n || n.length > 80) return '';
    var lower = n.toLowerCase();
    if (lower === 'inherit' || lower === 'initial' || lower === 'unset' || lower === 'default' || lower === 'revert' || lower === 'revert-layer') return '';
    if (GENERIC_FONTS[lower]) return lower;
    if (lower === '-apple-system') return '-apple-system';
    if (n === 'BlinkMacSystemFont') return 'BlinkMacSystemFont';
    if (!/^-?[A-Za-z][A-Za-z0-9 \-.]*$/.test(n)) return '';
    return '"' + n + '"';
  }

  function sanitizeFont(s) {
    if (s == null) return '';
    var raw = String(s).trim();
    if (!raw || raw.length > 200) return '';
    if (/[{}<>;:@\\]|\/\*|\*\/|!|expression/i.test(raw)) return '';
    var parts = raw.split(',');
    var out = [];
    for (var i = 0; i < parts.length && out.length < 5; i++) {
      var f = sanitizeFontName(parts[i]);
      if (f && out.indexOf(f) < 0) out.push(f);
    }
    return out.join(', ');
  }

  function classifyName(name) {
    var n = String(name).toLowerCase();
    if (/(heading|title|display|headline).*(font|family)|font.*(heading|title|display)/.test(n)) return 'headingFont';
    if (/(body|text|sans|serif).*(font|family)|font.*(body|sans|text)|font-family|font-sans|font-serif/.test(n)) return 'bodyFont';
    if (/accent|link|highlight|secondary/.test(n)) return 'accent';
    if (/background|surface|canvas|paper|(^|-)bg(-|$)/.test(n)) return 'background';
    if (/primary|brand/.test(n)) return 'primary';
    if (/text|ink|foreground|(^|-)fg(-|$)|body/.test(n)) return 'text';
    return '';
  }

  function assignBrandToken(out, name, raw) {
    var key = classifyName(name);
    if (!key) return;
    if (key === 'headingFont' || key === 'bodyFont') {
      var font = sanitizeFont(raw);
      if (font) out[key] = font;
      return;
    }
    var hex = normalizeHex(raw.replace(/[!].*$/, '').trim());
    if (hex) out[key] = hex;
  }

  function parseBrandCss(text) {
    var out = {};
    if (text == null || !String(text).trim()) return out;
    var s = String(text).replace(/@import[^;]+;?/gi, '').replace(/url\s*\([^)]*\)/gi, '');
    var varRe = /--([a-zA-Z0-9_-]+)\s*:\s*([^;}\n]+)/g;
    var m;
    while ((m = varRe.exec(s))) assignBrandToken(out, m[1], m[2].trim());
    var pairRe = /\b(primary|text|background|bg|accent|heading|body|ink|brand|link|foreground|fg|surface|canvas)[-_a-zA-Z0-9]*\s*[:=]\s*([^\s;}\n]+)/g;
    while ((m = pairRe.exec(s))) assignBrandToken(out, m[1], m[2].trim());
    if (!out.background || !out.text) {
      var hexes = s.match(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g) || [];
      var uniq = [];
      hexes.forEach(function (h) {
        var n = normalizeHex(h);
        if (n && uniq.indexOf(n) < 0) uniq.push(n);
      });
      if (uniq.length >= 2) {
        uniq.sort(function (a, b) { return luminance(b) - luminance(a); });
        if (!out.background) out.background = uniq[0];
        if (!out.text) out.text = uniq[uniq.length - 1];
      } else if (uniq.length === 1 && !out.primary) {
        out.primary = uniq[0];
      }
    }
    return out;
  }

  function validateLogo(file) {
    if (!file) return { ok: true, dataUrl: '' };
    if (!LOGO_TYPES[file.type]) return { ok: false, error: 'Use PNG, JPEG, WebP, or GIF' };
    if (file.size > LOGO_MAX_BYTES) return { ok: false, error: 'Use a smaller image' };
    return { ok: true };
  }

  function logoKind(dataUrl) {
    var m = /^data:image\/(png|jpeg|webp|gif);base64,/.exec(String(dataUrl || ''));
    return m ? m[1] : '';
  }

  function logoHead(b64) {
    var slice = String(b64 || '').slice(0, 20);
    while (slice.length % 4) slice += '=';
    var bin;
    try { bin = atob(slice); } catch (e) { return null; }
    var out = [];
    for (var i = 0; i < bin.length && i < 12; i++) out.push(bin.charCodeAt(i) & 255);
    return out;
  }

  function logoMagicOk(kind, bytes) {
    if (!bytes) return false;
    if (kind === 'png') {
      return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
        bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A;
    }
    if (kind === 'jpeg') return bytes.length >= 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF;
    if (kind === 'gif') return bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
    if (kind === 'webp') {
      return bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    }
    return false;
  }

  function validateLogoDataUrl(dataUrl, size) {
    if (!dataUrl) return { ok: true, dataUrl: '' };
    var s = String(dataUrl);
    if (s.length > LOGO_MAX_BYTES * 2) return { ok: false, error: 'Use a smaller image' };
    if (!LOGO_DATAURL.test(s)) return { ok: false, error: 'Use PNG, JPEG, WebP, or GIF' };
    if (size != null && size > LOGO_MAX_BYTES) return { ok: false, error: 'Use a smaller image' };
    var b64 = s.split(',')[1] || '';
    var bytes = Math.floor(b64.length * 0.75);
    if (bytes > LOGO_MAX_BYTES) return { ok: false, error: 'Use a smaller image' };
    if (!logoMagicOk(logoKind(s), logoHead(b64))) return { ok: false, error: 'Use PNG, JPEG, WebP, or GIF' };
    return { ok: true, dataUrl: s };
  }

  function normalizeBrand(b) {
    b = b || {};
    var logo = validateLogoDataUrl(b.logoDataUrl).ok ? (b.logoDataUrl || '') : '';
    return {
      primary: normalizeHex(b.primary) || DEFAULT_BRAND.primary,
      text: normalizeHex(b.text) || DEFAULT_BRAND.text,
      background: normalizeHex(b.background) || DEFAULT_BRAND.background,
      accent: normalizeHex(b.accent) || DEFAULT_BRAND.accent,
      headingFont: sanitizeFont(b.headingFont) || DEFAULT_BRAND.headingFont,
      bodyFont: sanitizeFont(b.bodyFont) || DEFAULT_BRAND.bodyFont,
      logoDataUrl: logo
    };
  }

  function qrFactory() {
    if (typeof qrcode === 'function') return qrcode;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      return require('./vendor/qrcode-generator/qrcode.js');
    }
    return null;
  }

  function makeQr(data) {
    var factory = qrFactory();
    if (!factory) throw new Error('QR library missing');
    var qr = factory(0, QR_EC);
    qr.addData(String(data));
    qr.make();
    return qr;
  }

  function qrSvg(data) {
    var qr = makeQr(data);
    var n = qr.getModuleCount();
    var dim = n + QR_QUIET * 2;
    var d = [];
    var r, c;
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d.push('M' + (c + QR_QUIET) + ' ' + (r + QR_QUIET) + 'h1v1h-1z');
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + ' ' + dim +
      '" width="' + QR_PX + '" height="' + QR_PX + '" class="ab2013-disclosure__qr" role="img" aria-hidden="true" focusable="false">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="' + QR_LIGHT + '"/>' +
      '<path fill="' + QR_DARK + '" d="' + d.join('') + '"/>' +
      '</svg>';
  }

  var creditSvgCache = '';
  function creditHtml() {
    if (!creditSvgCache) creditSvgCache = qrSvg(CREDIT_HREF);
    return '<div class="ab2013-disclosure__credit">' +
      '<a href="' + CREDIT_HREF + '" rel="noopener noreferrer">' +
      creditSvgCache +
      '<span>' + CREDIT_LABEL + '</span>' +
      '</a></div>';
  }

  function formatRatio(n) {
    if (typeof n !== 'number' || !isFinite(n) || n < 0) return '0.00';
    return (Math.floor(n * 100) / 100).toFixed(2);
  }


  function isAnswered(v) { return v != null && String(v).trim() !== ''; }

  function completeness(answers) {
    answers = answers || {};
    var present = [], omitted = [];
    FIELDS.forEach(function (f) { (isAnswered(answers[f.id]) ? present : omitted).push(f.id); });
    return { present: present, omitted: omitted, complete: omitted.length === 0, placeholders: validate(answers) };
  }

  function subOf(id) {
    return FIELD_BY_ID[id] ? FIELD_BY_ID[id].sub : id;
  }

  function asText(v) {
    if (typeof v === 'string') return v;
    if (typeof v === 'number' && isFinite(v)) return String(v);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    return '';
  }

  function flat(v) {
    var s;
    try { s = String(v == null ? '' : v); } catch (e) { s = ''; }
    return s.replace(/[\u0000-\u001f]/g, ' ').slice(0, 80);
  }

  function stripHidden(html) {
    return String(html || '')
      .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
      .replace(/<script\b[^>]*>[\s\S]*?(?:<\/script>|$)/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?(?:<\/style>|$)/gi, '')
      .replace(/<textarea\b[^>]*>[\s\S]*?(?:<\/textarea>|$)/gi, '')
      .replace(/<title\b[^>]*>[\s\S]*?(?:<\/title>|$)/gi, '');
  }

  function decodeEntities(s) {
    return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, function (all, ent) {
      var low = ent.toLowerCase();
      if (low === 'amp') return '&';
      if (low === 'lt') return '<';
      if (low === 'gt') return '>';
      if (low === 'quot') return '"';
      if (low === 'apos') return "'";
      if (ent.charAt(0) !== '#') return all;
      var hex = ent.charAt(1) === 'x' || ent.charAt(1) === 'X';
      var cp = parseInt(hex ? ent.slice(2) : ent.slice(1), hex ? 16 : 10);
      if (!isFinite(cp) || cp <= 0 || cp > 0x10FFFF) return all;
      if (cp > 0xFFFF) {
        cp -= 0x10000;
        return String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
      }
      return String.fromCharCode(cp);
    });
  }

  function answerTextFromSection(sectionHtml) {
    var open = /^<section\b[^>]*>/i.exec(sectionHtml);
    var end = sectionHtml.search(/<\/section>$/i);
    var inner = open && end > open[0].length ? sectionHtml.slice(open[0].length, end) : sectionHtml;
    inner = inner.replace(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/gi, ' ');
    return decodeEntities(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  }

  function toManifest(answers, meta) {
    answers = answers || {}; meta = meta || {};
    var c = completeness(answers);
    return {
      schema: MANIFEST_SCHEMA,
      statute: { citation: STATUTE.citation, amendment: STATUTE.amendment, url: STATUTE.url },
      developer: String(meta.developer || ''),
      website: String(meta.website || ''),
      system: String(meta.system || ''),
      version: String(meta.version || ''),
      made_available_to_californians: String(meta.released || ''),
      posted: String(meta.date || ''),
      contact: String(meta.contact || ''),
      items: FIELDS.map(function (f) {
        return { id: f.id, ref: 'sec. 3111' + f.sub, label: f.label, answer: isAnswered(answers[f.id]) ? String(answers[f.id]).trim() : '' };
      }),
      complete: c.complete,
      omitted: c.omitted.map(subOf)
    };
  }

  // Checks a manifest object (from toManifest, or hand-written) against sec. 3111(a)(1)-(12).
  function checkManifest(m) {
    var problems = [];
    if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false, problems: ['not a manifest object'], missing: [] };
    if (m.schema !== MANIFEST_SCHEMA) problems.push('unknown schema: ' + flat(m.schema));
    var grouped = Object.create(null);
    var items = Array.isArray(m.items) ? m.items : [];
    items.forEach(function (it) {
      if (!it || typeof it !== 'object' || Array.isArray(it)) return;
      if (typeof it.id !== 'string' || !FIELD_BY_ID[it.id]) return;
      if (!grouped[it.id]) grouped[it.id] = [];
      grouped[it.id].push(it);
    });
    var missing = [];
    FIELDS.forEach(function (f) {
      var list = grouped[f.id] || [];
      if (list.length === 0) { missing.push(f.sub); return; }
      if (list.length > 1) problems.push(f.sub + ' is duplicated');
      var answered = false;
      list.forEach(function (it) {
        var text = asText(it.answer);
        if (!isAnswered(text)) return;
        answered = true;
        if (isPlaceholder(text)) problems.push(f.sub + ' contains placeholder text');
      });
      if (!answered) missing.push(f.sub);
    });
    if (missing.length) problems.push('unanswered: ' + missing.join(' '));
    if (!isAnswered(asText(m.developer))) problems.push('developer name is empty');
    if (!isAnswered(asText(m.system))) problems.push('system name is empty');
    return { ok: problems.length === 0, problems: problems, missing: missing };
  }

  // Checks a rendered disclosure page or fragment: all twelve sections present once,
  // each with answer text, not a draft, no placeholders. Copies in comments, scripts,
  // styles, titles, or textareas do not count.
  function checkHtml(html) {
    var h = stripHidden(html);
    var problems = [], missing = [];
    FIELDS.forEach(function (f) {
      var re = new RegExp('<section\\b[^>]*\\bdata-control\\s*=\\s*["\']' + f.id + '["\'][^>]*>[\\s\\S]*?<\\/section>', 'gi');
      var n = 0, filled = false, placeholder = false, m;
      while ((m = re.exec(h))) {
        n++;
        var text = answerTextFromSection(m[0]);
        if (text && isPlaceholder(text)) placeholder = true;
        else if (text) filled = true;
        if (m[0].length === 0) re.lastIndex++;
      }
      if (n === 0) missing.push(f.sub);
      else if (n > 1) problems.push(f.sub + ' appears ' + n + ' times');
      if (n > 0 && !filled && !placeholder) missing.push(f.sub);
      if (placeholder) problems.push(f.sub + ' contains placeholder text');
    });
    if (missing.length) problems.push('missing sections: ' + missing.join(' '));
    if (/class\s*=\s*["'][^"']*\bab2013-disclosure__draft\b/.test(h)) problems.push('page is marked as a draft');
    var visible = decodeEntities(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
    if (/Sample only/i.test(visible)) problems.push('page is marked as a sample');
    if (isPlaceholder(visible)) problems.push('placeholder text found');
    return { ok: problems.length === 0, problems: problems, missing: missing };
  }

  function articleInner(answers, meta, brand) {
    var dev = esc(meta.developer || ''), sys = esc(meta.system || '');
    var present = [], omitted = [], rows = [];
    FIELDS.forEach(function (f) {
      var v = answers[f.id];
      if (v == null || !String(v).trim()) { omitted.push(f.id); return; }
      present.push(f.id);
      rows.push('<section data-control="' + f.id + '">\n  <h2>' + esc(f.label) + ' <span class="ab2013-disclosure__cite">sec. 3111' + f.sub + '</span></h2>\n  <p>' +
        esc(String(v).trim()).replace(/\r?\n/g, '<br>') + '</p>\n</section>');
    });
    var logo = '';
    if (brand.logoDataUrl) {
      logo = '<img class="ab2013-disclosure__logo" src="' + brand.logoDataUrl + '" alt="' + (dev || 'Logo') + '">\n';
    }
    var site = esc(meta.website || '');
    var sysLabel = [sys, meta.version ? esc(meta.version) : ''].filter(Boolean).join(' ');
    var metaLine = [dev, site, sysLabel].filter(Boolean).join(' · ');
    var complete = omitted.length === 0;
    var draft = complete ? '' : '<p class="ab2013-disclosure__draft" role="note"><strong>Draft, incomplete.</strong> Not yet a sec. 3111 disclosure. Unanswered: ' +
      omitted.map(subOf).join(' ') + '.</p>\n';
    var legal = (complete ? 'Posted under Cal. Civ. Code sec. 3111(a)(1)-(12).' : 'Draft. Not yet posted under Cal. Civ. Code sec. 3111.') +
      (meta.released ? ' Made available to Californians ' + esc(meta.released) + '.' : '') +
      (meta.date ? ' Posted ' + esc(meta.date) + '.' : '') +
      (meta.contact ? ' Contact ' + esc(meta.contact) + '.' : '');
    var html = '<article class="ab2013-disclosure" lang="en">\n' +
      '<header>\n' + logo +
      '<h1>Training data</h1>\n' +
      (metaLine ? '<p class="ab2013-disclosure__meta">' + metaLine + '</p>\n' : '') +
      draft +
      '</header>\n' + rows.join('\n') + '\n' +
      '<footer>\n<p class="ab2013-disclosure__legal">' + legal + '</p>\n' +
      creditHtml() + '\n</footer>\n</article>\n';
    return { html: html, present: present, omitted: omitted, complete: omitted.length === 0 };
  }

  var EMBED_CSS = [
    '.ab2013-disclosure{display:block;max-width:42em;line-height:1.6}',
    '.ab2013-disclosure h1,.ab2013-disclosure h2,.ab2013-disclosure p,.ab2013-disclosure footer,.ab2013-disclosure header{font-family:inherit;color:inherit;background:transparent}',
    '.ab2013-disclosure h1{font-size:1.6em;line-height:1.2;letter-spacing:-0.03em;margin:0 0 0.35em}',
    '.ab2013-disclosure__meta{margin:0 0 1.75em;font-size:0.95em}',
    '.ab2013-disclosure h2{font-size:0.8em;line-height:1.35;letter-spacing:0.06em;text-transform:uppercase;margin:1.6em 0 0.6em;padding-top:1em;border-top:1px solid currentColor}',
    '.ab2013-disclosure__cite{letter-spacing:0.02em;text-transform:none;font-weight:500;margin-left:0.4em;opacity:0.75}',
    '.ab2013-disclosure p{margin:0;overflow-wrap:anywhere}',
    '.ab2013-disclosure__draft{margin:0 0 1.5em;padding:0.6em 0.8em;border:2px solid currentColor;font-size:0.9em}',
    '.ab2013-disclosure__legal{margin:2em 0 0;font-size:0.85em}',
    '.ab2013-disclosure__logo{display:block;max-height:3em;width:auto;max-width:12em;object-fit:contain;margin:0 0 1.4em}',
    '.ab2013-disclosure__credit{margin-top:1.75em}',
    '.ab2013-disclosure__credit a{display:flex;align-items:center;gap:0.75em;width:fit-content;max-width:100%;color:inherit;text-decoration:none;font-size:0.85em}',
    '.ab2013-disclosure__qr{width:6em;height:6em;flex:0 0 6em;display:block}',
    '.ab2013-disclosure__credit a:focus-visible{outline:2px solid currentColor;outline-offset:4px}'
  ].join('');

  function standaloneCss(brand) {
    var scheme = luminance(brand.background) >= 0.5 ? 'light' : 'dark';
    return ':root{color-scheme:' + scheme +
      ';--ab2013-bg:' + brand.background +
      ';--ab2013-text:' + brand.text +
      ';--ab2013-primary:' + brand.primary +
      ';--ab2013-accent:' + brand.accent +
      ';--ab2013-heading:' + brand.headingFont +
      ';--ab2013-body:' + brand.bodyFont +
      '}' +
      '*,*::before,*::after{box-sizing:border-box}' +
      'html,body{margin:0;background:var(--ab2013-bg);color:var(--ab2013-text)}' +
      'body{font-family:var(--ab2013-body);font-size:1.0625rem;line-height:1.6;-webkit-font-smoothing:antialiased}' +
      '.ab2013-disclosure{max-width:42rem;margin:0 auto;padding:3rem 1.5rem 4rem}' +
      '.ab2013-disclosure__logo{display:block;max-height:3.25rem;width:auto;max-width:12rem;object-fit:contain;margin:0 0 1.75rem}' +
      '.ab2013-disclosure h1{font-family:var(--ab2013-heading);font-weight:650;font-size:clamp(1.6rem,4vw,2.15rem);line-height:1.2;letter-spacing:-0.03em;color:var(--ab2013-primary);margin:0 0 0.4rem}' +
      '.ab2013-disclosure__meta{margin:0 0 2.25rem;font-size:0.95rem;color:var(--ab2013-text)}' +
      '.ab2013-disclosure section{margin:0}' +
      '.ab2013-disclosure h2{font-family:var(--ab2013-heading);font-weight:600;font-size:0.78rem;line-height:1.35;letter-spacing:0.08em;text-transform:uppercase;color:var(--ab2013-primary);border-top:1px solid var(--ab2013-accent);margin:1.75rem 0 0.65rem;padding-top:1rem}' +
      '.ab2013-disclosure__cite{letter-spacing:0.04em;text-transform:none;font-weight:500;color:var(--ab2013-accent);margin-left:0.4em}' +
      '.ab2013-disclosure p{margin:0;overflow-wrap:anywhere}' +
      '.ab2013-disclosure__draft{margin:0 0 1.75rem;padding:0.7rem 0.9rem;border:2px solid var(--ab2013-accent);font-size:0.9rem}' +
      '.ab2013-disclosure__legal{margin:2.5rem 0 0;font-size:0.85rem;color:var(--ab2013-text)}' +
      '.ab2013-disclosure__credit{margin-top:2rem}' +
      '.ab2013-disclosure__credit a{display:flex;align-items:center;gap:0.75em;width:fit-content;max-width:100%;color:var(--ab2013-text);text-decoration:none;font-size:0.8rem}' +
      '.ab2013-disclosure__qr{width:6rem;height:6rem;flex:0 0 6rem;display:block}' +
      '.ab2013-disclosure__credit a:focus-visible{outline:2px solid var(--ab2013-accent);outline-offset:4px}' +
      '@media (max-width:480px){.ab2013-disclosure{padding:2rem 1.15rem 3rem}}' +
      '@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important}}';
  }

  function render(answers, meta) {
    if (!answers || typeof answers !== 'object') answers = {};
    if (!meta || typeof meta !== 'object') meta = {};
    var bad = validate(answers);
    if (bad.length) throw new Error('placeholder text in: ' + bad.join(', '));
    var mode = meta.mode === 'standalone' ? 'standalone' : 'embed';
    var brand = normalizeBrand(meta.brand || meta);
    var art = articleInner(answers, meta, brand);
    var css = mode === 'standalone' ? standaloneCss(brand) : EMBED_CSS;
    var fragment = '<style>' + css + '</style>\n' + art.html;
    var html;
    if (mode === 'standalone') {
      var title = 'Training data' + (meta.system ? ' · ' + esc(meta.system) : '');
      html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
        '<title>' + title + '</title>\n<style>' + css + '</style>\n</head>\n<body>\n' + art.html + '</body>\n</html>\n';
    } else {
      html = fragment;
    }
    return {
      html: html,
      fragment: art.html,
      css: css,
      mode: mode,
      present: art.present,
      omitted: art.omitted,
      complete: art.complete,
      contrast: contrastReport(brand)
    };
  }

  var api = {
    FIELDS: FIELDS,
    STATUTE: STATUTE,
    EXEMPTIONS: EXEMPTIONS,
    MANIFEST_SCHEMA: MANIFEST_SCHEMA,
    completeness: completeness,
    toManifest: toManifest,
    checkManifest: checkManifest,
    checkHtml: checkHtml,
    scanText: scanText,
    scanFileList: scanFileList,
    scanSummary: scanSummary,
    render: render,
    validate: validate,
    isPlaceholder: isPlaceholder,
    esc: esc,
    MAX_BYTES: MAX_BYTES,
    CREDIT_HREF: CREDIT_HREF,
    CREDIT_LABEL: CREDIT_LABEL,
    FONT_PRESETS: FONT_PRESETS,
    DEFAULT_BRAND: DEFAULT_BRAND,
    LOGO_MAX_BYTES: LOGO_MAX_BYTES,
    LOGO_TYPES: LOGO_TYPES,
    normalizeHex: normalizeHex,
    contrastRatio: contrastRatio,
    contrastReport: contrastReport,
    sanitizeFont: sanitizeFont,
    parseBrandCss: parseBrandCss,
    validateLogo: validateLogo,
    validateLogoDataUrl: validateLogoDataUrl,
    normalizeBrand: normalizeBrand,
    qrSvg: qrSvg,
    makeQr: makeQr,
    formatRatio: formatRatio
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DSFPatch = api;

  if (typeof document === 'undefined') return;
  function $(id) { return document.getElementById(id); }
  function boot() {
    var form = $('fields');
    FIELDS.forEach(function (f) {
      var w = document.createElement('label');
      w.className = 'f';
      w.innerHTML = '<span>' + esc(f.label) + ' <i>' + f.sub + '</i></span><textarea rows="2" name="' + f.id + '" id="' + f.id + '" placeholder="' + esc(f.hint) + '"></textarea><small class="ev" id="ev-' + f.id + '"></small>';
      form.appendChild(w);
    });

    var logoDataUrl = '';

    function colorVal(name) {
      return normalizeHex($('c-' + name + '-hex').value) || normalizeHex($('c-' + name).value) || DEFAULT_BRAND[name === 'bg' ? 'background' : name];
    }

    function fontVal(which) {
      var custom = $('font-' + which + '-custom').value;
      var preset = FONT_PRESETS[$('font-' + which).value];
      return sanitizeFont(custom) || preset || FONT_PRESETS['system-sans'];
    }

    function localDate() {
      var d = new Date();
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }

    function collect() {
      var answers = {};
      FIELDS.forEach(function (f) { answers[f.id] = $(f.id).value; });
      var modeEl = document.querySelector('input[name="mode"]:checked');
      return {
        answers: answers,
        meta: {
          developer: $('dev').value,
          website: $('site') ? $('site').value : '',
          system: $('sys').value,
          version: $('ver') ? $('ver').value : '',
          released: $('rel') ? $('rel').value : '',
          date: localDate(),
          contact: $('contact').value,
          mode: (modeEl && modeEl.value) || 'embed',
          brand: {
            primary: colorVal('primary'),
            text: colorVal('text'),
            background: colorVal('bg'),
            accent: colorVal('accent'),
            headingFont: fontVal('heading'),
            bodyFont: fontVal('body'),
            logoDataUrl: logoDataUrl
          }
        }
      };
    }

    function setPreview(out, brand) {
      var box = $('preview');
      if (!box) return;
      box.setAttribute('data-mode', out.mode);
      if (out.mode === 'standalone') {
        box.style.background = brand.background;
        box.style.color = brand.text;
        box.style.fontFamily = brand.bodyFont;
        box.style.setProperty('--ab2013-bg', brand.background);
        box.style.setProperty('--ab2013-text', brand.text);
        box.style.setProperty('--ab2013-primary', brand.primary);
        box.style.setProperty('--ab2013-accent', brand.accent);
        box.style.setProperty('--ab2013-heading', brand.headingFont);
        box.style.setProperty('--ab2013-body', brand.bodyFont);
      } else {
        box.style.background = '';
        box.style.color = '';
        box.style.fontFamily = '';
        box.style.removeProperty('--ab2013-bg');
        box.style.removeProperty('--ab2013-text');
        box.style.removeProperty('--ab2013-primary');
        box.style.removeProperty('--ab2013-accent');
        box.style.removeProperty('--ab2013-heading');
        box.style.removeProperty('--ab2013-body');
      }
      box.innerHTML = '<style>' + out.css + '</style>' + out.fragment;
    }

    function statusLine(out) {
      return out.present.length + '/12' + (out.complete ? '' : ' · missing ' + out.omitted.map(function (id) {
        return FIELDS.filter(function (f) { return f.id === id; })[0].sub;
      }).join(' '));
    }

    function refresh() {
      var theme = $('theme');
      var col = collect();
      if (theme) theme.hidden = col.meta.mode !== 'standalone';
      var contrast = $('contrast');
      try {
        var out = render(col.answers, col.meta);
        setPreview(out, col.meta.brand);
        if (contrast) {
          if (out.mode === 'standalone' && !out.contrast.pass) {
            contrast.textContent = 'Contrast ' + formatRatio(out.contrast.min) + ':1 — below 4.5:1';
          } else if (out.mode === 'standalone') {
            contrast.textContent = '';
          } else {
            contrast.textContent = '';
          }
        }
        return out;
      } catch (err) {
        if (contrast) contrast.textContent = '';
        if ($('status')) $('status').textContent = 'Replace placeholder text.';
        return null;
      }
    }

    var lastDownloadUrl = null;
    function download(out, name, type, body) {
      if (lastDownloadUrl) URL.revokeObjectURL(lastDownloadUrl);
      var url = URL.createObjectURL(new Blob([body == null ? out.html : body], { type: type || 'text/html' }));
      lastDownloadUrl = url;
      var a = document.createElement('a');
      a.href = url;
      a.download = name || 'training-data.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        if (lastDownloadUrl === url) { URL.revokeObjectURL(url); lastDownloadUrl = null; }
      }, 60000);
    }

    var scanGen = 0;
    function readFileText(file) {
      if (file && typeof file.text === 'function') return file.text();
      return new Promise(function (resolve, reject) {
        if (typeof FileReader === 'undefined') { reject(new Error('unreadable')); return; }
        var reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(reader.error || new Error('unreadable')); };
        try { reader.readAsText(file); } catch (err) { reject(err); }
      });
    }
    var folderInput = $('folder');
    if (folderInput) folderInput.addEventListener('change', function (e) {
      var gen = ++scanGen;
      var files = Array.prototype.slice.call(e.target.files || []);
      scanFileList(files, readFileText, function (res) {
        if (gen !== scanGen) return;
        if ($('scanned')) $('scanned').textContent = scanSummary(res);
        FIELDS.forEach(function (f) {
          var slot = $('ev-' + f.id);
          if (!slot) return;
          var hits = [], i;
          for (i = 0; i < res.found.length && hits.length < 4; i++) {
            if (res.found[i].items.indexOf(f.id) >= 0) hits.push(res.found[i]);
          }
          slot.textContent = hits.map(function (h) {
            var at = h.cell ? 'cell ' + h.cell + ' line ' + h.line : String(h.line);
            return h.value + ' — ' + h.path + ':' + at;
          }).join(' · ');
        });
      }, function () { return gen !== scanGen; });
    });

    document.querySelectorAll('input[name="mode"]').forEach(function (el) {
      el.addEventListener('change', refresh);
    });

    ['primary', 'text', 'bg', 'accent'].forEach(function (name) {
      var picker = $('c-' + name);
      var hex = $('c-' + name + '-hex');
      if (!picker || !hex) return;
      picker.addEventListener('input', function () {
        hex.value = normalizeHex(picker.value) || hex.value;
        refresh();
      });
      hex.addEventListener('input', function () {
        var n = normalizeHex(hex.value);
        if (n) picker.value = n;
        refresh();
      });
    });

    ['font-heading', 'font-body', 'font-heading-custom', 'font-body-custom', 'dev', 'site', 'sys', 'ver', 'rel', 'contact'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', refresh);
    });
    form.addEventListener('input', refresh);

    if ($('css-brand')) $('css-brand').addEventListener('input', function () {
      var parsed = parseBrandCss($('css-brand').value);
      if (parsed.primary) { $('c-primary').value = parsed.primary; $('c-primary-hex').value = parsed.primary; }
      if (parsed.text) { $('c-text').value = parsed.text; $('c-text-hex').value = parsed.text; }
      if (parsed.background) { $('c-bg').value = parsed.background; $('c-bg-hex').value = parsed.background; }
      if (parsed.accent) { $('c-accent').value = parsed.accent; $('c-accent-hex').value = parsed.accent; }
      if (parsed.headingFont) $('font-heading-custom').value = parsed.headingFont;
      if (parsed.bodyFont) $('font-body-custom').value = parsed.bodyFont;
      refresh();
    });

    if ($('logo')) $('logo').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      logoDataUrl = '';
      var note = $('logo-status');
      if (!file) { if (note) note.textContent = ''; refresh(); return; }
      var v = validateLogo(file);
      if (!v.ok) { if (note) note.textContent = v.error; refresh(); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var d = validateLogoDataUrl(String(reader.result), file.size);
        if (!d.ok) { if (note) note.textContent = d.error; logoDataUrl = ''; refresh(); return; }
        logoDataUrl = d.dataUrl;
        if (note) note.textContent = '';
        refresh();
      };
      reader.onerror = function () {
        logoDataUrl = '';
        if (note) note.textContent = 'Could not read the image';
        refresh();
      };
      reader.readAsDataURL(file);
    });

    if ($('copy')) $('copy').addEventListener('click', function () {
      var out = refresh();
      if (!out) return;
      var done = function (ok) {
        $('status').textContent = statusLine(out) + (ok ? ' · Copied' : '');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(out.html).then(function () { done(true); }).catch(function () { download(out); done(false); });
      } else {
        download(out);
        done(false);
      }
    });

    if ($('json')) $('json').addEventListener('click', function () {
      var col = collect();
      if (validate(col.answers).length) { $('status').textContent = 'Replace placeholder text.'; return; }
      var m = toManifest(col.answers, col.meta);
      download(null, 'training-data.json', 'application/json', JSON.stringify(m, null, 2) + '\n');
      $('status').textContent = (12 - m.omitted.length) + '/12 · JSON';
    });

    if ($('make')) $('make').addEventListener('click', function () {
      var out = refresh();
      if (!out) return;
      download(out);
      $('status').textContent = statusLine(out);
    });

    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
