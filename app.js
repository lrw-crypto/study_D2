/* D2 學習歷程自述寫作引導 */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const KEY = 'd2-guide.v2';
const BLANK = '＿＿';
const MAX_EXPS = 3;
const MAX_TARGETS = 6;
const STEPS = [
  { label: '我與目標', title: '先選科別和想申請的校系', intro: '填好之後，後面的選項和例句會依你的科別和目標科系調整。' },
  { label: '學習歷程反思', title: '一、高中階段的學習歷程反思', intro: '挑 1～2 件高職三年真正做過的事，照「發生什麼 → 卡在哪 → 怎麼解決 → 結果 → 學到什麼」寫。' },
  { label: '就讀動機', title: '二、我的就讀動機', intro: '說明興趣從哪裡來、你對這個系知道多少，以及為什麼是這所學校。' },
  { label: '未來計畫', title: '三、未來學習計畫與生涯規劃', intro: '分成近程、中程、遠程，寫出做得到、看得出成果的計畫。' },
  { label: '完成與檢查', title: '完成我的 D2 學習歷程自述', intro: '系統已把你的答案組成三段。先修掉空格和提醒，再複製或下載。' },
];
const SECTION_TITLES = ['高中階段的學習歷程反思', '我的就讀動機', '未來學習計畫與生涯規劃'];
const PLAN_HEADS = { near: '近程（放榜後到開學前）', mid: '中程（大學四年）', far: '遠程（畢業以後）' };

/* ---------- 狀態 ---------- */
const newExp = () => ({ material: '', scene: '', difficulty: '', action: '', result: '', gain: '' });
const newTarget = () => ({ school: '', dept: '', cat: '', catManual: false, guide: '', link: '', spark: '', know: '', connect: '', why: '', near: '', mid: '', far: '', drafts: ['', '', ''], edited: [false, false, false], ticks: {} });
const fresh = () => ({ v: 2, step: 0, voc: '', vocOther: '', exps: [newExp()], targets: [newTarget()], cur: 0 });

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 2 && Array.isArray(saved.targets) && saved.targets.length) {
      const s = { ...fresh(), ...saved };
      s.targets = s.targets.map((t) => ({ ...newTarget(), ...t }));
      s.exps = (s.exps?.length ? s.exps : [newExp()]).map((e) => ({ ...newExp(), ...e }));
      s.cur = Math.min(Math.max(0, s.cur | 0), s.targets.length - 1);
      s.step = Math.min(Math.max(0, s.step | 0), STEPS.length - 1);
      return s;
    }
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
let demo = false;
const ui = { open: {}, lastField: null };
let saveTimer = 0;

function save() {
  if (demo) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      $('#save-status').textContent = '已自動儲存在這台裝置的瀏覽器';
    } catch {
      $('#save-status').textContent = '這個瀏覽器無法儲存，請記得複製或下載。';
    }
  }, 250);
}

const T = () => S.targets[S.cur];
const vocName = () => (S.voc === '其他' ? S.vocOther.trim() : S.voc) || '高職';
const vocInfo = () => D2.vocs[S.voc] || null;
const family = () => vocInfo()?.family || 'all';
const cat = () => D2.cats[T().cat] || D2.cats.other;
const targetName = (t = T()) => [t.school, t.dept].filter(Boolean).join(' ') || '（尚未填校系）';

/* ---------- 工具 ---------- */
const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const btn = (act, label, cls = 'outline', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const blanks = (text) => (String(text).match(/＿＿/g) || []).length;

function fillVars(tpl, material = '') {
  const t = T();
  const school = t.school.trim();
  const dept = t.dept.trim();
  return tpl
    .replaceAll('{schoolDept}', school || dept ? `${school}${dept || '貴系'}` : '貴系')
    .replaceAll('{school}', school || '貴校')
    .replaceAll('{dept}', dept || '貴系')
    .replaceAll('{voc}', vocName())
    .replaceAll('{material}', material || BLANK);
}

function getPath(path) {
  const [scope, key] = path.split('.');
  if (!key) return S[scope] ?? '';
  if (scope === 't') return T()[key] ?? '';
  return S.exps[Number(scope.slice(1))]?.[key] ?? '';
}
function setPath(path, value) {
  const [scope, key] = path.split('.');
  if (!key) S[scope] = value;
  else if (scope === 't') T()[key] = value;
  else S.exps[Number(scope.slice(1))][key] = value;
}

/* ---------- GoTech 指引解析 ---------- */
function parseGuide(text) {
  const raw = String(text || '').trim();
  const sample = !raw;
  const src = raw || D2.sampleGuide;
  const out = { sample, sections: [[], [], []], general: [] };
  let idx = -1;
  for (let line of src.split(/\n+/)) {
    line = line.trim();
    if (!line) continue;
    const head = /學習歷程反思/.test(line) ? 0 : /就讀動機/.test(line) ? 1 : /未來學習計畫|生涯規劃/.test(line) ? 2 : -1;
    const isHead = head >= 0 && line.replace(/[（(].*?[)）]|[\s：:、\d.．]/g, '').length <= 14;
    if (isHead) { idx = head; continue; }
    if (/^D-?2|^學習歷程自述$/.test(line)) continue;
    if (idx >= 0) out.sections[idx].push(line);
    else out.general.push(line);
  }
  if (out.sections.every((s) => !s.length) && out.general.length) out.sections = [out.general, out.general, out.general];
  return out;
}
const keysIn = (text) => D2.guideKeys.filter(([, re]) => re.test(text)).map(([k]) => k);

/* ---------- 範例挑選 ---------- */
function matchExample() {
  return D2.examples.find((e) => e.voc === S.voc) || D2.examples.find((e) => e.cat === T().cat) || D2.examples[0];
}
const optExample = (o) => o.ex[family()] || o.ex.all || Object.values(o.ex)[0];

/* ---------- 問題卡 ---------- */
let cardCount = 0;
const cardDefs = {};
function card(path, q, { tags = [], tagNote = '', wanted = [], plan = false } = {}) {
  cardDefs[path] = { q, plan };
  cardCount += 1;
  const value = getPath(path);
  return `<section class="q" data-card="${path}">
    <div class="q-head"><span class="q-num">${cardCount}</span><h3>${esc(fillVars(q.title))}</h3></div>
    <p class="q-help">${esc(fillVars(q.help))}</p>
    <div class="chips" role="group" aria-label="可以選的寫法">${q.options.map((o, i) => `<button type="button" class="chip" data-act="opt" data-path="${path}" data-i="${i}" aria-pressed="${ui.open[path] === i}">${esc(o.label)}</button>`).join('')}</div>
    <div class="opt-panel" data-panel="${path}">${optPanel(path)}</div>
    <textarea data-path="${path}" rows="${plan ? 5 : 4}" placeholder="${plan ? '點上面的選項，每一行會變成一個條列項目。' : '點上面的選項加入句型，把＿＿換成你的內容；也可以直接寫。'}">${esc(value)}</textarea>
    <div class="q-foot"><span class="blank-note" data-blanks="${path}">${blankNote(value)}</span>
      ${tags.length ? `<div class="tags"><span class="tag-note">${esc(tagNote || '點一下填入空格')}</span>${tags.map((t) => `<button type="button" class="tag${wanted.includes(t) ? ' want' : ''}" data-act="fill" data-path="${path}" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    </div>
  </section>`;
}
function blankNote(value) {
  const n = blanks(value);
  return n ? `還有 ${n} 個＿＿要填 <button type="button" class="link-btn" data-act="next-blank">跳到空格</button>` : value.trim() ? '<span class="ok">✓ 已填寫</span>' : '';
}
function optPanel(path) {
  const i = ui.open[path];
  const def = cardDefs[path];
  if (i === undefined || !def) return '';
  const o = def.q.options[i];
  const material = path.startsWith('e') ? getPath(`${path.split('.')[0]}.material`) : '';
  return `<div class="tpl-box"><p class="tpl"><span class="label">句型</span>${esc(fillVars(o.tpl, material))}</p>
    <p class="ex"><span class="label">例句</span>${esc(optExample(o))}</p>
    <div class="tpl-actions">${btn('insert', '＋ 加入這個句型', 'primary small', `data-path="${path}" data-i="${i}"`)}
    <span class="tpl-tip">例句只是參考，請換成你自己的經驗。</span></div></div>`;
}

/* ---------- 頁面：0 我與目標 ---------- */
function pageTarget() {
  const vocs = [...Object.keys(D2.vocs), '其他'];
  const t = T();
  return `<section class="panel">
      <h3 class="panel-title"><span class="dot">1</span>我的高職科別</h3>
      <div class="chips big">${vocs.map((v) => `<button type="button" class="chip" data-act="voc" data-v="${v}" aria-pressed="${S.voc === v}">${v}</button>`).join('')}</div>
      ${S.voc === '其他' ? `<label class="field"><span>科別名稱</span><input data-path="vocOther" value="${esc(S.vocOther)}" placeholder="例如：電機科"></label>` : ''}
      ${vocInfo() ? `<p class="hint">你可以寫的素材，例如：${esc(vocInfo().materials.slice(0, 4).join('、'))}…（${ext(D2.links.coursePlan, '草屯商工課程計畫')}）</p>` : ''}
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
      <p class="hint">甄選入學最多可以報 6 個志願。反思的經驗共用，動機和計畫會依每個志願分開寫。</p>
    </section>
    <section class="panel gotech">
      <h3 class="panel-title"><span class="dot">3</span>到 GoTech 查這個系想看什麼</h3>
      <ol class="howto">
        <li>打開 ${ext(D2.links.gotech, 'GoTech 備審資料準備指引查詢平台')}，選「四技二專甄選入學」和你申請的學年度。</li>
        <li>找到 <b>${esc(targetName())}</b>，打開它的「備審資料準備指引」。</li>
        <li>找到「<b>D-2 學習歷程自述</b>」那一格，把「學習歷程反思／就讀動機／未來學習計畫」的說明複製貼到下面。</li>
      </ol>
      <div class="actions">${btn('open-gotech', '開啟 GoTech ↗', 'primary')}${btn('search-dept', '搜尋這個系的課程地圖 ↗')}</div>
      <label class="field"><span>貼上這個系的 D-2 準備指引 <span class="muted">（沒貼也可以先寫）</span></span>
        <textarea data-path="t.guide" rows="6" placeholder="${esc(D2.sampleGuide)}">${esc(t.guide)}</textarea></label>
      <div id="guide-preview">${guidePreview(parseGuide(t.guide))}</div>
    </section>
    ${navButtons('開始寫學習歷程反思 →')}`;
}
function targetTabs() {
  return `<div class="target-tabs">${S.targets.map((t, i) => `<button type="button" class="ttab" data-act="pick-target" data-i="${i}" aria-pressed="${i === S.cur}">${esc([t.school.replace(/^國立/, ''), t.dept].filter(Boolean).join(' ') || `志願 ${i + 1}`)}</button>`).join('')}
    ${S.targets.length < MAX_TARGETS ? '<button type="button" class="ttab add" data-act="add-target">＋ 新增志願</button>' : ''}
    ${S.targets.length > 1 ? '<button type="button" class="link-btn danger" data-act="del-target">刪除這個志願</button>' : ''}</div>`;
}
function catChips() {
  return Object.entries(D2.cats).map(([k, c]) => `<button type="button" class="chip small" data-act="cat" data-v="${k}" aria-pressed="${T().cat === k}">${esc(c.name)}</button>`).join('');
}
function guidePreview(g) {
  const want = keysIn(g.sections.flat().join(' '));
  return `<div class="guide-box${g.sample ? ' sample' : ''}">
    <p class="guide-state">${g.sample ? '還沒貼上本系指引，下面先用常見的指引示範。' : '✓ 已讀取本系指引，後面每一步的右側都會顯示對應要求。'}</p>
    ${want.length ? `<p>${g.sample ? '常見' : '這個系'}想看到：${want.map((k) => `<span class="pill">${k}</span>`).join('')}</p>` : ''}
    ${SECTION_TITLES.map((title, i) => g.sections[i].length ? `<p class="guide-sec"><b>${title}</b><br>${g.sections[i].map(esc).join('<br>')}</p>` : '').join('')}
  </div>`;
}

/* ---------- 頁面：1 反思 ---------- */
function pageReflection() {
  const wanted = [...keysIn(parseGuide(T().guide).sections[0].join(' ')), ...cat().want];
  const highlighted = D2.traits.filter((t) => wanted.some((w) => t.includes(w.slice(0, 2)) || w.includes(t.slice(0, 2))));
  const materials = [...(vocInfo()?.materials || []), ...D2.commonMaterials];
  return `${targetBar('反思的經驗所有志願共用；最後一題「接到目標科系」會依志願分開寫。')}
    ${S.exps.map((e, n) => `<section class="exp">
      <div class="exp-head"><h3>經驗 ${n + 1}</h3>
        ${S.exps.length > 1 ? `<button type="button" class="link-btn danger" data-act="del-exp" data-i="${n}">刪除這個經驗</button>` : ''}</div>
      <div class="field"><span>先選一個你想寫的素材</span>
        <div class="chips">${materials.map((m) => `<button type="button" class="chip small" data-act="material" data-i="${n}" data-v="${esc(m)}" aria-pressed="${e.material === m}">${esc(m)}</button>`).join('')}</div>
        <input data-path="e${n}.material" value="${esc(e.material)}" placeholder="或自己輸入，例如：高二資料庫應用課的期末作業"></div>
      ${D2.reflection.map((q) => card(`e${n}.${q.key}`, q, q.key === 'gain' ? { tags: D2.traits, wanted: highlighted, tagNote: '能力（框起來的是這個系重視的）' } : q.key === 'scene' ? { tags: ['高一', '高二', '高三', e.material].filter(Boolean) } : {})).join('')}
    </section>`).join('')}
    ${S.exps.length < MAX_EXPS ? `<div class="actions center">${btn('add-exp', '＋ 再寫一個經驗（最多 3 個）')}</div>` : ''}
    <section class="exp link-exp"><div class="exp-head"><h3>最後：把經驗接到「${esc(T().dept || '目標科系')}」</h3></div>
      ${card('t.link', D2.reflectionLink, { tags: cat().courses, tagNote: '常見課名（請核對系網）' })}
    </section>
    ${navButtons('下一步：就讀動機 →')}`;
}

/* ---------- 頁面：2 動機 ---------- */
function pageMotivation() {
  const c = cat();
  const vm = vocInfo()?.materials || [];
  const tagsFor = { spark: vm, know: c.courses, connect: [...c.courses.slice(0, 5), ...vm.slice(0, 3)], why: [] };
  return `${targetBar()}
    <p class="hint top">寫這一段前，先${ext('https://www.google.com/search?q=' + encodeURIComponent(`${T().school} ${T().dept} 課程地圖`), '搜尋這個系的課程地圖 ↗')}，記下 2～3 個真實的課名或特色。</p>
    ${D2.motivation.map((q) => card(`t.${q.key}`, q, { tags: tagsFor[q.key], tagNote: q.key === 'spark' ? '你的高職課程' : '常見課名（一定要到系網核對）' })).join('')}
    ${navButtons('下一步：未來計畫 →')}`;
}

/* ---------- 頁面：3 計畫 ---------- */
function pagePlan() {
  const c = cat();
  const tagsFor = { near: [...c.nearTool, ...c.courses.slice(0, 2), '多益', '全民英檢'], mid: [...c.courses.slice(2, 7), ...c.certs], far: c.jobs };
  return `${targetBar()}
    ${D2.plan.map((q) => card(`t.${q.key}`, q, { plan: true, tags: tagsFor[q.key] })).join('')}
    ${navButtons('完成並檢查 →')}`;
}

/* ---------- 組稿 ---------- */
function sentence(text) {
  const s = String(text || '').trim().replace(/\s*\n+\s*/g, '');
  if (!s) return '';
  return /[。！？!?」』）)]$/.test(s) ? s : s.replace(/[，、,；;：:]$/, '') + '。';
}
function compose(t = T()) {
  const exps = S.exps.map((e) => ['scene', 'difficulty', 'action', 'result', 'gain'].map((k) => sentence(e[k])).join('')).filter(Boolean);
  const refl = [...exps, sentence(t.link)].filter(Boolean).join('\n\n');
  const mot = ['spark', 'know', 'connect', 'why'].map((k) => sentence(t[k])).filter(Boolean).join('\n\n');
  const planPart = ['near', 'mid', 'far'].map((k) => {
    const lines = String(t[k] || '').split('\n').map((l) => l.trim().replace(/^\d+[.、．]\s*/, '')).filter(Boolean);
    return lines.length ? `${PLAN_HEADS[k]}\n${lines.map((l, i) => `${i + 1}. ${sentence(l)}`).join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
  return [refl, mot, planPart];
}
function syncDrafts(t = T()) {
  const gen = compose(t);
  gen.forEach((text, i) => { if (!t.edited[i]) t.drafts[i] = text; });
  return gen;
}

/* ---------- 檢查 ---------- */
function schoolGroup(name) {
  return name ? D2.schools.findIndex((g) => g.some((n) => name.includes(n))) : -1;
}
function checks(t, i) {
  const text = t.drafts[i] || '';
  const list = [];
  if (!text.trim()) return [{ level: 'bad', msg: '這一段還是空的。' }];
  const b = blanks(text);
  if (b) list.push({ level: 'bad', msg: `還有 ${b} 個「＿＿」沒有填。` });
  const own = schoolGroup(t.school);
  const others = new Set();
  D2.schools.forEach((g, gi) => { if (gi !== own && g.some((n) => text.includes(n))) others.add(g[0]); });
  if (others.size) list.push({ level: 'warn', msg: `文中提到「${[...others].join('、')}」。如果是從別校的稿改過來，記得改成${t.school ? `「${t.school}」` : '目前的學校'}；若是你真的想提到這所學校（例如研究所目標），可以忽略。` });
  if (i === 1) {
    const deptShort = t.dept.replace(/[（(].*$/, '').trim();
    if (deptShort && !text.includes(deptShort) && !text.includes('貴系')) list.push({ level: 'warn', msg: '就讀動機沒有提到系名或「貴系」，教授可能看不出你為什麼選這個系。' });
    if (!/「[^」]+」/.test(text)) list.push({ level: 'warn', msg: '建議寫出至少一個從系網查到的課程或特色名稱（用「」框起來）。' });
  }
  if (i === 2) {
    ['近程', '中程', '遠程'].forEach((k) => { if (!text.includes(k)) list.push({ level: 'warn', msg: `還沒有寫「${k}」的計畫。` }); });
    if (!/\\d|[一二三四五六七八九十兩幾]+(?:次|個|名|週|周|天|小時|分鐘|分|年|人|項|張|盤|學期|月|頁|筆|元|級)/.test(text)) list.push({ level: 'warn', msg: '計畫裡沒有任何數字。加上分數、時間或次數，讓目標可以檢核。' });
  }
  if (i === 0 && !/\\d|[一二三四五六七八九十兩幾]+(?:次|個|名|週|周|天|小時|分鐘|分|年|人|項|張|盤|學期|月|頁|筆|元|級)/.test(text)) list.push({ level: 'tip', msg: '反思裡加一個數字（分數、次數、尺寸、金額）會更具體。' });
  D2.vague.forEach(([re, msg]) => { if (re.test(text)) list.push({ level: 'tip', msg }); });
  return list;
}

/* ---------- 頁面：4 完成 ---------- */
function pageFinal() {
  const t = T();
  const gen = syncDrafts(t);
  save();
  const guide = parseGuide(t.guide);
  const total = t.drafts.reduce((n, d) => n + d.replace(/\s/g, '').length, 0);
  const allChecks = t.drafts.map((_, i) => checks(t, i));
  const bad = allChecks.flat().filter((c) => c.level === 'bad').length;
  return `${targetBar()}
    <div class="summary ${bad ? 'has-bad' : 'all-good'}" id="summary">${summary(total, bad)}</div>
    ${SECTION_TITLES.map((title, i) => `<section class="final-sec">
      <div class="final-head"><h3>${'一二三'[i]}、${title}</h3><span class="count" data-count="${i}">${t.drafts[i].replace(/\s/g, '').length} 字</span></div>
      ${t.edited[i] && t.drafts[i] !== gen[i] ? `<div class="notice">你在這裡直接改過這段，所以前面的答案改了不會自動更新。${btn('regen', '用前面的答案重新產生', 'outline small', `data-i="${i}"`)}</div>` : ''}
      <textarea data-draft="${i}" rows="10" aria-label="${title}完稿">${esc(t.drafts[i])}</textarea>
      <ul class="checks" data-checks="${i}">${checkList(allChecks[i])}</ul>
      ${guide.sections[i].length ? `<details class="guide-check"${guide.sample ? '' : ' open'}><summary>對照${guide.sample ? '常見' : '本系'}指引：我有寫到嗎？</summary>
        ${guide.sections[i].map((line, j) => { const id = `${i}-${j}`; return `<label class="tick"><input type="checkbox" data-tick="${id}" ${t.ticks[id] ? 'checked' : ''}> <span>${esc(line)}</span></label>`; }).join('')}
      </details>` : ''}
      <button type="button" class="link-btn" data-act="goto" data-step="${i + 1}">← 回到「${STEPS[i + 1].label}」修改答案</button>
    </section>`).join('')}
    <section class="panel export">
      <h3 class="panel-title">匯出</h3>
      <div class="actions">${btn('copy', '複製全文', 'primary')}${btn('download', '下載文字檔')}${btn('print', '列印／存成 PDF')}</div>
      <p class="hint">D2 要上傳 PDF。建議把文字貼到 Word、Google 文件或 Canva，加上小標題、重點粗體和 1～2 張照片（證照、專題、筆記），再存成 PDF。頁數與檔案大小以當年度簡章為準。</p>
      <details class="ai"><summary>想請 AI 幫忙潤稿？</summary>
        <p class="hint">複製指令貼到 ChatGPT 或 Gemini。AI 改完一定要逐句檢查：沒做過的事不能寫，面試時教授會問。貼上前請刪掉姓名等個資。</p>
        <div class="actions">${btn('copy-ai', '複製 AI 潤稿指令')}</div>
      </details>
      <p class="feedback" id="feedback" role="status"></p>
    </section>
    ${navButtons()}`;
}
function summary(total, bad) {
  return `<p><b>${esc(targetName())}</b>｜全文約 ${total} 字</p>
    <p>${bad ? `還有 ${bad} 個需要修正的地方（紅色 ✗）。` : '沒有發現必須修正的地方。請再大聲讀一遍，確認每一句都是真的。'}</p>`;
}
function refreshSummary() {
  const t = T();
  const total = t.drafts.reduce((n, d) => n + d.replace(/\s/g, '').length, 0);
  const bad = t.drafts.map((_, i) => checks(t, i)).flat().filter((c) => c.level === 'bad').length;
  const box = $('#summary');
  box.className = `summary ${bad ? 'has-bad' : 'all-good'}`;
  box.innerHTML = summary(total, bad);
}
function checkList(list) {
  if (!list.length) return '<li class="good">✓ 沒有發現問題</li>';
  return list.map((c) => `<li class="${c.level}"><span aria-hidden="true">${{ bad: '✗', warn: '!', tip: '💡' }[c.level]}</span> ${esc(c.msg)}</li>`).join('');
}

/* ---------- 共用 ---------- */
function targetBar(note = '') {
  const picker = S.targets.length > 1
    ? `<select data-change="switch-target" aria-label="切換志願">${S.targets.map((t, i) => `<option value="${i}" ${i === S.cur ? 'selected' : ''}>${esc(targetName(t))}</option>`).join('')}</select>`
    : `<b>${esc(targetName())}</b>`;
  return `<div class="target-bar"><span class="tb-label">正在寫</span>${picker}
    <button type="button" class="link-btn" data-act="goto" data-step="0">修改校系</button>
    ${note ? `<p class="bar-note">${esc(note)}</p>` : ''}</div>`;
}
function navButtons(next) {
  return `<div class="nav">${S.step ? btn('back', '← 上一步') : '<span></span>'}${next ? btn('next', next, 'primary') : ''}</div>`;
}

function sidebar() {
  const step = S.step;
  const guide = parseGuide(T().guide);
  const ex = matchExample();
  const parts = [];
  if (step === 0) {
    parts.push(`<div class="side-card accent"><h3>D2 要寫什麼？</h3><ol class="plain">${SECTION_TITLES.map((s) => `<li>${s}</li>`).join('')}</ol>
      <p>三段要連成一條線：<b>我做過什麼 → 所以想讀這個系 → 進去後打算怎麼學</b>。</p></div>`);
    parts.push(`<div class="side-card"><h3>教授看 D2 的重點</h3><ul class="plain">
      <li>務實致用：你做過什麼、會什麼</li><li>有反思：困難、解決方法、學到什麼</li><li>真實：自己寫，面試會被追問</li><li>質重於量：深入寫一兩件就好</li></ul>
      <p class="small">整理自 ${ext(D2.links.handbook, '招策會《升學四技二專學習歷程備審資料準備手冊》')}</p></div>`);
    parts.push(`<div class="side-card"><h3>先看別人怎麼寫</h3><p>${D2.examples.map((e) => e.voc).join('、')}各有一份完整範例。</p>${btn('examples', '看完整範例', 'outline small')}</div>`);
  } else if (step <= 3) {
    const lines = guide.sections[step - 1];
    if (lines.length) {
      const keys = keysIn(lines.join(' '));
      parts.push(`<div class="side-card accent"><h3>${guide.sample ? '常見指引（還沒貼本系的）' : '本系指引這樣寫'}</h3>
        <ul class="plain">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        ${keys.length ? `<p>${keys.map((k) => `<span class="pill">${k}</span>`).join('')}</p>` : ''}
        ${guide.sample ? '<button type="button" class="link-btn" data-act="goto" data-step="0">去貼上本系的 GoTech 指引</button>' : ''}</div>`);
    }
    parts.push(`<div class="side-card"><h3>範例：${esc(ex.voc)} → ${esc(ex.dept)}</h3><p class="ex-snippet">${esc(ex.sections[step - 1]).replace(/\n/g, '<br>')}</p>
      ${btn('examples', '看其他科別的範例', 'outline small')}</div>`);
    parts.push(`<div class="side-card"><h3>想不起細節？</h3><p>複製指令到 ChatGPT 或 Gemini，AI 會根據你寫的內容問你 3 個問題，幫你想起更多細節。</p>${btn('copy-coach', '複製「請 AI 追問我」', 'outline small')}<p class="feedback small" id="coach-feedback" role="status"></p></div>`);
  } else {
    parts.push(`<div class="side-card accent"><h3>送出前最後檢查</h3><ul class="plain">
      <li>校名、系名都正確（報多個志願最容易寫錯）</li><li>每件事都是真的，面試問得出細節</li><li>有數字、有課名、有具體行動</li><li>大聲念一遍，不順的地方改掉</li></ul></div>`);
    if (S.targets.length > 1) parts.push('<div class="side-card"><h3>其他志願</h3><p>反思的經驗共用；動機和計畫要依各系修改。用上方的選單切換志願。</p></div>');
  }
  return parts.join('');
}

function stepDone(i) {
  const t = T();
  if (i === 0) return Boolean(S.voc && t.school && t.dept);
  if (i === 1) return S.exps.some((e) => e.scene.trim() && e.action.trim()) && !S.exps.some((e) => blanks(Object.values(e).join('')));
  if (i === 2) return ['spark', 'know', 'connect'].every((k) => t[k].trim() && !blanks(t[k]));
  if (i === 3) return ['near', 'mid', 'far'].every((k) => t[k].trim() && !blanks(t[k]));
  return [1, 2, 3].every(stepDone) && !t.drafts.some(blanks);
}
function stepNav() {
  return STEPS.map((s, i) => `<button type="button" class="step${i === S.step ? ' current' : ''}${stepDone(i) ? ' done' : ''}" data-act="goto" data-step="${i}" ${i === S.step ? 'aria-current="step"' : ''}>
    <span class="n">${stepDone(i) && i !== S.step ? '✓' : i + 1}</span><span class="t">${s.label}</span></button>`).join('');
}

function render(focus = false) {
  cardCount = 0;
  const s = STEPS[S.step];
  const body = [pageTarget, pageReflection, pageMotivation, pagePlan, pageFinal][S.step]();
  $('#steps').innerHTML = stepNav();
  $('#sheet').innerHTML = `<p class="step-label">步驟 ${S.step + 1}／${STEPS.length}</p><h2 id="step-title" tabindex="-1">${s.title}</h2><p class="intro">${s.intro}</p>${body}`;
  $('#sidebar').innerHTML = sidebar();
  $('#demo-banner').hidden = !demo;
  if (focus) {
    $('#step-title').focus({ preventScroll: true });
    const top = $('#steps').getBoundingClientRect().top + window.scrollY - 8;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }
}

function go(step) {
  S.step = Math.max(0, Math.min(STEPS.length - 1, step));
  ui.open = {};
  save();
  render(true);
}

/* ---------- 插入文字 ---------- */
function selectNextBlank(area, from = 0) {
  let pos = area.value.indexOf(BLANK, from);
  if (pos < 0) pos = area.value.indexOf(BLANK);
  if (pos < 0) return false;
  area.focus();
  area.setSelectionRange(pos, pos + BLANK.length);
  return true;
}
const commit = (area) => area.dispatchEvent(new Event('input', { bubbles: true }));
function insertTemplate(path, i) {
  const def = cardDefs[path];
  const area = $(`textarea[data-path="${path}"]`);
  if (!def || !area) return;
  const material = path.startsWith('e') ? getPath(`${path.split('.')[0]}.material`) : '';
  const text = fillVars(def.q.options[i].tpl, material);
  const current = area.value.replace(/\s+$/, '');
  const joiner = !current ? '' : def.plan ? '\n' : /[。！？」]$/.test(current) ? '' : '。';
  const start = current.length + joiner.length;
  area.value = current + joiner + text;
  commit(area);
  if (!selectNextBlank(area, start)) { area.focus(); area.setSelectionRange(area.value.length, area.value.length); }
}
function fillText(path, text) {
  const area = $(`textarea[data-path="${path}"]`);
  if (!area) return;
  let a = area.selectionStart;
  let b = area.selectionEnd;
  if (area.value.slice(a, b) !== BLANK) {
    const pos = area.value.indexOf(BLANK);
    if (pos >= 0) { a = pos; b = pos + BLANK.length; } else if (ui.lastField !== area) { a = b = area.value.length; }
  }
  area.value = area.value.slice(0, a) + text + area.value.slice(b);
  commit(area);
  if (!selectNextBlank(area, a + text.length)) { area.focus(); area.setSelectionRange(a + text.length, a + text.length); }
}

/* ---------- 匯出 ---------- */
function exportText(t = T()) {
  return `D2 學習歷程自述\n${targetName(t)}\n\n${SECTION_TITLES.map((title, i) => `${'一二三'[i]}、${title}\n${t.drafts[i].trim()}`).join('\n\n')}\n`;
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
function aiPolishPrompt() {
  const t = T();
  const guide = parseGuide(t.guide);
  return `你是台灣技專校院四技二專甄選入學的備審輔導老師。請幫我潤飾下面這份 D2 學習歷程自述。
申請校系：${targetName(t)}；我的高職科別：${vocName()}。
規則：
1. 只能使用我寫到的經驗、數字和想法，不可以新增我沒做過的事、證照、成績或課程。
2. 保留高職生自然、真誠的語氣，不要用華麗空泛的詞。
3. 每段先給修改後的版本，再用條列說明你改了哪裡。
4. 如果有地方不夠具體，請在最後列出最多 3 個問題問我，不要自己編。
${guide.sample ? '' : `\n這個系的 D-2 準備指引：\n${t.guide.trim()}\n`}
${exportText(t)}`;
}
function aiCoachPrompt() {
  const t = T();
  const i = S.step - 1;
  const guide = parseGuide(t.guide);
  return `你是台灣技專校院四技二專甄選入學的備審輔導老師。我正在寫 D2 學習歷程自述的「${SECTION_TITLES[i]}」。
申請校系：${targetName(t)}；我的高職科別：${vocName()}。
請根據我目前寫的內容，問我 3 個簡單、具體、高職生容易回答的問題，幫我想起更多細節（例如當時的數字、我做的步驟、別人的回饋）。不要幫我寫內容，只要問問題。
${guide.sample ? '' : `\n這個系的指引：\n${guide.sections[i].join('\n')}\n`}
我目前寫的：
${compose(t)[i] || '（還沒寫）'}`;
}

/* ---------- 範例視窗 ---------- */
function showExamples(index) {
  const i = index ?? D2.examples.indexOf(matchExample());
  const e = D2.examples[i];
  $('#ex-tabs').innerHTML = D2.examples.map((x, j) => `<button type="button" class="ttab" data-ex="${j}" aria-pressed="${i === j}">${esc(x.voc)}</button>`).join('');
  $('#ex-body').innerHTML = `<p class="ex-meta">${esc(e.voc)} → <b>${esc(e.school)} ${esc(e.dept)}</b></p>
    <div class="ex-notes"><b>寫得好的地方</b><ul>${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
    ${e.sections.map((txt, j) => `<h3>${'一二三'[j]}、${SECTION_TITLES[j]}</h3><p class="ex-text">${esc(txt).replace(/\n/g, '<br>')}</p>`).join('')}
    <p class="small muted">範例學生是虛構的，課程名稱只示範寫法，請以各校系網站為準。不要照抄，教授看得出來。</p>`;
  if (!$('#examples').open) $('#examples').showModal();
  $('#ex-body').scrollTop = 0;
}

/* ---------- 試用範例 ---------- */
function openDemo() {
  demo = true;
  ui.open = {};
  S = fresh();
  const e = D2.examples[0];
  S.voc = e.voc;
  Object.assign(S.targets[0], { school: e.school, dept: e.dept, cat: e.cat });
  Object.assign(S.exps[0], {
    material: '技能檢定（自來水管配管／室內配線）',
    scene: '高一時，我準備自來水管配管丙級檢定，練習的重點是銅管銲接和試壓不漏水。',
    difficulty: '第一次考試時，銅管銲接處受熱不均，送水試壓後接頭馬上滲水，當下我很懷疑自己是不是不適合這一科。',
    action: '考完後我主動請教已經通過的同學，發現是加熱時火焰沒有繞著管子均勻移動，於是我每次練習都放慢速度，並記錄每個接頭有沒有漏水。',
    result: '第＿＿次考試時，我順利考取自來水管配管丙級證照。',
    gain: '這次經驗讓我學會先找出失敗的原因再改進，也發現自己是比起死背，更喜歡動手做的人。',
  });
  Object.assign(S.targets[0], {
    link: '高職三年累積的配線與配管實作經驗，是我學習智慧自動化的基礎；我希望在大學把它延伸到自動控制和機器人應用。',
    spark: '做專題遙控車時，我只會照著範例接線和改程式，卻說不出馬達為什麼會這樣轉，因此想更深入了解自動控制。',
    know: `我查閱${e.school}${e.dept}的課程地圖，看到有「可程式控制器」和「機器人學」等課程，正好能接續我在高職學的配線實作。`,
    connect: '我在高職已經學會基本配線和 Arduino，但還不懂完整的控制系統；我希望透過「自動控制」這門課，學會設計會自己判斷的機器。',
    why: '勤益科大位於台中，附近有許多精密機械和工業區，對想往自動化產業發展的我來說是很好的環境。',
    near: '預習大一的「微積分」和「電路學」，每週讀完一章。\n每天花 30 分鐘聽英文和看影集，加強英文理解。',
    mid: '大一大二：修好「電路學」和「程式設計」等基礎課，維持班上成績前 20%。\n考取室內配線乙級證照。\n多益達到 550 分以上。\n大三大四：把高職的遙控車延伸成大學專題，題目方向是自動避障搬運車。',
    far: '進入自動化設備產業，擔任設備工程師，把大學所學用在產線上。',
  });
  S.step = 1;
  render(true);
}
function exitDemo() {
  demo = false;
  ui.open = {};
  S = load();
  render(true);
}

/* ---------- 事件 ---------- */
document.addEventListener('click', async (ev) => {
  const exTab = ev.target.closest('[data-ex]');
  if (exTab) { showExamples(Number(exTab.dataset.ex)); return; }
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const path = el.dataset.path;
  switch (act) {
    case 'goto': go(Number(el.dataset.step)); break;
    case 'next': go(S.step + 1); break;
    case 'back': go(S.step - 1); break;
    case 'voc': S.voc = el.dataset.v; save(); render(); break;
    case 'cat': T().cat = el.dataset.v; T().catManual = true; save(); $('#cat-chips').innerHTML = catChips(); break;
    case 'pick-target': S.cur = Number(el.dataset.i); ui.open = {}; save(); render(); break;
    case 'add-target':
      S.targets.push(newTarget());
      S.cur = S.targets.length - 1;
      save(); render();
      $('input[data-path="t.school"]')?.focus();
      break;
    case 'del-target':
      if (confirm(`確定刪除「${targetName()}」這個志願，以及它的就讀動機和計畫嗎？`)) {
        S.targets.splice(S.cur, 1);
        S.cur = Math.max(0, S.cur - 1);
        save(); render();
      }
      break;
    case 'material': {
      const n = Number(el.dataset.i);
      S.exps[n].material = el.dataset.v;
      save(); render();
      $$('.exp')[n]?.querySelector('.q textarea')?.focus({ preventScroll: true });
      break;
    }
    case 'add-exp':
      S.exps.push(newExp());
      save(); render();
      $$('.exp')[S.exps.length - 1]?.scrollIntoView({ behavior: 'smooth' });
      break;
    case 'del-exp':
      if (confirm('確定刪除這個經驗嗎？')) { S.exps.splice(Number(el.dataset.i), 1); save(); render(); }
      break;
    case 'opt': {
      const i = Number(el.dataset.i);
      ui.open[path] = ui.open[path] === i ? undefined : i;
      $$(`[data-act="opt"][data-path="${path}"]`).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === ui.open[path])));
      $(`[data-panel="${path}"]`).innerHTML = optPanel(path);
      break;
    }
    case 'insert': insertTemplate(path, Number(el.dataset.i)); break;
    case 'fill': fillText(path, el.dataset.text); break;
    case 'next-blank': {
      const area = $('textarea', el.closest('.q'));
      selectNextBlank(area, area.selectionEnd || 0);
      break;
    }
    case 'search-dept': {
      const t = T();
      window.open('https://www.google.com/search?q=' + encodeURIComponent(`${t.school} ${t.dept} 課程地圖`.trim()), '_blank', 'noopener');
      break;
    }
    case 'open-gotech': window.open(D2.links.gotech, '_blank', 'noopener'); break;
    case 'regen': {
      const i = Number(el.dataset.i);
      if (confirm('用前面的答案重新產生這一段？你在這裡直接改的文字會被取代。')) { T().edited[i] = false; save(); render(); }
      break;
    }
    case 'copy': {
      const ok = await copy(exportText());
      $('#feedback').textContent = ok ? '已複製全文，可以貼到 Word 或 Google 文件排版。' : '無法複製，請改用下載。';
      break;
    }
    case 'download': {
      const t = T();
      const url = URL.createObjectURL(new Blob(['﻿' + exportText()], { type: 'text/plain;charset=utf-8' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `D2-${(t.school + t.dept) || '學習歷程自述'}.txt` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#feedback').textContent = '已下載文字檔。';
      break;
    }
    case 'print': {
      const t = T();
      $('#print-copy').innerHTML = `<h1>D2 學習歷程自述</h1><p class="p-sub">${esc(targetName(t))}</p>${SECTION_TITLES.map((title, i) => `<h2>${'一二三'[i]}、${title}</h2>${t.drafts[i].trim().split(/\n\n+/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}`).join('')}`;
      window.print();
      break;
    }
    case 'copy-ai': {
      const ok = await copy(aiPolishPrompt());
      $('#feedback').textContent = ok ? '已複製 AI 潤稿指令，貼到 ChatGPT 或 Gemini 即可。' : '無法複製。';
      break;
    }
    case 'copy-coach': {
      const ok = await copy(aiCoachPrompt());
      $('#coach-feedback').textContent = ok ? '已複製，貼到 ChatGPT 或 Gemini。' : '無法複製。';
      break;
    }
    case 'examples': showExamples(); break;
    case 'close-examples': $('#examples').close(); break;
    case 'demo': openDemo(); break;
    case 'exit-demo': exitDemo(); break;
    case 'reset':
      if (confirm('確定清除這台裝置上的所有草稿嗎？這個動作無法復原。')) {
        S = fresh(); demo = false; ui.open = {};
        try { localStorage.removeItem(KEY); } catch {}
        render(true);
      }
      break;
  }
});

document.addEventListener('focusin', (ev) => {
  if (ev.target.matches('textarea[data-path]')) ui.lastField = ev.target;
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset.change === 'switch-target') { S.cur = Number(el.value); ui.open = {}; save(); render(); }
  if (el.dataset.tick) { T().ticks[el.dataset.tick] = el.checked; save(); }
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
    if (path === 't.guide') $('#guide-preview').innerHTML = guidePreview(parseGuide(el.value));
    if (path.endsWith('.material')) {
      const n = path.slice(1, path.indexOf('.'));
      $$(`[data-act="material"][data-i="${n}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === el.value)));
    }
    const note = $(`[data-blanks="${path}"]`);
    if (note) note.innerHTML = blankNote(el.value);
  } else if (el.dataset.draft !== undefined) {
    const i = Number(el.dataset.draft);
    T().drafts[i] = el.value;
    T().edited[i] = true;
    $(`[data-checks="${i}"]`).innerHTML = checkList(checks(T(), i));
    $(`[data-count="${i}"]`).textContent = `${el.value.replace(/\s/g, '').length} 字`;
    refreshSummary();
  } else return;
  $('#steps').innerHTML = stepNav();
  save();
});

$('#examples').addEventListener('click', (ev) => { if (ev.target === $('#examples')) $('#examples').close(); });
render();
