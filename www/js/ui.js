let _lucideLoading = null;
function loadLucideOnce() {
    if (window.lucide) return Promise.resolve(true);
    if (_lucideLoading) return _lucideLoading;
    _lucideLoading = new Promise(function (resolve) {
        const s = document.createElement("script");
        s.src = "js/vendor/lucide.js"; s.defer = true;
        s.onload = function () { resolve(true); };
        s.onerror = function () { resolve(false); };
        document.head.appendChild(s);
    });
    return _lucideLoading;
}
let _chartLoading = null;
function loadChartOnce() {
    if (window.Chart) return Promise.resolve(true);
    if (_chartLoading) return _chartLoading;
    _chartLoading = new Promise(function (resolve) {
        const s = document.createElement("script");
        s.src = "js/vendor/chart.js"; s.defer = true;
        s.onload = function () { resolve(true); };
        s.onerror = function () { resolve(false); };
        document.head.appendChild(s);
    });
    return _chartLoading;
}
function ensureLucideIcons(root) {
    if (window.lucide) { lucide.createIcons(root ? { root: root } : undefined); return; }
    loadLucideOnce().then(function () { if (window.lucide) lucide.createIcons(root ? { root: root } : undefined); });
}
let toastTimer = null;
function showToast(message, type = "error") {
    
    const toast = document.getElementById("toast");
    if (!toast) return;
        if (type === "success") hapticSuccess(); else hapticWarning();
    // نلغي أي مؤقتات قديمة (توست عادي أو تراجع) عشان متقفلش التوست الجديد بدري
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }
    if (undoToastTimer) {
        clearTimeout(undoToastTimer);
        undoToastTimer = null;
    }
    if (undoToastFrame) {
        cancelAnimationFrame(undoToastFrame);
        undoToastFrame = null;
    }
    
    toast.classList.remove("toast-with-undo");
    toast.textContent = message;
    
    if (type === "success") {
        toast.style.background = "#43A047";
    } else {
        toast.style.background = "#E53935";
    }
    
    toast.classList.add("show");
    
    toastTimer = setTimeout(() => {
        toastTimer = null;
        toast.classList.remove("show");
    }, 2500);
    
}
// ==============================
// Toast مع خيار "تراجع" (Undo)
// بيتفضل ظاهر لحد ما المستخدم يدوس تراجع أو يخلص الوقت المحدد
// ==============================

let undoToastTimer = null;
let undoToastFrame = null;

function showUndoToast(message, onUndo, duration = 5000) {
    hapticWarning();    
    const toast = document.getElementById("toast");
    
    if (!toast) return;
    
    if (undoToastTimer) {
        clearTimeout(undoToastTimer);
        undoToastTimer = null;
    }
    
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }
    if (undoToastFrame) {
        cancelAnimationFrame(undoToastFrame);
        undoToastFrame = null;
    }
    
    const undoLabel = typeof t === "function" ? t("undo_btn") : "Undo";
    
    // بنلف محتوى التوست جوه طبقة داخلية، عشان "الحلقة" (العداد) تتحط حوالين التوست كله
    toast.innerHTML =
        `<div class="toast-inner">` +
        `<span class="toast-message">${message}</span>` +
        `<button type="button" class="toast-undo-btn">${undoLabel}</button>` +
        `</div>`;
    
    toast.classList.add("show", "toast-with-undo");
    
    const startTime = performance.now();
    
    function tick(now) {
        
        const elapsed = now - startTime;
        const remaining = Math.max(0, 1 - elapsed / duration);
        const percent = remaining * 100;
// تلوين إطار التوقيت الدائري بحسب الوضع (نهاري / ليلي)
const isDark = document.body.classList.contains("dark");
const activeColor = isDark ? "#4fd1c5" : "#0F766E";
const trackColor = isDark ? "rgba(255,255,255,.25)" : "rgba(0,0,0,.10)";

toast.style.background =
    `conic-gradient(${activeColor} ${percent}%, ${trackColor} 0)`;

if (elapsed < duration) {
    undoToastFrame = requestAnimationFrame(tick);
}
        
    }
    
    undoToastFrame = requestAnimationFrame(tick);
    
    function hide() {
        toast.classList.remove("show", "toast-with-undo");
        if (undoToastFrame) {
            cancelAnimationFrame(undoToastFrame);
            undoToastFrame = null;
        }
    }
    
    const undoBtn = toast.querySelector(".toast-undo-btn");
    
    undoBtn.onclick = function(e) {
        
        e.stopPropagation();
        
        clearTimeout(undoToastTimer);
        undoToastTimer = null;
        
        hide();
        
        if (typeof onUndo === "function") {
            onUndo();
        }
        
    };
    
    undoToastTimer = setTimeout(() => {
        undoToastTimer = null;
        hide();
    }, duration);
    
}
function escapeHTML(value) {
    return String(value === null || value === undefined ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}