// ======================================
// auth/authGate.js
// تسجيل الدخول بحساب الإيميل (Firebase)
// ======================================
(function () {
    var firebaseConfig = {
        apiKey: "AIzaSyDMi45go2kVHmVgv5Ea77oXbvEMetZpMLM",
        authDomain: "savio-app-savio.firebaseapp.com",
        projectId: "savio-app-savio",
        storageBucket: "savio-app-savio.firebasestorage.app",
        messagingSenderId: "809917177178",
        appId: "1:809917177178:web:afcf97bed688e574abe763",
        measurementId: "G-BBLKP59MSR"
    };

    var started = false;
    var mode = "login";
    var overlay = null;

    var EYE_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    var CSS_TEXT = "\n#authOverlay {\n    position: fixed; inset: 0; z-index: 99999;\n    display: flex; align-items: center; justify-content: center;\n    padding: 20px 16px; box-sizing: border-box;\n    background: var(--bg, #0F172A);\n}\n#authOverlay .auth-card {\n    width: 100%; max-width: 380px;\n    padding: 22px 16px 18px; box-sizing: border-box;\n    background: #fff;\n    border-radius: 20px;\n    box-shadow: 0 10px 34px rgba(0,0,0,.18);\n}\nbody.dark #authOverlay .auth-card { background: #1e1e1e; }\n#authOverlay .auth-logo {\n    margin-bottom: 4px; font-size: 28px; font-weight: 800;\n    letter-spacing: .5px; text-align: center; color: #0F766E;\n}\nbody.dark #authOverlay .auth-logo { color: #4FD1C5; }\n#authOverlay .auth-title {\n    margin-bottom: 4px; text-align: center;\n    font-size: 17px; font-weight: 800; color: #17202B;\n}\nbody.dark #authOverlay .auth-title { color: #F1F5F9; }\n#authOverlay .auth-sub {\n    margin-bottom: 18px; text-align: center;\n    font-size: 13px; line-height: 1.5; color: #64748B;\n}\nbody.dark #authOverlay .auth-sub { color: #A3B3AE; }\n#authOverlay .float-field { position: relative; margin: 0 0 14px; }\n#authOverlay .form-input {\n    width: 100%; margin: 0; padding: 12px; box-sizing: border-box;\n    font-family: inherit; font-size: 16px;\n    color: #17202B; background: transparent;\n    border: 1px solid #ddd;\n    border-radius: 10px;\n    outline: none;\n    transition: border-color .25s ease;\n}\nbody.dark #authOverlay .form-input { color: #F1F5F9; border-color: #555; }\n#authOverlay .form-input:focus { border-color: #0F766E; }\nbody.dark #authOverlay .form-input:focus { border-color: #4FD1C5; }\n#authOverlay .float-field.has-eye .form-input { padding-inline-end: 46px; }\n#authOverlay .float-field label {\n    position: absolute; inset-inline-start: 12px; top: 50%;\n    transform: translateY(-50%) scale(1);\n    transform-origin: right center;\n    padding: 0 6px; line-height: 1.2;\n    background: #fff; color: #64748B; font-size: 16px;\n    pointer-events: none;\n    transition:\n        top .25s cubic-bezier(.2, .8, .2, 1),\n        transform .25s cubic-bezier(.2, .8, .2, 1),\n        color .25s ease;\n}\nhtml[dir=\"ltr\"] #authOverlay .float-field label { transform-origin: left center; }\nbody.dark #authOverlay .float-field label { background: #1e1e1e; color: #A3B3AE; }\n#authOverlay .form-input:focus + label,\n#authOverlay .form-input:not(:placeholder-shown) + label {\n    top: 0; transform: translateY(-50%) scale(.78); color: #0F766E;\n}\nbody.dark #authOverlay .form-input:focus + label,\nbody.dark #authOverlay .form-input:not(:placeholder-shown) + label { color: #4FD1C5; }\n#authOverlay .auth-eye {\n    position: absolute; top: 50%; inset-inline-end: 6px;\n    transform: translateY(-50%);\n    display: flex; align-items: center; justify-content: center;\n    width: 36px; height: 36px; margin: 0; padding: 0;\n    color: #64748B;\n    background: transparent; border: none; border-radius: 8px;\n    box-shadow: none; cursor: pointer;\n}\nbody.dark #authOverlay .auth-eye { color: #A3B3AE; }\n#authOverlay .auth-eye svg { width: 20px; height: 20px; display: block; }\n#authOverlay .auth-btn {\n    width: 100%; height: 48px; margin-top: 6px;\n    font-family: inherit; font-size: 16px; font-weight: 800;\n    color: #fff; background: #0F766E;\n    border: none; border-radius: 13px; cursor: pointer;\n}\n#authOverlay .auth-btn:disabled { opacity: .55; }\n#authOverlay .auth-link {\n    display: block; width: 100%; margin-top: 12px; padding: 8px 0;\n    font-family: inherit; font-size: 14px; font-weight: 700;\n    color: #0F766E; background: transparent;\n    border: none; box-shadow: none; cursor: pointer;\n}\nbody.dark #authOverlay .auth-link { color: #4FD1C5; }\n#authOverlay .auth-skip {\n    display: block; width: 100%; margin-top: 10px; padding: 8px 0;\n    font-family: inherit; font-size: 13px;\n    color: #94A3B8; background: transparent;\n    border: none; box-shadow: none; cursor: pointer;\n}\n#authOverlay .auth-msg { min-height: 18px; margin-top: 2px; font-size: 13px; text-align: center; }\n#authOverlay .auth-msg.error { color: #DC2626; }\nbody.dark #authOverlay .auth-msg.error { color: #F87171; }\n#authOverlay .auth-msg.ok { color: #059669; }\nbody.dark #authOverlay .auth-msg.ok { color: #4ADE80; }\n";

    function isAr() {
        return typeof getLanguage === "function" ? getLanguage() === "ar" : true;
    }

    function T(ar, en) {
        return isAr() ? ar : en;
    }

    function startApp() {
        if (started) return;
        started = true;
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
        if (typeof startSavioApp === "function") startSavioApp();
        try { injectAccountEntry(); } catch (e) {}
    }

    function injectStyles() {
        if (document.getElementById("authStyles")) return;
        var st = document.createElement("style");
        st.id = "authStyles";
        st.textContent = CSS_TEXT;
        document.head.appendChild(st);
    }

    function buildOverlay() {
        if (overlay) return overlay;
        injectStyles();
        overlay = document.createElement("div");
        overlay.id = "authOverlay";
        overlay.className = "auth-overlay";
        overlay.innerHTML =
            '<div class="auth-card">' +
            '  <div class="auth-logo">Savio</div>' +
            '  <div class="auth-title" id="authTitle"></div>' +
            '  <div class="auth-sub" id="authSub"></div>' +
            '  <div class="float-field">' +
            '    <input class="form-input" id="authEmail" type="email" inputmode="email" autocomplete="email" placeholder=" ">' +
            '    <label for="authEmail">' + T("الإيميل", "Email") + '</label>' +
            '  </div>' +
            '  <div class="float-field has-eye">' +
            '    <input class="form-input" id="authPassword" type="password" autocomplete="current-password" placeholder=" ">' +
            '    <label for="authPassword">' + T("كلمة السر", "Password") + '</label>' +
            '    <button class="auth-eye" id="authEye" type="button">' + EYE_OPEN + '</button>' +
            '  </div>' +
            '  <div class="auth-msg" id="authMsg"></div>' +
            '  <button class="auth-btn" id="authSubmit" type="button"></button>' +
            '  <button class="auth-link" id="authSwitch" type="button"></button>' +
            '  <button class="auth-link" id="authReset" type="button">' + T("نسيت كلمة السر؟", "Forgot password?") + "</button>" +
            '  <button class="auth-skip" id="authSkip" type="button">' + T("دخول من غير حساب", "Continue without an account") + "</button>" +
            "</div>";
        document.body.appendChild(overlay);
        wire();
        renderMode();
        return overlay;
    }

    function setMsg(text, kind) {
        var el = document.getElementById("authMsg");
        if (!el) return;
        el.textContent = text || "";
        el.className = "auth-msg" + (kind ? " " + kind : "");
    }

    function renderMode() {
        var title = document.getElementById("authTitle");
        var sub = document.getElementById("authSub");
        var submit = document.getElementById("authSubmit");
        var sw = document.getElementById("authSwitch");
        var pw = document.getElementById("authPassword");
        if (!title) return;
        var fields = document.querySelectorAll("#authOverlay .float-field");
        var fi;
        for (fi = 0; fi < fields.length; fi++) fields[fi].style.display = "";
        var resetBtn = document.getElementById("authReset");
        if (resetBtn) resetBtn.style.display = "";
        if (mode === "verify") {
            for (fi = 0; fi < fields.length; fi++) fields[fi].style.display = "none";
            if (resetBtn) resetBtn.style.display = "none";
            var u = null;
            try { u = firebase.auth().currentUser; } catch (e) {}
            var mail = (u && u.email) ? u.email : "";
            title.textContent = T("أكد إيميلك", "Verify your email");
            sub.textContent = T("بعتنالك لينك على " + mail + ". افتحه وبعدين ارجع هنا.", "We sent a link to " + mail + ". Open it, then come back here.");
            submit.textContent = T("تحققت، ادخل", "I verified, sign in");
            sw.textContent = T("ابعت اللينك تاني", "Resend the link");
            setMsg("", "");
            return;
        }
        if (mode === "login") {
            title.textContent = T("ادخل على حسابك", "Sign in");
            sub.textContent = T("بياناتك هتفتح على أي تلفون.", "Your data opens on any phone.");
            submit.textContent = T("دخول", "Sign in");
            sw.textContent = T("معندكش حساب؟ اعمل واحد", "No account? Create one");
            pw.setAttribute("autocomplete", "current-password");
        } else {
            title.textContent = T("اعمل حساب جديد", "Create account");
            sub.textContent = T("الإيميل وكلمة سر، وخلاص.", "An email and a password, that's it.");
            submit.textContent = T("إنشاء حساب", "Create account");
            sw.textContent = T("عندك حساب؟ ادخل", "Have an account? Sign in");
            pw.setAttribute("autocomplete", "new-password");
        }
        setMsg("", "");
    }

    function sendVerify() {
        var u = null;
        try { u = firebase.auth().currentUser; } catch (e) {}
        if (!u) { setMsg(T("سجل دخول الأول.", "Sign in first."), "error"); return; }
        u.sendEmailVerification().then(function () {
            setMsg(T("بعتنالك لينك تاني. بص على الإيميل.", "Sent again. Check your email."), "ok");
        }).catch(function (e) {
            setMsg(errorText(e), "error");
        });
    }

    function busy(on) {
        var b = document.getElementById("authSubmit");
        if (!b) return;
        b.disabled = !!on;
        b.textContent = on ? T("لحظة…", "Please wait…") : (mode === "login" ? T("دخول", "Sign in") : T("إنشاء حساب", "Create account"));
    }

    function errorText(e) {
        var code = (e && e.code) || "";
        if (code === "auth/invalid-email") return T("الإيميل مش مظبوط.", "That email doesn't look right.");
        if (code === "auth/missing-password") return T("اكتب كلمة السر.", "Enter your password.");
        if (code === "auth/weak-password") return T("كلمة السر قصيرة، ٦ حروف على الأقل.", "Password too short, 6 characters minimum.");
        if (code === "auth/email-already-in-use") return T("الإيميل ده عليه حساب بالفعل.", "That email already has an account.");
        if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") return T("الإيميل أو كلمة السر غلط.", "Wrong email or password.");
        if (code === "auth/too-many-requests") return T("محاولات كتير. استنى شوية وجرب تاني.", "Too many attempts. Wait a bit and try again.");
        if (code === "auth/operation-not-allowed") return T("لازم تفعّل Email/Password في Firebase الأول.", "Enable Email/Password in Firebase first.");
        if (code === "auth/network-request-failed") return T("مفيش نت. جرب تاني.", "No connection. Try again.");
        return T("حصلت مشكلة. جرب تاني.", "Something went wrong. Try again.");
    }

    function wire() {
        var eyeBtn = document.getElementById("authEye");
        if (eyeBtn) {
            eyeBtn.addEventListener("click", function (ev) {
                ev.preventDefault();
                var pw = document.getElementById("authPassword");
                var showing = pw.getAttribute("type") === "text";
                pw.setAttribute("type", showing ? "password" : "text");
                eyeBtn.innerHTML = showing ? EYE_OPEN : EYE_OFF;
                pw.focus();
            });
        }

        document.getElementById("authSwitch").addEventListener("click", function () {
            if (mode === "verify") { sendVerify(); return; }
            mode = mode === "login" ? "signup" : "login";
            renderMode();
        });

        document.getElementById("authSubmit").addEventListener("click", function () {
            if (mode === "verify") {
                var cu = null;
                try { cu = firebase.auth().currentUser; } catch (e) {}
                if (!cu) { mode = "login"; renderMode(); return; }
                busy(true);
                cu.reload().then(function () {
                    var u2 = firebase.auth().currentUser;
                    if (u2 && u2.emailVerified) { startApp(); return; }
                    busy(false);
                    setMsg(T("لسه متأكدش. افتح اللينك اللي في الإيميل الأول.", "Not verified yet. Open the link in your email first."), "error");
                }).catch(function (e) {
                    busy(false);
                    setMsg(errorText(e), "error");
                });
                return;
            }
            var email = (document.getElementById("authEmail").value || "").trim();
            var pass = document.getElementById("authPassword").value || "";
            if (!email) { setMsg(T("اكتب الإيميل الأول.", "Enter your email first."), "error"); return; }
            busy(true);
            var auth = firebase.auth();
            var p = mode === "login"
                ? auth.signInWithEmailAndPassword(email, pass)
                : auth.createUserWithEmailAndPassword(email, pass);
            p.then(function (cred) {
                var user = cred && cred.user;
                if (!user) return;
                if (user.emailVerified) { startApp(); return; }
                mode = "verify";
                renderMode();
                user.sendEmailVerification().then(function () {
                    setMsg(T("بعتنالك لينك تأكيد على الإيميل. افتحه وبعدين ارجع.", "We sent a verification link to your email. Open it, then come back."), "ok");
                }).catch(function (e) {
                    setMsg(errorText(e), "error");
                });
            }).catch(function (e) {
                busy(false);
                setMsg(errorText(e), "error");
            });
        });

        document.getElementById("authReset").addEventListener("click", function () {
            var email = (document.getElementById("authEmail").value || "").trim();
            if (!email) { setMsg(T("اكتب الإيميل الأول.", "Enter your email first."), "error"); return; }
            firebase.auth().sendPasswordResetEmail(email)
                .then(function () { setMsg(T("بعتنالك لينك تغيير كلمة السر على الإيميل.", "Password reset link sent to your email."), "ok"); })
                .catch(function (e) { setMsg(errorText(e), "error"); });
        });

        document.getElementById("authSkip").addEventListener("click", function () {
            if (started) {
                if (overlay) overlay.style.display = "none";
                return;
            }
            startApp();
        });
    }

    function openGate() {
        mode = "login";
        buildOverlay();
        renderMode();
        overlay.style.display = "flex";
    }

    function injectAccountEntry() {
        var page = document.querySelector(".settings-page");
        if (!page) return;
        var sec = document.getElementById("authAccountSection");
        if (!sec) {
            sec = document.createElement("section");
            sec.className = "settings-section";
            sec.id = "authAccountSection";
            sec.innerHTML =
                "<h3>" + T("الحساب", "Account") + "</h3>" +
                '<div class="settings-card">' +
                '  <div class="settings-item" id="authAccountRow">' +
                '    <div class="settings-icon"><i data-lucide="user"></i></div>' +
                '    <div class="settings-info">' +
                "      <span>" + T("تسجيل الدخول", "Sign in") + "</span>" +
                "      <small>" + T("اعمل حساب عشان بياناتك تتزامن على أي تلفون", "Create an account so your data syncs on any phone") + "</small>" +
                "    </div>" +
                '    <i class="settings-arrow" data-lucide="chevron-right"></i>' +
                "  </div>" +
                '  <div class="settings-divider"></div>' +
                '  <div id="authLogoutSlot"></div>' +
                "</div>";
            page.insertBefore(sec, page.firstChild);
            var row = document.getElementById("authAccountRow");
            if (row) row.addEventListener("click", function () { openGate(); });
            if (window.lucide && window.lucide.createIcons) {
                try { window.lucide.createIcons(); } catch (e) {}
            }
        }

        var slot = document.getElementById("authLogoutSlot");
        if (!slot) return;
        var old = document.getElementById("logoutBtn");
        if (old && !slot.contains(old)) {
            var item = old.closest ? old.closest(".settings-item") : null;
            var node = item || old;
            var prev = node.previousElementSibling;
            if (prev && prev.classList && prev.classList.contains("settings-divider")) {
                if (prev.parentNode) prev.parentNode.removeChild(prev);
            }
            slot.appendChild(node);
        } else if (!old && !document.getElementById("authLogoutFallback")) {
            var fb = document.createElement("div");
            fb.className = "settings-item";
            fb.id = "authLogoutFallback";
            fb.innerHTML =
                '<div class="settings-icon"><i data-lucide="log-out"></i></div>' +
                '<div class="settings-info">' +
                "  <span>" + T("تسجيل الخروج", "Sign out") + "</span>" +
                "  <small>" + T("اخرج من الحساب على التلفون ده", "Sign out of this phone") + "</small>" +
                "</div>" +
                '<i class="settings-arrow" data-lucide="chevron-right"></i>';
            fb.addEventListener("click", function () {
                if (window.SavioAuth && window.SavioAuth.signOut) window.SavioAuth.signOut();
            });
            slot.appendChild(fb);
            if (window.lucide && window.lucide.createIcons) {
                try { window.lucide.createIcons(); } catch (e) {}
            }
        }

        var signedIn = false;
        try { signedIn = !!(window.SavioAuth && window.SavioAuth.currentUser && window.SavioAuth.currentUser()); } catch (e) {}
        var signinRow = document.getElementById("authAccountRow");
        var divider = sec ? sec.querySelector(".settings-divider") : null;
        var logoutEl = document.getElementById("logoutBtn") || document.getElementById("authLogoutFallback");
        var logoutItem = logoutEl && logoutEl.closest ? logoutEl.closest(".settings-item") : logoutEl;
        if (signinRow) signinRow.style.display = signedIn ? "none" : "";
        if (logoutItem) logoutItem.style.display = signedIn ? "" : "none";
        if (divider) divider.style.display = signedIn ? "" : "none";
    }

    function settingsVisible() {
        var page = document.querySelector(".settings-page");
        if (!page) return null;
        if (page.getClientRects().length === 0) return null;
        return page;
    }

    function watchSettings() {
        var burstUntil = 0;
        function tick() {
            try {
                if (!settingsVisible()) return;
                if (document.getElementById("authAccountSection")) return;
                injectAccountEntry();
            } catch (e) {}
        }
        setInterval(tick, 250);
        document.addEventListener("click", function () {
            burstUntil = Date.now() + 1600;
        }, true);
        setInterval(function () {
            if (Date.now() < burstUntil) tick();
        }, 50);
    }

    function showOverlay() {
        buildOverlay();
        overlay.style.display = "flex";
    }

    window.SavioAuth = {
        requireUser: function () {
            try {
                if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
            } catch (e) {
                console.error("Firebase init failed:", e);
                startApp();
                return;
            }
            firebase.auth().onAuthStateChanged(function (user) {
                if (user && user.emailVerified) { startApp(); return; }
                if (user) { mode = "verify"; showOverlay(); return; }
                mode = "login";
                showOverlay();
            });
        },
        signOut: function () {
            if (typeof firebase !== "undefined" && firebase.auth) {
                firebase.auth().signOut().then(function () { location.reload(); });
            }
        },
        open: function () { openGate(); },
        refreshSettingsEntry: function () { try { injectAccountEntry(); } catch (e) {} },
        currentUser: function () {
            try { return firebase.auth().currentUser; } catch (e) { return null; }
        }
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", watchSettings);
    } else {
        watchSettings();
    }
})();