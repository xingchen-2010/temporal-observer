/* ============================================================
   时空观测工作站 V-07 · 渲染与状态
   ------------------------------------------------------------
   puzzles.js 管内容，这个文件管行为。
   ============================================================ */

const SAVE_KEY = "tob_v07_save";

const state = {
  visitorName: "NOX",   // 玩家姓名，登录时填写
  channel: "visitor",    // 登录通道：visitor / linyan / admin
  level: 0,
  seen: [],          // 已读卷宗 id
  recSeen: [],       // 已听录音 id
  archived: false,
  verdict: null,          // 提交的归档结论 key
  archivedCases: {},      // 各案件的归档结论 { caseId: verdictKey }
  playerEnding: null,     // 管理员改写的玩家线结局 key
  adminAnchorPrompted: false,
  linEnding: null,        // 林砚的线被改成哪种结局
  reverseByPlayer: false, // 是否由玩家反向锚定
  playerEndingLocked: false, // 玩家线结局已提交（防重复）
  linEndingLocked: false,    // 林砚线结局已提交（防重复）
  searchHits: [],         // 搜到的索引条目 id
  sideDone: [],           // 已完成的支线 id
  searchQueries: [],      // 搜索过的关键词
  searchLog: [],          // 检索痕迹：{q,n,key,t,miss}
  archiveDraft: {},       // 归档表草稿 { entryId: optionKey }
  finalPhase: false,      // 案件全部归案后解锁最终阶段
  selfAnchored: false,    // 已自锚
  cleared: false,         // 已通关
  rulesAccepted: false,   // 是否已确认阅读守则（确认后才能输入密钥）
  baseSeen: false,        // 是否已读完「本时空卷宗」（LEVEL-4 前置）
  intervened: [],         // 已完成真实干预的卷宗 id（每卷宗只能一次）
  lastIntervention: null, // 最后一次干预的目标，用于结局文案
  previewWarned: false,   // L1 首次输入 preview 已给过警告
  lineWarned: false,      // L2 首次输入 line 已给过警告
  log: [],
  current: null,
  consoleOpen: false,
  cmdHistory: [],
  historyIdx: -1,
  loginHints: 0
};

/* ---------- 存档 ----------
   两种登录方式：
   · 正常密钥  -> 保存数据，退出重进可继续
   · 专属码    -> 不保存（测试用），每次都是干净的
   由登录时的 setPersistence(true/false) 决定。 */
let STORAGE_ENABLED = false;

function setPersistence(on){ STORAGE_ENABLED = !!on; }

function save(){
  if(!STORAGE_ENABLED) return;
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      visitorName: state.visitorName,
      level: state.level, seen: state.seen, recSeen: state.recSeen,
      archived: state.archived, verdict: state.verdict, archivedCases: state.archivedCases,
      searchHits: state.searchHits, searchQueries: state.searchQueries, sideDone: state.sideDone,
      searchLog: state.searchLog,
      rulesAccepted: state.rulesAccepted, baseSeen: state.baseSeen,
      intervened: state.intervened, log: state.log
    }));
  }catch(e){}
}
function load(){
  if(!STORAGE_ENABLED) return false;
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return false;
    const d = JSON.parse(raw);
    state.visitorName = d.visitorName ?? 'NOX';
    state.level     = d.level ?? 0;
    state.seen      = d.seen ?? [];
    state.recSeen   = d.recSeen ?? [];
    state.archived  = d.archived ?? false;
    state.verdict   = d.verdict ?? null;
    state.archivedCases = d.archivedCases ?? {};
    state.searchHits = d.searchHits ?? [];
    state.sideDone   = d.sideDone ?? [];
    state.searchQueries = d.searchQueries ?? [];
    state.searchLog   = d.searchLog ?? [];
    state.intervened = d.intervened ?? [];
    state.rulesAccepted = d.rulesAccepted ?? (state.level > 0);
    state.baseSeen  = d.baseSeen ?? false;
    state.log       = d.log ?? [];
    return true;
  }catch(e){ return false; }
}
function resetSave(){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
}

/* 清掉本地存档（专属码登录时会调用，保证测试环境干净） */
function purgeLegacySave(){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
}

/* ---------- 工具 ---------- */
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function nowStamp(){
  const d = new Date();
  return `${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")} `
       + `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}

function pushLog(msg){
  state.log.push({ t: nowStamp(), m: msg });
  if(state.log.length > 40) state.log.shift();
  renderEventlog();
  save();
}
function renderEventlog(){
  const box = $("#eventlog");
  if(!box) return;
  box.innerHTML = state.log.slice().reverse()
    .map((e,i)=>`<div class="${i===0?'new':''}">[${e.t}] ${esc(e.m)}</div>`).join("");
}

/* ---------- 屏幕切换 ---------- */
function showScreen(id){
  $$(".screen").forEach(s => s.classList.remove("active"));
  const el = $("#screen-" + id);
  if(el) el.classList.add("active");
}

/* ============================================================
   登录
   ============================================================ */
function initLogin(){
  const form  = $("#login-form");
  const input = $("#access-key");
  const err   = $("#login-error");

  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = GAME.login.normalize(input.value);

    // 玩家姓名
    const nameInput = $("#visitor-name");
    const typedName = nameInput ? String(nameInput.value || "").trim().slice(0, 20) : "";

    /* 特殊通道的姓名校验：必须与配置中的名字完全一致（英文区分大小写） */
    function nameMatches(cfg){
      const list = cfg.names || (cfg.name ? [cfg.name] : []);
      if(!list.length) return true;
      return list.includes(typedName);
    }

    /* 姓名不符：只说"不符"。不透露正确姓名，不给次数，不给格式提示，永远如此。 */
    function rejectName(cfg){
      err.style.color = "var(--danger)";
      err.textContent = cfg.nameMismatch || "接入被拒绝：姓名与身份不符。";
      try{ if(nameInput) nameInput.select(); }catch(e){}
    }

    // 管理员通道：直接授予最终权限（LEVEL-4），不存档；姓名必须匹配
    if(GAME.login.admin && v === GAME.login.normalize(GAME.login.admin.key)){
      if(!nameMatches(GAME.login.admin)){
        rejectName(GAME.login.admin);
        return;
      }
      setPersistence(false);
      resetSave();
      resetRuntimeState();
      state.visitorName = typedName;
      state.channel = "admin";
      state.rulesAccepted = true;
      // 补齐所有前置：全权限 + 本线基准 + 允许锚定
      state.level = GAME.login.admin.level ?? 4;
      state.baseSeen = true;
      err.style.color = "var(--danger)";
      err.textContent = GAME.login.admin.message;
      setTimeout(()=> enterStation(), 400);
      return;
    }

    // 隐藏通道（测试用专属码）：姓名必须匹配，本次会话不保存任何数据
    if(GAME.login.bypass && v === GAME.login.normalize(GAME.login.bypass.key)){
      if(!nameMatches(GAME.login.bypass)){
        rejectName(GAME.login.bypass);
        return;
      }
      setPersistence(false);      // 不保存
      resetSave();                // 清掉之前正常登录留下的存档
      resetRuntimeState();        // 同时清空内存状态，确保是干净环境
      state.visitorName = typedName;
      state.channel = "linyan";
      state.rulesAccepted = true;
      err.style.color = "var(--warn)";
      err.textContent = GAME.login.bypass.message;
      setTimeout(()=> enterStation(), 400);
      return;
    }

    // 普通通道：使用玩家填写的名字
    state.channel = "visitor";
    state.visitorName = typedName || "NOX";

    // 守则未确认前，接入一律拒绝
    if(!state.rulesAccepted){
      err.style.color = "var(--danger)";
      err.textContent = "接入被拒绝：尚未确认临时访客观测守则。";
      return;
    }
    if(!v){ err.textContent = GAME.login.errors.empty; return; }
    if(v === GAME.login.normalize(GAME.login.key)){
      setPersistence(true);       // 正常登录：保存数据
      err.style.color = "var(--accent)";
      err.textContent = "密钥校验通过。正在接入工作站……";
      setTimeout(()=> enterStation(), 620);
    }else{
      err.style.color = "var(--danger)";
      state.loginHints++;
      const limit = GAME.login.formatHintAfter || 5;
      err.textContent = GAME.login.errors.wrong;
      if(state.loginHints >= limit){
        // 第 limit 次之后：只告知「格式」，不给答案
        err.innerHTML = GAME.login.errors.wrong
          + "<br><span class='faint'>已连续失败 " + state.loginHints + " 次。"
          + "<br>密钥格式：<b style='color:var(--warn)'>" + GAME.login.formatHint + "</b>"
          + "<br>代号与批次编号都在本页的档案备注与守则里。</span>";
      }
      input.select();
    }
  });

  // 打开守则
  const openRules = () => $("#modal-rules").classList.add("open");
  $("#btn-rules").addEventListener("click", openRules);
  const btnRules2 = $("#btn-rules-2");
  if(btnRules2) btnRules2.addEventListener("click", openRules);

  // 勾选后才允许确认
  const chk = $("#chk-read");
  const confirmBtn = $("#btn-rules-close");
  const syncConfirm = () => {
    if(confirmBtn) confirmBtn.disabled = !(chk && chk.checked);
  };
  if(chk){
    chk.addEventListener("change", syncConfirm);
    syncConfirm();
  }

  // 确认已阅读 -> 解锁接入
  if(confirmBtn) confirmBtn.addEventListener("click", () => {
    if(!(chk && chk.checked)) return;
    state.rulesAccepted = true;
    save();
    $("#modal-rules").classList.remove("open");
    unlockLogin(true);
  });

  // 点击遮罩不关闭（必须走确认流程）
  $("#modal-rules").addEventListener("click", e => {
    if(e.target.id === "modal-rules"){
      // 轻微抖动提示必须确认
      const box = $("#modal-rules").querySelector(".modal-box");
      if(box){ box.style.animation = "none"; void box.offsetWidth; box.style.animation = "shake .3s"; }
    }
  });

  unlockLogin(!!state.rulesAccepted);
}

/* 解锁/锁定登录输入区
   注意：输入框始终保持可输入（隐藏通道需要它），
   守则未确认时由提交逻辑拒绝，并在界面上保持"锁定"的视觉提示。 */
function unlockLogin(accepted){
  const on = accepted === true;
  const input = $("#access-key");
  const btn   = $("#btn-connect");
  const note  = $("#login-lock-note");
  if(!input || !btn) return;
  input.disabled = false;                 // 始终可输入
  btn.disabled   = false;
  input.placeholder = on ? "输入密钥后按回车" : "尚未通过守则确认 · 可输入密钥";
  if(note) note.classList.toggle("hidden", on);
  input.classList.toggle("locked", !on);
  if(on && !input.value) setTimeout(()=> input.focus(), 80);
}

function enterStation(){
  pushLog("临时访客接入工作站 V-07");
  showScreen("main");
  renderAll();
  openFile("brief");

  // 管理员（站外上级）登录后，控制台打印身份说明
  if(state.channel === "admin"){
    const brief = (GAME.login.admin && GAME.login.admin.brief) || [];
    setTimeout(()=>{
      openConsole();
      conPrint("", "");
      brief.forEach(line => conPrintHTML(`<span class="warn">${esc(line)}</span>`));
      conPrint("", "");
    }, 350);
  }
}

/* ============================================================
   主界面渲染
   ============================================================ */
function renderAll(){
  renderLevel();
  renderFiles();
  renderReadDefault();
  renderTimeline();
  renderProgress();
  renderQuests();
  renderEventlog();
  renderRecCount();
}

function renderLevel(){
  const badge = $("#level-badge");
  badge.textContent = sessionDesc();
  badge.classList.toggle("up", state.level >= 3);
  badge.title = "";
  // 归档者姓名
  const whoName = $("#who-name");
  if(whoName) whoName.textContent = state.visitorName || "NOX";
  // 名字旁的版本号
  const whoVer = $("#who-ver");
  if(whoVer) whoVer.textContent = GAME.version || "";
  const head = $("#console-panel .console-head span");
  if(head) head.textContent = `控制台 · ${state.visitorName || "NOX"}@station-v07 · ${sessionDesc()} · ${GAME.version || ""}`;

  // 管理员欢迎横幅（仅管理员通道）
  const banner = $("#admin-banner");
  if(banner){
    const on = state.channel === "admin";
    banner.classList.toggle("hidden", !on);
    if(on){
      const txt = $("#admin-banner-text");
      if(txt) txt.textContent = "欢迎管理员到来";
    }
  }
}

function renderFiles(){
  const list = $("#file-list");
  const mainItems = GAME.files.map(f => {
    const unlocked = state.level >= f.need;
    const cls = ["file-item"];
    if(!unlocked) cls.push("locked");
    if(state.seen.includes(f.id)) cls.push("seen");
    if(state.current === f.id) cls.push("active");
    const icon = !unlocked ? "⊘" : "▤";
    return `<div class="${cls.join(' ')}" data-open="${f.id}" title="${unlocked?'':'权限不足'}">
      <span class="ico">${icon}</span>${esc(f.title)}
      ${unlocked?'<span class="read-dot"></span>':'<span class="badge" style="background:var(--fg-faint);color:var(--bg)">锁</span>'}
    </div>`;
  }).join("");

  // 支线案件（可选）
  const sides = GAME.sideCases || [];
  const sideItems = sides.length ? `
    <div class="panel-title mt">支线 · 可选</div>
    <div class="file-list side-list">${sides.map(s => {
      const unlocked = state.level >= (s.need || 0);
      const done = isSideDone(s.id);
      const cls = ["file-item"];
      if(!unlocked) cls.push("locked");
      if(state.current === s.id) cls.push("active");
      const icon = !unlocked ? "⊘" : (done ? "✓" : "◇");
      return `<div class="${cls.join(' ')}" data-open="${esc(s.id)}" title="${unlocked ? esc(s.hint) : '权限不足'}">
        <span class="ico">${icon}</span>${esc(s.title)}
        ${done ? '<span class="badge" style="background:var(--accent)">已读</span>'
               : (unlocked ? '' : '<span class="badge" style="background:var(--fg-faint);color:var(--bg)">锁</span>')}
      </div>`;
    }).join("")}</div>` : "";

  list.innerHTML = mainItems + sideItems;
}

function renderReadDefault(){
  $("#read-title").textContent = t("read.welcome");
  $("#read-body").innerHTML = `
    <p>${t("read.defaultBody")}</p>
    <p>左侧为你可访问的卷宗。请依次读取、记录，并在完成后执行归档。</p>
    <p class="dim">你本来只需要浏览卷宗、看完记录，完成归档，退出系统。</p>
    <p class="dim">——但你可以主动去探索。</p>`;
  renderReadActionsDefault();
}

/* ---------- 案件归档 ---------- */
function caseDef(id){
  const single = GAME.case1;
  if(single && (id === "case1" || id === single.id)) return single;
  return (GAME.cases || []).find(c => c.id === id) || null;
}

/* 某个案件的完成进度 */
function caseProgress(def){
  if(!def) return { total: 0, done: 0, missing: [], keyNeed: 0, keyHave: 0, filesOk: false, ready: false };
  const req = def.requirement || [];
  const done = req.filter(id => state.seen.includes(id));
  const missing = req.filter(id => !state.seen.includes(id))
    .map(id => {
      const f = GAME.files.find(x => x.id === id);
      return f ? f.title : id;
    });
  const minKeys = def.minKeyClues || 0;
  const filesOk = missing.length === 0;
  const ready = filesOk && keyFound() >= minKeys && !def.pending;
  return { total: req.length, done: done.length, missing,
           keyNeed: minKeys, keyHave: keyFound(), filesOk, ready };
}

/* 当前正在看的卷宗属于哪个案件（简报等无归属时返回 null） */
function currentCase(){
  const f = GAME.files.find(x => x.id === state.current);
  if(!f || !f.case) return null;
  return caseDef(f.case);
}

/* 兼容旧调用：以"当前案件"为准，没有当前案件时退回第一个 */
function archiveReady(){
  const c = currentCase() || caseDef("case1");
  return !!c && caseProgress(c).ready;
}
function archiveProgress(){
  const c = currentCase() || caseDef("case1");
  return caseProgress(c);
}

function renderReadActionsDefault(){
  const box = $("#read-actions");
  if(!box) return;
  let html = "";

  const cs = currentCase();
  const csArchived = !!(cs && state.archivedCases && state.archivedCases[cs.id]);

  if(cs){
    const pr = caseProgress(cs);

    if(csArchived){
      const way = String(state.archivedCases[cs.id] || "");
      const label = way.startsWith("rewritten:")
        ? `${cs.label} 已结案（分支改写）`
        : `${cs.label} 已归档`;
      html += `<span class="dim" style="font-size:12px;align-self:center;color:var(--accent)">`
        + `${esc(label)}</span>`;
    }else if(cs.pending){
      // 结论未定义：显示未完成，不给提交按钮
      html += `<span class="dim" style="font-size:12px;align-self:center" title="${esc(cs.pendingText || '')}">`
        + `${esc(cs.label)} · <span style="color:var(--warn)">未完成</span>`
        + `（${pr.done}/${pr.total}）</span>`;
    }else if(pr.ready){
      html += `<button class="btn" data-archive-case="${esc(cs.id)}">${esc(t("archive.submit").replace("{n}",0).replace("{total}",5).replace("（0/5）","").trim() || cs.btnText)}</button>`;
    }else{
      const parts = [];
      if(pr.missing.length) parts.push(`未读：${pr.missing.join('、')}`);
      if(pr.keyHave < pr.keyNeed) parts.push(`证据不足（关键线索 ${pr.keyHave}/${pr.keyNeed}）`);
      html += `<span class="dim" style="font-size:12px;align-self:center" title="${esc(parts.join(' · '))}">`
        + `${esc(cs.hintLabel)}（${pr.done}/${pr.total}）`
        + (parts.length ? ` · ${esc(parts.join(' · '))}` : '')
        + `</span>`;
    }
  }

  html += `<button class="btn btn-sm" id="btn-open-console" style="border-color:var(--line);color:var(--fg-dim)">打开控制台</button>`;
  box.innerHTML = html;
  Array.from((document.querySelectorAll ? document.querySelectorAll("[data-archive-case]") : []) || [])
    .forEach(b => b.addEventListener("click", () => doArchive(b.dataset.archiveCase)));
  const b2 = $("#btn-open-console");
  if(b2) b2.addEventListener("click", openConsole);
}

/* ---------- 打开卷宗 ---------- */
function openFile(id){
  const f = GAME.files.find(x => x.id === id);
  if(!f) return;

  if(state.level < f.need){
    $("#read-title").textContent = t("read.denied");
    $("#read-body").innerHTML = `
      <p class="glitch">权限不足 / PERMISSION DENIED</p>
      <p>该卷宗受访问限制，当前会话无权读取。</p>
      <p class="dim">工作站的层级校验不可绕过。除非你知道它是怎么写的。</p>`;
    $("#read-actions").innerHTML = "";
    state.current = null;
    renderFiles();
    return;
  }

  // 额外前置：需要指定案件全部归档完成
  // 结论尚未定义的案件（pending）不计入阻塞条件
  if(f.needCases && f.needCases.length){
    const done = state.archivedCases || {};
    const missing = f.needCases.filter(cid => {
      if(done[cid]) return false;
      const c = caseDef(cid);
      return !(c && c.pending);   // pending 案件不算未完成
    });
    if(missing.length){
      $("#read-title").textContent = t("read.sealed");
      $("#read-body").innerHTML = `
        <p class="glitch">封存中 / SEALED</p>
        <p>${esc(f.lockedReason || "该卷宗暂未解封。")}</p>
        <p class="dim">未归案：${missing.map(cid => {
          const c = caseDef(cid);
          return c ? c.label : cid;
        }).join("、")}</p>`;
      $("#read-actions").innerHTML = "";
      state.current = null;
      renderFiles();
      return;
    }
  }

  state.current = id;
  if(!state.seen.includes(id)){
    state.seen.push(id);
    // 读到本时空卷宗 -> 建立锚定基准（LEVEL-4 前置条件之一）
    if(id === "file06" && !state.baseSeen){
      state.baseSeen = true;
      pushLog("本线基准卷宗已读取 · 锚定目标可锁定");
      // 铺垫第 2 级：读完之后，接管方开始"看"你的操作
      const omen = (GAME.ultimate && GAME.ultimate.omen) || {};
      setTimeout(()=>{
        (omen.baseRead || []).forEach((t, i) => {
          setTimeout(()=>{
            conPrint(t, "warn");
            if(i === (omen.baseRead||[]).length - 1){
              conPrint("（控制台右上角出现一个红色的点。它没有在闪。）", "sys");
            }
          }, i * 700);
        });
      }, 700);
    }
    save();
    pushLog(`读取卷宗：${f.title}`);
  }

  $("#read-title").textContent = f.title;

  // 分层档案：基础层始终显示；达到 deepNeed 后展开深层
  let bodyHtml = f.body;
  if(f.deepBody){
    if(state.level >= (f.deepNeed || 0)){
      bodyHtml += `<div class="deep-section">${f.deepBody}</div>`;
    }else{
      bodyHtml += `<div class="deep-locked">
        <span class="deep-lock-mark">◼</span>
        本档案存在溯源分段，当前会话无法展开。
        <span class="dim">（需要卷宗溯源权限）</span>
      </div>`;
    }
  }
  $("#read-body").innerHTML = bodyHtml;

  // 归档状态徽章：随当前归档状态实时填充
  Array.from((document.querySelectorAll ? document.querySelectorAll("[data-stamp]") : []) || []).forEach(el => {
    const isDone = state.archived;
    const label = isDone
      ? ((f.stamp && f.stamp.done) || "已归档")
      : ((f.stamp && f.stamp.pending) || "待归档");
    el.textContent = label;
    el.classList.toggle("stamp-done", isDone);
  });

  // 隐藏行：点一下（或悬停）即可看清
  Array.from((document.querySelectorAll ? document.querySelectorAll(".hidden-line") : []) || []).forEach(el => {
    el.addEventListener("click", () => {
      el.classList.add("revealed");
      pushLog("发现一条被涂掉的字");
      renderQuests();
    });
  });

  renderFiles();
  renderTimeline();
  renderProgress();
  renderQuests();
  renderReadActionsDefault();
  const pane = $(".panel-read");
  if(pane) pane.scrollTop = 0;
}

/* ---------- 全站检索 ----------
   守序玩家核心情报来源：搜关键词 -> 返回线索片段。
   搜到关键线索（key=true）才算建立证据基础。 */
function runSearch(q){
  const query = String(q || "").trim();
  if(!query) return [];          // 空查询不返回任何条目

  const idx = GAME.searchIndex || [];
  const ql = query.toLowerCase();

  return idx.filter(item => {
    // 锁定条目：必须完成其对应的支线才可检索
    if(item.locked){
      const owner = sideCaseForEntry(item);
      if(!owner || !isSideDone(owner.id)) return false;
    }
    return (item.keyword || []).some(k => {
      const kl = String(k || "").toLowerCase().trim();
      if(!kl) return false;       // 空关键词不能匹配一切
      return kl.includes(ql) || ql.includes(kl);
    });
  });
}

/* 某条支线是否已完成 */
function isSideDone(id){
  return (state.sideDone || []).includes(id);
}

/* 是否至少完成了一条支线（锁定检索词按支线粒度解锁） */
function sideUnlocked(){
  return (state.sideDone || []).length > 0;
}

/* 某条锁定词条是否已因其所属支线完成而解锁 */
function sideCaseForEntry(item){
  return (GAME.sideCases || []).find(c =>
    (c.rewardKeys || []).some(k => (item.keyword || []).includes(k))
  ) || null;
}

/* 已搜到的关键线索数量 */
function keyFound(){
  return (state.searchHits || []).filter(id => {
    const item = (GAME.searchIndex || []).find(x => x.id === id);
    return item && item.key;
  }).length;
}

function openSearch(){
  state.current = "search";
  renderFiles();

  $("#read-title").textContent = "全站检索";
  $("#read-body").innerHTML = `
    <p>检索范围：全部已归档卷宗、人员档案、残余记录。</p>
    <div class="search-tips">
      <div class="search-tips-title">检索语法：</div>
      <div class="search-tips-note">
        可检索<b>人名</b>、<b>时间</b>、<b>物证</b>、<b>案由</b>。<br>
        关键词越具体，命中越少；越笼统，命中越多，但大多无用。
      </div>
      <div class="search-chips">
        <button class="chip" data-kw="02:14">02:14</button>
        <button class="chip" data-kw="1977">1977</button>
        <button class="chip" data-kw="物证">物证</button>
      </div>
    </div>
    <div class="search-bar">
      <input id="search-input" type="text" spellcheck="false" autocomplete="off"
             placeholder="输入关键词，例如：女子 / 林砚 / 杀人">
      <button class="btn btn-sm" id="btn-search">检索</button>
    </div>
    <div id="search-result"></div>
    <div id="search-history" class="search-history"></div>`;

  $("#read-actions").innerHTML = `<button class="btn btn-sm" id="btn-back-home"
    style="border-color:var(--line);color:var(--fg-dim)">返回索引</button>`;
  const back = $("#btn-back-home");
  if(back) back.addEventListener("click", ()=>{ renderReadDefault(); renderFiles(); });

  const input = $("#search-input");
  const btn = $("#btn-search");
  const doIt = () => {
    const q = input ? input.value : "";
    renderSearchResults(q);
  };
  if(btn) btn.addEventListener("click", doIt);
  if(input){
    input.addEventListener("keydown", e => {
      if(e.key === "Enter"){ e.preventDefault(); doIt(); }
    });
    setTimeout(()=>{ try{ input.focus(); }catch(e){} }, 60);
  }
  // 快捷检索按钮
  Array.from(document.querySelectorAll ? document.querySelectorAll("[data-kw]") : []).forEach(chip => {
    chip.addEventListener("click", () => {
      const kw = chip.dataset.kw;
      if(input) input.value = kw;
      renderSearchResults(kw);
    });
  });
  renderReadActionsDefault();
  renderSearchHistory();
}

function renderSearchResults(q){
  const box = $("#search-result");
  if(!box) return;
  const query = String(q || "").trim();
  if(!query){
    box.innerHTML = `<p class="dim" style="margin-top:16px">请输入关键词。</p>`;
    return;
  }
  // 搜索本身也要求真的输入了内容，避免脏状态
  if(!query.length) return;

  const hits = runSearch(query);

  // 记录命中（去重）
  state.searchHits = state.searchHits || [];
  hits.forEach(h => { if(!state.searchHits.includes(h.id)) state.searchHits.push(h.id); });

  // 检索痕迹：每一次搜索都留档，包括落空的
  state.searchLog = state.searchLog || [];
  state.searchLog.push({
    q: query,
    n: hits.length,
    key: hits.filter(h => h.key).length,
    t: (typeof nowStamp === "function" ? nowStamp() : ""),
    miss: hits.length === 0
  });
  if(state.searchLog.length > 60) state.searchLog.shift();

  state.searchQueries = state.searchQueries || [];
  if(!state.searchQueries.includes(query)) state.searchQueries.push(query);
  save();

  const missN = state.searchLog.filter(l => l.miss).length;

  if(!hits.length){
    box.innerHTML = `<div class="search-empty">
      未找到与「${esc(query)}」匹配的记录。<br>
      <span class="dim">试试其它称呼、时间，或案件里的关键物证。</span>
    </div>
    <div class="search-trace">检索痕迹已记录：本条落空（累计落空 ${missN} 次）。</div>`;
  }else{
    box.innerHTML = `<div class="search-meta">命中 ${hits.length} 条记录</div>`
      + hits.map(h => `
        <div class="search-hit${h.key ? ' search-hit-key' : ''}">
          ${h.key ? '<span class="search-key-tag">关键线索</span>' : ''}
          <p>${h.text}</p>
        </div>`).join("")
      + `<div class="search-trace">检索痕迹已记录：命中 ${hits.length} 条（其中关键线索 ${hits.filter(h=>h.key).length} 条）。</div>`;
  }

  renderSearchHistory();
  pushLog(`检索「${query}」：命中 ${hits.length} 条`);
  renderSearchCount();
  renderQuests();
  renderReadActionsDefault();
}

/* 搜索历史（痕迹）面板 */
function renderSearchHistory(){
  const box = $("#search-history");
  if(!box) return;
  const log = (state.searchLog || []).slice().reverse();
  if(!log.length){
    box.innerHTML = `<div class="dim" style="font-size:11.5px">（尚无检索痕迹）</div>`;
    return;
  }
  const miss = log.filter(l => l.miss).length;
  box.innerHTML = `<div class="search-hist-title">
      检索痕迹 · 共 ${log.length} 次，落空 ${miss} 次
    </div>`
    + log.map(l => `<div class="search-hist-row${l.miss ? ' hist-miss' : ''}">
        <span class="hist-q">${esc(l.q)}</span>
        <span class="hist-n">${l.miss ? '落空' : l.n + ' 条'}</span>
      </div>`).join("");
}

function renderSearchCount(){
  const n = $("#search-count");
  if(n) n.textContent = String(keyFound());
}

/* ---------- 录音 ---------- */
/* ---------- 支线案件 ----------
   读完即完成；完成后解锁对应检索词条。 */
function openSideCase(id){
  const s = (GAME.sideCases || []).find(x => x.id === id);
  if(!s) return;

  if(state.level < (s.need || 0)){
    $("#read-title").textContent = "访问被拒绝";
    $("#read-body").innerHTML = `
      <p class="glitch">权限不足 / PERMISSION DENIED</p>
      <p>这条支线需要更高的会话权限。</p>`;
    state.current = null;
    renderFiles();
    return;
  }

  state.current = id;
  state.sideDone = state.sideDone || [];
  const firstTime = !state.sideDone.includes(id);
  if(firstTime){
    state.sideDone.push(id);
    pushLog(`支线完成：${s.title}`);
    save();
  }

  $("#read-title").textContent = s.title;
  $("#read-body").innerHTML = s.body
    + `<div class="side-reward">
         ${firstTime ? '✓ 支线完成 · ' : '已解锁 · '}${esc(s.rewardLabel)}
         <div class="dim" style="font-size:11.5px;margin-top:6px">
           这些词现在可以在「全站检索」里搜到。
         </div>
       </div>`;

  renderFiles();
  renderProgress();
  renderQuests();
  renderReadActionsDefault();
  const pane = $(".panel-read");
  if(pane) pane.scrollTop = 0;
}

/* ---------- 支线：直接把内容打印到控制台（手机端优先用这个） ----------
   不依赖阅读区布局，控制台是全屏的，一定能看到。 */
function openSideCaseInConsole(id){
  const s = (GAME.sideCases || []).find(x => x.id === id);
  if(!s) return;

  if(state.level < (s.need || 0)){
    openConsole();
    conPrint("", "");
    conPrintHTML('<span class="fail">' + t("common.noPower") + '</span>');
    conPrint(`该支线需要更高的会话权限（当前不足 L${s.need || 0}）。`, "fail");
    return;
  }

  state.current = id;
  state.sideDone = state.sideDone || [];
  const firstTime = !state.sideDone.includes(id);
  if(firstTime){
    state.sideDone.push(id);
    pushLog(`支线完成：${s.title}`);
    save();
  }

  openConsole();
  conPrint("", "");
  conPrintHTML(`<span class="ok">════ ${esc(s.title)} ════</span>`);
  conPrint("", "");
  printHtmlAsConsole(s.body, "sys");
  conPrint("", "");
  if(firstTime){
    conPrintHTML(`<span class="ok">✓ 支线完成 · ${esc(s.rewardLabel)}</span>`);
  }else{
    conPrintHTML(`<span class="ok">已解锁 · ${esc(s.rewardLabel)}</span>`);
  }
  conPrint("这些词现在可以在「全站检索」里搜到。", "sys");
  conPrint("", "");

  renderFiles();
  renderProgress();
  renderQuests();
}

/* 把一段 HTML 拆成纯文本逐行打印 */
function printHtmlAsConsole(html, cls){
  let text = String(html || "");
  text = text.replace(/<span class="stamp">[\s\S]*?<\/span>/g, "");
  text = text.replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, "\n");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<[^>]+>/g, "");
  text = text.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  text.split("\n").map(l => l.trim()).forEach(line => {
    if(line) conPrint(line, cls || "");
  });
}

function openRecordings(){
  state.current = "recordings";
  renderFiles();
  $("#read-title").textContent = "录音记录 · 非归档索引";
  const items = GAME.recordings.map((r,i)=>{
    const seen = state.recSeen.includes(r.id);
    const segs = audibleSegments(r);
    const total = r.segments ? r.segments.length : 1;
    let tag = "";
    if(!segs.length) tag = " · <span style='color:var(--fg-faint)'>当前权限无法解出</span>";
    else if(segs.length < total) tag = ` · <span style="color:var(--warn)">已解出 ${segs.length}/${total} 段</span>`;
    return `<div style="margin-bottom:10px">
      <button class="btn btn-sm" data-rec="${i}" style="border-color:var(--line);color:${seen?'var(--fg-dim)':'var(--accent)'}">
        ${seen?'重播':'播放'} · ${esc(r.title)}
      </button>${tag}
    </div>`;
  }).join("");
  $("#read-body").innerHTML = `
    <p>工作站根目录下存在一个未被编入归档索引的目录：<span class="code" style="display:inline;padding:1px 6px">/unlisted/</span></p>
    <p>目录内共 <b>${GAME.recordings.length}</b> 条录音。录音时间均为林砚离职前。</p>
    <div style="margin-top:18px">${items}</div>
    <div id="rec-player" style="margin-top:22px"></div>`;
  $("#read-actions").innerHTML = `<button class="btn btn-sm" id="btn-back-home" style="border-color:var(--line);color:var(--fg-dim)">返回索引</button>`;
  const back = $("#btn-back-home");
  if(back) back.addEventListener("click", ()=>{ renderReadDefault(); renderFiles(); });
  $$("[data-rec]").forEach(b=>{
    b.addEventListener("click", ()=> playRec(parseInt(b.dataset.rec)));
  });
}

/* 一段录音在当前权限下能听到的内容 */
function audibleSegments(r){
  if(r.segments){
    return r.segments.filter(s =>
      state.level >= (s.need || 0) &&
      (!s.baseSeen || state.baseSeen)
    );
  }
  return r.text ? [{ text: r.text }] : [];
}

function playRec(i){
  const r = GAME.recordings[i];
  const wasHeard = state.recSeen.includes(r.id);
  if(!wasHeard){
    state.recSeen.push(r.id);
    pushLog(`播放录音：${r.title}`);
    save();
  }
  const segs = audibleSegments(r);
  const player = $("#rec-player");
  if(player){
    let html = "";
    if(!segs.length){
      html = `<div class="quote" style="white-space:pre-wrap">（信号噪声。这段录音在你当前权限下无法解出内容。）</div>`;
    }else{
      html = segs.map(s =>
        `<div class="quote" style="white-space:pre-wrap">${esc(s.text.trim())}</div>`
      ).join("");
      // 还有听不到的部分
      const total = r.segments ? r.segments.length : 1;
      if(segs.length < total){
        html += `<div class="dim" style="font-size:12px;margin-top:6px">（录音中还有 ${total - segs.length} 段在你当前权限下无法解出。）</div>`;
      }
    }

    // 这段录音解锁了哪些推演分支
    const unlatched = [];
    (GAME.files || []).forEach(f => {
      (f.branches || []).forEach(b => {
        if(b.needRec === r.id) unlatched.push({ file: f, branch: b });
      });
    });
    if(unlatched.length){
      const fresh = !wasHeard;
      html += `<div class="rec-unlock">`
        + `<div class="rec-unlock-title">${fresh ? '◈ 推演沙盘已更新' : '◈ 本段录音对应的分支已解锁'}</div>`
        + unlatched.map(u =>
            `<div class="rec-unlock-item">${esc(u.file.title)} · 新增分支 <b>${esc(u.branch.key)}</b> ${esc(u.branch.name)}</div>`
          ).join("")
        + `</div>`;
    }

    html += `<div class="dim" style="font-size:12px;margin-top:8px">— 播放结束 —</div>`;
    player.innerHTML = html;
  }
  renderRecCount();
}
function renderRecCount(){
  const n = $("#rec-count");
  if(n) n.textContent = `${state.recSeen.length}/${GAME.recordings.length}`;
}

/* ---------- 时间轴 ----------
   每条时空线一条独立泳道，互不混排。
   不同线的节点不可能互相因果关联，界面必须表达这一点。 */
function renderTimeline(){
  const ghostGone = state.level >= 1;
  const all = GAME.timelineLanes || [];

  // 当前卷宗关联的泳道 = 玩家正在看的主线
  const current = GAME.files.find(f => f.id === state.current);
  const focusId = (current && current.lane)
    || (all.find(l => l.file === state.current) || {}).id
    || null;

  // 主线置顶，其余按默认顺序
  const order = GAME.laneOrderDefault || all.map(l => l.id);
  const sorted = all.slice().sort((a, b) => {
    if(a.id === focusId) return -1;
    if(b.id === focusId) return 1;
    return order.indexOf(a.id) - order.indexOf(b.id);
  });

  const lanes = sorted.map(lane => {
    const isFocus = lane.id === focusId;
    const collapsed = !isFocus;   // 非主线折叠
    const nodes = lane.nodes.map(n => {
      let cls, text;
      if(n.ghost && ghostGone){
        cls = "tl-node done";
        text = "删改内容已还原：林砚在场";
      }else if(n.ghost){
        cls = "tl-node ghost";
        text = n.text;
      }else if(n.pending){
        cls = "tl-node ghost";
        text = n.text;
      }else{
        cls = n.done ? "tl-node done" : "tl-node";
        text = n.text;
      }
      return `<div class="${cls}"><span class="tstamp">${esc(n.tstamp)}</span>${esc(text)}</div>`;
    }).join("");

    return `<div class="lane${isFocus ? ' lane-focus' : ''}${collapsed ? ' lane-collapsed' : ''}">
      <div class="lane-head" data-lane="${esc(lane.id)}">
        <span class="lane-id">${esc(lane.id)}</span>
        <span class="lane-sub">${esc(lane.label)} · ${esc(lane.sub)}</span>
        ${isFocus ? '<span class="lane-badge">当前主线</span>' : ''}
      </div>
      <div class="timeline">${nodes}</div>
    </div>`;
  }).join("");

  $("#timeline").innerHTML = lanes
    + `<div class="lane-note">各泳道为相互独立的时空线，事件之间不构成先后关系。正在读取哪份卷宗，对应泳道即置顶。</div>`;

  // 右侧面板标题跟随当前主线
  const titleEl = $("#side-title");
  if(titleEl){
    if(current && current.lane && all.find(l => l.id === current.lane)){
      const lane = all.find(l => l.id === current.lane);
      titleEl.innerHTML = `时空线并行视图 <span class="side-current">正在读取 ${esc(lane.id)}</span>`;
    }else{
      titleEl.textContent = "时空线并行视图";
    }
  }

  // 点击泳道头可展开/折叠
  Array.from(document.querySelectorAll("[data-lane]")).forEach(h => {
    h.addEventListener("click", () => {
      const lane = h.parentElement;
      if(!lane) return;
      lane.classList.toggle("lane-collapsed");
      if(lane.classList.contains("lane-collapsed")) lane.classList.remove("lane-focus");
    });
  });
}

/* ---------- 进度 ---------- */
/* ---------- 任务清单 ----------
   根据当前进度动态生成，用来引导玩家下一步做什么。 */
function renderQuests(){
  const box = $("#quests");
  if(!box) return;

  const curDef = currentCase() || caseDef("case1");
  const form = archiveFormOf(curDef);
  const draft = state.archiveDraft || {};
  const canAnswer = form.filter(e => formEntryUnlocked(e)).length;
  const answered = form.filter(e => formEntryUnlocked(e) && draft[e.id]).length;
  const mainRead = GAME.files.filter(f => f.need === 0);
  const mainDone = mainRead.filter(f => state.seen.includes(f.id)).length;
  const missN = (state.searchLog || []).filter(l => l.miss).length;
  const searchN = (state.searchLog || []).length;
  const sides = GAME.sideCases || [];
  const sideDoneN = sides.filter(s => isSideDone(s.id)).length;

  const tasks = [
    { id: "t0", txt: "取回被删内容（溯源权限）",
      done: state.level >= 1,
      cur: state.level < 1 && mainDone >= mainRead.length,
      hint: state.level >= 1 ? "L1" : "卷宗 01 末尾" },
    { id: "t0b", txt: "激活推演引擎",
      done: state.level >= 2,
      cur: state.level === 1,
      hint: state.level >= 2 ? "L2" : "读卷宗 04 页脚" },
    { id: "t1", txt: "读完基础卷宗（案件一）",
      done: mainDone >= mainRead.length,
      cur: mainDone > 0 && mainDone < mainRead.length,
      hint: `${mainDone}/${mainRead.length}` },
    { id: "t2", txt: "完成一次有效检索",
      done: searchN > 0 && (state.searchHits || []).length > 0,
      cur: searchN === 0,
      hint: searchN ? `${searchN} 次` : "" },
    { id: "t3", txt: "取得归档所需证据",
      done: canAnswer === form.length,
      cur: canAnswer > 0 && canAnswer < form.length,
      hint: `${canAnswer}/${form.length} 条可答` },
    { id: "t4", txt: "填完归档表 5 条结论",
      done: answered === form.length && form.length > 0,
      cur: canAnswer === form.length && answered < form.length,
      hint: `${answered}/${form.length}` },
    { id: "t5", txt: "提交归档",
      done: !!state.archived,
      cur: answered === form.length && !state.archived,
      hint: "" }
  ];

  const sideTasks = sides.map(s => ({
    id: s.id,
    txt: s.title.replace(/^支线 · /, ""),
    done: isSideDone(s.id),
    cur: false,
    hint: state.level >= (s.need || 0) ? "可读" : `需 L${s.need}`
  }));

  // L0 且归档证据凑不齐时，明确告诉玩家卡在哪
  const lockedSides = sides.filter(s => state.level < (s.need || 0)).length;
  const needLevel = state.level < 1 && form.length > canAnswer;

  const one = t => `<div class="quest${t.done ? ' q-done' : (t.cur ? ' q-cur' : '')}">
      <span class="q-mark">${t.done ? '✓' : (t.cur ? '▶' : '·')}</span>
      <span class="q-text">${esc(t.txt)}</span>
      ${t.hint ? `<span class="q-hint">${esc(t.hint)}</span>` : ''}
    </div>`;

  box.innerHTML =
    `<div class="quest-group">主线</div>`
    + tasks.map(one).join("")
    + (sideTasks.length
        ? `<div class="quest-group mt">支线（可选 · 解锁归档证据）</div>`
          + sideTasks.map(one).join("")
          + `<div class="quest-note">已完成 ${sideDoneN}/${sides.length}</div>`
        : "")
    + (needLevel
        ? `<div class="quest-note warn">归档证据需要支线，而支线需要溯源权限。<br>先用 elevate 取回被删内容。</div>`
        : "")
    + (missN > 0
        ? `<div class="quest-note warn">落空检索 ${missN} 次 — 换个叫法试试</div>`
        : "");
}

function renderProgress(){
  const recDone = state.recSeen.length;

  // 每个案件的读取进度，再加上录音
  const rows = (GAME.cases || []).map(def => {
    const pr = caseProgress(def);
    const done = (state.archivedCases && state.archivedCases[def.id]) ? "已归档" : `${pr.done}/${pr.total}`;
    return `<div class="p-row"><span>${esc(def.label)}</span><span>${done}</span></div>
      <div class="bar"><i style="width:${pr.total ? pr.done/pr.total*100 : 0}%"></i></div>`;
  }).join("");

  $("#progress").innerHTML = rows
    + `<div class="p-row"><span>录音侦听</span><span>${recDone}/${GAME.recordings.length}</span></div>
       <div class="bar"><i style="width:${recDone/GAME.recordings.length*100}%"></i></div>`;
}

/* ============================================================
   归档（守序结局）—— 需先判定案件结论
   ============================================================ */

/* 点击归档按钮：先做前置校验，再弹出结论选择
   caseId 省略时使用当前正在看的卷宗所属案件 */
let pendingCaseId = null;

function doArchive(caseId){
  const def = caseDef(caseId) || currentCase() || caseDef("case1");
  if(!def) return false;

  if(def.pending){
    pushLog(`归档被拒绝：${def.label}结论未定义`);
    renderReadActionsDefault();
    return false;
  }

  const pr = caseProgress(def);
  if(!pr.ready){
    const out = $("#console-out");
    if(out){
      const d = document.createElement("div");
      d.className = "fail";
      let msg = `归档被拒绝：${def.label}尚未满足条件。`;
      if(pr.missing.length) msg += "未读：" + pr.missing.join("、") + "。";
      if(pr.keyHave < pr.keyNeed) msg += `关键线索不足（${pr.keyHave}/${pr.keyNeed}）。`;
      d.textContent = msg;
      out.appendChild(d);
    }
    pushLog(`归档被拒绝（${def.label}未完成）`);
    renderReadActionsDefault();
    return false;
  }

  // 按案件判断是否已归档（不能用全局 state.archived，否则案件一会挡住案件二）
  if(state.archivedCases && state.archivedCases[def.id]) return false;
  pendingCaseId = def.id;
  openArchiveModal(def);
  return true;
}

/* 打开归档结论选择弹层 */
/* 取某个案件的归档表 */
function archiveFormOf(def){
  if(def && Array.isArray(def.form) && def.form.length) return def.form;
  return GAME.archiveForm || [];
}

/* 某条结论的证据是否已获得 */
function formEntryUnlocked(e){
  if(!e.needSide) return true;
  return isSideDone(e.needSide);
}

function openArchiveModal(def){
  const box = $("#archive-options");
  const fb  = $("#archive-feedback");
  const modal = $("#modal-archive");
  if(!box || !modal) return;

  if(fb) fb.textContent = "";

  const title = $("#archive-title");
  if(title) title.textContent = `归档表 / ${def.label} · 5 条结论`;

  // 重置草稿
  state.archiveDraft = {};

  const form = archiveFormOf(def);
  box.innerHTML = form.map((e, idx) => {
    const unlocked = formEntryUnlocked(e);
    const chosen = state.archiveDraft[e.id];
    const opts = (e.options || []).map(o => `
      <label class="form-opt${!unlocked ? ' form-opt-locked' : ''}"
             data-entry="${esc(e.id)}" data-key="${esc(o.key)}">
        <input type="radio" name="form_${esc(e.id)}" value="${esc(o.key)}"${!unlocked ? ' disabled' : ''}>
        <span>${esc(o.text)}</span>
      </label>`).join("");

    return `<div class="form-row${!unlocked ? ' form-row-locked' : ''}">
      <div class="form-label"><span class="form-no">${idx + 1}</span>${esc(e.label)}</div>
      ${unlocked ? `<div class="form-opts">${opts}</div>`
                 : `<div class="form-locked-hint">◼ ${esc(e.lockedHint || '证据不足')}</div>`}
    </div>`;
  }).join("");

  // 绑定选择
  Array.from(box.querySelectorAll(".form-opt")).forEach(el => {
    el.addEventListener("click", () => {
      const parentRow = el.closest ? el.closest(".form-row") : null;
      if(parentRow && parentRow.classList.contains("form-row-locked")) return;
      const entry = el.dataset.entry, key = el.dataset.key;
      state.archiveDraft = state.archiveDraft || {};
      state.archiveDraft[entry] = key;
      Array.from(box.querySelectorAll(`[data-entry="${entry}"]`)).forEach(x => x.classList.remove("picked"));
      el.classList.add("picked");
      if(fb) fb.textContent = "";
      updateFormSubmit();
    });
  });

  const submit = $("#btn-archive-submit");
  if(submit) submit.onclick = () => { if(!submit.disabled) submitArchiveForm(); };

  const cancel = $("#btn-archive-cancel");
  if(cancel) cancel.onclick = () => { modal.classList.remove("open"); pushLog("归档已取消"); };

  modal.classList.add("open");
  updateFormSubmit();
}

/* 刷新归档表底部「全部填完后才可提交」的状态 */
function updateFormSubmit(){
  const btn = $("#btn-archive-submit");
  if(!btn) return;
  const def0 = caseDef(pendingCaseId) || currentCase() || caseDef("case1");
  const form = archiveFormOf(def0);
  const draft = state.archiveDraft || {};
  const filled = form.filter(e => draft[e.id]).length;
  const lockedN = form.filter(e => !formEntryUnlocked(e)).length;
  btn.disabled = filled < form.length;
  btn.textContent = `提交归档表（${filled}/${form.length}）`;
  const note = $("#archive-form-note");
  if(note){
    note.textContent = lockedN > 0
      ? `有 ${lockedN} 条结论证据不足，无法填写。`
      : (filled < form.length ? "填完 5 条结论后才能提交。" : "已填完，可以提交。");
  }
}

/* 提交整张归档表 */
function submitArchiveForm(){
  const def = caseDef(pendingCaseId) || currentCase() || caseDef("case1");
  const form = archiveFormOf(def);
  const draft = state.archiveDraft || {};
  const fb = $("#archive-feedback");

  let bad = null;
  for(const e of form){
    if(!formEntryUnlocked(e)){ bad = { entry: e, reason: e.lockedHint || '证据不足' }; break; }
    const picked = draft[e.id];
    const opt = (e.options || []).find(o => o.key === picked);
    if(!opt || !opt.correct){ bad = { entry: e, reason: e.feedback || '结论与卷宗记录不符。' }; break; }
  }

  if(bad){
    if(fb) fb.innerHTML = `<span class="fail">${esc(bad.entry.label)}：${esc(bad.reason)}</span>`;
    pushLog(`归档被驳回：${bad.entry.label}`);
    return false;
  }

  const modal = $("#modal-archive");
  if(modal) modal.classList.remove("open");
  state.archived = true;
  state.verdict = "murder";
  state.archivedCases = state.archivedCases || {};
  state.archivedCases[def ? def.id : "case1"] = "murder";
  state.archiveAnswers = Object.assign({}, draft);
  save();
  pushLog(`${def ? def.label : '案件一'}归档完成（5 条结论全部成立）`);

  // 案件一归案后：解锁最终阶段，而不是立刻结束
  // 卷宗 06 需要案件一与案件二都归案，但案件二结论未定义，
  // 所以只要案件一归案，就视为"已归案的部分全部完成"，放行最终阶段。
  const stillOpen = (GAME.files || []).filter(f => {
    if(!f.needCases || !f.needCases.length) return false;
    const done = state.archivedCases || {};
    return f.needCases.some(cid => !done[cid] && cid !== (def ? def.id : "case1"));
  });
  // 只要还有别的案件未归档且可归档，就继续留在工作站
  const otherOpen = (GAME.cases || []).filter(c =>
    c.id !== (def ? def.id : "case1") && !c.pending && !(state.archivedCases || {})[c.id]
  );

  if(otherOpen.length){
    conPrint("", "");
    conPrintHTML(`<span class="ok">${esc(def ? def.label : '案件一')} 已归案。</span>`);
    conPrint("请继续处理剩余案件。", "sys");
    renderAll();
    return true;
  }

  // 全部可归档案件完成 -> 进入最终阶段
  state.finalPhase = true;
  save();
  openConsole();
  conPrint("", "");
  conPrintHTML('<span class="ok">全部可归档案件已完成。</span>');
  conPrint("最终档案已解封：卷宗 06 · 本时空卷宗。", "warn");
  conPrint("读它，然后决定要不要动你自己那条线。", "sys");
  pushLog("最终阶段已开启");
  renderAll();
  return true;
}

/* 提交某个归档结论（旧接口保留，按整表校验） */
function submitVerdict(key){
  if(key === "murder"){
    const form = archiveFormOf(caseDef(pendingCaseId) || currentCase() || caseDef("case1"));
    state.archiveDraft = state.archiveDraft || {};
    // 把正确的都填上，再走整表校验
    form.forEach(e => {
      const ok = (e.options || []).find(o => o.correct);
      if(ok) state.archiveDraft[e.id] = ok.key;
    });
    return submitArchiveForm();
  }
  const fb = $("#archive-feedback");
  if(fb) fb.innerHTML = `<span class="fail">归档被驳回：案由不成立。请填写整张归档表。</span>`;
  return false;
}

/* ============================================================
   结局
   ============================================================ */

/* 只重置内存状态（不动存档），用于专属码登录时保证干净环境 */
function resetRuntimeState(){
  state.visitorName = 'NOX';
  state.channel = 'visitor';
  state.level = 0;
  state.seen = [];
  state.recSeen = [];
  state.archived = false;
  state.verdict = null;
  state.archivedCases = {};
  state.playerEnding = null;
  state.adminAnchorPrompted = false;
  state.linEnding = null;
  state.reverseByPlayer = false;
  state.playerEndingLocked = false;
  state.linEndingLocked = false;
  state.searchHits = [];
  state.searchQueries = [];
  state.searchLog = [];
  state.archiveDraft = {};
  state.finalPhase = false;
  state.selfAnchored = false;
  state.cleared = false;
  state.sideDone = [];
  state.rulesAccepted = false;
  state.baseSeen = false;
  state.intervened = [];
  state.lastIntervention = null;
  state.previewWarned = false;
  state.lineWarned = false;
  state.log = [];
  state.current = null;
  state.cmdHistory = [];
  state.historyIdx = -1;
  state.loginHints = 0;
}

/* 测试阶段的热重启：把所有内存状态清零，回到登录页 */
function hardReset(){
  resetRuntimeState();   // 统一清理内存状态（含访客姓名）
  resetSave();

  // 清空界面残留
  const out = $("#console-out");
  if(out) out.innerHTML = "";
  const cp = $("#console-panel");
  if(cp){ cp.classList.remove("open"); delete cp.dataset.init; }
  state.consoleOpen = false;
  const err = $("#login-error");
  if(err){ err.textContent = ""; err.style.color = ""; }
  const key = $("#access-key");
  if(key) key.value = "";
  const nameInput = $("#visitor-name");
  if(nameInput) nameInput.value = "";
  const chk = $("#chk-read");
  if(chk) chk.checked = false;
  const confirmBtn = $("#btn-rules-close");
  if(confirmBtn) confirmBtn.disabled = true;
  const ma = $("#modal-anchor");
  if(ma) ma.classList.remove("open");
  const mr = $("#modal-rules");
  if(mr) mr.classList.remove("open");

  showScreen("login");
  unlockLogin(false);
  renderAll();
}
function endGame(kind){
  let e = GAME.endings[kind];

  // 真实干预：按被改写的那个分支，取它自己的结果文案
  if(kind === "intervention"){
    const li = state.lastIntervention || {};
    const caseFile = li.caseId === "02" ? "file02" : (li.caseId === "01" ? "file01" : null);
    const f = caseFile ? (GAME.files || []).find(x => x.id === caseFile) : null;
    const b = f ? (f.branches || []).find(x => x.key === li.branch) : null;
    if(b && b.rewriteBody){
      e = {
        tag: `ENDING 01 / 干预 · 分支 ${b.key}`,
        title: b.rewriteTitle || "改写生效",
        body: b.rewriteBody
      };
    }else{
      e = GAME.endings.other;
    }
  }

  if(!e) return;
  $("#end-tag").textContent = e.tag;
  $("#end-title").textContent = e.title;
  // 结局文案中的归档者占位符
  const visitor = esc(state.visitorName || "NOX");
  let body = String(e.body);
  let title = e.title, tag = e.tag;

  // 管理员锚定玩家：按玩家线所选结局替换
  if(kind === "adminAnchor"){
    const oc = (e.outcomes || {})[state.playerEnding] || {};
    // 执行者就是本次会话的登录者（管理员），不是林砚本人
    const operator = esc(state.visitorName || "管理员");
    body = body
      .replace(/\{\{OPERATOR\}\}/g, operator)
      .replace(/\{\{PLAYEREND\}\}/g, esc(oc.sub || ""))
      .replace(/\{\{PLAYEREND_BODY\}\}/g, oc.body ? String(oc.body).trim() : "");
    if(oc.title) title = oc.title;
    if(oc.title) tag = "ENDING 03 / 线外锚定 · " + oc.title;
    $("#end-title").textContent = title;
    $("#end-tag").textContent = tag;
  }

  // 玩家自锚：三个结局之一
  if(kind === "playerSelf"){
    const oc = (e.outcomes || {})[state.playerEnding] || {};
    body = body
      .replace(/\{\{PLAYEREND\}\}/g, esc(oc.sub || ""))
      .replace(/\{\{PLAYEREND_BODY\}\}/g, oc.body ? String(oc.body).trim() : "");
    if(oc.title){
      title = oc.title;
      tag = "ENDING 03 / 你的线 · " + oc.title;
      $("#end-title").textContent = title;
      $("#end-tag").textContent = tag;
    }
  }

  // 林砚线被改写（自体选择或玩家反向锚定）
  if(kind === "linAnchor"){
    const oc = (e.choices || {})[state.linEnding] || {};
    const by = state.reverseByPlayer ? "线外访客（你）" : "他本人";
    body = body
      .replace(/\{\{LINEND\}\}/g, esc(oc.sub || ""))
      .replace(/\{\{LINEND_BODY\}\}/g, oc.body ? String(oc.body).trim() : "")
      .replace(/\{\{BY\}\}/g, esc(by));
    if(oc.title){
      title = oc.title;
      tag = "ENDING 04 / 观测员的线 · " + oc.title;
      $("#end-title").textContent = title;
      $("#end-tag").textContent = tag;
    }
  }

  $("#end-body").innerHTML = body.replace(/\{\{VISITOR\}\}/g, visitor);
  $("#end-actions").innerHTML = `
    <button class="btn" id="end-restart">${t("end.restart")}</button>
    <button class="btn btn-sm" id="end-back" style="border-color:var(--line);color:var(--fg-dim)">${t("end.back")}</button>`;
  showScreen("end");
  const bRestart = $("#end-restart");
  const bBack = $("#end-back");
  if(bRestart) bRestart.addEventListener("click", ()=>{
    resetSave();
    if(STORAGE_ENABLED){
      location.reload();
    }else{
      // 测试阶段：不依赖刷新，直接热重启到干净状态
      hardReset();
    }
  });
  if(bBack) bBack.addEventListener("click", ()=>{
    // 不重置进度，只是回去
    showScreen("main");
    renderAll();
  });
}

/* ============================================================
   控制台
   ============================================================ */
function openConsole(){
  const p = $("#console-panel");
  p.classList.add("open");
  state.consoleOpen = true;
  if(!p.dataset.init){
    p.dataset.init = "1";
    conPrint("时空观测工作站 V-07 · 控制台", "sys");
    conPrint("已建立只读会话。" + sessionDesc(), "sys");
    conPrint("输入 help 查看已登记的命令。", "sys");
    conPrint("", "");
  }
  setTimeout(()=> $("#console-in").focus(), 30);
}
function closeConsole(){
  $("#console-panel").classList.remove("open");
  state.consoleOpen = false;
}
function conPrint(text, cls){
  const out = $("#console-out");
  const div = document.createElement("div");
  if(cls) div.className = cls;
  div.textContent = text;
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}
function conPrintHTML(html){
  const out = $("#console-out");
  const div = document.createElement("div");
  div.innerHTML = html;
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}

/* ---------- 指令表 ---------- */
const COMMANDS = {

  help(){
    conPrintHTML(
      `<span class="sys">已登记命令：</span>
<span class="ok">  help</span>              显示本列表
<span class="ok">  ls</span>                列出归档目录
<span class="ok">  cat &lt;id&gt;</span>          读取卷宗（id 见 ls）
<span class="ok">  whoami</span>            显示当前会话信息
<span class="ok">  log</span>               显示事件日志
<span class="ok">  clear</span>             清屏
<span class="sys">（未登记的命令：也许有，也许没有。）</span>`);
  },

  ls(){
    const rows = GAME.files.map(f=>{
      const ok = state.level >= f.need;
      return `${ok?' ':'⊘'} ${f.id.padEnd(10)} ${f.title}${ok?'':'  [未解锁]'}`;
    });
    conPrint(rows.join("\n"));
    conPrint(" /unlisted/  录音记录（未编入索引）", "warn");
  },

  cat(args){
    const id = (args[0]||"").toLowerCase();
    if(!id){ conPrint("用法：cat <id>  （先 ls 看看）", "fail"); return; }
    if(id === "unlisted" || id === "recordings"){
      openRecordings(); conPrint("已打开录音目录。", "ok"); return;
    }
    const f = GAME.files.find(x=>x.id===id);
    if(!f){ conPrint(`cat: ${id}: 没有这个文件`, "fail"); return; }
    if(state.level < f.need){
      conPrint(`cat: ${id}: 权限不足。`, "fail"); return;
    }
    openFile(id);
    conPrint(`已载入 ${f.title}`, "ok");
  },

  whoami(){
    const roleText = state.channel === "admin"
      ? "站外管理员（上级单位·不属本站编制）"
      : (state.channel === "linyan"
        ? "观测员 林砚（本站编制·已离职）"
        : "临时访客（未登记）");
    conPrintHTML(
      `归档者：<span class="ok">${esc(state.visitorName || "NOX")}</span>\n`
      + `身份：${esc(roleText)}\n`
      + `会话：<span class="ok">${sessionDesc()}</span>\n`
      + `代号：observe-7-04\n`
      + `时空线锚定：本线\n`
      + `本线基准卷宗：${state.baseSeen ? '<span class="ok">已读取</span>' : '<span class="fail">未建立</span>'}`);
  },

  log(){
    if(!state.log.length){ conPrint("（无事件）", "sys"); return; }
    conPrint(state.log.map(e=>`[${e.t}] ${e.m}`).join("\n"));
  },

  clear(){
    $("#console-out").innerHTML = "";
  },

  /* ---------- LEVEL-1：elevate --draft（只负责提权，不接受 case/branch） ---------- */
  elevate(args){
    const a = (args[0]||"").toLowerCase();

    // 明确写了带参形式 -> 拒绝
    if(args.length > 1 || /--case|--branch/.test(args.join(" ").toLowerCase())){
      conPrint("elevate: 该指令不接受 case / branch 参数。", "fail");
      conPrint("elevate 只负责提权，不涉及具体卷宗。", "sys");
      return;
    }
    if(a !== "--draft"){
      conPrint("elevate: 参数无效。", "fail");
      conPrint("该指令需要一个参数。参数不在界面里。", "sys");
      conPrint("提示：翻一下本页的源码批注（浏览器按 F12 或 Ctrl+U）。", "sys");
      return;
    }
    if(state.level >= 1){
      conPrint("elevate: 该通道已开启，无需重复执行。", "sys");
      return;
    }
    state.level = 1;
    pushLog("卷宗溯源通道已开启");
    cheer("溯源通道 · 已开启");
    conPrint("溯源模块加载完成，权限提升至 LEVEL-1。你现在可以查阅卷宗隐藏溯源记录。", "ok");
    conPrint("注意：你现在不能推演、不能干预。", "sys");
    conPrint("", "");
    conPrint("新解锁：卷宗 03（林砚档案）、卷宗 04（复查笔录）。", "warn");
    conPrint("下一步：卷宗 04 的页脚记着推演通道的用法。读完它就知道怎么继续。", "sys");
    renderAll();
  },

  /* ---------- 终局确认弹层 ---------- */
  anchor(){
    const cfg = GAME.ultimate.adminInterrupt;
    const modal = $("#modal-anchor");
    if(!modal){ doSelfAnchor(); return; }

    const body = $("#anchor-body");
    const titleEl = $("#anchor-title");
    if(titleEl) titleEl.textContent = cfg.title;

    // 恐怖式警告：管理员逐句打断
    const lines = cfg.lines.map(t => `<p class="horror-line">${esc(t)}</p>`).join("");
    const warn = cfg.warning.map(t => `<p class="horror-warn-line">${esc(t)}</p>`).join("");
    const choices = cfg.choices.map(o => `
      <label class="archive-opt${o.danger ? ' horror-danger' : ''}" data-self-end="${esc(o.key)}">
        <input type="radio" name="selfend" value="${esc(o.key)}">
        <span class="archive-opt-body">
          <span class="archive-opt-text">${esc(o.text)}</span>
          <span class="archive-opt-note">${esc(o.note || "")}</span>
        </span>
      </label>`).join("");

    if(body){
      body.innerHTML =
        `<div class="horror-speaker">${esc(cfg.speaker)}</div>`
        + `<div class="horror-lines">${lines}</div>`
        + `<div class="horror-block">
             <div class="horror-title">${esc(cfg.warningTitle)}</div>
             ${warn}
           </div>`
        + `<div class="anchor-question">${esc(cfg.question)}</div>`
        + `<div class="archive-options">${choices}</div>`;
    }

    modal.classList.add("open", "modal-horror");
    pushLog("管理员介入：自锚请求被驳回");

    Array.from(document.querySelectorAll("[data-self-end]")).forEach(el => {
      el.addEventListener("click", () => {
        const input = el.querySelector("input");
        if(input) input.checked = true;
        if(el.dataset.selfEnd === "selfAnchor"){
          modal.classList.remove("open", "modal-horror");
          hideAdminEye();
          doSelfAnchor();
        }else{
          modal.classList.remove("open", "modal-horror");
          hideAdminEye();
          conPrint("已取消。锚定请求撤回，未产生任何偏移。", "sys");
          conPrint("（管理员没有再说话。）", "warn");
          pushLog("撤销自锚请求");
        }
      });
    });
  },

  /* ---------- 管理员：锚定玩家，选择玩家线结局 ---------- */
  anchorPlayer(){
    const cfg = GAME.ultimate.playerAnchor;
    const modal = $("#modal-anchor");
    const body = $("#anchor-body");
    if(!modal || !body) return;

    const titleEl = $("#anchor-title");
    if(titleEl) titleEl.textContent = cfg.title;

    const opts = (cfg.outcomes || []).map(o => `
      <label class="archive-opt" data-player-end="${esc(o.key)}">
        <input type="radio" name="playerend" value="${esc(o.key)}">
        <span class="archive-opt-body">
          <span class="archive-opt-text">${esc(o.text)}</span>
          <span class="archive-opt-note">${esc(o.note || "")}</span>
        </span>
      </label>
    `).join("");

    body.innerHTML =
      `<div class="anchor-target">${esc(cfg.target)}</div>`
      + `<div class="anchor-outcome">${esc(cfg.outcome)}</div>`
      + `<div class="anchor-question">${esc(cfg.question)}</div>`
      + `<div class="archive-options">${opts}</div>`
      + `<div class="anchor-actions">
           <button class="btn btn-sm" id="anchor-cancel" style="border-color:var(--line);color:var(--fg-dim)">${esc(cfg.cancelText)}</button>
         </div>`;

    modal.classList.add("open");
    pushLog("管理员锚定：选择玩家线结局");

    Array.from(document.querySelectorAll("[data-player-end]")).forEach(el => {
      el.addEventListener("click", () => {
        const input = el.querySelector("input");
        if(input) input.checked = true;
        choosePlayerEnding(el.dataset.playerEnd);
      });
    });

    const no = $("#anchor-cancel");
    if(no){
      no.onclick = () => {
        modal.classList.remove("open");
        conPrint("已取消。玩家的线未被改写。", "sys");
        pushLog("撤销玩家线改写");
      };
    }
  },

  /* ---------- override 分派（支持 --case / --branch） ---------- */
  override(args){
    const raw = args.join(" ").trim();
    const low = raw.toLowerCase();

    if(!raw){
      conPrint("override: 需要参数。", "fail");
      return;
    }

    /* ===== 终极指令：任何等级都可输入 ===== */
    if(/^--line\s+target\s*=\s*self$/.test(low)){
      handleUltimate();
      return;
    }

    /* ===== 反向锚定：玩家改写林砚（需最高权限） ===== */
    if(/^--line\s+target\s*=\s*linyan$/.test(low)){
      handleReverseAnchor();
      return;
    }

    /* ===== 管理员专属：锚定玩家 ===== */
    if(/^--line\s+target\s*=\s*player$/.test(low)){
      handlePlayerAnchor();
      return;
    }

    const opts = parseOpts(args);

    /* ===== 未知参数 ===== */
    if(opts.bad.length){
      conPrint(`override: 无法识别的参数：${opts.bad.join(" ")}`, "fail");
      return;
    }

    /* ===== 模拟推演 ===== */
    if(opts.mode === "preview"){
      doPreview(opts);
      return;
    }

    /* ===== 因果干预 ===== */
    if(opts.mode === "line"){
      doLine(opts);
      return;
    }

    conPrint("override: 参数无效。", "fail");
  }
};

/* ---------- 解析 override 的参数 ----------
   两种写法都支持：--case=01 / --case 01 / --branch=A / --branch A */
function parseOpts(args){
  const out = { mode:null, caseId:null, branch:null, bad:[] };

  // 把一个参数拆成 [标志, 值]：--case=01 -> ["--case","01"]；--case -> ["--case",""]
  const split = a => {
    const eq = a.indexOf('=');
    return eq === -1 ? [a, ''] : [a.slice(0, eq), a.slice(eq + 1)];
  };

  for(let i = 0; i < args.length; i++){
    let [flag, val] = split(args[i]);
    const f = flag.toLowerCase();

    if(f === "--preview"){ out.mode = out.mode || "preview"; continue; }
    if(f === "--line"){ out.mode = out.mode || "line"; continue; }

    if(f === "--case"){
      if(!val){ val = (args[++i] || '').trim(); }
      if(val) out.caseId = val.toLowerCase();
      continue;
    }
    if(f === "--branch"){
      if(!val){ val = (args[++i] || '').trim(); }
      if(val) out.branch = val.toUpperCase();
      continue;
    }
    out.bad.push(args[i]);
  }
  return out;
}

/* 取卷宗的分支定义（没有分支的卷宗返回空数组） */
function casesOf(caseId){
  const f = GAME.files.find(x => x.id === caseId || x.shortId === caseId);
  return f || null;
}

/* ---------- 模拟推演 ---------- */
function doPreview(opts){
  // L0：完全没资格
  if(state.level < 1){
    conPrint("override: 权限不足。", "fail");
    return;
  }

  // L1：溯源已解锁，但推演接口未激活（分段反馈第 2 条）
  if(state.level === 1){
    if(!state.previewWarned){
      state.previewWarned = true;
      conPrintHTML('<span class="fail">WARNING：溯源文档已解锁，但模拟推演接口未激活。</span>');
      conPrint("推演需要独立的接口调用资格，仅凭溯源权限无法启动。", "sys");
      return;
    }
    // 第二次输入才激活
    state.level = 2;
    pushLog("推演引擎已激活");
    cheer("推演引擎 · 已就绪");
    conPrint("推演接口调用资格核验通过。", "ok");
    conPrint("沙盘已就绪。本操作不改动任何时空。", "warn");
    conPrint("", "");
    conPrint("用法：override --preview --case=01            列出该卷宗全部可选分支", "sys");
    conPrint("      override --preview --case=01 --branch=A 查看某个分支的推演详情", "sys");
    conPrint("", "");
    conPrint("推演只能看。要真的改写，需要下一条通道——推演报告（卷宗 05）末尾写着它的名字。", "warn");
    renderAll();
    if(opts.caseId) return doPreview(opts);
    return;
  }

  // L2 及以上：真正执行推演
  const deck = previewTargets();
  if(!opts.caseId){
    conPrint("沙盘推演 · 可用卷宗：", "sys");
    conPrint(deck.map(c => `  --case=${c.shortId}   ${c.title}`).join("\n"));
    conPrint("", "");
    conPrint("追加 --branch 可查看单个分支的推演详情。", "sys");
    return;
  }

  const target = casesOf(opts.caseId);
  if(!target || !target.branches){
    conPrint(`override: 卷宗「${opts.caseId}」没有可推演的分支。`, "fail");
    if(deck.length) conPrint("可推演：" + deck.map(c=>c.shortId).join(" / "), "sys");
    return;
  }
  if(target.need > state.level){
    conPrint(`override: 卷宗「${opts.caseId}」超出当前沙盘覆盖范围。`, "fail");
    return;
  }

  // 列出该卷宗全部分支
  if(!opts.branch){
    conPrint(`沙盘推演 · ${target.title}`, "ok");
    const vis = visibleBranches(target);
    conPrint("可用分支：", "sys");
    // 分支名与摘要都可能带行内标记（如死亡标红），统一走 HTML 渲染
    vis.forEach(b => {
      conPrintHTML(
        `<span class="branch-item">  --branch=${esc(b.key)}   <span class="branch-name">${esc(b.name)}</span></span>\n`
        + `<span class="branch-summary">               ${b.summary || ""}</span>`
      );
    });
    const hiddenN = (target.branches.length - vis.length);
    if(hiddenN > 0){
      conPrint("", "");
      conPrint(`（另有 ${hiddenN} 条分支未出现在沙盘里——线索不在卷宗内。）`, "warn");
    }
    conPrint("", "");
    conPrint(`查看详情：override --preview --case=${target.shortId} --branch=<分支>`, "sys");
    pushLog(`沙盘推演：列出 ${target.shortId} 全部分支`);
    return;
  }

  // 单个分支详情
  const b = visibleBranches(target).find(x => x.key === opts.branch);
  if(!b){
    conPrint(`override: 分支「${opts.branch}」不存在。`, "fail");
    conPrint("可选：" + visibleBranches(target).map(x=>x.key).join(" / "), "sys");
    return;
  }
  conPrint(`沙盘推演 · ${target.title} · 分支 ${b.key}`, "ok");
  conPrint("————————————————————————", "sys");
  conPrintHTML(`<span class="warn">${esc(b.name)}</span>`);
  conPrint("");
  // detailHtml 需要着色时优先使用；否则走纯文本
  if(b.detailHtml){
    conPrintHTML(`<span class="branch-detail">${b.detailHtml}</span>`);
  }else{
    conPrint(b.detail);
  }
  conPrint("");
  conPrintHTML('<span class="sys">因果偏移：0（沙盘内演算，未写入现实）</span>');
  pushLog(`沙盘推演：${target.shortId} / 分支 ${b.key}`);
}

/* 可供推演的卷宗 */
/* 某卷宗当前可推演的分支：
   需要录音才能出现的分支（needRec）在未听过该录音时隐藏 */
function visibleBranches(file){
  const heard = state.recSeen || [];
  return (file.branches || []).filter(b => !b.needRec || heard.includes(b.needRec));
}

function previewTargets(){
  return GAME.files.filter(f => f.branches && f.need <= state.level);
}

/* ---------- 因果干预（真实） ---------- */
function doLine(opts){
  // L0 / L1：给警告
  if(state.level < 2){
    conPrint("override: 权限不足。", "fail");
    return;
  }

  // L2：只是沙盘，拒绝真实提交（分段反馈第 3 条）
  if(state.level === 2){
    if(opts.caseId){
      conPrintHTML('<span class="fail">WARNING：当前仅为沙盘推演权限，无法提交真实因果扰动。</span>');
    }else{
      conPrintHTML('<span class="fail">WARNING：当前仅为沙盘推演权限，无法提交真实因果扰动。</span>');
      conPrint("重定向通道尚未开启。", "sys");
    }
    // 第二次才开启通道
    if(state.lineWarned){
      state.level = 3;
      pushLog("重定向通道已启用（系统标红）");
      cheer("重定向通道 · 已启用");
      conPrint("", "");
      conPrint("重定向通道已开启。", "ok");
      conPrintHTML('<span class="fail">⚠ 风险标注：本操作已触发系统标红，你的扰动日志开始记录。</span>');
      conPrint("", "");
      conPrint("本时空卷宗已载入索引：卷宗 06（最高密级）。", "warn");
      // 铺垫第 1 级：接管方出现
      const omen = (GAME.ultimate && GAME.ultimate.omen) || {};
      setTimeout(()=>{
        conPrint("", "");
        (omen.level3 || []).forEach((t, i) => {
          setTimeout(()=> conPrint(t, "warn"), i * 750);
        });
      }, 900);
      renderAll();
      if(opts.caseId) return doLine(opts);
    }else{
      state.lineWarned = true;
    }
    return;
  }

  // L3：真实干预，同卷宗只允许一次
  if(!opts.caseId){
    const deck = previewTargets();
    conPrint("重定向通道已开启。请指定卷宗与分支：", "sys");
    conPrint(deck.map(c => `  --case=${c.shortId}`).join("\n"));
    conPrint("用法：override --line --case=01 --branch=A", "sys");
    return;
  }
  const target = casesOf(opts.caseId);
  if(!target || !target.branches){
    conPrint(`override: 卷宗「${opts.caseId}」不可干预。`, "fail");
    return;
  }
  if(!opts.branch){
    conPrint(`override: 请指定分支。--case=${target.shortId} 可用分支：`
      + visibleBranches(target).map(x=>x.key).join(" / "), "fail");
    return;
  }
  const b = visibleBranches(target).find(x => x.key === opts.branch);
  if(!b){
    conPrint(`override: 分支「${opts.branch}」不存在。`, "fail");
    return;
  }
  // 同卷宗一次
  if(state.intervened.includes(target.id)){
    conPrintHTML(`<span class="fail">REJECT：卷宗「${target.shortId}」已完成真实干预，不可重复改写。</span>`);
    conPrint("每条时空线只允许一次重定向。", "sys");
    return;
  }

  conPrint("干预目标确认中……", "sys");
  conPrint(`  卷宗：${target.title}`, "sys");
  conPrint(`  分支：${b.key} — ${b.name}`, "sys");
  conPrintHTML('<span class="fail">⚠ 你正在真实改写这条时空线。</span>');
  setTimeout(()=>{
    state.intervened.push(target.id);
    state.lastIntervention = { caseId: target.shortId, branch: b.key, name: b.name, title: b.rewriteTitle };
    pushLog(`真实干预：${target.shortId} / 分支 ${b.key}`);
    conPrint("重定向已提交。扰动日志 +1。", "fail");
    conPrint("", "");
    conPrint("改写生效。原始分支已被替换。", "warn");

    // 改写隐藏分支 D = 直接结案该案件，不再需要填归档表
    if(b.key === "D"){
      const closedCase = (GAME.cases || []).find(c =>
        (c.requirement || []).includes(target.id)
      );
      if(closedCase){
        state.archivedCases = state.archivedCases || {};
        state.archivedCases[closedCase.id] = "rewritten:" + b.key;
        state.archived = true;
        save();
        conPrint("", "");
        conPrintHTML(`<span class="ok">${esc(closedCase.label)} 已结案（分支改写）</span>`);
        conPrint("归档表不再需要填写——你已经亲手改写了它的结局。", "sys");
        pushLog(`${closedCase.label}以改写方式结案`);
      }
    }

    // 每个分支有自己的改写结果，走专属结局
    state.interventionBranch = b.key;
    setTimeout(()=> endGame("intervention"), 1400);
  }, 800);
}

/* 会话能力的叙述性描述（不暴露等级） */
function sessionDesc(){
  return t("session." + Math.min(state.level, 4));
}

/* ============================================================
   终极指令：override --line target=self
   任何等级都能输入，按等级给出差异化反馈
   ============================================================ */
/* 当前会话是否以管理员通道登录 */
function isAdminSession(){
  return state.channel === "admin";
}

/* 管理员专属：锚定玩家（override --line target=player） */
function handlePlayerAnchor(){
  if(!isAdminSession()){
    conPrintHTML('<span class="fail">ERROR：目标 player 不在你的可锚定清单内。</span>');
    pushLog("尝试锚定 player 被拒");
    return;
  }
  conPrint("", "");
  conPrintHTML('<span class="fail">⚠ 身份核验：站外管理员（上级单位）</span>');
  conPrint("你在本站编制之外，本线因果对你不构成约束。", "sys");
  conPrint("锚定目标：本线 → 线外访客（player）", "warn");
  conPrint("", "");
  conPrint("你自己不会被抹除。被改写的，是坐在屏幕前的那个人的线。", "sys");
  setTimeout(()=> COMMANDS.anchorPlayer(), 600);
}

/* ============================================================
   血色眼睛：管理员介入时的上位者视点
   顺序：黑屏文案 -> 眼睛睁开 -> 警告弹层
   提前铺垫已在 L3 / 读卷宗06 时给出，这里只是收束
   ============================================================ */
function showAdminEye(cb){
  const layer = $("#eye-layer");
  const omen = (GAME.ultimate && GAME.ultimate.omen) || {};
  if(!layer){
    if(cb) cb();
    return;
  }

  // 先黑屏并给出文案，避免"突兀地跳出一只眼睛"
  conPrint("", "");
  conPrint(omen.blackout || "信号中断……", "sys");

  const caption = $("#eye-caption");
  if(caption) caption.textContent = omen.eyeCaption || "它一直在看";

  layer.classList.remove("hidden", "eye-out");

  // 让眼睛完全睁开后再弹警告
  setTimeout(()=>{ if(cb) cb(); }, 2600);
}

/* 收起眼睛 */
function hideAdminEye(){
  const layer = $("#eye-layer");
  if(!layer) return;
  layer.classList.add("eye-out");
  setTimeout(()=>{
    layer.classList.add("hidden");
    layer.classList.remove("eye-out");
  }, 900);
}

function handleUltimate(){
  const U = GAME.ultimate;

  // ===== 林砚身份：自锚时在两条改写之间选择 =====
  if(isLinSession() && state.level >= 1){
    conPrint("身份校验：林砚（本人）", "sys");
    conPrint("你握着自己的线。这次不一定要留着它。", "warn");
    setTimeout(()=> handleLinSelfAnchor(), 500);
    return;
  }

  // LEVEL-4 已达成（重复输入）
  if(state.level >= 4){
    conPrint("锚定已完成。系统拒绝重复提交。", "sys");
    return;
  }

  // LEVEL-3 且已读完本时空卷宗 -> 满足全部前置，弹高危确认
  if(state.level === 3 && state.baseSeen){
    conPrint("基准卷宗校验通过。本线可锚定。", "ok");
    conPrint("正在请求最终确认……", "warn");
    // 铺垫第 3 级 + 血色眼睛
    const omen = (GAME.ultimate && GAME.ultimate.omen) || {};
    (omen.beforeSelf || []).forEach((t, i) => {
      setTimeout(()=> conPrint(t, "warn"), 500 + i * 700);
    });
    setTimeout(()=>{
      showAdminEye(()=> COMMANDS.anchor());
    }, 500 + ((omen.beforeSelf||[]).length) * 700 + 300);
    return;
  }

  // 其余情况：按当前等级返回对应反馈
  const msg = state.level === 3
    ? U.feedback[3]                       // LEVEL-3 但没读本卷宗
    : U.feedback[Math.min(state.level, 2)];
  conPrint("", "");
  conPrintHTML(`<span class="fail">${esc(msg)}</span>`);
  pushLog("尝试终极指令被拒");

  // LEVEL-3 缺卷宗时，额外指路
  if(state.level === 3 && !state.baseSeen){
    conPrint("", "");
    conPrint("提示：卷宗 06「本时空卷宗」已在你左侧列表中。先读完它。", "sys");
  }
}

/* 当前会话是否以林砚身份登录（LinYan1201 通道） */
function isLinSession(){
  return state.channel === "linyan";
}

/* 林砚身份自锚：在"从未杀过人"与"杀后自首"之间选择 */
function handleLinSelfAnchor(){
  const cfg = GAME.ultimate.linAnchor;
  const modal = $("#modal-anchor");
  const body = $("#anchor-body");
  if(!modal || !body) return;

  const titleEl = $("#anchor-title");
  if(titleEl) titleEl.textContent = cfg.title;

  const opts = (cfg.choices || []).map(o => `
    <label class="archive-opt" data-lin-end="${esc(o.key)}">
      <input type="radio" name="linend" value="${esc(o.key)}">
      <span class="archive-opt-body">
        <span class="archive-opt-text">${esc(o.text)}</span>
        <span class="archive-opt-note">${esc(o.note || "")}</span>
      </span>
    </label>
  `).join("");

  body.innerHTML =
    `<div class="anchor-target">${esc(cfg.target)}</div>`
    + `<div class="anchor-outcome">${esc(cfg.outcome)}</div>`
    + `<div class="anchor-question">${esc(cfg.question)}</div>`
    + `<div class="archive-options">${opts}</div>`
    + `<div class="anchor-actions">
         <button class="btn btn-sm" id="anchor-cancel" style="border-color:var(--line);color:var(--fg-dim)">${esc(cfg.cancelText)}</button>
       </div>`;

  modal.classList.add("open");
  pushLog("林砚自锚：等待选择");

  Array.from(document.querySelectorAll("[data-lin-end]")).forEach(el => {
    el.addEventListener("click", () => {
      const input = el.querySelector("input");
      if(input) input.checked = true;
      chooseLinEnding(el.dataset.linEnd);
    });
  });

  const no = $("#anchor-cancel");
  if(no){
    no.onclick = () => {
      modal.classList.remove("open");
      conPrint("已取消。那个凌晨仍然保持原样。", "sys");
      pushLog("撤销林砚锚定");
    };
  }
}

/* 林砚选定自己的结局 */
function chooseLinEnding(key){
  const cfg = GAME.ultimate.linAnchor;
  const o = (cfg.choices || []).find(x => x.key === key);
  if(!o) return false;
  if(state.linEndingLocked) return false;   // 防重复（label + radio 双触发）
  state.linEndingLocked = true;

  const modal = $("#modal-anchor");
  if(modal) modal.classList.remove("open");

  state.linEnding = key;
  state.level = 4;
  pushLog(`林砚自锚：${o.text}`);
  cheer(`自锚完成 · ${o.text}`);
  conPrint("……", "sys");
  conPrint(`锚定生效：${o.text}`, "ok");
  renderAll();
  setTimeout(()=> endGame("linAnchor"), 1800);
  return true;
}

/* 玩家反向锚定林砚（需 LEVEL-4） */
function handleReverseAnchor(){
  if(state.level < 4){
    conPrintHTML('<span class="fail">ERROR：反向锚定需要最高权限，你的会话级别不足。</span>');
    pushLog("尝试反向锚定被拒");
    return;
  }
  const cfg = GAME.ultimate.reverseAnchor;
  const modal = $("#modal-anchor");
  const body = $("#anchor-body");
  if(!modal || !body){
    chooseLinEnding("selfTurn");
    return;
  }

  const titleEl = $("#anchor-title");
  if(titleEl) titleEl.textContent = cfg.title;

  const opts = (cfg.choices || []).map(o => `
    <label class="archive-opt" data-lin-end="${esc(o.key)}">
      <input type="radio" name="linend" value="${esc(o.key)}">
      <span class="archive-opt-body">
        <span class="archive-opt-text">${esc(o.text)}</span>
        <span class="archive-opt-note">${esc(o.note || "")}</span>
      </span>
    </label>
  `).join("");

  body.innerHTML =
    `<div class="anchor-target">${esc(cfg.target)}</div>`
    + `<div class="anchor-outcome">${esc(cfg.outcome)}</div>`
    + `<div class="anchor-question">${esc(cfg.question)}</div>`
    + `<div class="archive-options">${opts}</div>`
    + `<div class="anchor-actions">
         <button class="btn btn-sm" id="anchor-cancel" style="border-color:var(--line);color:var(--fg-dim)">${esc(cfg.cancelText)}</button>
       </div>`;

  modal.classList.add("open");
  pushLog("玩家反向锚定：林砚");

  Array.from(document.querySelectorAll("[data-lin-end]")).forEach(el => {
    el.addEventListener("click", () => {
      const input = el.querySelector("input");
      if(input) input.checked = true;
      chooseReverseEnding(el.dataset.linEnd);
    });
  });

  const no = $("#anchor-cancel");
  if(no){
    no.onclick = () => {
      modal.classList.remove("open");
      conPrint("已取消。林砚仍留在他的卷宗里。", "sys");
    };
  }
}

/* 玩家替林砚选定结局 */
function chooseReverseEnding(key){
  const cfg = GAME.ultimate.reverseAnchor;
  const o = (cfg.choices || []).find(x => x.key === key);
  if(!o) return false;
  if(state.linEndingLocked) return false;   // 防重复
  state.linEndingLocked = true;

  const modal = $("#modal-anchor");
  if(modal) modal.classList.remove("open");

  state.linEnding = key;
  state.reverseByPlayer = true;
  pushLog(`玩家改写林砚：${o.text}`);
  cheer(`林砚的线 · 已改写（${o.text}）`);
  conPrint("……", "sys");
  conPrint(`林砚线改写完成：${o.text}`, "ok");
  renderAll();
  setTimeout(()=> endGame("linAnchor"), 1800);
  return true;
}

/* 真正执行自锚 -> 结局 */
function doSelfAnchor(){
  if(state.level >= 4) return;
  state.level = 4;
  pushLog("执行终极指令：锚定本线（自我改写）");
  cheer("自锚序列 · 已激活");
  conPrint("……", "sys");
  conPrint("锚定通道已打开。", "ok");
  conPrint("", "");
  conPrint("镜头上一次转向别处，这次转回来。", "warn");
  conPrint("你要把自己的线改成哪一条？只剩一次。", "sys");
  renderAll();
  setTimeout(()=> choosePlayerSelfEnding(), 900);
}

/* 玩家自锚：从三个结局里选一个 */
function choosePlayerSelfEnding(){
  const cfg = GAME.endings.playerSelf;
  const modal = $("#modal-anchor");
  const body = $("#anchor-body");
  const titleEl = $("#anchor-title");
  if(!modal || !body){
    endGame("playerSelf");
    return;
  }
  if(titleEl) titleEl.textContent = "自锚 · 选择你的那条线";

  const opts = Object.values(cfg.outcomes || {});
  body.innerHTML =
    `<div class="anchor-target">观测对象：本线访客</div>`
    + `<div class="anchor-question">你的线只有一次改写机会。选一条。</div>`
    + `<div class="archive-options self-end-options">`
    + opts.map(o => `
        <label class="archive-opt self-end-opt" data-self-pick="${esc(o.key)}">
          <input type="radio" name="selfpick" value="${esc(o.key)}">
          <span class="archive-opt-body">
            <span class="archive-opt-text">${esc(o.title)}</span>
            <span class="archive-opt-note">${esc(o.sub || "")}</span>
            <span class="self-end-preview">${esc(o.preview || "")}</span>
          </span>
        </label>`).join("")
    + `</div>`;

  modal.classList.add("open");
  modal.classList.remove("modal-horror");

  Array.from(document.querySelectorAll("[data-self-pick]")).forEach(el => {
    el.addEventListener("click", () => choosePlayerSelfEndingPick(el.dataset.selfPick));
  });
}

/* 选定玩家自锚结局 */
function choosePlayerSelfEndingPick(key){
  if(state.playerEndingLocked) return false;
  const cfg = GAME.endings.playerSelf;
  const o = (cfg.outcomes || {})[key];
  if(!o) return false;

  state.playerEndingLocked = true;
  const modal = $("#modal-anchor");
  if(modal) modal.classList.remove("open");

  state.playerEnding = key;
  state.selfAnchored = true;
  state.cleared = true;
  save();
  pushLog(`自锚结局：${o.title}`);
  // 先给玩家看本线结局，再进通关页
  endGame("playerSelf");
  setTimeout(()=> showClearScreen(), 900);
  return true;
}

/* ============================================================
   通关页：自锚成功后，让玩家选择"继续探索"还是"结束"
   ============================================================ */
function showClearScreen(){
  const cfg = GAME.endings.clear;
  const tagEl = $("#end-tag");
  const titleEl = $("#end-title");
  const bodyEl = $("#end-body");
  const actEl = $("#end-actions");
  if(!tagEl || !bodyEl) return;

  if(tagEl) tagEl.textContent = cfg.tag;
  if(titleEl) titleEl.textContent = cfg.title;
  if(bodyEl) bodyEl.innerHTML = cfg.body;
  showScreen("end");

  if(actEl){
    actEl.innerHTML = (cfg.choices || []).map(c => `
      <button class="btn${c.danger ? ' btn-danger' : ''}" data-clear-pick="${esc(c.key)}">
        ${esc(c.text)}
      </button>`).join("");
  }
  pushLog("通关：观测记录已闭合");

  Array.from(document.querySelectorAll("[data-clear-pick]")).forEach(el => {
    el.addEventListener("click", () => pickAfterClear(el.dataset.clearPick));
  });
}

/* 通关后二选一 */
function pickAfterClear(key){
  const actEl = $("#end-actions");
  if(key === "explore"){
    // 保留全部进度，回到工作站
    showScreen("main");
    renderAll();
    openConsole();
    conPrint("", "");
    conPrintHTML('<span class="ok">你没有退出。</span>');
    conPrint("工作站还在，卷宗还在，那些被删掉的东西也还在。", "sys");
    conPrint("想看什么，自己翻。", "sys");
    pushLog("通关后继续探索");
  }else{
    // 结束：回到登录页，进度保留
    if(actEl){
      actEl.innerHTML = `<div class="clear-bye">
          终端已关闭。<br>
          <span class="dim">进度已保留，下次接入可以继续。</span>
        </div>
        <button class="btn btn-sm" id="end-restart"
                style="border-color:var(--line);color:var(--fg-dim)">重新接入工作站</button>`;
    }
    const b = $("#end-restart");
    if(b) b.addEventListener("click", ()=>{
      showScreen("login");
      try { initLogin(); } catch(e) {}
    });
    pushLog("通关后结束游戏");
  }
}

/* 管理员选定玩家线的结局 */
function choosePlayerEnding(key){
  const cfg = GAME.ultimate.playerAnchor;
  const o = (cfg.outcomes || []).find(x => x.key === key);
  if(!o) return false;

  // 防重复：点选 label 时会同时触发 input 与 label 的 click，只处理第一次
  if(state.playerEndingLocked) return false;
  state.playerEndingLocked = true;

  const modal = $("#modal-anchor");
  if(modal) modal.classList.remove("open");

  state.playerEnding = key;
  state.level = 4;
  pushLog(`管理员改写了玩家线：${o.text}`);
  cheer(`玩家线 · 已锚定（${o.text}）`);
  conPrint("……", "sys");
  conPrint(`玩家线改写完成：${o.text}`, "ok");
  conPrint("你的线未受影响。你可能连这一刻都不会记得。", "fail");
  renderAll();
  setTimeout(()=> endGame("adminAnchor"), 1800);
  return true;
}


/* 别名 */
COMMANDS["?"] = COMMANDS.help;
COMMANDS["cls"] = COMMANDS.clear;

function runCommand(raw){
  const line = raw.trim();
  if(!line) return;

  conPrintHTML(`<span class="cmd">&gt; ${esc(line)}</span>`);

  state.cmdHistory.push(line);
  state.historyIdx = state.cmdHistory.length;

  const parts = line.split(/\s+/);
  const name  = parts[0].toLowerCase();
  const args  = parts.slice(1);

  const fn = COMMANDS[name];
  if(typeof fn === "function"){
    fn.call(COMMANDS, args);
  }else{
    conPrint(`${name}: 命令未找到。`, "fail");
  }
}

/* 权限提示（页内闪烁） */
function cheer(text){
  const out = $("#console-out");
  const d = document.createElement("div");
  d.className = "ok";
  d.textContent = "════ " + text + " ════";
  out.appendChild(d);
  out.scrollTop = out.scrollHeight;
  flashLevel();
}
function flashLevel(){
  const b = $("#level-badge");
  b.classList.remove("up");
  void b.offsetWidth;
  b.classList.add("up");
}

/* ============================================================
   事件绑定
   ============================================================ */
function initEvents(){
  // 左侧列表（事件委托）
  document.addEventListener("click", e => {
    const item = e.target.closest("[data-open]");
    if(!item) return;
    const id = item.dataset.open;
    if(id === "console"){ openConsole(); return; }
    if(id === "search"){ openSearch(); return; }
    if(id === "recordings"){ openRecordings(); return; }
    // 支线案件
    if((GAME.sideCases || []).some(s => s.id === id)){ openSideCaseInConsole(id); return; }
    openFile(id);
  });

  // 控制台
  $("#console-close").addEventListener("click", closeConsole);
  const cin = $("#console-in");
  cin.addEventListener("keydown", e => {
    if(e.key === "Enter"){
      const v = cin.value;
      cin.value = "";
      runCommand(v);
    }else if(e.key === "ArrowUp"){
      e.preventDefault();
      if(state.historyIdx > 0){
        state.historyIdx--;
        cin.value = state.cmdHistory[state.historyIdx] || "";
      }
    }else if(e.key === "ArrowDown"){
      e.preventDefault();
      if(state.historyIdx < state.cmdHistory.length - 1){
        state.historyIdx++;
        cin.value = state.cmdHistory[state.historyIdx] || "";
      }else{
        state.historyIdx = state.cmdHistory.length;
        cin.value = "";
      }
    }else if(e.key === "Escape"){
      closeConsole();
    }
  });

  // 全局：~ 唤起 / Esc 关闭
  document.addEventListener("keydown", e => {
    if(e.key === "`" || e.key === "~"){
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName)
                     && document.activeElement !== cin;
      if(typing) return;
      e.preventDefault();
      state.consoleOpen ? closeConsole() : openConsole();
    }
    if(e.key === "Escape" && state.consoleOpen) closeConsole();
  });
}

/* ============================================================
   启动
   ============================================================ */
(function boot(){
  // 先探测是否存在可用存档（不改变当前会话状态）
  const saved = peekSave();

  initLogin();
  initEvents();
  showScreen("login");

  // 恢复语言设置
  {
    const savedLang = (saved && saved.lang) || (GAME.lang) || "zh";
    CURRENT_LANG = I18N[savedLang] ? savedLang : "zh";
    GAME.lang = CURRENT_LANG;
  }
  // 语言切换按钮
  setTimeout(()=>{
    applyI18n();
    Array.from(document.querySelectorAll("[data-lang]")).forEach(btn => {
      btn.addEventListener("click", () => {
        setLang(btn.dataset.lang);
        pushLog("语言：" + (btn.dataset.lang === "zh" ? "中文" : "English"));
      });
    });
  }, 0);

  // 发行版本号统一取自 GAME.version
  const lv = $("#login-ver");
  if(lv) lv.textContent = GAME.version || "";
  const wv = $("#who-ver");
  if(wv) wv.textContent = GAME.version || "";

  if(saved){
    showSavedBanner(saved);
  }
  unlockLogin(state.rulesAccepted);

})();

/* 只读探测存档，不做任何恢复 */
function peekSave(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || typeof d !== "object") return null;
    return d;
  }catch(e){ return null; }
}

/* 登录页顶部显示"上次进度"入口 */
function showSavedBanner(d){
  const box = $("#saved-banner");
  if(!box) return;
  const seenN = (d.seen || []).length;
  const bits = [];
  if(seenN) bits.push(t("save.files",{n:seenN}));
  if((d.searchHits || []).length) bits.push(t("save.lines",{n:d.searchHits.length}));
  if(d.archived) bits.push(t("save.archived"));
  const desc = bits.length ? bits.join(" · ") : t("save.empty");

  box.innerHTML = `
    <div class="saved-info">
      <span class="saved-label">${t("save.detected")}</span>
      <span class="saved-desc">${esc(desc)}</span>
    </div>
    <div class="saved-actions">
      <button class="btn btn-sm" id="btn-resume">${t("save.resume")}</button>
      <button class="btn btn-sm btn-danger-ghost" id="btn-delete-save">${t("save.delete")}</button>
    </div>`;
  box.classList.remove("hidden");

  const b = $("#btn-resume");
  if(b) b.addEventListener("click", ()=>{
    setPersistence(true);
    if(!load()) return;
    state.rulesAccepted = true;
    enterStation();
    if(state.current) openFile(state.current);
    pushLog("恢复上次会话");
  });

  const del = $("#btn-delete-save");
  if(del) del.addEventListener("click", confirmDeleteSave);
}

/* 删除进度：二次确认 */
function confirmDeleteSave(){
  const modal = $("#modal-delete-save");
  if(!modal) return;

  const titleEl = $("#delete-save-title");
  if(titleEl) titleEl.textContent = t("save.deleteTitle");

  const box = $("#delete-save-body");
  if(box){
    box.innerHTML = `
      <div class="anchor-target">${t("save.deleteBody")}</div>
      <div class="anchor-outcome">${t("save.deleteWarn")}</div>
      <div class="anchor-question">${t("save.deleteConfirm")}</div>
      <div class="anchor-actions">
        <button class="btn btn-danger" id="btn-delete-save-confirm">${t("save.deleteBtn")}</button>
        <button class="btn btn-sm" id="btn-delete-save-cancel"
                style="border-color:var(--line);color:var(--fg-dim)">取消</button>
      </div>`;
  }
  modal.classList.add("open");

  const ok = $("#btn-delete-save-confirm");
  const no = $("#btn-delete-save-cancel");
  if(ok) ok.addEventListener("click", doDeleteSave);
  if(no) no.addEventListener("click", ()=> modal.classList.remove("open"));
}

/* 真正执行删除 */
function doDeleteSave(){
  const modal = $("#modal-delete-save");
  if(modal) modal.classList.remove("open");

  resetSave();
  resetRuntimeState();
  const box = $("#saved-banner");
  if(box){
    box.innerHTML = "";
    box.classList.add("hidden");
  }
  const err = $("#login-error");
  if(err){
    err.style.color = "var(--accent)";
    err.textContent = "进度已删除。下次接入将从 LEVEL-0 开始。";
  }
}
