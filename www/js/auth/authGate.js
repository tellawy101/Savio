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
    }

    function buildOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement("div");
        overlay.id = "authOverlay";
        overlay.className = "auth-overlay";
        overlay.innerHTML =
            '<div class="auth-card">' +
            '  <div class="auth-logo">Savio</div>' +
            '  <div class="auth-title" id="authTitle"></div>' +
            '  <div class="auth-sub" id="authSub"></div>' +
            '  <input class="auth-input" id="authEmail" type="email" inputmode="email" autocomplete="email" placeholder="' + T("الإيميل", "Email") + '">' +
            '  <input class="auth-input" id="authPassword" type="password" autocomplete="current-password" placeholder="' + T("كلمة السر", "Password") + '">' +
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
        document.getElementById("authSwitch").addEventListener("click", function () {
            mode = mode === "login" ? "signup" : "login";
            renderMode();
        });

        document.getElementById("authSubmit").addEventListener("click", function () {
            var email = (document.getElementById("authEmail").value || "").trim();
            var pass = document.getElementById("authPassword").value || "";
            if (!email) { setMsg(T("اكتب الإيميل الأول.", "Enter your email first."), "error"); return; }
            busy(true);
            var auth = firebase.auth();
            var p = mode === "login"
                ? auth.signInWithEmailAndPassword(email, pass)
                : auth.createUserWithEmailAndPassword(email, pass);
            p.catch(function (e) {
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
            startApp();
        });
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
                if (user) startApp();
                else showOverlay();
            });
        },
        signOut: function () {
            if (typeof firebase !== "undefined" && firebase.auth) {
                firebase.auth().signOut().then(function () { location.reload(); });
            }
        },
        currentUser: function () {
            try { return firebase.auth().currentUser; } catch (e) { return null; }
        }
    };
})();