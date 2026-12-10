/* DepositScope — поведінка лендінга. Без збірки й залежностей.
 * Кожен блок перевіряє, чи є його елемент на сторінці: файл спільний для
 * головної, цін і сторінок Solutions. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- меню ---------- */
  $$(".menu .nav-item[aria-controls]").forEach(function (b) {
    var dd = document.getElementById(b.getAttribute("aria-controls"));
    function set(open) { b.setAttribute("aria-expanded", open ? "true" : "false"); dd.classList.toggle("open", open); }
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = b.getAttribute("aria-expanded") !== "true";
      $$(".menu .nav-item[aria-controls]").forEach(function (o) { if (o !== b) { o.setAttribute("aria-expanded", "false"); document.getElementById(o.getAttribute("aria-controls")).classList.remove("open"); } });
      set(open);
    });
    b.parentNode.addEventListener("mouseenter", function () { if (window.matchMedia("(hover: hover)").matches) set(true); });
    b.parentNode.addEventListener("mouseleave", function () { if (window.matchMedia("(hover: hover)").matches) set(false); });
  });
  document.addEventListener("click", function () { $$(".dropdown.open").forEach(function (d) { d.classList.remove("open"); }); $$(".menu .nav-item[aria-expanded]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.body.click(); });

  var burger = $(".burger"), mm = $("#mobileMenu");
  if (burger && mm) {
    burger.addEventListener("click", function () {
      var open = burger.getAttribute("aria-expanded") !== "true";
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      mm.classList.toggle("open", open);
      document.body.style.overflow = open ? "hidden" : "";
    });
    $$("a", mm).forEach(function (a) { a.addEventListener("click", function () { burger.click(); }); });
  }

  /* ---------- поява при скролі ---------- */
  /* Звичайна перевірка за скролом, без IntersectionObserver: спостерігач
     не спрацьовує у фонових вкладках і деяких вбудованих браузерах, і тоді
     текст лишався б невидимим назавжди. Прихований контент гірший за
     відсутню анімацію. */
  var pending = $$(".rv, .stage");
  var reveal = function () {
    var vh = window.innerHeight;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (reduce || (r.top < vh * 0.9 && r.bottom > 0) || r.bottom < 0) { el.classList.add("in"); return false; }
      return true;
    });
  };
  var onRev = function () { if (pending.length) reveal(); };
  window.addEventListener("scroll", onRev, { passive: true });
  window.addEventListener("resize", onRev);
  reveal();
  setTimeout(reveal, 400);

  /* Відео грають лише у видимій зоні: на телефоні п'ять петель одночасно
     з'їдають батарею, а користі від невидимих нуль. */
  var vio = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !reduce) { if (v.preload === "none") v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    });
  }, { rootMargin: "200px 0px" }) : null;
  $$("video").forEach(function (v) { if (reduce) { v.removeAttribute("autoplay"); v.pause(); } if (vio) vio.observe(v); });

  /* ---------- екран кабінету в ноутбуці: масштаб під ширину ---------- */
  var app = $("#app");
  if (app) {
    var screen = app.parentNode;
    var fit = function () { app.style.setProperty("--k", (screen.clientWidth / 1051).toFixed(4)); };
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(screen); else window.addEventListener("resize", fit);
  }

  /* ---------- 04 try it: три гаманці ----------
     Пісочниця з показовими прикладами; другий гаманець — справжній кит
     із вітрини продукту (core/showcase.py, станом на 07.12.2026). */
  var W = [
    { chain: "ETH", addr: "0x7a3f…91c2", vip: 42, kind: "Promo farmer", idle: "First deposit · looks like a casual user",
      lines: ["Small deposits on 8 platforms, ~$34 each", "$11.7K in, $12.0K out — almost nothing stays", "Funds pass through an instant swap service"],
      act: "Hold the sign-up reward for review.",
      bars: [2, 2, "F3", -2, 2, "h3", -2, 2, 2, "h3", -2, 2, "h3", -2, 2, 2, "h3", -2, "h3", -2, 2, "h3", -2, 2, 2, "h3", -2, 2] },
    { chain: "ETH", addr: "0xef4a…4e1b61", vip: 88, kind: "High-value user", best: true, idle: "First deposit · looks like a casual user",
      lines: ["$14.5M into one casino in 15 months", "Largest single deposit $221K", "Fresh money from Coinbase · on watch"],
      act: "Assign a dedicated VIP manager.",
      bars: [2, 2, "F2", 6, 8, 7, 14, 17, 12, 22, 20, 28, 25, 34, 31, 39, 36, 45, 42, 50, 48, 56, 53, 50, 50, 48, 56, 53, 50] },
    { chain: "SOL", addr: "7Xb2…qN4e", vip: 75, kind: "Moving to competitors", idle: "First deposit · looks like a regular",
      lines: ["$178K volume across 4 platforms", "In October $36K went to two competitors", "Linked to a KYC exchange · low risk"],
      act: "Send a win-back offer.",
      bars: [2, 2, "F2", 11, 14, 17, 16, 20, 17, 18, 17, 19, 18, 17, 18, 17, 7, 3, 2, -14, -18, -3, 2, 2, 17, 18, 17, 7, 3] }
  ];
  var host = $("#wallets"), btn = $("#analyze"), state = $("#tryState");
  if (host && btn) {
    host.innerHTML = W.map(function (w, i) {
      var n = "0" + (i + 1);
      var bars = w.bars.map(function (b, j) { return '<i data-b="' + b + '" style="left:' + (j * 13) + 'px;height:2px;top:58px;background:' + (String(b).charAt(0) === "F" ? "var(--accent)" : "#ffffff33") + '"></i>'; }).join("");
      return '<div class="w' + (w.best ? " best" : "") + '">' +
        '<span class="tag">★ Most valuable</span>' +
        '<div class="w-trace"><div class="w-addr"><span class="chain">' + w.chain + '</span><span data-a="' + w.addr + '">Wallet ' + (i + 1) + ' · not analyzed</span></div><div class="flow">' + bars + '</div></div>' +
        '<div class="w-idle"><div class="top"><span>Wallet ' + (i + 1) + ' · $500 first deposit</span><b>' + n + '</b></div><div class="big">$500</div><div class="sub">' + w.idle + '</div><div class="hr"></div><div class="unk">Value unknown</div></div>' +
        '<div class="w-res"><div class="top"><div><div class="cap">Wallet ' + (i + 1) + ' · verdict</div><div class="vip"><b>' + w.vip + '</b><span>/100 VIP</span></div></div><b>' + n + '</b></div><div class="hr"></div>' +
        '<h4>' + w.kind + '</h4><ul>' + w.lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") + '</ul><p class="act">→ ' + w.act + '</p></div></div>';
    }).join("");

    var done = false;
    var paint = function (on) {
      $$(".w", host).forEach(function (card, i) {
        var best = W[i].best;
        $$(".flow i", card).forEach(function (bar) {
          var b = bar.getAttribute("data-b"), first = b.charAt(0) === "F", hi = b.charAt(0) === "h";
          var v = parseInt(String(b).replace(/[Fh]/, ""), 10);
          if (!on) { bar.style.height = "2px"; bar.style.top = "58px"; bar.style.background = first ? "var(--accent)" : "#ffffff33"; return; }
          if (v < 0) { bar.style.height = (-v) + "px"; bar.style.top = "61px"; bar.style.background = "#ffffff24"; }
          else { bar.style.height = v + "px"; bar.style.top = (60 - v) + "px"; bar.style.background = first ? "var(--accent)" : best ? "var(--accent-light)" : (hi || v > 3) ? "#ffffff4d" : "#ffffff24"; }
        });
        var a = $("[data-a]", card);
        a.textContent = on ? a.getAttribute("data-a") : "Wallet " + (i + 1) + " · not analyzed";
        card.classList.toggle("done", on);
      });
      btn.querySelector(".t").textContent = on ? "Run again" : "Analyze all three";
      btn.className = "btn " + (on ? "btn-ghost" : "btn-primary");
      if (state) state.textContent = on ? "Sandbox · 3 verdicts" : "Sandbox · standby";
    };
    btn.addEventListener("click", function () {
      if (done) { paint(false); done = false; setTimeout(function () { paint(true); done = true; }, reduce ? 0 : 450); return; }
      paint(true); done = true;
    });
  }

  /* ---------- 06 how it works: крок за скролом ---------- */
  var how = $("#how"), boxes = $$("#boxes .box"), prog = $$("#progress i"), stepNo = $("#stepNo");
  if (how && boxes.length) {
    var cur = -1;
    var setIdx = function (idx) {
      if (idx === cur) return;
      cur = idx;
      boxes.forEach(function (b, i) { b.classList.toggle("on", i === idx); });
      prog.forEach(function (b, i) { b.classList.toggle("on", i === idx); });
      if (stepNo) stepNo.textContent = "0" + (idx + 1) + " / 0" + boxes.length;
    };
    var strip = $("#boxes");
    /* На телефоні кроки — карусель (як у мобільному макеті): активний той,
       до якого догорнули пальцем, а не той, що за вертикальним скролом. */
    strip.addEventListener("scroll", function () {
      if (window.innerWidth > 640) return;
      var w = boxes[0].offsetWidth + 24;
      setIdx(Math.min(boxes.length - 1, Math.round(strip.scrollLeft / w)));
    }, { passive: true });
    var onScroll = function () {
      if (window.innerWidth <= 640) { if (cur < 0) setIdx(0); return; }
      if (window.innerWidth <= 900) { if (cur !== -2) { boxes.forEach(function (b) { b.classList.add("on"); }); cur = -2; } return; }
      var r = how.getBoundingClientRect(), span = how.offsetHeight - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      setIdx(Math.min(boxes.length - 1, Math.floor(p * boxes.length * 0.999)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { cur = -1; onScroll(); });
    onScroll();
  }

  /* ---------- Exchanges: акордеон можливостей ---------- */
  $$(".acc").forEach(function (acc) {
    var ps = $$(".acc-p", acc);
    ps.forEach(function (p) {
      p.addEventListener("click", function () {
        ps.forEach(function (o) { o.classList.toggle("open", o === p); o.setAttribute("aria-expanded", o === p ? "true" : "false"); });
      });
    });
  });

  /* ---------- 09: «дощ» символів, як у макеті ---------- */
  var rain = $("#rain");
  if (rain) {
    var seed = 7, rnd = function () { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
    var chars = "0123456789ABCDEF#$%&*+/<=>x", cols = [], tints = ["#3b7fc699", "#3b7fc680", "#3b7fc6b3", "#3b7fc64d", "#3b7fc6cc", "#3b7fc666"];
    for (var x = 8; x < 1440; x += 26.2) {
      var len = 8 + Math.floor(rnd() * 22), s = "";
      for (var k = 0; k < len; k++) s += chars.charAt(Math.floor(rnd() * chars.length)) + (k < len - 1 ? "\n" : "");
      cols.push('<span style="left:' + x.toFixed(0) + 'px;--c:' + tints[Math.floor(rnd() * tints.length)] + ';--t:' + (10 + rnd() * 12).toFixed(1) + 's;--dl:-' + (rnd() * 20).toFixed(1) + 's">' + s + "</span>");
    }
    rain.innerHTML = cols.join("");
  }

  /* ---------- 09: форма «Talk to the team» ----------
     Відправка — та сама функція, що й у вікні «Book a demo» (demo.js). */
  var form = $("#contactForm");
  if (form) {
    var chips = $$(".chip", form);
    chips.forEach(function (c) { c.addEventListener("click", function () { chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); }); }); });
    var page = document.body.getAttribute("data-segment");
    if (page) chips.forEach(function (o) { o.setAttribute("aria-pressed", o.textContent.trim().toLowerCase().indexOf(page) === 0 ? "true" : "false"); });
    $$("input", form).forEach(function (el) { el.addEventListener("input", function () { el.classList.remove("bad"); }); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#cErr"), go = $("#cGo");
      err.hidden = true;
      var need = ["#cName", "#cEmail", "#cCompany"].map(function (s) { return $(s, form); }).filter(function (el) { return !el.value.trim(); });
      need.forEach(function (el) { el.classList.add("bad"); });
      if (need.length) { err.textContent = "Please fill in your name, work email and company."; err.hidden = false; need[0].focus(); return; }
      if (!window.DSDemo || !window.DSDemo.send) { err.textContent = "Could not send the request. Write to hello@depositscope.com."; err.hidden = false; return; }
      var plat = chips.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; }).map(function (c) { return c.textContent.trim(); })[0] || "";
      var tg = $("#cTg").value.trim();
      var msg = ["Platform: " + (plat || "—"), tg ? "Telegram: " + tg : ""].filter(Boolean).join("\n");
      go.disabled = true;
      window.DSDemo.send({
        name: $("#cName").value.trim(), email: $("#cEmail").value.trim(), company: $("#cCompany").value.trim(),
        message: msg, source: "contact-form" + (page ? "-" + page : ""), website: $("#cWebsite").value || null
      }).then(function () {
        form.hidden = true; $("#cDone").hidden = false;
      }).catch(function (e2) {
        err.textContent = e2.shown; err.hidden = false;
      }).then(function () { go.disabled = false; });
    });
  }

  /* ---------- футер: «Write us» відкриває вікно заявки з уже вписаною поштою ---------- */
  var wu = $("#writeUs");
  if (wu) wu.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("input", wu).value.trim();
    if (window.DSDemo && window.DSDemo.open) window.DSDemo.open("footer", { email: email });
    else location.href = "mailto:hello@depositscope.com";
  });
})();
