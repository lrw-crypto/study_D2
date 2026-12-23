/* D2 學習歷程自述寫作引導：互動程式（題目、範例、罐頭句清單都在 data.js） */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const KEY = 'd2-guide.v2';
const BLANK = '＿＿';
const MAX_EXPS = 3;
const MAX_TARGETS = 6;
const DIG_BATCH = 5;
const CN = '一二三';
const BEATS = ['scene', 'difficulty', 'action', 'result', 'gain'];
const MOTS = ['spark', 'prep', 'know', 'connect', 'why'];
const PLANS = ['near', 'mid', 'far'];
const PLAN_HEADS = Object.values(D2.planShapes).flatMap((p) => p.heads);
const STEPS = [
  { label: '我與目標', title: '先選科別和想申請的校系', intro: '後面的問題會跟著你的科別和目標科系調整。' },
  { label: '挖素材', title: '先找只有你寫得出來的事', intro: '還不用寫作文。看到有感覺的題目，用一句話記下來就好。' },
  { label: '學習歷程反思', title: '一、高中階段的學習歷程反思', intro: '挑一兩件事，選一條故事線，照著問題把當時的畫面寫出來。' },
  { label: '就讀動機', title: '二、我的就讀動機', intro: '教授想知道兩件事：你為什麼選這個系？系上為什麼要選你？' },
  { label: '未來計畫', title: '三、未來學習計畫與生涯規劃', intro: '從你現在還不會、還沒做完的事開始排。' },
  { label: '完成與檢查', title: '完成我的 D2 學習歷程自述', intro: '網站把你的答案接成三段，並標出別人也會寫的句子。改好再複製或下載。' },
];
const FINAL = STEPS.length - 1;
const SECTION_TITLES = ['高中階段的學習歷程反思', '我的就讀動機', '未來學習計畫與生涯規劃'];

/* ---------- 狀態 ---------- */
const uid = () => Math.random().toString(36).slice(2, 8);
const newExp = () => ({ id: uid(), from: '', material: '', shape: '', title: '', lead: '', scene: '', difficulty: '', action: '', result: '', gain: '' });
const newFact = () => ({ f: '', m: '', q: '' });
const newTarget = () => ({ school: '', dept: '', cat: '', catManual: false, guide: '', off: [], skip: [false, false, false], link: '', motShape: '', spark: '', prep: '', know: '', facts: [newFact(), newFact(), newFact()], connect: '', why: '', planShape: '', near: '', mid: '', far: '', swap: '', drafts: ['', '', ''], edited: [false, false, false], ticks: {} });
// sv 是網站版本：舊草稿沒有 sv，步驟編號要往後移一格（新增了「挖素材」）
const fresh = () => ({ v: 2, sv: 4, step: 0, voc: '', vocOther: '', seed: 1 + Math.floor(Math.random() * 2e9), dig: {}, core: '', resume: {}, exps: [newExp()], targets: [newTarget()], cur: 0 });

function upgrade(saved) {
  const s = { ...fresh(), ...saved };
  if (!saved.sv) { s.sv = 4; s.step = saved.step > 0 ? saved.step + 1 : 0; }
  s.targets = saved.targets.map((t) => ({ ...newTarget(), ...t, facts: [0, 1, 2].map((i) => ({ ...newFact(), ...(t.facts?.[i] || {}) })) }));
  s.exps = (saved.exps?.length ? saved.exps : [newExp()]).map((e) => ({ ...newExp(), ...e }));
  s.cur = Math.min(Math.max(0, s.cur | 0), s.targets.length - 1);
  s.step = Math.min(Math.max(0, s.step | 0), FINAL);
  return s;
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 2 && Array.isArray(saved.targets) && saved.targets.length) return upgrade(saved);
    const old = JSON.parse(localStorage.getItem('d2-writing-guide.v1'));
    if (old?.fields) {
      const s = fresh();
      Object.assign(s.targets[0], { school: old.fields.school || '', dept: old.fields.department || '' });
      s.targets[0].cat = D2.guessCat(s.targets[0].dept);
      if (D2.vocs[old.fields.vocDepartment]) s.voc = old.fields.vocDepartment;
      return s;
    }
  } catch {}
  return fresh();
}
let S = load();
let mine = null; // 試用範例時，暫存學生自己的稿
let demo = false;
const ui = { pick: {}, digIds: null, digLast: '' };
let saveTimer = 0;

function write() {
  saveTimer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    $('#save-status').textContent = '已自動儲存在這台裝置的瀏覽器';
  } catch {
    $('#save-status').textContent = '這個瀏覽器無法儲存，請記得複製或下載。';
  }
}
function save() {
  if (demo) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 250);
}
function flush() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  write();
}

const T = () => S.targets[S.cur];
const vocName = () => (S.voc === '其他' ? S.vocOther.trim() : S.voc) || '高職';
const vocInfo = () => D2.vocs[S.voc] || null;
const CAT_FAM = { mech: 'work', ee: 'work', info: 'biz', biz: 'biz', acc: 'biz', design: 'biz', lang: 'lang', hosp: 'lang' };
const digFamily = () => vocInfo()?.family || CAT_FAM[T().cat] || '';
const family = () => digFamily() || 'work';
const cat = () => D2.cats[T().cat] || D2.cats.other;
const targetName = (t = T()) => [t.school, t.dept].filter(Boolean).join(' ') || '（尚未填校系）';
const hasText = (e) => BEATS.some((k) => e[k].trim());
const usedExps = (t = T()) => S.exps.filter((e) => !t.off.includes(e.id));
// 舊草稿沒有選故事線／寫法，用跟舊版一樣的順序，內容不會變
const shapeOf = (e) => D2.shapes[e.shape] || (hasText(e) ? D2.shapes.fail : null);
const motOf = (t = T()) => D2.motShapes[t.motShape] || (MOTS.some((k) => t[k].trim()) ? D2.motShapes.scene : null);
const planOf = (t = T()) => D2.planShapes[t.planShape] || (PLANS.some((k) => t[k].trim()) ? D2.planShapes.time : null);

/* ---------- 工具 ---------- */
const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const br = (v) => esc(v).replace(/\n/g, '<br>');
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const btn = (act, label, cls = 'outline', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const blanks = (text) => (String(text).match(/＿＿/g) || []).length;
const norm = (s) => String(s).replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
const count = (s) => String(s).replace(/\s/g, '').length;
const short = (s, n = 40) => (s.length > n ? s.slice(0, n) + '…' : s);
const quote = (s, n) => `「${short(s.trim().replace(/。$/, ''), n).replace(/「/g, '『').replace(/」/g, '』')}」`;
const sentences = (text) => (String(text).match(/[^。！？!?\n]+[。！？!?]*[」』”]?/g) || []).map((s) => s.trim()).filter(Boolean);
const fillVars = (s) => s.replaceAll('{school}', T().school.trim() || '這所學校').replaceAll('{dept}', T().dept.trim() || '想念的系');
const searchUrl = () => 'https://www.google.com/search?q=' + encodeURIComponent(`${T().school} ${T().dept} 課程地圖`.trim());
function grams(text, n) {
  const s = norm(text);
  const set = new Set();
  for (let i = 0; i + n <= s.length; i++) set.add(s.slice(i, i + n));
  return set;
}
const overlap = (a, b) => { let n = 0; a.forEach((x) => { if (b.has(x)) n += 1; }); return n; };

// 欄位路徑：t.spark、e0.scene、f1.q（對照表）、d.fail（素材）、r.cert（簡表）、core
function slot(path) {
  const [scope, key] = path.split('.');
  if (!key) return [S, scope];
  if (scope === 't') return [T(), key];
  if (scope === 'r') return [S.resume, key];
  if (scope === 'd') { S.dig[key] = S.dig[key] || { n: '', r: '', p: '' }; return [S.dig[key], 'n']; }
  return [(scope[0] === 'f' ? T().facts : S.exps)[Number(scope.slice(1))], key];
}
const getPath = (path) => { const [o, k] = slot(path); return o?.[k] ?? ''; };
const setPath = (path, value) => { const [o, k] = slot(path); if (o) o[k] = value; };

/* ---------- GoTech 指引解析 ---------- */
const bareLen = (line) => line.replace(/[（(].*?[)）]|[\s：:、\d.．]/g, '').length;
function parseGuide(text) {
  const out = { sample: !String(text || '').trim(), sections: [[], [], []] };
  const general = [];
  let idx = -1;
  for (let line of String(text || '').split(/\n+/)) {
    line = line.trim();
    if (!line) continue;
    const head = /學習歷程反思/.test(line) ? 0 : /就讀動機/.test(line) ? 1 : /未來學習計畫|生涯規劃/.test(line) ? 2 : -1;
    // 有些系會在標題底下把標題再寫一次並加上說明，第二次要當成內容
    if (head >= 0 && head !== idx && bareLen(line) <= 14) { idx = head; continue; }
    if (/^D-?2|^學習歷程自述$/.test(line)) continue;
    (idx >= 0 ? out.sections[idx] : general).push(line);
  }
  if (out.sections.every((s) => !s.length) && general.length) out.sections = [general, general, general];
  return out;
}
const boilerGrams = grams(D2.boiler.join('。'), 3);
// 少見題：跟多數系共用的題目不像，而且問的是特質、差異、系所特色這類東西
function isSpecial(line) {
  if (!D2.rareAsk.test(line)) return false;
  const g = grams(line, 3);
  return overlap(g, boilerGrams) / g.size < 0.5;
}
const noNeed = (i, guide = parseGuide(T().guide)) => guide.sections[i].length > 0 && guide.sections[i].every((l) => /^(本系)?(無需|無須|不需|毋須|免)(要)?(繳交|繳|提供|附|寫)/.test(l));
const pickOne = (guide) => guide.sections.flat().some((l) => /擇要|擇優/.test(l));
function topicsFor(i, guide = parseGuide(T().guide)) {
  const text = guide.sections[i].join('\n');
  return { own: Boolean(text), list: D2.topics[i].filter((x) => (text ? x.re.test(text) : x.share)) };
}

/* ---------- 罐頭句、細節、相似度 ---------- */
function scanCanned(text, sec) {
  const list = sentences(text);
  const hits = [];
  for (const c of D2.canned) {
    if (c.only !== undefined && sec !== undefined && c.only !== sec) continue;
    const found = [];
    for (const s of list) {
      const m = s.match(c.re);
      if (m && !(c.unless && c.unless.test(s))) found.push({ tag: c.tag, ask: c.ask, sentence: s, word: m[0], at: list.indexOf(s) });
    }
    if (found.length >= (c.min || 1)) hits.push(...(c.min ? found.slice(0, 1) : found));
  }
  // 同一句只提醒一次，照出現順序排
  const seen = new Set();
  return hits.filter((h) => !seen.has(h.sentence) && seen.add(h.sentence)).sort((a, b) => a.at - b.at);
}
// 「第一次」「一張紙」「高二分組」「十分重要」不算數字；「八分鐘」「二十一次」「兩百份」「19.9」才算
const UNITS = '次個張支分元塊天週周秒人頁筆句杯組節圈遍倍趟箱條片顆粒包盒袋瓶桶碗盤桌場份'; // 也可以接在「半」後面
const MORE_UNITS = '位名項種件本篇題間家台臺首根棒隻雙枝把套堂道則部座幅輛刀';
const LONG_UNITS = '小時|公[分尺斤里克升]|毫米|度(?!過|假)|門課|通電話';
const NUMBER = new RegExp(`\\d|半(?:[${UNITS}]|${LONG_UNITS})|(?:[二兩三四五六七八九十百千]|萬(?!一))[一二兩三四五六七八九十百千萬]*[多幾餘來]?(?:[${UNITS}${MORE_UNITS}]|${LONG_UNITS})`);
const NOT_NUMBER = new RegExp(`第\\s*[\\d一二三四五六七八九十百]+|(?:[高國][一二三]|[大專小][一二三四五六])(?!倍|${LONG_UNITS})|百分之?百|萬分(?!之)|三分鐘熱度`, 'g');
const hasNumber = (s) => NUMBER.test(s.replace(NOT_NUMBER, '，')
  .replace(/([二兩三四五六七八九十百]?)(十分(?!鐘|之)|四周)/g, (m, before) => (before ? m : '，')));
const DETAIL = [
  ['數字', { test: hasNumber }],
  ['人物', /老師|師傅|同學|學長|學姊|學姐|學弟|學妹|組員|隊友|教練|監評|外師|阿姨|叔叔|伯伯|客人|店長|老闆|同事|爸|媽|阿公|阿嬤|奶奶|爺爺|哥|姊|弟|妹/],
  ['原話', /「[^」]*[你我他她嗎吧呢啊了？！，][^」]*」|[“"][A-Za-z][^”"]*[”"]/],
  ['時間', /那天|那一天|當天|早上|中午|下午|晚上|午休|放學|下課|高一|高二|高三|國中|寒假|暑假|月底|段考|期中|期末|開學前|第.{1,3}[次天週節]|\d+\s*月|星期|隔天|前一天/],
];
const detailsIn = (text) => DETAIL.filter(([, re]) => re.test(text)).map(([k]) => k);

function ownNames(t) {
  const g = D2.schools[schoolGroup(t.school)] || [];
  const dept = t.dept.trim();
  return [t.school.trim(), ...g.map((n) => `國立${n}`), ...g, dept, dept.replace(/[（(].*$/, '').trim(), dept.replace(/系.*$/, '系')].filter((x) => x && x.length > 2).sort((a, b) => b.length - a.length);
}
const strip = (text, names) => names.reduce((s, n) => s.replaceAll(n, '。'), String(text));
function schoolGroup(name) {
  return name ? D2.schools.findIndex((g) => g.some((n) => name.includes(n))) : -1;
}
// 先比對長校名，「南台科大」才不會被當成「台科大」
const schoolNames = D2.schools.flatMap((g, i) => g.map((n) => [n, i])).sort((a, b) => b[0].length - a[0].length);
function schoolsIn(text) {
  const found = new Set();
  let rest = text;
  for (const [n, i] of schoolNames) if (rest.includes(n)) { found.add(i); rest = rest.replaceAll(n, '■'); }
  return found;
}
// 抄範例只比「別人的故事」。網站給的開頭和小標、「」裡的課名、證照全名、英文字，學生寫一樣很正常，先拿掉
const siteWords = [];
JSON.stringify(D2, (k, v) => { if (/^(start|planStarts|heads)$/.test(k)) siteWords.push(...v.map(norm)); return v; });
const siteRe = new RegExp(siteWords.filter((s) => s.length > 3).sort((a, b) => b.length - a.length).join('|'));
const storyGrams = (text, n) => new Set(sentences(text.replace(/「[^」]{2,14}」|[\u4e00-\u9fff]{2,16}[甲乙丙]級(檢定)?|[A-Za-z]+/g, '。'))
  .flatMap((s) => norm(s).split(siteRe)).flatMap((s) => [...grams(s, n)]));
const COPY_RUN = 15; // 整句照抄：連續 15 個字一樣。再短會碰到誰都會寫的話，像「我也考慮過財務金融系，因為」
const COPY_PART = 0.2; // 抄來改幾個字：整段有兩成和同一篇範例一樣。自己寫的稿實測都不到一成
// 罐頭版對照不用比，scanCanned 會提醒
const sampleRuns = storyGrams([...D2.examples.flatMap((e) => [e.core, ...e.sections]), ...Object.values(D2.contrast).flatMap((g) => Object.values(g).map((c) => c.good))].join('\n'), COPY_RUN);
const sampleParts = D2.examples.flatMap((e) => e.sections.map((s) => storyGrams(s, 4)));
function copiedFrom(text, t) {
  const list = sentences(strip(text, ownNames(t)));
  const same = list.find((s) => overlap(storyGrams(s, COPY_RUN), sampleRuns));
  if (same) return same;
  const own = storyGrams(text, 4);
  const from = own.size < 40 ? null : sampleParts.find((g) => overlap(own, g) / own.size > COPY_PART);
  const like = (s) => overlap(storyGrams(s, 4), from);
  return from ? list.sort((a, b) => like(b) - like(a))[0] : '';
}
const draftOf = (t, i) => (t.skip[i] ? '' : t.edited[i] ? t.drafts[i] : compose(t)[i]);
function twinTarget(t, i) {
  let best = null;
  const a = grams(strip(draftOf(t, i), [...ownNames(t), '貴系', '貴校']), 4);
  if (a.size < 40) return null;
  for (const o of S.targets) {
    if (o === t) continue;
    const b = grams(strip(draftOf(o, i), [...ownNames(o), '貴系', '貴校']), 4);
    if (b.size < 40) continue;
    const r = overlap(a, b) / Math.min(a.size, b.size);
    if (r > 0.7 && r > (best?.r || 0)) best = { r, name: targetName(o) };
  }
  return best;
}

/* ---------- 共用元件 ---------- */
function targetBar(note = '') {
  const picker = S.targets.length > 1
    ? `<select data-change="switch-target" aria-label="切換志願">${S.targets.map((t, i) => `<option value="${i}" ${i === S.cur ? 'selected' : ''}>${esc(targetName(t))}</option>`).join('')}</select>`
    : `<b>${esc(targetName())}</b>`;
  return `<div class="target-bar"><span class="tb-label">正在寫</span>${picker}
    <button type="button" class="link-btn" data-act="goto" data-step="0">修改校系</button>
    ${note ? `<p class="bar-note">${esc(note)}</p>` : ''}</div>`;
}
const navButtons = (next) => `<div class="nav">${S.step ? btn('back', '← 上一步') : '<span></span>'}${next ? btn('next', next, 'primary') : ''}</div>`;

// 選一種講法：選好後收起來，只留「換一種」
function picker(id, act, items, cur, { suggest = '', extra = '' } = {}) {
  if (cur && !ui.pick[id]) {
    const it = items.find(([k]) => k === cur);
    return `<div class="picked"><span><b>${esc(it[1])}</b>　${esc(it[2])}</span><button type="button" class="link-btn" data-act="repick" data-v="${id}">換一種</button></div>`;
  }
  return `<div class="picks" role="group">${items.map(([k, name, desc]) => `<button type="button" class="pick" data-act="${act}" data-v="${k}" ${extra} aria-pressed="${k === cur}"><b>${esc(name)}${k === suggest ? '<span class="pill">建議</span>' : ''}</b><span>${esc(desc)}</span></button>`).join('')}</div>`;
}
const listOf = (obj) => Object.entries(obj).map(([k, v]) => [k, v.name, v.desc]);

function card(path, q, num, { plan = false, start = q.start, pill = '', extra = '' } = {}) {
  const value = getPath(path);
  const title = fillVars(q.t);
  return `<section class="q" data-card="${path}">
    <div class="q-head"><span class="q-num">${num}</span><h4>${esc(title)}${q.optional ? ' <span class="muted small">可以不寫</span>' : ''}</h4>${pill ? `<span class="pill">${esc(pill)}</span>` : ''}</div>
    ${q.help ? `<p class="q-help">${esc(fillVars(q.help))}</p>` : ''}
    <ul class="asks">${q.ask.map((a) => `<li>${esc(fillVars(a))}</li>`).join('')}</ul>
    ${extra}
    <textarea data-path="${path}" rows="${plan ? 5 : 4}" aria-label="${esc(title)}" placeholder="${plan ? '一行寫一件事。' : '想到什麼先寫什麼，之後再修。'}">${esc(value)}</textarea>
    <div class="tags starts" data-starts="${path}" ${value.trim() && !plan ? 'hidden' : ''}><span class="tag-note">${plan ? '加一行' : '不知道怎麼開頭？'}</span>${start.map((s) => `<button type="button" class="tag" data-act="start" data-path="${path}" data-text="${esc(s)}">${esc(s)}${plan ? '' : '……'}</button>`).join('')}</div>
    <p class="live" data-live="${path}">${liveNote(path, value)}</p>
  </section>`;
}
function liveNote(path, value) {
  const text = value.trim();
  if (!text) return '';
  if (path === 'core') {
    const m = text.match(D2.adjectives);
    return m ? `<span class="can">「${esc(m[0])}」是形容詞，很多人都能用。</span>換成動作：遇到什麼事，你會先做什麼？` : '<span class="ok">✓ 後面每一步都會提醒你這句話</span>';
  }
  if (path.endsWith('.title')) return D2.genericTitle.test(text) ? '<span class="can">這個標題誰都能用。</span>從故事裡挑一樣東西、一個數字或一句話。' : '';
  const n = blanks(text);
  if (n) return `<span class="can">還有 ${n} 個＿＿要填</span><button type="button" class="link-btn" data-act="next-blank" data-path="${path}">跳到空格</button>`;
  const key = path.split('.')[1];
  const hit = scanCanned(text, PLANS.includes(key) ? 2 : MOTS.includes(key) ? 1 : 0)[0];
  if (hit) return `<span class="can">「${esc(short(hit.word, 18))}」很多人都會寫。</span>${esc(hit.ask)}`;
  const has = detailsIn(text);
  if (has.length) return `<span class="ok">✓ 有${has.join('、')}</span>`;
  return text.length > 20 ? '再加一個細節：數字、時間，或誰說的一句話。' : '';
}
function contrastBox(kind, open) {
  const fromCat = { mech: '機械科', ee: '配管科', info: '資料處理科', design: '資料處理科', acc: '會計事務科', lang: '應用英語科', hosp: '應用英語科' }[T().cat] || '商業經營科';
  const c = kind === 'reflection' ? D2.contrast.reflection[S.voc] || D2.contrast.reflection[fromCat] : D2.contrast[kind][family()];
  return `<details class="contrast" ${open ? 'open' : ''}><summary>先看差別：罐頭版和個人版</summary>
    <div class="vs"><div class="vs-bad"><b>罐頭版</b><p>${esc(c.bad)}</p></div><div class="vs-good"><b>個人版</b><p>${esc(c.good)}</p></div></div>
    <ul class="plain small">${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>`;
}
function skipBox(i, foot = false) {
  const t = T();
  const need = noNeed(i);
  // 手機上側欄排在最下面，所以把指引另外放在題目上方（電腦上不顯示這一份）
  const guide = `<details class="narrow-only"><summary>這個系會問什麼？</summary>${guideCard(i)}</details>`;
  const box = `<label class="tick skip${need && !t.skip[i] ? ' want' : ''}"><input type="checkbox" data-skip="${i}" ${t.skip[i] ? 'checked' : ''}><span>這個系不用繳這一段<span class="muted">${need ? '（指引寫「無需繳交」，可以勾選）' : '（指引寫「無需繳交」才勾）'}</span></span></label>`;
  // 只有少數系不用繳：平常把選項放頁尾，指引寫了或已經勾選才放最上面
  const onTop = need || t.skip[i];
  if (foot) return onTop ? '' : box;
  return `${guide}${onTop ? box : ''}
    ${t.skip[i] ? '<p class="hint">這一段不會放進完成稿。寫過的內容還留著，取消勾選就會回來。</p>' : ''}`;
}
function recall(rows) {
  const list = rows.filter(([, v]) => v && v.trim());
  if (!list.length) return '';
  return `<div class="recall"><b>你寫過的，可以接著用</b><ul class="plain">${list.map(([k, v]) => `<li><span class="muted">${esc(k)}</span> ${esc(short(v.trim(), 90))}</li>`).join('')}</ul></div>`;
}

/* ---------- 頁面：0 我與目標 ---------- */
function pageTarget() {
  const vocs = [...Object.keys(D2.vocs), '其他'];
  const t = T();
  return `<section class="panel">
      <h3 class="panel-title"><span class="dot">1</span>我的高職科別</h3>
      <div class="chips big">${vocs.map((v) => `<button type="button" class="chip" data-act="voc" data-v="${v}" aria-pressed="${S.voc === v}">${v}</button>`).join('')}</div>
      ${S.voc === '其他' ? `<label class="field"><span>科別名稱</span><input data-path="vocOther" value="${esc(S.vocOther)}" placeholder="例如：電機科"></label>` : ''}
    </section>
    <section class="panel">
      <h3 class="panel-title"><span class="dot">2</span>我想申請的校系</h3>
      ${targetTabs()}
      <div class="two">
        <label class="field"><span>學校</span><input data-path="t.school" value="${esc(t.school)}" placeholder="例如：國立勤益科技大學" autocomplete="off"></label>
        <label class="field"><span>科系（組）</span><input data-path="t.dept" value="${esc(t.dept)}" placeholder="例如：智慧自動化工程系" autocomplete="off"></label>
      </div>
      <div class="field"><span>科系類型 <span class="muted">（依系名自動判斷，不對可以改）</span></span>
        <div class="chips" id="cat-chips">${catChips()}</div></div>
      <p class="hint">反思的故事所有志願共用；動機和計畫，每個志願要分開寫。</p>
    </section>
    <section class="panel gotech">
      <h3 class="panel-title"><span class="dot">3</span>到 GoTech 查這個系想看什麼</h3>
      <ol class="howto">
        <li>打開 ${ext(D2.links.gotech, 'GoTech 備審資料準備指引查詢平台')}，選「四技二專甄選入學」和你申請的學年度。</li>
        <li>找到 <b id="gotech-name">${esc(targetName())}</b>，打開它的「備審資料準備指引」。</li>
        <li>找到「<b>D-2 學習歷程自述</b>」那一格，把整段說明複製貼到下面。</li>
      </ol>
      <div class="actions">${btn('open-gotech', '開啟 GoTech ↗', 'primary')}${btn('search-dept', '搜尋這個系的課程地圖 ↗')}</div>
      <label class="field"><span>貼上這個系的 D-2 準備指引 <span class="muted">（沒貼也可以先寫）</span></span>
        <textarea data-path="t.guide" rows="6" placeholder="高中階段的學習歷程反思&#10;1. ……&#10;我的就讀動機&#10;1. ……&#10;未來學習計畫與生涯規劃&#10;1. ……">${esc(t.guide)}</textarea></label>
      <div id="guide-preview">${guidePreview()}</div>
    </section>
    ${navButtons('下一步：挖素材 →')}`;
}
function targetTabs() {
  return `<div class="target-tabs">${S.targets.map((t, i) => `<button type="button" class="ttab" data-act="pick-target" data-i="${i}" aria-pressed="${i === S.cur}">${esc([t.school.replace(/^國立/, ''), t.dept].filter(Boolean).join(' ') || `志願 ${i + 1}`)}</button>`).join('')}
    ${S.targets.length < MAX_TARGETS ? '<button type="button" class="ttab add" data-act="add-target">＋ 新增志願</button>' : ''}
    ${S.targets.length > 1 ? '<button type="button" class="link-btn danger" data-act="del-target">刪除這個志願</button>' : ''}</div>`;
}
function catChips() {
  return Object.entries(D2.cats).map(([k, c]) => `<button type="button" class="chip small" data-act="cat" data-v="${k}" aria-pressed="${T().cat === k}">${esc(c.name)}</button>`).join('');
}
const guideLine = (l, more = '') => `<li${isSpecial(l) ? ' class="special"' : ''}>${isSpecial(l) ? '<span class="pill star">少見題</span>' : ''}${esc(l)}${more}</li>`;
function guidePreview() {
  const g = parseGuide(T().guide);
  if (g.sample) {
    return `<div class="guide-box sample"><p class="guide-state">還沒貼上本系指引，後面先用多數系常問的題目。</p>
      ${SECTION_TITLES.map((title, i) => `<p class="guide-sec"><b>${title}</b><br>${D2.topics[i].filter((x) => x.share).slice(0, 4).map((x) => `${x.label}（${x.share}%）`).join('、')}</p>`).join('')}
      <p class="small muted">% 是有多少比例的系會問。來源：${D2.topicNote}。</p></div>`;
  }
  const special = g.sections.flat().filter(isSpecial).length;
  return `<div class="guide-box"><p class="guide-state">✓ 已讀取本系指引，寫每一段時都會顯示在旁邊。</p>
    ${special ? `<p>標「少見題」的有 ${special} 題：多數系不會問，代表這個系在意，記得回答。</p>` : ''}
    ${pickOne(g) ? '<p>這個系寫「擇要說明」：挑最有故事的一兩題寫深一點，不用每題都答。</p>' : ''}
    ${SECTION_TITLES.map((title, i) => (g.sections[i].length ? `<div class="guide-sec"><b>${title}</b>${noNeed(i, g) ? '　<span class="pill">不用繳</span>' : ''}<ul class="plain">${g.sections[i].map((l) => guideLine(l)).join('')}</ul></div>` : '')).join('')}
  </div>`;
}

/* ---------- 頁面：1 挖素材 ---------- */
// 用每個學生自己的種子洗牌：全班打開網站，看到的題目順序都不一樣
function shuffled(list) {
  const a = [...list];
  let x = (S.seed % 2147483646) + 1;
  const rnd = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
  for (let i = 0; i < 5; i++) rnd();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function digOrder() {
  const all = shuffled(D2.dig);
  const own = all.filter((d) => d.fam && d.fam === digFamily() && (!d.voc || d.voc === S.voc));
  const common = all.filter((d) => !d.fam);
  const out = [];
  while (own.length || common.length) out.push(...common.splice(0, 2), ...own.splice(0, 1));
  return out.map((d) => d.id);
}
const digInfo = (id) => D2.dig.find((d) => d.id === id) || { id, q: '我自己想到的一件事', tip: '什麼時候、在哪裡、發生了什麼？一句話就好。', shape: '' };
const hasNote = (id) => Boolean(S.dig[id]?.n?.trim());
function digNotes() {
  const weak = (x) => (!x.p || x.p === '沒有' ? 1 : 0);
  return Object.keys(S.dig).filter(hasNote).map((id) => ({ ...digInfo(id), ...S.dig[id] })).sort((a, b) => (a.r || 2.5) - (b.r || 2.5) || weak(a) - weak(b));
}
function digBatch(next = false) {
  const order = digOrder();
  const at = next ? order.indexOf(ui.digLast) + 1 : 0;
  const open = [...order.slice(at), ...order.slice(0, at)].filter((id) => !hasNote(id)).slice(0, DIG_BATCH);
  ui.digLast = open[open.length - 1] || '';
  ui.digIds = [...Object.keys(S.dig).filter(hasNote), ...open];
  return open;
}
function digCard(id) {
  const d = digInfo(id);
  const x = S.dig[id] || {};
  return `<section class="q dig" data-dig="${id}">
    <div class="q-head"><h4>${esc(d.q)}</h4></div><p class="q-help">${esc(d.tip)}</p>
    <textarea data-path="d.${id}" rows="2" aria-label="${esc(d.q)}" placeholder="用一句話記下來。沒感覺就跳過。">${esc(x.n || '')}</textarea>
    <div class="rates" ${hasNote(id) ? '' : 'hidden'}>${digRates(id)}</div>
  </section>`;
}
function digRates(id) {
  const x = S.dig[id] || {};
  return `<div class="rate"><span>全班有幾個人也寫得出這一句？</span><div class="chips">${D2.rarity.map(([v, name]) => `<button type="button" class="chip small" data-act="rate" data-id="${id}" data-v="${v}" aria-pressed="${x.r === v}">${name}</button>`).join('')}</div></div>
    <div class="rate"><span>有什麼可以證明？</span><div class="chips">${D2.proofs.map((v) => `<button type="button" class="chip small" data-act="proof" data-id="${id}" data-v="${v}" aria-pressed="${x.p === v}">${v}</button>`).join('')}</div></div>
    ${x.r === '3' ? '<p class="live"><span class="can">再縮小一點：</span>是哪一天？你看到、聽到什麼？改到只剩你寫得出來。</p>' : ''}`;
}
function pageDig() {
  if (!ui.digIds) digBatch();
  const courses = vocInfo()?.materials;
  const others = D2.examples.filter((e) => e.voc !== S.voc).slice(0, 3);
  return `<p class="hint callout">想不起來？翻一下手機相簿、實習報告、考卷和群組對話。${courses ? `也可以想想這些課：${esc(courses.join('、'))}（${ext(D2.links.coursePlan, '草屯商工課程計畫')}）。` : ''}</p>
    <div id="dig-cards">${ui.digIds.map(digCard).join('')}</div>
    <div class="actions center">${btn('dig-more', '換一批問題')}${btn('dig-own', '＋ 我自己想到一件')}</div>
    <section class="panel" id="dig-picks">${picksPanel()}</section>
    <section class="panel">
      <h3 class="panel-title">用一句話寫出我的主線</h3>
      <p class="hint">把記下的事排在一起看：每一次，你都會先做什麼？三段自述都圍著這句話寫，讀的人才記得住你。</p>
      <textarea data-path="core" rows="2" aria-label="我的主線" placeholder="遇到什麼事的時候，我會先做什麼">${esc(S.core)}</textarea>
      <p class="live" data-live="core">${liveNote('core', S.core)}</p>
      <p class="small muted">別人的主線：${others.map((e) => `「${esc(e.core)}」`).join('')}。現在寫不出來沒關係，寫完反思再回來。</p>
    </section>
    ${navButtons('下一步：學習歷程反思 →')}`;
}
function picksPanel() {
  const notes = digNotes();
  const head = `<h3 class="panel-title">挑一兩件來寫</h3>`;
  if (!notes.length) return `${head}<p class="hint">你記下的事會排在這裡。先回答三、四題，再回來挑。</p>`;
  return `${head}<p class="hint">先挑「只有我」的。沒得獎也可以，寫得出細節比較重要。</p>
    <ul class="notes">${notes.map((x) => {
      const used = S.exps.some((e) => e.from === x.id);
      const rare = D2.rarity.find(([v]) => v === x.r)?.[1];
      return `<li><p>${esc(x.n)}</p><div class="note-foot">${rare ? `<span class="pill${x.r === '1' ? ' star' : ''}">${rare}</span>` : ''}${x.p && x.p !== '沒有' ? `<span class="pill">${esc(x.p)}</span>` : ''}
        ${x.use ? `<span class="small muted">會用在${x.use === 'plan' ? '未來計畫' : '就讀動機'}</span>` : ''}
        ${x.use === 'motivation' ? '' : used ? '<span class="ok small">✓ 已放進反思</span>' : btn('pick-note', '寫這件', 'outline small', `data-id="${x.id}"`)}</div></li>`;
    }).join('')}</ul><p class="feedback small" id="pick-feedback" role="status"></p>`;
}
function useNote(n, id) {
  const e = S.exps[n];
  const d = digInfo(id);
  e.from = id;
  e.material = S.dig[id].n.trim();
  if (!hasText(e) && d.shape) e.shape = d.shape;
}

/* ---------- 頁面：2 反思 ---------- */
function pageReflection() {
  const t = T();
  const body = () => `${contrastBox('reflection', !S.exps.some(hasText))}
    ${S.exps.map(expBlock).join('')}
    ${S.exps.length < MAX_EXPS ? `<div class="actions center">${btn('add-exp', '＋ 再寫一個故事（最多 3 個）')}</div>` : ''}
    ${S.exps.some(shapeOf) ? `<section class="exp link-exp"><div class="exp-head"><h3>把故事交給就讀動機</h3></div>${card('t.link', D2.link, '★')}</section>` : ''}`;
  return `${targetBar('一兩個故事寫得深，比列出十件事好。故事所有志願共用。')}${skipBox(0)}${t.skip[0] ? '' : body()}${skipBox(0, true)}${navButtons('下一步：就讀動機 →')}`;
}
function expBlock(e, n) {
  const shape = shapeOf(e);
  const key = D2.shapes[e.shape] ? e.shape : shape ? 'fail' : '';
  const notes = digNotes().filter((x) => x.use !== 'motivation');
  return `<section class="exp" data-exp="${n}">
    <div class="exp-head"><h3>故事 ${n + 1}</h3>
      ${S.exps.length > 1 ? `<button type="button" class="link-btn danger" data-act="del-exp" data-i="${n}">刪除這個故事</button>` : ''}</div>
    <div class="field"><span>寫哪一件事？</span>
      ${notes.length ? `<div class="chips">${notes.map((x) => `<button type="button" class="chip small" data-act="use-note" data-i="${n}" data-id="${x.id}" aria-pressed="${e.from === x.id}">${esc(short(x.n.trim(), 22))}</button>`).join('')}</div>` : `<p class="hint">還沒有素材。<button type="button" class="link-btn" data-act="goto" data-step="1">先回去挖素材</button>，會比較好寫。</p>`}
      <input data-path="e${n}.material" value="${esc(e.material)}" aria-label="這個故事要寫的事" placeholder="小一點：寫「哪一次」，不要寫整個學期"></div>
    <div class="field"><span>用哪一條故事線講？</span>
      ${picker(`e${n}`, 'shape', listOf(D2.shapes), key, { suggest: digInfo(e.from).shape, extra: `data-i="${n}"` })}</div>
    ${shape ? `${shape.beats.map((b, i) => card(`e${n}.${b.k}`, b, i + 1)).join('')}${expMeta(e, n, shape)}` : ''}
  </section>`;
}
function expMeta(e, n, shape) {
  const leads = D2.leads.filter(([k]) => !k || shape.beats[0].k !== k);
  const many = S.targets.length > 1 && S.exps.length > 1;
  return `<section class="q">
    <p class="bar" data-bar="${n}">${detailBar(e)}</p>
    <label class="field"><span>幫這個故事取小標題 <span class="muted">可以不寫</span></span><input data-path="e${n}.title" value="${esc(e.title)}" placeholder="故事裡的一樣東西、一個數字或一句話"></label>
    <p class="live" data-live="e${n}.title">${liveNote(`e${n}.title`, e.title)}</p>
    <div class="field"><span>從哪裡開始講？</span><div class="chips">${leads.map(([k, name]) => `<button type="button" class="chip small" data-act="lead" data-i="${n}" data-v="${k}" aria-pressed="${(e.lead || '') === k}">${name}</button>`).join('')}</div>
      ${e.lead ? '<p class="small muted">順序換了，最後一步記得把接不起來的地方改順。</p>' : ''}</div>
    ${many ? `<label class="tick"><input type="checkbox" data-use="${e.id}" ${T().off.includes(e.id) ? '' : 'checked'}><span>申請「${esc(targetName())}」要用這個故事</span></label>` : ''}
  </section>`;
}
function detailBar(e) {
  const has = detailsIn(BEATS.map((k) => e[k]).join('。'));
  return `<b>這個故事的細節</b>${DETAIL.map(([k]) => `<span class="${has.includes(k) ? 'ok' : 'muted'}">${has.includes(k) ? '✓' : '○'} ${k}</span>`).join('')}`;
}

/* ---------- 頁面：3 動機 ---------- */
function isSwitch(t = T()) {
  const near = D2.nearCats[vocInfo()?.family];
  return Boolean(near && t.cat && t.cat !== 'other' && !near.includes(t.cat));
}
function pageMotivation() {
  const t = T();
  const ms = motOf(t);
  const key = D2.motShapes[t.motShape] ? t.motShape : ms ? 'scene' : '';
  const topics = topicsFor(1);
  const pillFor = (k) => {
    const x = topics.list.find((o) => o.card === k);
    return !x ? '' : topics.own ? '這個系有問' : `${x.share}% 的系會問`;
  };
  const body = () => `${contrastBox('motivation', !ms)}
    ${recall([['主線', S.core], ...usedExps(t).map((e) => ['故事的結尾', e.gain]), ['還考慮過', S.dig.other?.n]])}
    ${isSwitch(t) ? `<p class="hint callout">你念${esc(vocName())}，想申請「${esc(t.dept)}」，教授多半會問為什麼換方向。可以選「換跑道」的寫法，把理由先說清楚。</p>` : ''}
    <div class="field"><span>從哪裡寫起？</span>${picker('mot', 'mot-shape', listOf(D2.motShapes), key, { suggest: isSwitch(t) ? 'change' : '' })}</div>
    ${ms ? ms.order.map((k, i) => card(`t.${k}`, { ...D2.motivation[k], ...(ms.over?.[k] || {}) }, i + 1, { pill: pillFor(k), extra: D2.motivation[k].facts ? factsTable() : '' })).join('') : ''}`;
  return `${targetBar()}${skipBox(1)}${t.skip[1] ? '' : body()}${skipBox(1, true)}${navButtons('下一步：未來計畫 →')}`;
}
function factsTable() {
  const courses = cat().courses;
  return `<div class="facts">${T().facts.map((f, i) => `<div class="fact-row">${D2.factCols.map(([k, name, ph]) => `<label><span>${name}</span><input data-path="f${i}.${k}" value="${esc(f[k])}" placeholder="${ph}"></label>`).join('')}</div>`).join('')}</div>
    <p class="small muted">${ext(searchUrl(), '搜尋這個系的課程地圖 ↗')}${courses.length ? `　可以找找看有沒有：${esc(courses.join('、'))}。課名以系網寫的為準。` : ''}</p>`;
}

/* ---------- 頁面：4 計畫 ---------- */
function pagePlan() {
  const t = T();
  const ps = planOf(t);
  const key = D2.planShapes[t.planShape] ? t.planShape : ps ? 'time' : '';
  const body = () => `${contrastBox('plan', !ps)}
    ${recall([['還沒弄懂', S.dig.unfinished?.n], ...t.facts.map((f) => ['想弄懂', f.q]), ['主線', S.core]])}
    <div class="field"><span>計畫要怎麼排？</span>${picker('plan', 'plan-shape', listOf(D2.planShapes), key)}</div>
    ${ps ? `<p class="hint callout">每一行都問自己：什麼時候做？做什麼？做完手上會多出什麼東西？</p>${PLANS.map((k, i) => card(`t.${k}`, ps.cards[i], i + 1, { plan: true, start: ps.cards[i].start || D2.planStarts })).join('')}` : ''}`;
  return `${targetBar()}${skipBox(2)}${t.skip[2] ? '' : body()}${skipBox(2, true)}${navButtons('完成並檢查 →')}`;
}

/* ---------- 組稿 ---------- */
function sentence(text) {
  const s = String(text || '').trim().replace(/\s*\n+\s*/g, '');
  if (!s || /[。！？!?…][」』”）)]*$/.test(s)) return s;
  return s.replace(/[，、,；;：:]$/, '') + '。';
}
function storyText(e) {
  const order = (shapeOf(e) || D2.shapes.fail).beats.map((b) => b.k);
  if (order.includes(e.lead)) order.unshift(...order.splice(order.indexOf(e.lead), 1));
  const body = order.map((k) => sentence(e[k])).join('');
  const title = e.title.trim();
  return body && title ? `【${title}】\n${body}` : body;
}
function compose(t = T()) {
  const refl = [...usedExps(t).map(storyText), sentence(t.link)].filter(Boolean).join('\n\n');
  const mot = (motOf(t) || D2.motShapes.scene).order.map((k) => sentence(t[k])).filter(Boolean).join('\n\n');
  const heads = (planOf(t) || D2.planShapes.time).heads;
  const plan = PLANS.map((k, i) => {
    const lines = String(t[k] || '').split('\n').map((l) => l.trim().replace(/^\d+[.、．]\s*/, '')).filter(Boolean);
    return lines.length ? `${heads[i]}\n${lines.map((l, j) => `${j + 1}. ${sentence(l)}`).join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
  return [refl, mot, plan];
}
function syncDrafts(t = T()) {
  const gen = compose(t);
  gen.forEach((text, i) => { if (!t.edited[i]) t.drafts[i] = text; });
  return gen;
}

/* ---------- 檢查 ---------- */
// 前後兩段有沒有共同的東西：比對兩字詞，扣掉校系名、課名、罐頭句，以及三份以上範例都有的常用詞
function pairs(text) {
  const set = new Set();
  (text.replace(/「[^」]{2,14}」/g, '。').match(/[\u4e00-\u9fff]+/g) || []).forEach((w) => { for (let i = 0; i + 2 <= w.length; i++) set.add(w.slice(i, i + 2)); });
  return set;
}
const commonPairs = (() => {
  const n = new Map();
  D2.examples.forEach((e) => pairs(e.sections.join('。')).forEach((g) => n.set(g, (n.get(g) || 0) + 1)));
  return new Set([...n].filter(([, c]) => c > 2).map(([g]) => g));
})();
function sharedBits(a, b, t) {
  const clean = (x) => pairs(sentences(strip(x, ownNames(t))).filter((s) => !scanCanned(s).length).join('。'));
  const y = clean(b);
  return [...clean(a)].filter((g) => y.has(g) && !commonPairs.has(g)).length;
}
function checks(t, i) {
  if (t.skip[i]) return [];
  const text = t.drafts[i] || '';
  const list = [];
  const add = (level, msg, hit) => list.push({ level, msg, hit });
  if (!text.trim()) {
    add('bad', noNeed(i, parseGuide(t.guide)) ? '指引寫這一段無需繳交。回到這一步勾選「不用繳」，這裡就不會再提醒。' : '這一段還是空的。');
    return list;
  }
  const n = blanks(text);
  if (n) add('bad', `還有 ${n} 個「＿＿」沒有填。`);
  const own = schoolGroup(t.school);
  const others = [...schoolsIn(text)].filter((g) => g !== own).map((g) => D2.schools[g][0]);
  if (others.length) add('warn', `文中提到「${others.join('、')}」。如果是從別校的稿改過來，記得改成${t.school ? `「${t.school}」` : '目前的學校'}；如果你真的想提到這所學校，可以忽略。`);
  const copied = demo ? '' : copiedFrom(text, t);
  if (copied) add('warn', '這句和網站的範例很像。範例是別人的故事，換成你自己的。', { sentence: copied });
  const twin = i && twinTarget(t, i);
  if (twin) add('warn', `這一段有 ${Math.round(twin.r * 100)}% 和「${twin.name}」一樣。兩個系教的東西不同，至少要換掉課名、你做過的準備和想弄懂的問題。`);

  if (i === 0) {
    const miss = DETAIL.map(([k]) => k).filter((k) => !detailsIn(text).includes(k));
    if (miss.length > 1) add('warn', `故事裡還沒有${miss.join('、')}。補上一兩個，畫面才會出來。`);
    usedExps(t).forEach((e) => {
      const empty = (shapeOf(e)?.beats || []).filter((b) => !e[b.k].trim());
      if (hasText(e) && empty.length && !t.edited[0]) add('tip', `故事還有 ${empty.length} 格沒寫：「${empty[0].t}」`);
      if (D2.genericTitle.test(e.title.trim())) add('tip', `小標題「${e.title.trim()}」誰都能用，換成故事裡的東西。`);
    });
  }
  if (i === 1) {
    const dept = t.dept.replace(/[（(].*$/, '').trim();
    if (dept && !text.includes(dept) && !/貴系|系上/.test(text)) add('warn', '沒有提到系名或「貴系」，看不出你為什麼選這個系。');
    if (!/「[^」]{2,16}」/.test(text)) add('warn', '還沒有寫出系上的課名或設備。到系網查一個，用「」框起來。');
    if (!t.edited[1] && !t.prep.trim()) add('warn', '還沒寫「為了念這個系，你已經做了什麼」。六成的系會問這題，也最看得出你跟別人不同。');
    if (!/原本|本來|也考慮|考慮過|改了?志願|而不是|沒有選|沒選/.test(text)) add('tip', '可以寫你還考慮過哪個系、為什麼沒選。有比較過，才像真的選擇。');
    if (count(text) > 80 && count(t.drafts[0]) > 80 && !t.skip[0] && sharedBits(t.drafts[0], text, t) < 2) add('tip', '動機和前面的故事好像沒有接起來。故事裡哪一個問題，讓你想念這個系？');
  }
  if (i === 2) {
    // 小標和編號「1. 」是網站加的，不算學生寫的數字
    const mine = strip(text, PLAN_HEADS).replace(/^\s*[(（]?\d+[)）.、．]\s*/gm, '');
    if (!hasNumber(mine) && !/\d|[一二兩三四五六七八九十]+(次|個|張|週|天|小時|分鐘|份|年)/.test(mine)) add('warn', '計畫裡沒有數字。加上時間、次數或數量，才看得出做到了沒有。');
    const before = `${t.drafts[0]}。${t.drafts[1]}`;
    if (count(text) > 60 && count(before) > 120 && sharedBits(before, text, t) < 3) add('warn', '計畫好像沒有接到前面的故事和動機，換別人來用也可以。放一件從你的故事長出來的事。');
  }
  const canned = scanCanned(text, i);
  canned.slice(0, 4).forEach((h) => add('can', h.ask, h));
  if (canned.length > 4) add('can', `還有 ${canned.length - 4} 句也是很多人會寫的。先改上面幾句，改完這裡會更新。`);
  return list;
}
function markHit({ sentence: s, word }) {
  if (!word) return esc(short(s, 60));
  const at = s.indexOf(word);
  const from = Math.max(0, at - 18);
  const to = Math.min(s.length, at + word.length + 18);
  return `${from ? '…' : ''}${esc(s.slice(from, at))}<mark>${esc(word)}</mark>${esc(s.slice(at + word.length, to))}${to < s.length ? '…' : ''}`;
}
function checkList(list) {
  if (!list.length) return '<li class="good">✓ 沒有發現問題</li>';
  const icon = { bad: '✗', warn: '!', tip: '💡', can: '🥫' };
  return list.map((c) => `<li class="${c.level}"><span aria-hidden="true">${icon[c.level]}</span><div>${c.hit ? `<q>${markHit(c.hit)}</q>` : ''}${esc(c.msg)}</div></li>`).join('');
}

/* ---------- 換名字測試、面試追問 ---------- */
function swapTest(t) {
  const names = ownNames(t);
  const other = cat().swap;
  const hits = sentences(t.drafts[1]).filter((s) => names.some((n) => s.includes(n)) || /貴系|貴校|系上|本系/.test(s));
  const rows = hits.slice(0, 5).map((s) => {
    let html = esc(s);
    names.forEach((n) => { html = html.replaceAll(esc(n), /系|組|學程/.test(n) ? '\u0001' : '\u0002'); });
    html = html.replaceAll('貴系', '\u0001').replaceAll('貴校', '\u0002').replaceAll('\u0001', `<mark>${esc(other)}</mark>`).replaceAll('\u0002', '<mark>別的學校</mark>');
    return `<li>${html}${/我/.test(s) ? '' : ' <span class="pill">這句沒有你</span>'}</li>`;
  });
  return { other, rows };
}
function interview(t) {
  const out = [];
  const [refl, mot, plan] = t.drafts;
  const num = sentences(refl.replace(/【[^】]*】/g, '')).find(hasNumber);
  if (num && !t.skip[0]) out.push(`你寫${quote(num, 40)}。這個數字怎麼來的？有照片或紀錄嗎？`);
  if (!t.skip[0]) usedExps(t).filter(hasText).slice(0, 2).forEach((e) => out.push(shapeOf(e).follow));
  const quoted = [...mot.matchAll(/「([^」，。？！]{2,14})」/g)].map((m) => m[1]);
  const course = t.facts.map((f) => f.f.trim()).find((f) => f && mot.includes(f)) || quoted.find((q) => cat().courses.includes(q)) || quoted[0];
  if (course && !t.skip[1]) out.push(`你提到「${course}」。它在教什麼？你想先弄懂哪一個部分？`);
  if (!t.skip[1]) out.push('你還報了哪些系？如果都上了，你會怎麼選？');
  const first = plan.split('\n').find((l) => /^1\. /.test(l));
  if (first && !t.skip[2]) out.push(`你計畫${quote(first.slice(3), 36)}。現在做到哪裡了？`);
  return [...new Set(out)].slice(0, 6);
}

/* ---------- 頁面：5 完成 ---------- */
function pageFinal() {
  const t = T();
  const gen = syncDrafts(t);
  save();
  const guide = parseGuide(t.guide);
  return `${targetBar()}
    <div id="summary">${summary()}</div>
    ${SECTION_TITLES.map((title, i) => (t.skip[i] ? `<section class="final-sec"><div class="final-head"><h3>${title}</h3><span class="count">這個系不用繳</span></div>
      <button type="button" class="link-btn" data-act="goto" data-step="${i + 2}">改成要繳</button></section>` : `<section class="final-sec">
      <div class="final-head"><h3>${CN[i]}、${title}</h3><span class="count" data-count="${i}">${count(t.drafts[i])} 字</span></div>
      ${t.edited[i] && t.drafts[i] !== gen[i] ? `<div class="notice">你在這裡直接改過這段，所以前面的答案改了不會自動更新。${btn('regen', '用前面的答案重新產生', 'outline small', `data-i="${i}"`)}</div>` : ''}
      <textarea data-draft="${i}" rows="10" aria-label="${title}完稿">${esc(t.drafts[i])}</textarea>
      <ul class="checks" data-checks="${i}">${checkList(checks(t, i))}</ul>
      ${guideTicks(guide, i)}
      <button type="button" class="link-btn" data-act="goto" data-step="${i + 2}">← 回到「${STEPS[i + 2].label}」修改答案</button>
    </section>`)).join('')}
    <section class="panel" id="tests">${testsPanel()}</section>
    <section class="panel export">
      <h3 class="panel-title">匯出</h3>
      <details class="ai"><summary>加一張個人簡表（可以不加）</summary>
        <p class="hint">放在最前面，讓教授一眼看到你會什麼。只填有的，沒有就空著。</p>
        <div class="two resume">${D2.resume.map(([k, name]) => `<label class="field"><span>${name}</span><input data-path="r.${k}" value="${esc(S.resume[k] || '')}"></label>`).join('')}</div>
      </details>
      <div class="actions">${btn('copy', '複製全文', 'primary')}${btn('download', '下載文字檔')}${btn('print', '列印／存成 PDF')}${btn('copy-sheet', '複製給老師的討論單')}</div>
      <p class="feedback" id="feedback" role="status"></p>
      <p class="hint">D2 要上傳 PDF。貼到 Word 或 Google 文件後，放大小標題，每個故事配一張自己的照片，並圈出你在哪裡。版面不用跟同學一樣。頁數與檔案大小以當年度簡章為準。</p>
      <details class="ai"><summary>想請 AI 幫忙？</summary>
        <p class="hint">讓 AI 挑問題，不要讓它代寫。這些指令都要求 AI 不編造、不換掉你的話。貼上前先刪掉姓名等個資。</p>
        <div class="actions">${btn('copy-prof', '請 AI 當教授挑罐頭句')}${btn('copy-ai', '請 AI 只改錯字和不通順')}</div>
        <p class="hint">用過 AI 的地方，自己要說得出來。${ext(D2.links.handbook, '官方《準備手冊》')}提醒：內容要查證，觀點和反思要自己寫。</p>
      </details>
    </section>
    ${navButtons()}`;
}
function guideTicks(guide, i) {
  const t = T();
  const own = guide.sections[i].length > 0;
  const rows = own ? guide.sections[i].map((line, j) => [`${i}-${j}`, line, isSpecial(line)]) : D2.topics[i].filter((x) => x.share).map((x, j) => [`c${i}-${j}`, `${x.label}（${x.share}% 的系會問）`, false]);
  return `<details class="guide-check"${own ? ' open' : ''}><summary>對照${own ? '本系' : '常見'}指引：我有寫到嗎？</summary>
    ${pickOne(guide) ? '<p class="small muted">這個系寫「擇要說明」，不用每題都答。</p>' : ''}
    ${rows.map(([id, line, special]) => `<label class="tick"><input type="checkbox" data-tick="${id}" ${t.ticks[id] ? 'checked' : ''}><span>${special ? '<span class="pill star">少見題</span>' : ''}${esc(line)}</span></label>`).join('')}
  </details>`;
}
function summary() {
  const t = T();
  const all = t.drafts.flatMap((_, i) => checks(t, i));
  const bad = all.filter((c) => c.level === 'bad').length;
  const can = t.drafts.reduce((n, d, i) => n + (t.skip[i] ? 0 : scanCanned(d, i).length), 0);
  const total = t.drafts.reduce((n, d, i) => n + (t.skip[i] ? 0 : count(d)), 0);
  const line = bad ? `先修正紅色 ✗ 的 ${bad} 個地方。` : can ? `有 ${can} 句很多人都會寫（🥫）。照著下面的問題，換成你自己的事。` : '沒有發現罐頭句。大聲念一遍，確認每一句都是真的、都像你會說的話。';
  return `<div class="summary ${bad ? 'has-bad' : can ? 'has-can' : 'all-good'}"><p><b>${esc(targetName())}</b>｜全文約 ${total} 字</p><p>${line}</p></div>`;
}
function testsPanel() {
  const t = T();
  const { other, rows } = swapTest(t);
  const qs = interview(t);
  return `<h3 class="panel-title">送出前，做兩個測試</h3>
    ${t.skip[1] ? '' : `<div class="test"><h4>換名字測試</h4>
      ${rows.length ? `<p class="hint">把系名換成「${esc(other)}」，下面幾句還通順嗎？還通順，就表示誰都能用。</p><ul class="plain swap">${rows.join('')}</ul>
        <div class="chips"><button type="button" class="chip small" data-act="swap" data-v="ok" aria-pressed="${t.swap === 'ok'}">換了就不對，裡面有我的事</button><button type="button" class="chip small" data-act="swap" data-v="no" aria-pressed="${t.swap === 'no'}">還是很通順</button></div>
        ${t.swap === 'no' ? '<p class="live"><span class="can">刪掉它，或在後面接一件你做過的事。</span><button type="button" class="link-btn" data-act="goto" data-step="3">回到就讀動機</button></p>' : ''}` : '<p class="hint">動機裡還沒有提到這個系。寫了再回來測。</p>'}</div>`}
    <div class="test"><h4>面試追問</h4><p class="hint">這些問題從你的稿子來。每一題都能講三十秒，才算是你的故事。</p>
      <ol class="plain">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div>`;
}

/* ---------- 側欄 ---------- */
function sidebar() {
  const step = S.step;
  const parts = [];
  const coach = `<div class="side-card"><h3>想不起細節？</h3><p>把指令貼到 ChatGPT 或 Gemini，請它一次問你一題。它只問，不幫你寫。</p>${btn('copy-coach', '複製「請 AI 訪問我」', 'outline small')}<p class="feedback small" id="coach-feedback" role="status"></p></div>`;
  if (step === 0) {
    parts.push(`<div class="side-card accent"><h3>怎麼寫才不像罐頭？</h3><ol class="plain"><li><b>先挖素材</b>：找只有你做過的事</li><li><b>再選講法</b>：七種故事線，挑適合你的</li><li><b>最後抓罐頭句</b>：誰都能寫的，換掉</li></ol><p>網站只負責問，不會幫你造句。</p></div>`);
    parts.push(`<div class="side-card"><h3>審查的人怎麼說</h3><ul class="plain">
      <li>看你會做什麼、有沒有反思、是不是真的，而且質重於量（${ext(D2.links.focus, '審查重點')}）</li>
      <li>沒有標準答案，太制式很難讓人有共鳴（${ext(D2.links.handbook, '官方準備手冊')}）</li>
      <li>不建議參考範本，雷同的稿印象很差（${ext(D2.links.lecture, '高科大教授講座')}）</li>
      <li>動機別從「從小熱愛」寫起，寫你怎麼取捨（${ext(D2.links.motive, '1111 訪問')}）</li>
      <li>小標題要看得出你的特質（${ext(D2.links.collego, 'ColleGo! 專欄')}）</li></ul></div>`);
  } else if (step === 1) {
    parts.push(`<div class="side-card accent"><h3>什麼是好素材？</h3><ul class="plain"><li><b>小</b>：寫「哪一次」，不要寫「三年來」</li><li><b>看得到</b>：有東西、有聲音、有數字</li><li><b>說得出來</b>：面試問三題都答得出來</li><li><b>跟學習有關</b>：先想課堂、實習、專題、幹部；打工和家裡的事，要連得到你想念的系</li></ul><p>失敗、出糗、沒做完的事都可以，通常比得獎好寫。</p></div>`);
    parts.push(`<div class="side-card"><h3>題目跟同學不一樣？</h3><p>對，每個人看到的順序都不同。不用每題都答，挑有感覺的三、四題就好。</p></div>`, coach);
  } else if (step < FINAL) {
    const i = step - 2;
    parts.push(`<div class="side-card core"><h3>我的主線</h3>${S.core.trim() ? `<p><b>${esc(S.core.trim())}</b></p>` : '<p>還沒寫。寫完這一段，再回去想一次。</p>'}<button type="button" class="link-btn" data-act="goto" data-step="1">${S.core.trim() ? '修改' : '去寫主線'}</button></div>`);
    parts.push(guideCard(i), coach);
    parts.push(`<div class="side-card"><h3>卡住再看範例</h3><p>六個科、六種寫法。先看別科的，學怎麼選事情，不要抄句子。</p>${btn('examples', '看範例', 'outline small')}</div>`);
  } else {
    parts.push(`<div class="side-card accent"><h3>🥫 是什麼意思？</h3><p>這句話很多人都會寫。不一定錯，但教授看過太多次。照旁邊的問題，換成你自己的事。</p></div>`);
    parts.push(`<div class="side-card"><h3>送出前最後檢查</h3><ul class="plain"><li>校名、系名都正確</li><li>每件事都是真的，問得出細節</li><li>拿給同學看：遮住名字，他猜得出是你嗎？</li></ul></div>`);
    if (S.targets.length > 1) parts.push('<div class="side-card"><h3>其他志願</h3><p>用上方的選單切換志願。動機和計畫要各寫各的，只換系名會被看出來。</p></div>');
  }
  return parts.join('');
}
function guideCard(i) {
  const guide = parseGuide(T().guide);
  const lines = guide.sections[i];
  const via = (x) => (x?.shapes ? `<span class="via">→ ${x.shapes.map((k) => D2.shapes[k].name).join('／')}</span>` : '');
  const key = i ? '' : '<p class="small">→ 後面是適合的故事線。</p>';
  if (lines.length) {
    return `<div class="side-card accent guide-card"><h3>這個系的指引</h3>${pickOne(guide) ? '<p class="small">寫著「擇要說明」：挑一兩題寫深一點就好。</p>' : ''}${key}
      <ul class="plain">${lines.filter((l) => !/^[（(【]?以上擇要/.test(l)).map((l) => guideLine(l, via(D2.topics[i].find((x) => x.shapes && x.re.test(l))))).join('')}</ul></div>`;
  }
  return `<div class="side-card accent guide-card"><h3>多數系會問這些</h3>${key}<ul class="plain">${D2.topics[i].filter((x) => x.share).map((x) => `<li>${x.label} <b>${x.share}%</b>${via(x)}</li>`).join('')}</ul>
    <p class="small muted">${D2.topicNote}。每個系不同，<button type="button" class="link-btn" data-act="goto" data-step="0">貼上本系指引</button>最準。</p></div>`;
}

/* ---------- 步驟列與畫面 ---------- */
function stepDone(i) {
  const t = T();
  const full = (...v) => v.every((x) => x.trim() && !blanks(x));
  if (i === 0) return Boolean(S.voc && t.school && t.dept);
  if (i === 1) return digNotes().length >= 3 || S.exps.some(hasText);
  if (i === 2) return t.skip[0] || (S.exps.some((e) => e.scene.trim() && e.action.trim()) && !S.exps.some((e) => blanks(BEATS.map((k) => e[k]).join(''))));
  if (i === 3) return t.skip[1] || full(t.spark, t.know, t.connect);
  if (i === 4) return t.skip[2] || full(t.near, t.mid, t.far);
  return [2, 3, 4].every(stepDone) && !t.drafts.some((d, j) => !t.skip[j] && (!d.trim() || blanks(d)));
}
function stepNav() {
  return STEPS.map((s, i) => {
    const done = stepDone(i);
    return `<button type="button" class="step${i === S.step ? ' current' : ''}${done ? ' done' : ''}" data-act="goto" data-step="${i}" ${i === S.step ? 'aria-current="step"' : ''}><span class="n">${done && i !== S.step ? '✓' : i + 1}</span><span class="t">${s.label}</span></button>`;
  }).join('');
}
const focusKey = (el) => (el?.dataset && (el.dataset.act || el.dataset.path) ? JSON.stringify(el.dataset) : '');
function render(focus = false) {
  const kept = focusKey(document.activeElement);
  const s = STEPS[S.step];
  const body = [pageTarget, pageDig, pageReflection, pageMotivation, pagePlan, pageFinal][S.step]();
  $('#steps').innerHTML = stepNav();
  $('#sheet').innerHTML = `<p class="step-label">步驟 ${S.step + 1}／${STEPS.length}</p><h2 id="step-title" tabindex="-1">${s.title}</h2><p class="intro">${s.intro}</p>${body}`;
  $('#sidebar').innerHTML = sidebar();
  $('#demo-banner').hidden = !demo;
  if (focus) {
    $('#step-title').focus({ preventScroll: true });
    $('.step.current')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const top = $('#steps').getBoundingClientRect().top + window.scrollY - 8;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  } else if (kept) {
    // 重新產生畫面後，把鍵盤焦點放回原本的按鈕
    $$('[data-act],[data-path]', $('#sheet')).find((el) => focusKey(el) === kept)?.focus({ preventScroll: true });
  }
}
function go(step) {
  S.step = Math.max(0, Math.min(FINAL, step));
  ui.pick = {};
  ui.digIds = null;
  save();
  render(true);
}
function refreshPicks() {
  const box = $('#dig-picks');
  if (box) box.innerHTML = picksPanel();
}

/* ---------- 文字框 ---------- */
const areaOf = (path) => $(`textarea[data-path="${path}"]`);
const commit = (area) => area.dispatchEvent(new Event('input', { bubbles: true }));
function selectNextBlank(area) {
  let pos = area.value.indexOf(BLANK, area.selectionEnd || 0);
  if (pos < 0) pos = area.value.indexOf(BLANK);
  if (pos < 0) return;
  area.focus();
  area.setSelectionRange(pos, pos + BLANK.length);
}
function addStart(path, text) {
  const area = areaOf(path);
  if (!area) return;
  const now = area.value.replace(/\s+$/, '');
  area.value = now ? `${now}\n${text}` : text;
  commit(area);
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);
}

/* ---------- 匯出 ---------- */
const resumeRows = () => D2.resume.map(([k, name]) => [name, (S.resume[k] || '').trim()]).filter(([, v]) => v);
const exportParts = (t) => SECTION_TITLES.map((title, i) => [title, t.drafts[i].trim(), i]).filter(([, , i]) => !t.skip[i]);
function exportText(t = T()) {
  const table = resumeRows().map(([k, v]) => `${k}：${v}`).join('\n');
  return `D2 學習歷程自述\n${targetName(t)}\n\n${table ? `個人簡表\n${table}\n\n` : ''}${exportParts(t).map(([title, body], n) => `${CN[n]}、${title}\n${body}`).join('\n\n')}\n`;
}
function printHtml(t = T()) {
  const line = (l) => (/^【.*】$/.test(l) ? `<h3>${esc(l.slice(1, -1))}</h3>` : PLAN_HEADS.includes(l) ? `<h3>${esc(l)}</h3>` : /^\d+\. /.test(l) ? `<p class="li">${esc(l)}</p>` : `<p>${esc(l)}</p>`);
  const rows = resumeRows();
  return `<h1>D2 學習歷程自述</h1><p class="p-sub">${esc(targetName(t))}</p>
    ${rows.length ? `<table>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
    ${exportParts(t).map(([title, body], n) => `<h2>${CN[n]}、${title}</h2>${body.split(/\n+/).filter((l) => l.trim()).map(line).join('')}`).join('')}`;
}
function fillPrint() {
  syncDrafts();
  $('#print-copy').innerHTML = printHtml();
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
async function copyTo(box, text, done) {
  const ok = await copy(text);
  const el = $(box);
  if (el) el.textContent = ok ? done : '這個瀏覽器無法複製，請改用下載。';
}
// 給老師的討論單：老師幾分鐘就能看出學生有什麼素材、卡在哪裡
function teacherSheet(t = T()) {
  const rare = (r) => D2.rarity.find(([v]) => v === r)?.[1] || '還沒判斷';
  const row = (c) => `${c.hit ? `${quote(c.hit.sentence, 40)}→ ` : ''}${c.msg}`;
  const block = (title, rows) => (rows.length ? `\n${title}\n${rows.map((r) => `・${r}`).join('\n')}\n` : '');
  return `D2 討論單\n科別：${vocName()}　目標：${targetName(t)}\n主線：${S.core.trim() || '（還沒寫）'}\n${
    block('挖到的素材', digNotes().map((x) => `${x.n.trim()}（${rare(x.r)}${x.p ? `｜證明：${x.p}` : ''}）`))}${
    block('反思用的故事', usedExps(t).filter(hasText).map((e) => `${e.title.trim() || e.material.trim() || '（沒有標題）'}｜故事線：${shapeOf(e).name}`))}${
    SECTION_TITLES.map((title, i) => block(`還要改的地方：${title}`, checks(t, i).map(row))).join('')}${
    block('面試可能會問', interview(t))}
我想問老師的問題
・
`;
}
const guideFor = (i) => { const l = parseGuide(T().guide).sections[i]; return l.length ? `\n這個系的指引：\n${l.join('\n')}\n` : ''; };
function aiCoachPrompt() {
  const i = Math.min(2, Math.max(0, S.step - 2));
  const notes = digNotes().map((x) => `・${x.n.trim()}`).join('\n');
  const now = S.step === 1 ? notes : compose()[i];
  return `請你當訪問員，不要當寫手。
我是高職${vocName()}的學生，想申請${targetName()}，正在寫 D2 學習歷程自述${S.step === 1 ? '，現在還在找素材' : `的「${SECTION_TITLES[i]}」`}。
1. 一次只問我一個問題，總共問五題，等我回答再問下一題。
2. 問我當時看到、聽到、做了什麼、花了多久、旁邊有誰。我講得太籠統，就追問到有畫面為止。
3. 不要幫我寫句子，不要舉例，也不要稱讚我。
4. 五題問完，用條列整理我說過的事實，照我的原話，不要加形容詞。
${S.step === 1 ? '' : guideFor(i)}
我目前寫的：
${now || '（還沒寫）'}`;
}
function aiProfPrompt() {
  return `請你當科技大學的審查教授。你一天要看很多份備審，每份只有幾分鐘。下面是我的 D2 學習歷程自述。
1. 找出最多五句「換成別的學生也能寫」的句子，引用原句，說明為什麼。
2. 找出最多三句你會記得的句子，說明為什麼。
3. 根據我寫的經歷，問我三個面試會追問的問題。
不要幫我改寫，也不要給我替代的句子，我要自己改。
${SECTION_TITLES.map((_, i) => guideFor(i)).join('')}
${exportText()}`;
}
function aiPolishPrompt() {
  return `請幫我檢查下面這份 D2 學習歷程自述，只改錯字、標點和不通順的地方。
1. 保留我的用詞和語氣。不要換成比較漂亮的詞，不要加形容詞、成語、排比或結語。
2. 不可以新增我沒寫的經驗、數字、證照、成績或課程。
3. 用條列列出每一處修改：原文 → 改後 → 原因。沒有問題的句子不要動。
4. 看不懂的地方直接問我，不要自己猜。

${exportText()}`;
}

/* ---------- 範例視窗 ---------- */
// 預設先開別科的範例，而且每個學生看到的不同：全班都讀同一份自己科的範例，寫出來就會像
function showExamples(index) {
  const others = D2.examples.filter((e) => e.voc !== S.voc);
  const i = index ?? D2.examples.indexOf(others[S.seed % others.length]);
  const e = D2.examples[i];
  $('#ex-tabs').innerHTML = D2.examples.map((x, j) => `<button type="button" class="ttab" data-ex="${j}" aria-pressed="${i === j}">${esc(x.voc)}${x.voc === S.voc ? '（我的科）' : ''}</button>`).join('');
  $('#ex-body').innerHTML = `<p class="small muted">先看別科的：看他選了哪件小事、從哪裡講起。自己科的最後再看，才不會被牽著走。</p>
    <p class="ex-meta">${esc(e.voc)} → <b>${esc(e.school)} ${esc(e.dept)}</b></p>
    <p><span class="pill">反思：${D2.shapes[e.shape].name}</span><span class="pill">動機：${D2.motShapes[e.mot].name}</span><span class="pill">計畫：${D2.planShapes[e.plan].name}</span></p>
    <p>主線：<b>${esc(e.core)}</b></p>
    <div class="ex-notes"><b>哪裡不像罐頭？</b><ul>${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
    ${e.sections.map((txt, j) => `<h3>${CN[j]}、${SECTION_TITLES[j]}</h3><p class="ex-text">${br(txt)}</p>`).join('')}
    <p class="small muted">範例學生是虛構的，課名只示範寫法，請以各校系網為準。六份的寫法都不同，因為每個人的事不同。照抄的句子，最後一步會被標出來。</p>`;
  if (!$('#examples').open) $('#examples').showModal();
  $('#ex-body').scrollTop = 0;
}

/* ---------- 試用範例 ---------- */
function openDemo() {
  if (!demo) { flush(); mine = S; }
  demo = true;
  const d = JSON.parse(JSON.stringify({ dig: D2.demo.dig, exp: D2.demo.exp, target: D2.demo.target }));
  S = upgrade({ ...fresh(), voc: D2.demo.voc, core: D2.demo.core, dig: d.dig, exps: [{ ...d.exp, from: 'fail' }], targets: [d.target], step: 1 });
  go(1);
}
function exitDemo() {
  demo = false;
  S = mine || load();
  mine = null;
  go(S.step);
}

/* ---------- 事件 ---------- */
const ACTIONS = {
  goto: (el) => go(Number(el.dataset.step)),
  next: () => go(S.step + 1),
  back: () => go(S.step - 1),
  voc: (el) => { S.voc = el.dataset.v; save(); render(); },
  cat: (el) => { T().cat = el.dataset.v; T().catManual = true; save(); render(); },
  'pick-target': (el) => { S.cur = Number(el.dataset.i); save(); render(); },
  'add-target': () => { S.targets.push(newTarget()); S.cur = S.targets.length - 1; save(); render(); $('input[data-path="t.school"]')?.focus(); },
  'del-target': () => {
    if (!confirm(`確定刪除「${targetName()}」這個志願，以及它的就讀動機和計畫嗎？`)) return;
    S.targets.splice(S.cur, 1);
    S.cur = Math.max(0, S.cur - 1);
    save(); render();
  },
  'dig-more': () => {
    const [first] = digBatch(true);
    $('#dig-cards').innerHTML = ui.digIds.map(digCard).join('');
    if (first) { $(`[data-dig="${first}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); areaOf(`d.${first}`)?.focus({ preventScroll: true }); }
  },
  'dig-own': () => {
    const id = `own${uid()}`;
    ui.digIds.push(id);
    $('#dig-cards').insertAdjacentHTML('beforeend', digCard(id));
    areaOf(`d.${id}`).focus();
  },
  rate: (el) => rateNote(el, 'r'),
  proof: (el) => rateNote(el, 'p'),
  'pick-note': (el) => {
    let n = S.exps.findIndex((e) => !hasText(e) && !e.material.trim());
    if (n < 0 && S.exps.length < MAX_EXPS) n = S.exps.push(newExp()) - 1;
    if (n >= 0) { useNote(n, el.dataset.id); save(); }
    refreshPicks();
    $('#steps').innerHTML = stepNav();
    $('#pick-feedback').textContent = n < 0 ? '反思最多放 3 個故事。先到下一步刪掉一個，再回來挑。' : `已放進反思的「故事 ${n + 1}」。`;
  },
  'use-note': (el) => { useNote(Number(el.dataset.i), el.dataset.id); save(); render(); },
  'add-exp': () => { S.exps.push(newExp()); save(); render(); $$('.exp')[S.exps.length - 1]?.scrollIntoView({ behavior: 'smooth' }); },
  'del-exp': (el) => {
    const e = S.exps[Number(el.dataset.i)];
    if ((hasText(e) || e.material.trim()) && !confirm('確定刪除這個故事嗎？寫過的內容會一起刪掉。')) return;
    S.exps.splice(Number(el.dataset.i), 1);
    ui.pick = {};
    save(); render();
  },
  repick: (el) => { ui.pick[el.dataset.v] = true; render(); },
  shape: (el) => { const n = Number(el.dataset.i); S.exps[n].shape = el.dataset.v; choose(`e${n}`); },
  'mot-shape': (el) => { T().motShape = el.dataset.v; choose('mot'); },
  'plan-shape': (el) => { T().planShape = el.dataset.v; choose('plan'); },
  lead: (el) => { S.exps[Number(el.dataset.i)].lead = el.dataset.v; save(); render(); },
  start: (el) => addStart(el.dataset.path, el.dataset.text),
  'next-blank': (el) => selectNextBlank(areaOf(el.dataset.path)),
  'search-dept': () => window.open(searchUrl(), '_blank', 'noopener'),
  'open-gotech': () => window.open(D2.links.gotech, '_blank', 'noopener'),
  swap: (el) => { T().swap = el.dataset.v; save(); $('#tests').innerHTML = testsPanel(); },
  regen: (el) => {
    if (!confirm('用前面的答案重新產生這一段？你在這裡直接改的文字會被取代。')) return;
    T().edited[Number(el.dataset.i)] = false;
    save(); render();
  },
  copy: () => copyTo('#feedback', exportText(), '已複製全文，可以貼到 Word 或 Google 文件排版。'),
  'copy-sheet': () => copyTo('#feedback', teacherSheet(), '已複製討論單，可以貼給老師。裡面有你的素材、主線和還要改的句子。'),
  'copy-ai': () => copyTo('#feedback', aiPolishPrompt(), '已複製，貼到 ChatGPT 或 Gemini 即可。'),
  'copy-prof': () => copyTo('#feedback', aiProfPrompt(), '已複製，貼到 ChatGPT 或 Gemini 即可。'),
  'copy-coach': () => copyTo('#coach-feedback', aiCoachPrompt(), '已複製，貼到 ChatGPT 或 Gemini。'),
  download: () => {
    const t = T();
    const url = URL.createObjectURL(new Blob(['\ufeff' + exportText()], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `D2-${(t.school + t.dept) || '學習歷程自述'}.txt` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#feedback').textContent = '已下載文字檔。';
  },
  print: () => { fillPrint(); window.print(); },
  examples: () => showExamples(),
  'close-examples': () => $('#examples').close(),
  demo: openDemo,
  'exit-demo': exitDemo,
  reset: () => {
    if (!confirm('確定清除這台裝置上的所有草稿嗎？這個動作無法復原。')) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    demo = false;
    mine = null;
    try { localStorage.removeItem(KEY); } catch {}
    S = fresh();
    ui.pick = {};
    ui.digIds = null;
    render(true);
  },
};
function choose(id) { ui.pick[id] = false; save(); render(); }
function rateNote(el, key) {
  const x = S.dig[el.dataset.id];
  x[key] = x[key] === el.dataset.v ? '' : el.dataset.v;
  save();
  const { act, id, v } = el.dataset;
  $(`[data-dig="${id}"] .rates`).innerHTML = digRates(id);
  $(`[data-dig="${id}"] [data-act="${act}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  refreshPicks();
}

document.addEventListener('click', (ev) => {
  const tab = ev.target.closest('[data-ex]');
  if (tab) { showExamples(Number(tab.dataset.ex)); return; }
  const el = ev.target.closest('[data-act]');
  if (el) ACTIONS[el.dataset.act]?.(el);
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  const t = T();
  if (el.dataset.change === 'switch-target') { S.cur = Number(el.value); ui.pick = {}; save(); render(); }
  if (el.dataset.tick) { t.ticks[el.dataset.tick] = el.checked; save(); }
  if (el.dataset.skip) { t.skip[Number(el.dataset.skip)] = el.checked; save(); render(); }
  if (el.dataset.use) { t.off = el.checked ? t.off.filter((id) => id !== el.dataset.use) : [...t.off, el.dataset.use]; save(); }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset.path) {
    const path = el.dataset.path;
    setPath(path, el.value);
    if (path === 't.dept' && !T().catManual) {
      const guess = D2.guessCat(el.value);
      if (guess !== T().cat) { T().cat = guess; $('#cat-chips').innerHTML = catChips(); }
    }
    if (path === 't.school' || path === 't.dept') { $('#gotech-name').textContent = targetName(); $('.target-tabs').outerHTML = targetTabs(); }
    if (path === 't.guide') $('#guide-preview').innerHTML = guidePreview();
    if (path.startsWith('d.')) {
      const id = path.slice(2);
      $(`[data-dig="${id}"] .rates`).hidden = !hasNote(id);
      refreshPicks();
    }
    const live = $(`[data-live="${path}"]`);
    if (live) live.innerHTML = liveNote(path, el.value);
    const starts = $(`[data-starts="${path}"]`);
    if (starts && !PLANS.includes(path.slice(2))) starts.hidden = Boolean(el.value.trim());
    const n = path.match(/^e(\d)\./)?.[1];
    const bar = n && $(`[data-bar="${n}"]`);
    if (bar) bar.innerHTML = detailBar(S.exps[n]);
  } else if (el.dataset.draft !== undefined) {
    const i = Number(el.dataset.draft);
    T().drafts[i] = el.value;
    T().edited[i] = true;
    $(`[data-checks="${i}"]`).innerHTML = checkList(checks(T(), i));
    $(`[data-count="${i}"]`).textContent = `${count(el.value)} 字`;
    $('#summary').innerHTML = summary();
    $('#tests').innerHTML = testsPanel();
  } else return;
  $('#steps').innerHTML = stepNav();
  save();
});

$('#examples').addEventListener('click', (ev) => { if (ev.target === $('#examples')) $('#examples').close(); });
window.addEventListener('pagehide', flush);
window.addEventListener('beforeprint', fillPrint); // 直接按 Ctrl+P 也印得出完成稿
render();
