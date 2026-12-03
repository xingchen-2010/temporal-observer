/* ============================================================
   移动端适配层 / mobile.js
   ------------------------------------------------------------
   桌面版的所有逻辑（game.js / puzzles.js）原样复用。
   这一层只做移动端专属的事：
     · 底部 Tab 切换
     · 打开卷宗后自动切到「阅读」页
     · 控制台全屏接管
     · 输入框聚焦时避免被软键盘遮挡
     · 触控手感（震动反馈、点击延迟消除）
   ============================================================ */
(function(){
  "use strict";

  const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;

  /* ---------- 元素 ---------- */
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  /* ---------- Tab 切换 ---------- */
  let currentTab = "read";

  function switchTab(name){
    if(!name) return;

    // 控制台是特殊 tab：打开面板而不是切换视图
    if(name === "console"){
      openConsoleM();
      return;
    }

    currentTab = name;
    $$(".m-view").forEach(v => v.classList.toggle("active", v.dataset.view === name));
    $$(".m-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    // 切换时关闭控制台
    closeConsoleM();
    // 重置滚动
    const v = $('.m-view[data-view="' + name + '"] .m-scroll');
    if(v) v.scrollTop = 0;
  }

  /* ---------- 控制台（全屏） ---------- */
  function openConsoleM(){
    const p = $("#console-panel");
    if(!p) return;
    p.classList.add("open");
    $$(".m-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === "console"));
    const out = $("#console-out");
    if(out) setTimeout(()=>{ out.scrollTop = out.scrollHeight; }, 30);
    const input = $("#console-in");
    if(input){
      // 手机上不自动聚焦（避免软键盘立刻弹出挡住控制台）
      // 用户点输入框再聚焦
    }
  }

  function closeConsoleM(){
    const p = $("#console-panel");
    if(!p) return;
    if(!p.classList.contains("open")) return;
    p.classList.remove("open");
    // 关掉控制台后回到原来的 tab
    $$(".m-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === currentTab));
  }

  /* ---------- 包装 game.js 的函数 ---------- */
  function wrap(name, after){
    const orig = window[name];
    if(typeof orig !== "function") return;
    window[name] = function(){
      const r = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch(e) {}
      return r;
    };
  }

  // 打开卷宗 -> 切到阅读页；若是搜索/录音/控制台则不切（它们本身就是阅读区内容）
  wrap("openFile", () => switchTab("read"));

  // 展示主界面时，确保阅读页是激活的
  wrap("showScreen", function(kind){
    if(kind === "main"){
      const p = $("#console-panel");
      if(p) p.classList.remove("open");
      switchTab(currentTab || "read");
    }
  });

  // 渲染后同步 tab 状态（等级变化等）
  wrap("renderAll", () => {
    $$(".m-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === currentTab));
  });

  /* ---------- 事件绑定 ---------- */

  // 底部 Tab
  document.addEventListener("click", e => {
    const tab = e.target.closest && e.target.closest(".m-tab");
    if(!tab) return;
    switchTab(tab.dataset.tab);
    buzz(10);
  });

  // 列表点击：冒泡阶段处理（让 game.js 先跑完再修正视图）
  document.addEventListener("click", e => {
    const item = e.target.closest && e.target.closest("[data-open]");
    if(!item) return;
    const id = item.dataset.open;

    if(id === "console"){ return; }   // game.js 已处理

    // 支线：game.js 已经把内容打进控制台，这里确保控制台可见且 Tab 高亮
    const isSide = !!(window.GAME && (GAME.sideCases || []).some(s => s.id === id));
    if(isSide){
      openConsoleM();
      buzz(12);
      return;
    }

    if(id === "search" || id === "recordings"){ switchTab("read"); return; }
  }, false);

  // 控制台关闭按钮
  document.addEventListener("click", e => {
    if(e.target.id === "console-close"){
      closeConsoleM();
    }
  }, true);

  // 触控反馈：轻震动
  function buzz(ms){
    if(!isTouch) return;
    if(navigator.vibrate){
      try { navigator.vibrate(ms); } catch(e) {}
    }
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest(".btn, .file-item, .form-opt, .archive-opt");
    if(t) buzz(8);
  }, true);

  /* ---------- 软键盘 / 视口处理 ---------- */
  // 用 visualViewport 让控制台与输入框在键盘弹出时不被遮挡
  if(window.visualViewport){
    const vv = window.visualViewport;
    const fix = () => {
      const panel = $("#console-panel");
      if(panel && panel.classList.contains("open")){
        // 控制台撑满可见区域
        panel.style.height = vv.height + "px";
        panel.style.top = vv.offsetTop + "px";
      }
      document.documentElement.style.setProperty("--vvh", vv.height + "px");
    };
    vv.addEventListener("resize", fix);
    vv.addEventListener("scroll", fix);
    fix();
  }

  // 控制台输入框聚焦时，滚到底部
  const cin = $("#console-in");
  if(cin){
    cin.addEventListener("focus", () => {
      setTimeout(()=>{
        const out = $("#console-out");
        if(out) out.scrollTop = out.scrollHeight;
      }, 220);
    });
    // 手机键盘上按「发送」等同回车
    cin.addEventListener("keydown", e => {
      if(e.key === "Enter"){
        setTimeout(()=>{
          const out = $("#console-out");
          if(out) out.scrollTop = out.scrollHeight;
        }, 60);
      }
    });
  }

  // 阅读区自动滚动到顶部（每次打开新卷宗）
  wrap("openFile", () => {
    const s = $('.m-view[data-view="read"] .m-scroll');
    if(s) s.scrollTop = 0;
  });

  // 输入框聚焦时，滚动到可视区域（登录页）
  $$("input").forEach(inp => {
    inp.addEventListener("focus", () => {
      setTimeout(()=>{
        try { inp.scrollIntoView({ block: "center", behavior: "smooth" }); } catch(e) {}
      }, 280);
    });
  });

  /* ---------- 防止双击缩放 ---------- */
  let lastTouchEnd = 0;
  document.addEventListener("touchend", e => {
    const now = Date.now();
    if(now - lastTouchEnd <= 300) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });

  /* ---------- 启动 ---------- */
  // 等 game.js 初始化完成后同步一次
  setTimeout(()=>{
    const p = $("#console-panel");
    if(p) p.classList.remove("open");
    switchTab("read");
  }, 60);

  // 暴露给调试
  window.__mobile = { switchTab, openConsoleM, closeConsoleM };

})();
