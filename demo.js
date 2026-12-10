/* Вікно «Book a demo» — заявка на розмову з командою.
 *
 * Це НЕ реєстрація: акаунт і перевірки дає auth.js («Get 10 free verdicts»).
 * Тут людина лише просить зателефонувати, і заявка йде в продукт
 * (POST /v1/demo/request) — там вона лягає в базу й одразу в Telegram
 * команди. Пошти звідси не шлемо: mailto губив заявку, якщо в людини не
 * налаштований поштовий клієнт, і ми про неї навіть не дізнавались.
 *
 * Тригер — будь-який елемент із data-demo; значення атрибута («pilot»,
 * «enterprise», «nav») їде в заявку як source, щоб знати, з якої кнопки
 * прийшла людина.
 */
(function () {
  "use strict";

  var API = "https://app.depositscope.com";

  var MODAL = [
    '<div class="demo-backdrop" id="demoBackdrop" hidden>',
    '  <div class="demo-card" role="dialog" aria-modal="true" aria-labelledby="demoTitle">',
    '    <button class="demo-x" id="demoClose" aria-label="Close">&times;</button>',
    '    <div id="demoFormWrap">',
    '      <h2 class="demo-title" id="demoTitle">Request a personal demo</h2>',
    '      <p class="demo-lede">On the call we\'ll look at how you handle first deposits today and run',
    '        DepositScope on real wallets — value, risk and where else their money goes, live.</p>',
    '      <form class="demo-form" id="demoForm" novalidate>',
    '        <div class="demo-f"><input id="dName" name="name" placeholder=" " autocomplete="name" required maxlength="120">',
    '          <label for="dName">First and last name *</label></div>',
    '        <div class="demo-f"><input id="dEmail" name="email" type="email" placeholder=" " autocomplete="email" required maxlength="200">',
    '          <label for="dEmail">Work email *</label></div>',
    '        <div class="demo-f"><input id="dPhone" name="phone" placeholder=" " autocomplete="tel" maxlength="64">',
    '          <label for="dPhone">Phone or Telegram</label></div>',
    '        <div class="demo-row">',
    '          <div class="demo-f"><input id="dCompany" name="company" placeholder=" " autocomplete="organization" required maxlength="160">',
    '            <label for="dCompany">Company *</label></div>',
    '          <div class="demo-f"><input id="dPosition" name="position" placeholder=" " autocomplete="organization-title" maxlength="120">',
    '            <label for="dPosition">Position</label></div>',
    '        </div>',
    '        <div class="demo-f"><textarea id="dMessage" name="message" placeholder=" " rows="2" maxlength="2000"></textarea>',
    '          <label for="dMessage">Message</label></div>',
    // Пастка для ботів: людина цього поля не бачить і не дістанеться табом.
    '        <div class="demo-hp" aria-hidden="true"><input id="dWebsite" name="website" tabindex="-1" autocomplete="off"></div>',
    '        <div class="demo-err" id="demoErr" role="alert" hidden></div>',
    '        <button class="demo-go" id="demoGo" type="submit">Book a demo <span aria-hidden="true">&rarr;</span></button>',
    '        <p class="demo-fine">We use these details only to arrange the call — see our',
    '          <a href="/privacy.html">Privacy Policy</a>.</p>',
    '      </form>',
    '    </div>',
    '    <div class="demo-done" id="demoDone" hidden>',
    '      <div class="demo-ok" aria-hidden="true">&#10003;</div>',
    '      <h2 class="demo-title">Thank you — we\'ll be in touch</h2>',
    '      <p class="demo-lede">We\'ll reach out within one business day to pick a time.',
    '        Can\'t wait? Write to <a href="mailto:hello@depositscope.com">hello@depositscope.com</a>.</p>',
    '      <button class="demo-go demo-go-ghost" id="demoDoneClose" type="button">Close</button>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join("");

  var CSS = [
    '@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500&family=Geist+Mono&family=Geologica:wght@200;500&display=swap");',
    '.demo-backdrop{position:fixed;inset:0;z-index:100;background:#000000b3;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px}',
    '.demo-backdrop[hidden]{display:none}',
    '.demo-card{position:relative;width:100%;max-width:560px;background:#08090cf7;border:1px solid #ffffff24;border-radius:2px;padding:0;max-height:calc(100vh - 32px);overflow-y:auto;color:#fff;font-family:Geist,system-ui,sans-serif;box-shadow:0 0 80px 0 #3b7fc626}',
    '.demo-card *{box-sizing:border-box}',
    '.demo-x{position:absolute;top:14px;right:14px;width:32px;height:32px;background:none;border:1px solid transparent;color:#98a3b1;font-size:22px;line-height:1;cursor:pointer;border-radius:2px;z-index:1}',
    '.demo-x:hover{color:#fff;border-color:#ffffff24}',
    '#demoFormWrap{padding:32px 32px 28px}',
    '.demo-title{font:300 32px/1.15 Geist,sans-serif;letter-spacing:-1.2px;margin:0;padding-right:36px;background:linear-gradient(90deg,#657180,#fff 62%,#657180);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.demo-lede{color:#98a3b1;font-size:14px;line-height:23px;margin:16px 0 0}',
    '.demo-lede a{color:#a0d4ff}',
    '.demo-form{margin-top:28px}',
    '.demo-row{display:grid;grid-template-columns:1fr 1fr;gap:16px}',
    '.demo-f{position:relative;display:flex;flex-direction:column-reverse;gap:10px;margin-bottom:20px}',
    '.demo-f input,.demo-f textarea{width:100%;background:#ffffff0d;border:1px solid #ffffff14;border-radius:1px;color:#fff;font:400 16px Geist,sans-serif;padding:13px 16px;outline:none;resize:vertical;transition:border-color .2s,background .2s}',
    '.demo-f input{height:48px}',
    '.demo-f textarea{min-height:84px}',
    '.demo-f input:focus,.demo-f textarea:focus{border-color:#3c95f3;background:#ffffff12}',
    '.demo-f label{font:400 10px/1 "Geist Mono",monospace;letter-spacing:.8px;text-transform:uppercase;color:#98a3b1}',
    '.demo-f.bad input,.demo-f.bad textarea{border-color:#ec4b6b}',
    '.demo-f.bad label{color:#f2607a}',
    '.demo-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
    '.demo-go{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:48px;margin-top:6px;background:#3c95f3;border:0;border-radius:4px;color:#fff;font:400 12px/1 "Geist Mono",monospace;letter-spacing:1px;text-transform:uppercase;cursor:pointer;box-shadow:0 0 28px 0 #3b7fc666;transition:filter .2s}',
    '.demo-go:hover{filter:brightness(1.08)}',
    '.demo-go[disabled]{opacity:.55;cursor:default;filter:none}',
    '.demo-go-ghost{background:#ffffff0a;box-shadow:none;margin-top:28px}',
    '.demo-go-ghost:hover{background:#ffffff14}',
    '.demo-fine{color:#515a66;font:400 9px/1.5 "Geist Mono",monospace;letter-spacing:.8px;text-transform:uppercase;margin:14px 0 0}',
    '.demo-fine a{color:#98a3b1}',
    '.demo-err{background:#361219;color:#f2607a;border-radius:2px;padding:10px 14px;font-size:13px;line-height:1.45;margin:0 0 12px}',
    '.demo-err[hidden]{display:none}',
    '.demo-done{text-align:left;padding:40px 32px 32px}',
    '.demo-done[hidden]{display:none}',
    '.demo-ok{width:48px;height:48px;margin:0 0 24px;display:flex;align-items:center;justify-content:center;font-size:22px;color:#38f59e;background:#0d2a20;border:1px solid #38d98f55;border-radius:2px}',
    '@media (max-width:600px){#demoFormWrap{padding:28px 20px 22px}.demo-done{padding:32px 20px 24px}.demo-row{grid-template-columns:1fr;gap:0}.demo-title{font-size:28px}}',
    '@media (prefers-reduced-motion:no-preference){.demo-card{animation:demoIn .18s ease-out}}',
    '@keyframes demoIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'
  ].join("");

  // Коди відмов сервера → англійський текст. d.message не показуємо ніколи:
  // сервер віддає його українською (див. depositscope/core/leads.py).
  var EN = {
    invalid_email: "That does not look like an email address.",
    disposable_email: "Please use a work email, not a disposable one.",
    name_required: "Please tell us your name.",
    company_required: "Please tell us which company you are with.",
    too_long: "One of the fields is too long — please shorten it.",
    ip_quota: "We already have several requests from your network today. Write to hello@depositscope.com instead."
  };
  var FALLBACK = "Could not send the request. Try again, or write to hello@depositscope.com.";

  /* Одна відправка заявки на весь сайт: і вікно «Book a demo», і форма
   * «Talk to the team» внизу головної ходять сюди. Друга копія fetch
   * розійшлася б із першою в обробці помилок (правило 14 у Lens). */
  function send(payload) {
    return fetch(API + "/v1/demo/request", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().then(function (b) { return { ok: r.ok, body: b }; });
    }).then(function (res) {
      if (!res.ok) {
        var d = res.body && res.body.detail;
        throw { shown: (d && d.code && EN[d.code]) || FALLBACK };
      }
      return true;
    }).catch(function (e2) {
      // Мережева помилка браузера («Failed to fetch», «Load failed»…) — це
      // текст для розробника, а не для людини: показуємо лише свої.
      throw { shown: (e2 && e2.shown) || FALLBACK };
    });
  }
  window.DSDemo = { send: send };

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    var host = document.createElement("div");
    host.innerHTML = MODAL;
    document.body.appendChild(host.firstChild);

    var $ = function (id) { return document.getElementById(id); };
    var back = $("demoBackdrop"), form = $("demoForm"), err = $("demoErr");
    var source = "", lastFocus = null;

    function fail(text) { err.textContent = text; err.hidden = false; }

    function open(src, prefill) {
      source = src || "";
      lastFocus = document.activeElement;
      $("demoFormWrap").hidden = false;
      $("demoDone").hidden = true;
      err.hidden = true;
      back.hidden = false;
      document.body.style.overflow = "hidden";
      if (prefill && prefill.email) $("dEmail").value = prefill.email;
      try { $("dName").focus(); } catch (e) { /* ігноруємо */ }
    }
    window.DSDemo.open = open;

    function close() {
      back.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-demo]") : null;
      if (!t) return;
      e.preventDefault();
      open(t.getAttribute("data-demo"));
    });
    $("demoClose").addEventListener("click", close);
    $("demoDoneClose").addEventListener("click", close);
    back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !back.hidden) close();
    });
    Array.prototype.forEach.call(form.querySelectorAll("input,textarea"), function (el) {
      el.addEventListener("input", function () { el.parentNode.classList.remove("bad"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.hidden = true;
      var v = function (id) { return $(id).value.trim(); };
      // Сервер перевірить сам; тут — лише щоб підсвітити порожнє поле,
      // а не ганяти запит заради відмови.
      var missing = ["dName", "dEmail", "dCompany"].filter(function (id) { return !v(id); });
      missing.forEach(function (id) { $(id).parentNode.classList.add("bad"); });
      if (missing.length) {
        fail("Please fill in the fields marked with *.");
        $(missing[0]).focus();
        return;
      }
      var btn = $("demoGo");
      btn.disabled = true;
      send({
        name: v("dName"), email: v("dEmail"), phone: v("dPhone") || null, company: v("dCompany"),
        position: v("dPosition") || null, message: v("dMessage") || null,
        source: source || null, website: $("dWebsite").value || null
      }).then(function () {
        form.reset();
        $("demoFormWrap").hidden = true;
        $("demoDone").hidden = false;
      }).catch(function (e2) {
        fail(e2.shown);
      }).then(function () { btn.disabled = false; });
    });
  });
})();
