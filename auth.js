/* Вікно входу й реєстрації — ОДНА реалізація на весь сайт.
 *
 * НАВІЩО ОКРЕМИЙ ФАЙЛ. Реєстрація жила всередині app.html за якорем #gate:
 * щоб її знайти, треба було здогадатись перейти на другу сторінку й
 * проскролити. Тепер вхід і реєстрація — дві кнопки в шапці на кожній
 * сторінці, а форма відкривається поверх, не забираючи людину зі сторінки,
 * яку вона читала.
 *
 * Файл спільний навмисно: сайт статичний, без збірки, і копія цієї логіки
 * на двох сторінках розійшлася б за перший же тиждень. На цьому лендінг уже
 * попікся — демо колись рахувало власний скоринг у JavaScript і показувало
 * не те, що продукт.
 *
 * ЩО ТУТ ВІДБУВАЄТЬСЯ НАСПРАВДІ
 *   Реєстрація — через API продукту: пошта → код у листі → одноразове
 *   посилання, яке відкриває кабінет. Куку на app.depositscope.com звідси
 *   поставити неможливо (інший домен), тому саме посилання, а не fetch.
 *
 *   Вхід — звичайний POST форми прямо на app.depositscope.com/login.
 *   Своєї форми входу тут НЕМАЄ і не має бути: друга реалізація авторизації
 *   означала б власну обробку помилок, свій Google SSO і свою поведінку на
 *   протухлій сесії. Браузер сам віднесе логін і пароль туди, де вони
 *   перевіряються, і там же поставить куку.
 */
(function () {
  "use strict";

  var API = "https://app.depositscope.com";
  var STORAGE_KEY = "ds_api_key";

  var MODAL = [
    '<div class="auth-backdrop" id="authBackdrop" hidden>',
    '  <div class="auth-card" role="dialog" aria-modal="true" aria-labelledby="authTitle">',
    '    <button class="auth-x" id="authClose" aria-label="Close">&times;</button>',
    '    <div class="auth-logo"><img src="/assets/img/logo-mark.svg" alt="">Deposit<span>Scope</span></div>',
    '    <h2 class="auth-title" id="authTitle">Create your account</h2>',
    '    <div class="auth-tabs" role="tablist">',
    '      <button class="auth-tab on" data-tab="signup" role="tab">Sign up</button>',
    '      <button class="auth-tab" data-tab="login" role="tab">Log in</button>',
    '    </div>',
    '    <a class="auth-google" href="' + API + '/auth/google?next=/app">',
    '      <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">',
    '        <path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.8-.4-4H24v7.5h12c-.2 2-1.5 5-4.4 7l6.7 5.2c4-3.7 6.7-9.1 6.7-15.7z"/>',
    '        <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7.1 5.5C8 40.4 15.4 46 24 46z"/>',
    '        <path fill="#FBBC05" d="M11.5 28.4a13.5 13.5 0 0 1 0-8.8l-7.1-5.5a22 22 0 0 0 0 19.8z"/>',
    '        <path fill="#EA4335" d="M24 9.5c3.2 0 6 1.1 8.2 3.2l6.1-6.1C34.9 3.1 29.9 1 24 1 15.4 1 8 6.6 4.4 14.1l7.1 5.5C13.3 14.3 18.2 9.5 24 9.5z"/>',
    '      </svg><span>Continue with Google</span></a>',
    '    <div class="auth-or"><span>or</span></div>',

    /* --- реєстрація --- */
    '    <form class="auth-pane" id="paneSignup" novalidate>',
    '      <label for="authEmail">Work email</label>',
    '      <input id="authEmail" type="email" autocomplete="email" placeholder="you@company.com" required>',
    '      <label for="authCompany">Company <span class="auth-opt">(optional)</span></label>',
    '      <input id="authCompany" autocomplete="organization" placeholder="Brand or company">',
    '      <label class="auth-check"><input id="authTerms" type="checkbox">',
    '        <span>I agree to the <a href="/terms.html" target="_blank" rel="noopener">Terms of',
    '        Service</a> and have read the <a href="/privacy.html" target="_blank"',
    '        rel="noopener">Privacy Policy</a>.</span></label>',
    '      <button class="auth-go" id="authSignup" type="submit">Create account</button>',
    '      <p class="auth-fine">Confirming your email opens the product itself — the same',
    '         scoring and the same label database that answers every API call.</p>',
    '    </form>',

    /* --- код із листа --- */
    '    <form class="auth-pane" id="paneCode" hidden novalidate>',
    '      <p class="auth-sent" id="authSentTo"></p>',
    '      <label for="authCode">6-digit code</label>',
    '      <input id="authCode" inputmode="numeric" maxlength="6" placeholder="000000" required>',
    '      <button class="auth-go" id="authVerify" type="submit">Confirm</button>',
    '      <p class="auth-fine">Didn\'t arrive? <a href="#" id="authResend">Send it again</a></p>',
    '    </form>',

    /* --- вхід: форма веде прямо в продукт --- */
    '    <form class="auth-pane" id="paneLogin" hidden method="post" action="' + API + '/login">',
    '      <input type="hidden" name="next" value="/app">',
    '      <label for="authUser">Email</label>',
    '      <input id="authUser" name="username" type="email" autocomplete="email" required>',
    '      <label for="authPass">Password</label>',
    '      <input id="authPass" name="password" type="password" autocomplete="current-password" required>',
    '      <button class="auth-go" type="submit">Sign in</button>',
    '      <p class="auth-fine"><a href="' + API + '/forgot">Forgot your password?</a></p>',
    '    </form>',

    '    <p class="auth-err" id="authErr" hidden></p>',
    '  </div>',
    '</div>'
  ].join("");

  var CSS = [
    '@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500&family=Geist+Mono&family=Geologica:wght@200;500&display=swap");',
    '.auth-backdrop{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:#000000b3;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
    '.auth-backdrop[hidden]{display:none}',
    '.auth-card{position:relative;width:100%;max-width:420px;background:#08090cf7;border:1px solid #ffffff24;border-radius:2px;padding:32px 32px 28px;max-height:calc(100vh - 40px);overflow-y:auto;color:#fff;font-family:Geist,system-ui,sans-serif;box-shadow:0 0 80px 0 #3b7fc626}',
    '.auth-card *{box-sizing:border-box}',
    '.auth-x{position:absolute;top:14px;right:14px;width:32px;height:32px;background:none;border:1px solid transparent;color:#98a3b1;font-size:22px;line-height:1;cursor:pointer;border-radius:2px}',
    '.auth-x:hover{color:#fff;border-color:#ffffff24}',
    '.auth-logo{display:flex;align-items:center;justify-content:center;gap:9px;font:500 18px/1 Geologica,Geist,sans-serif;letter-spacing:-.5px;color:#fff;margin-bottom:10px}',
    '.auth-logo img{width:30px;height:30px}',
    '.auth-logo span{font-weight:200;margin-left:-9px;background:radial-gradient(120% 110% at 50% 105%,#b8dcff,#66a0db 47%,#1363b7 95%);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.auth-title{font:300 24px/1.2 Geist,sans-serif;letter-spacing:-.5px;text-align:center;color:#fff;margin:6px 0 24px}',
    '.auth-tabs{display:flex;gap:4px;background:#ffffff0a;border:1px solid #ffffff14;border-radius:2px;padding:3px;margin-bottom:20px}',
    '.auth-tab{flex:1;background:none;border:0;border-radius:1px;color:#98a3b1;font:400 11px/1 "Geist Mono",monospace;letter-spacing:.8px;text-transform:uppercase;padding:11px 8px;cursor:pointer}',
    '.auth-tab:hover{color:#fff}',
    '.auth-tab.on{background:#0a2748;color:#fff;box-shadow:inset 0 0 0 1px #3b7fc6}',
    '.auth-google{display:flex;align-items:center;justify-content:center;gap:10px;height:48px;border:1px solid #ffffff24;border-radius:2px;color:#fff;text-decoration:none;font:400 14px Geist,sans-serif;background:#ffffff08;transition:border-color .2s,background .2s}',
    '.auth-google:hover{border-color:#ffffff4d;background:#ffffff12}',
    '.auth-or{display:flex;align-items:center;gap:12px;color:#515a66;font:400 10px "Geist Mono",monospace;letter-spacing:.8px;text-transform:uppercase;margin:18px 0}',
    '.auth-or::before,.auth-or::after{content:"";flex:1;height:1px;background:#ffffff14}',
    '.auth-pane label{display:block;font:400 10px/1 "Geist Mono",monospace;letter-spacing:.8px;text-transform:uppercase;color:#98a3b1;margin-bottom:10px}',
    '.auth-opt{opacity:.6}',
    '.auth-pane input{width:100%;height:48px;background:#ffffff0d;border:1px solid #ffffff14;border-radius:1px;color:#fff;padding:0 16px;font:400 16px Geist,sans-serif;margin-bottom:20px;outline:none;transition:border-color .2s,background .2s}',
    '.auth-pane input::placeholder{color:#8a94a2;font-size:14px}',
    '.auth-pane input:focus{border-color:#3c95f3;background:#ffffff12}',
    '.auth-pane .auth-check{display:flex;gap:10px;align-items:flex-start;font:400 12px/1.5 Geist,sans-serif;letter-spacing:0;text-transform:none;color:#98a3b1;margin:0 0 20px;cursor:pointer}',
    '.auth-pane .auth-check input{width:16px;height:16px;margin:1px 0 0;padding:0;flex-shrink:0;accent-color:#3c95f3}',
    '.auth-pane .auth-check a,.auth-fine a{color:#a0d4ff;text-decoration:none}',
    '.auth-pane .auth-check a:hover,.auth-fine a:hover{text-decoration:underline}',
    '.auth-go{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:48px;background:#3c95f3;border:0;border-radius:4px;color:#fff;font:400 12px/1 "Geist Mono",monospace;letter-spacing:1px;text-transform:uppercase;cursor:pointer;box-shadow:0 0 28px 0 #3b7fc666;transition:filter .2s}',
    '.auth-go::after{content:"\\2192";font-family:Geist,sans-serif;font-size:13px}',
    '.auth-go:hover{filter:brightness(1.08)}',
    '.auth-go[disabled]{opacity:.55;cursor:default;filter:none}',
    '.auth-fine{color:#98a3b1;font:400 12px/1.5 Geist,sans-serif;margin:14px 0 0;text-align:center}',
    '.auth-sent{color:#98a3b1;font:400 14px/1.5 Geist,sans-serif;margin:0 0 18px}',
    '.auth-err{background:#361219;color:#f2607a;border-radius:2px;padding:10px 14px;font:400 13px/1.45 Geist,sans-serif;margin:16px 0 0}',
    '.auth-err[hidden]{display:none}',
    '@media (max-width:480px){.auth-card{padding:28px 20px 22px}}',
    '@media (prefers-reduced-motion:no-preference){.auth-card{animation:authIn .18s ease-out}}',
    '@keyframes authIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
  ].join("");

  function inject() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    var host = document.createElement("div");
    host.innerHTML = MODAL;
    document.body.appendChild(host.firstChild);
  }

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else { fn(); }
  }

  ready(function () {
    inject();

    var $ = function (id) { return document.getElementById(id); };
    var back = $("authBackdrop");
    var err = $("authErr");
    var panes = { signup: $("paneSignup"), code: $("paneCode"), login: $("paneLogin") };
    var TITLES = { signup: "Create your account", code: "Check your inbox", login: "Sign in to your account" };
    var pendingEmail = "";
    var lastFocus = null;

    function fail(text) { err.textContent = text; err.hidden = false; }
    function clearErr() { err.hidden = true; }

    function pane(name) {
      Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== name; });
      $("authTitle").textContent = TITLES[name];
      // Google має сенс і для входу, і для реєстрації, а на кроці з кодом
      // він збиває: людина вже почала одну дорогу.
      var showSocial = name !== "code";
      document.querySelector(".auth-google").hidden = !showSocial;
      document.querySelector(".auth-or").hidden = !showSocial;
      document.querySelector(".auth-tabs").hidden = name === "code";
      Array.prototype.forEach.call(document.querySelectorAll(".auth-tab"), function (t) {
        t.classList.toggle("on", t.dataset.tab === name);
      });
      clearErr();
      var first = panes[name].querySelector("input:not([type=hidden])");
      if (first) { try { first.focus(); } catch (e) { /* ігноруємо */ } }
    }

    function open(which) {
      lastFocus = document.activeElement;
      back.hidden = false;
      document.body.style.overflow = "hidden";
      pane(which || "signup");
    }

    function close() {
      back.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    // Тригери: будь-який елемент із data-auth. Так сторінці не треба знати
    // нічого про внутрішній устрій вікна.
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-auth]") : null;
      if (!t) return;
      e.preventDefault();
      open(t.getAttribute("data-auth"));
    });

    $("authClose").addEventListener("click", close);
    back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !back.hidden) close();
    });
    Array.prototype.forEach.call(document.querySelectorAll(".auth-tab"), function (t) {
      t.addEventListener("click", function () { pane(t.dataset.tab); });
    });

    /* ---------- реєстрація ---------- */

    function refusal(body, fallback) {
      var d = body && body.detail;
      if (d && typeof d === "object" && d.code) {
        var EN = {
          invalid_email: "That does not look like an email address.",
          disposable_email: "Please use a work email, not a disposable one.",
          ip_quota: "Too many sign-ups from this network today. Write to us instead.",
          terms_required: "Please accept the Terms of Service to create an account.",
          code_expired: "The code expired. Ask for a new one — it is quick.",
          code_mismatch: "That code does not match. Check the email and try again.",
          too_many_attempts: "Too many attempts. Ask for a new code.",
          no_signup: "Enter your email first — we will send a code.",
          already_verified: "This email is already confirmed. Use Log in.",
          resend_too_soon: "A code was just sent. Wait a moment before asking for another.",
          send_failed: "Could not send the email. Try again in a minute, or write to us."
        };
        // ЖОДНОГО d.message тут: сервер віддає його українською (DemoError
        // навмисно розділяє код для машини й текст для людей на нашому
        // боці — див. depositscope/core/demo.py). Якщо колись зʼявиться
        // код без запису в EN, хай покаже загальний fallback, а не кирилицю.
        return EN[d.code] || fallback;
      }
      return fallback;
    }

    panes.signup.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = $("authEmail").value.trim();
      // Порожня пошта раніше мовчки нічого не робила: кнопка «не працювала».
      if (!email) { fail("Enter your work email to create an account."); $("authEmail").focus(); return; }
      // Сервер однаково перевірить сам — тут лише щоб не ганяти запит заради
      // відмови й сказати людині зрозуміло, чого бракує.
      if (!$("authTerms").checked) {
        fail("Please accept the Terms of Service to create an account.");
        return;
      }
      var btn = $("authSignup");
      btn.disabled = true;
      clearErr();
      fetch(API + "/v1/demo/signup", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email, company: $("authCompany").value.trim() || null,
                               accept_terms: true })
      }).then(function (r) {
        return r.json().then(function (b) { return { ok: r.ok, body: b }; });
      }).then(function (res) {
        if (!res.ok) throw new Error(refusal(res.body, "Sign-up failed"));
        pendingEmail = email;
        if (res.body.verification_required) {
          $("authSentTo").textContent = "We sent a 6-digit code to " + email +
            ". It expires in 15 minutes.";
          pane("code");
        } else {
          done(res.body);
        }
      }).catch(function (e2) {
        fail(e2.message || "Sign-up failed");
      }).then(function () { btn.disabled = false; });
    });

    panes.code.addEventListener("submit", function (e) {
      e.preventDefault();
      var code = $("authCode").value.trim();
      if (!code) return;
      var btn = $("authVerify");
      btn.disabled = true;
      clearErr();
      fetch(API + "/v1/demo/verify", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: pendingEmail, code: code })
      }).then(function (r) {
        return r.json().then(function (b) { return { ok: r.ok, body: b }; });
      }).then(function (res) {
        if (!res.ok) throw new Error(refusal(res.body, "Could not confirm the code"));
        done(res.body);
      }).catch(function (e2) {
        fail(e2.message || "Could not confirm the code");
      }).then(function () { btn.disabled = false; });
    });

    $("authResend").addEventListener("click", function (e) {
      e.preventDefault();
      clearErr();
      fetch(API + "/v1/demo/resend", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: pendingEmail })
      }).then(function (r) {
        return r.json().then(function (b) { return { ok: r.ok, body: b }; });
      }).then(function (res) {
        if (!res.ok) throw new Error(refusal(res.body, "Could not resend the code"));
        $("authSentTo").textContent = "A new code is on its way to " + pendingEmail + ".";
      }).catch(function (e2) { fail(e2.message || "Could not resend the code"); });
    });

    function done(body) {
      // Куку на app.depositscope.com звідси не поставити — інший домен.
      // Сервер віддає одноразове посилання входу, і ми ведемо людину туди,
      // поки її інтерес найгарячіший.
      if (body.api_key) {
        try { localStorage.setItem(STORAGE_KEY, body.api_key); } catch (e) { /* приватний режим */ }
      }
      if (body.enter_url) {
        $("authSentTo").textContent = "Done — opening your dashboard…";
        window.location = body.enter_url;
        return;
      }
      window.location = API + "/login";
    }
  });
})();
