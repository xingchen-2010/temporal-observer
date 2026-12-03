/* ============================================================
   多语言包 / i18n
   ------------------------------------------------------------
   只翻译界面文案，剧情卷宗保持中文（ARG 谜题依赖中文原文）。
   切换语言后立即重渲染，无需刷新。
   ============================================================ */
const I18N = {

  zh: {
    _name: "中文",

    /* ---------- 登录页 ---------- */
    "login.title":          "时空观测工作站",
    "login.subtitle":       "TEMPORAL OBSERVATION TERMINAL",
    "login.subtitle2":      "PUBLIC ACCESS NODE",
    "login.notice":         "本终端为只读归档节点。所有观测行为均被记录。",
    "login.visitorName":    "访客姓名 / VISITOR NAME",
    "login.namePlaceholder":"填写你的名字，将记录在归档单上",
    "login.accessKey":      "临时访客访问密钥 / ACCESS KEY",
    "login.keyPlaceholder": "尚未通过守则确认 · 可输入密钥",
    "login.connect":        "接入",
    "login.lockNote":       "接入已锁定：请先完整阅读<b>临时访客观测守则</b>，并在末尾确认「已阅读」。",
    "login.readNow":        "现在阅读",
    "login.persistNote":    "使用正式密钥接入：进度将被保存，下次可继续。",
    "login.rulesLink":      "查看临时访客观测守则",
    "login.footer":         "因果是双向绑定的。",

    /* ---------- 守则弹层 ---------- */
    "rules.title":          "临时访客观测守则",
    "rules.confirm":        "我已完整阅读上述守则，并同意遵守。",
    "rules.unlock":         "确认并解锁接入",

    /* ---------- 顶栏 / 状态 ---------- */
    "topbar.archiver":      "归档者",
    "topbar.access":        "接入",

    /* ---------- 会话等级（不暴露等级数字） ---------- */
    "session.0":            "只读归档 · 控制台锁定",
    "session.1":            "卷宗溯源 · 可读取溯源文档",
    "session.2":            "推演引擎 · 可演算干预后果",
    "session.3":            "重定向通道 · 已启用（已标红）",
    "session.4":            "本线锚定 · 自锚序列已激活",

    /* ---------- 侧栏 / 导航 ---------- */
    "nav.files":            "归档卷宗",
    "nav.system":           "系统",
    "nav.search":           "全站检索",
    "nav.recordings":       "录音记录",
    "nav.console":          "控制台",
    "nav.hint":             "按 <kbd>~</kbd> 或点「控制台」唤起命令行",
    "nav.hintMobile":       "点「控制台」可唤起命令行",
    "nav.side":             "支线 · 可选",

    /* ---------- 移动端 Tab ---------- */
    "tab.files":            "卷宗",
    "tab.read":             "阅读",
    "tab.status":           "状态",
    "tab.console":          "控制台",

    /* ---------- 侧边面板 ---------- */
    "panel.quests":         "任务清单",
    "panel.timeline":       "时空线并行视图",
    "panel.progress":       "归档进度",
    "panel.eventlog":       "事件日志",
    "panel.timelineNow":    "正在读取",

    /* ---------- 阅读区 ---------- */
    "read.welcome":         "欢迎，临时访客",
    "read.defaultBody":     "工作站已为你载入归档索引。请依次读取、记录，并在完成后执行归档。",
    "read.defaultBodyMobile":"工作站已为你载入归档索引。点底部「卷宗」进入归档索引。",
    "read.denied":          "访问被拒绝",
    "read.deniedSub":       "该卷宗受访问限制，当前会话无权读取。",
    "read.sealed":          "该卷宗封存中",
    "read.sealedSub":       "该卷宗封存中。案件一与案件二全部归案后才会解封。",
    "read.missing":         "未归案",
    "read.back":            "返回索引",

    /* ---------- 检索 ---------- */
    "search.title":         "全站检索",
    "search.placeholder":   "输入关键词，如：女子、监测、1977",
    "search.button":        "检索",
    "search.meta":          "命中 {n} 条记录",
    "search.empty":         "未找到与「{q}」匹配的记录。",
    "search.emptyHint":     "试试其它称呼、时间，或案件里的关键物证。",
    "search.trace":         "检索痕迹已记录：命中 {n} 条（其中关键线索 {k} 条）。",
    "search.traceMiss":     "检索痕迹已记录：本条落空（累计落空 {n} 次）。",
    "search.traceTitle":    "检索痕迹 · 共 {n} 次，落空 {m} 次",
    "search.traceNone":     "（尚无检索痕迹）",
    "search.keyTag":        "关键线索",
    "search.miss":          "落空",

    /* ---------- 录音 ---------- */
    "rec.title":            "录音记录",
    "rec.play":             "播放",
    "rec.playing":          "正在播放",
    "rec.end":              "— 播放结束 —",
    "rec.noise":            "（信号噪声。这段录音在你当前权限下无法解出内容。）",
    "rec.hidden":           "（录音中还有 {n} 段在你当前权限下无法解出。）",
    "rec.unlockTitle":      "推演沙盘已更新",
    "rec.unlockTitle2":     "本段录音对应的分支已解锁",
    "rec.newBranch":        "新增分支",

    /* ---------- 归档表 ---------- */
    "archive.title":        "归档表 / {case} · 5 条结论",
    "archive.lede":         "填写 5 条结论。全部成立才能归档；证据不足的条目无法填写。",
    "archive.submit":       "提交归档表（{n}/{total}）",
    "archive.cancel":       "暂不归档",
    "archive.noEvidence":   "证据不足",
    "archive.lockedN":      "有 {n} 条结论证据不足，无法填写。",
    "archive.fillAll":      "填完 5 条结论后才能提交。",
    "archive.ready":        "已填完，可以提交。",
    "archive.done":         "{case} 已归档",
    "archive.closed":       "{case} 已结案（分支改写）",

    /* ---------- 控制台 ---------- */
    "console.title":        "控制台",
    "console.close":        "关闭",

    /* ---------- 通用 ---------- */
    "common.locked":        "权限不足",
    "common.noPower":       "权限不足 / PERMISSION DENIED",
    "common.ok":            "已归档",
    "common.read":          "已读",
    "common.lock":          "锁",
    "common.current":       "当前主线",
    "common.you":           "你",

    /* ---------- 任务清单 ---------- */
    "quest.group.main":     "主线",
    "quest.group.side":     "支线（可选 · 解锁归档证据）",
    "quest.t0":             "取回被删内容（溯源权限）",
    "quest.t0b":            "激活推演引擎",
    "quest.t1":             "读完基础卷宗（案件一）",
    "quest.t2":             "完成一次有效检索",
    "quest.t3":             "取得归档所需证据",
    "quest.t4":             "填完归档表 5 条结论",
    "quest.t5":             "提交归档",
    "quest.sideDone":       "已完成 {n}/{total}",
    "quest.needPower":      "归档证据需要支线，而支线需要溯源权限。<br>先用 elevate 取回被删内容。",
    "quest.missWarn":       "落空检索 {n} 次 — 换个叫法试试",
    "quest.readable":       "可读",
    "quest.needL":          "需 L{n}",

    /* ---------- 结局按钮 ---------- */
    "end.restart":          "重新接入工作站",
    "end.back":             "返回控制台看看",
    "end.explore":          "继续留在这里",
    "end.finish":           "结束游戏",
    "end.closed":           "终端已关闭。",
    "end.progressKept":     "进度已保留，下次接入可以继续。",

    /* ---------- 存档 ---------- */
    "save.detected":        "检测到上次进度",
    "save.resume":          "继续上次进度",
    "save.delete":          "删除进度",
    "save.deleteTitle":     "确认删除进度",
    "save.deleteBody":      "即将删除本机保存的全部进度",
    "save.deleteWarn":      "已读卷宗、检索线索、归档结论、权限等级将全部清空，<b>不可撤销</b>。",
    "save.deleteConfirm":   "确认删除？",
    "save.deleteBtn":       "确认删除",
    "save.deleteCancel":    "取消",
    "save.deleted":         "进度已删除。下次接入将从 LEVEL-0 开始。",
    "save.archived":        "已归档",
    "save.lines":           "线索 {n} 条",
    "save.files":           "已读卷宗 {n} 份",
    "save.empty":           "空进度",

    /* ---------- 语言切换 ---------- */
    "lang.switch":          "语言",
    "lang.zh":              "中文",
    "lang.en":              "English"
  },

  en: {
    _name: "English",

    /* ---------- Login ---------- */
    "login.title":          "TEMPORAL OBSERVATION STATION",
    "login.subtitle":       "TEMPORAL OBSERVATION TERMINAL",
    "login.subtitle2":      "PUBLIC ACCESS NODE",
    "login.notice":         "Read-only archive node. All observation activity is logged.",
    "login.visitorName":    "VISITOR NAME",
    "login.namePlaceholder":"Your name, recorded on the archive form",
    "login.accessKey":      "ACCESS KEY",
    "login.keyPlaceholder": "Rules not accepted yet · enter key",
    "login.connect":        "Connect",
    "login.lockNote":       "Access locked: read the <b>Visitor Observation Rules</b> and confirm at the end.",
    "login.readNow":        "Read now",
    "login.persistNote":    "With a valid key, progress is saved for next time.",
    "login.rulesLink":      "View Visitor Observation Rules",
    "login.footer":         "Causality binds both ways.",

    /* ---------- Rules ---------- */
    "rules.title":          "Visitor Observation Rules",
    "rules.confirm":        "I have read the rules above and agree to follow them.",
    "rules.unlock":         "Confirm and unlock",

    /* ---------- Topbar ---------- */
    "topbar.archiver":      "Archiver",
    "topbar.access":        "Access",

    /* ---------- Session ---------- */
    "session.0":            "Read-only · Console locked",
    "session.1":            "Archive trace · Traced docs readable",
    "session.2":            "Simulation · Can compute outcomes",
    "session.3":            "Redirection · Enabled (flagged)",
    "session.4":            "Self-anchor · Sequence active",

    /* ---------- Nav ---------- */
    "nav.files":            "Archives",
    "nav.system":           "System",
    "nav.search":           "Full-text Search",
    "nav.recordings":       "Recordings",
    "nav.console":          "Console",
    "nav.hint":             "Press <kbd>~</kbd> or click Console",
    "nav.hintMobile":       "Tap Console to open the command line",
    "nav.side":             "Side · Optional",

    /* ---------- Tabs ---------- */
    "tab.files":            "Files",
    "tab.read":             "Read",
    "tab.status":           "Status",
    "tab.console":          "Console",

    /* ---------- Panels ---------- */
    "panel.quests":         "Objectives",
    "panel.timeline":       "Parallel Timelines",
    "panel.progress":       "Archive Progress",
    "panel.eventlog":       "Event Log",
    "panel.timelineNow":    "Reading",

    /* ---------- Read ---------- */
    "read.welcome":         "Welcome, visitor",
    "read.defaultBody":     "Archive index loaded. Read the dossiers, take notes, then archive.",
    "read.defaultBodyMobile":"Archive index loaded. Tap Files below to browse.",
    "read.denied":          "Access Denied",
    "read.deniedSub":       "This dossier is restricted for the current session.",
    "read.sealed":          "Dossier Sealed",
    "read.sealedSub":       "Sealed until both Case 1 and Case 2 are archived.",
    "read.missing":         "Not archived",
    "read.back":            "Back to index",

    /* ---------- Search ---------- */
    "search.title":         "Full-text Search",
    "search.placeholder":   "Keyword, e.g. woman, monitor, 1977",
    "search.button":        "Search",
    "search.meta":          "{n} record(s) found",
    "search.empty":         "No records match \"{q}\".",
    "search.emptyHint":     "Try other names, dates, or key evidence.",
    "search.trace":         "Trace logged: {n} hit(s), {k} key clue(s).",
    "search.traceMiss":     "Trace logged: no match (total misses: {n}).",
    "search.traceTitle":    "Search trace · {n} queries, {m} misses",
    "search.traceNone":     "(No search trace yet)",
    "search.keyTag":        "KEY CLUE",
    "search.miss":          "miss",

    /* ---------- Recordings ---------- */
    "rec.title":            "Recordings",
    "rec.play":             "Play",
    "rec.playing":          "Playing",
    "rec.end":              "— End of recording —",
    "rec.noise":            "(Signal noise. Cannot decode at current clearance.)",
    "rec.hidden":           "({n} segment(s) still locked at current clearance.)",
    "rec.unlockTitle":      "Simulation sandbox updated",
    "rec.unlockTitle2":     "Branch for this recording unlocked",
    "rec.newBranch":        "New branch",

    /* ---------- Archive form ---------- */
    "archive.title":        "Archive Form / {case} · 5 findings",
    "archive.lede":         "Fill in all 5 findings. Rows without evidence cannot be answered.",
    "archive.submit":       "Submit ({n}/{total})",
    "archive.cancel":       "Cancel",
    "archive.noEvidence":   "No evidence",
    "archive.lockedN":      "{n} finding(s) lack evidence and cannot be filled.",
    "archive.fillAll":      "Fill all 5 findings to submit.",
    "archive.ready":        "Ready to submit.",
    "archive.done":         "{case} archived",
    "archive.closed":       "{case} closed (branch rewrite)",

    /* ---------- Console ---------- */
    "console.title":        "Console",
    "console.close":        "Close",

    /* ---------- Common ---------- */
    "common.locked":        "Locked",
    "common.noPower":       "PERMISSION DENIED",
    "common.ok":            "Archived",
    "common.read":          "Read",
    "common.lock":          "Lock",
    "common.current":       "Current",
    "common.you":           "You",

    /* ---------- Quests ---------- */
    "quest.group.main":     "Main",
    "quest.group.side":     "Side (optional · unlocks evidence)",
    "quest.t0":             "Recover deleted content (trace clearance)",
    "quest.t0b":            "Activate simulation engine",
    "quest.t1":             "Read all base dossiers (Case 1)",
    "quest.t2":             "Complete one effective search",
    "quest.t3":             "Gather archive evidence",
    "quest.t4":             "Fill all 5 findings",
    "quest.t5":             "Submit the archive form",
    "quest.sideDone":       "Done {n}/{total}",
    "quest.needPower":      "Evidence needs side cases; side cases need trace clearance.<br>Use elevate first.",
    "quest.missWarn":       "{n} miss(es) — try another wording",
    "quest.readable":       "Readable",
    "quest.needL":          "L{n} req.",

    /* ---------- Endings ---------- */
    "end.restart":          "Reconnect to station",
    "end.back":             "Back to console",
    "end.explore":          "Stay and explore",
    "end.finish":           "End game",
    "end.closed":           "Terminal closed.",
    "end.progressKept":     "Progress saved. You can continue next time.",

    /* ---------- Save ---------- */
    "save.detected":        "Previous progress detected",
    "save.resume":          "Resume",
    "save.delete":          "Delete progress",
    "save.deleteTitle":     "Delete progress",
    "save.deleteBody":      "All local progress will be deleted",
    "save.deleteWarn":      "Dossiers read, clues found, archives and clearance will be cleared. <b>Irreversible.</b>",
    "save.deleteConfirm":   "Delete?",
    "save.deleteBtn":       "Delete",
    "save.deleteCancel":    "Cancel",
    "save.deleted":         "Progress deleted. Next login starts from LEVEL-0.",
    "save.archived":        "Archived",
    "save.lines":           "{n} clue(s)",
    "save.files":           "{n} dossier(s) read",
    "save.empty":           "Empty",

    /* ---------- Language ---------- */
    "lang.switch":          "Language",
    "lang.zh":              "中文",
    "lang.en":              "English"
  }
};

/* 当前语言（会被 GAME.lang 覆盖） */
let CURRENT_LANG = "zh";

/* 取一条翻译；支持 {name} 占位符 */
function t(key, vars){
  const pack = I18N[CURRENT_LANG] || I18N.zh;
  let s = pack[key];
  if(s === undefined) s = (I18N.zh[key] !== undefined ? I18N.zh[key] : key);
  if(vars && typeof s === "string"){
    Object.keys(vars).forEach(k => { s = s.replace(new RegExp("\\{" + k + "\\}", "g"), String(vars[k])); });
  }
  return s;
}

/* 切换语言：存盘并重渲染 */
function setLang(lang){
  if(!I18N[lang]) return false;
  CURRENT_LANG = lang;
  try { GAME.lang = lang; } catch(e) {}
  try {
    state.lang = lang;
    save();
  } catch(e) {}
  try { applyI18n(); } catch(e) {}
  try { renderAll(); } catch(e) {}
  return true;
}

/* 把静态 HTML 里的 data-i18n 元素填上译文 */
function applyI18n(){
  Array.from(document.querySelectorAll("[data-i18n]")).forEach(el => {
    const key = el.dataset.i18n;
    const isHtml = el.dataset.i18nHtml === "1";
    const val = t(key);
    if(isHtml) el.innerHTML = val;
    else el.textContent = val;
  });
  Array.from(document.querySelectorAll("[data-i18n-placeholder]")).forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  // 语言按钮高亮
  Array.from(document.querySelectorAll("[data-lang]")).forEach(b => {
    b.classList.toggle("lang-active", b.dataset.lang === CURRENT_LANG);
  });
  // 文档语言
  try { document.documentElement.lang = CURRENT_LANG === "zh" ? "zh-CN" : "en"; } catch(e) {}
}
