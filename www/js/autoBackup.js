// ==============================
// autoBackup.js
// النسخ الاحتياطي التلقائي (بيشتغل لما التطبيق يتفتح)
// ==============================

const AUTO_BACKUP_ENABLED_KEY = "savioAutoBackup";
const AUTO_BACKUP_LAST_KEY = "savio_last_backup_time";
const AUTO_BACKUP_INTERVAL_DAYS = 7;

function isAutoBackupEnabled() {
    return localStorage.getItem(AUTO_BACKUP_ENABLED_KEY) === "1";
}

function setAutoBackupEnabled(enabled) {
    if (enabled) {
        localStorage.setItem(AUTO_BACKUP_ENABLED_KEY, "1");
    } else {
        localStorage.removeItem(AUTO_BACKUP_ENABLED_KEY);
    }
}

function buildBackupPayload() {
    const backup = {};

    BACKUP_KEYS.forEach(function (key) {
        const value = localStorage.getItem(key);
        if (value !== null) backup[key] = value;
    });

    return {
        app: "Savio",
        version: 1,
        appVersion: (typeof APP_VERSION !== "undefined" ? APP_VERSION : ""),
        exportedAt: new Date().toISOString(),
        data: backup
    };
}

async function saveAutoBackup(silent) {
    
    if (!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SaveToDownloads)) {
        try {
    const blob = new Blob([JSON.stringify(buildBackupPayload(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "savio-auto-backup-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    localStorage.setItem(AUTO_BACKUP_LAST_KEY, new Date().toISOString());
    return true;
} catch (err) { console.warn("Web auto backup error:", err); return false; }
    }
    
    const now = new Date();
    const fileName = "savio-auto-backup-" + now.toISOString().replace(/[:.]/g, "-") + ".json";
    
    try {
        await window.Capacitor.Plugins.SaveToDownloads.save({
            fileName: fileName,
            content: JSON.stringify(buildBackupPayload(), null, 2),
            keep: 3
        });
        
        localStorage.setItem(AUTO_BACKUP_LAST_KEY, now.toISOString());
        
        if (!silent) showToast(t("autobackup_done_toast"), "success");
        
        return true;
        
    } catch (err) {
        console.warn("Auto backup error:", err);
        return false;
    }
}

let autoBackupTimer = null;

function scheduleAutoBackup() {
    if (!isAutoBackupEnabled()) return;
    clearTimeout(autoBackupTimer);
    autoBackupTimer = setTimeout(function() {
        saveAutoBackup(true);
    }, 5000);
}

function isAutoBackupDue() {
    const last = localStorage.getItem(AUTO_BACKUP_LAST_KEY);

    if (!last) return true;

    const lastTime = new Date(last).getTime();

    if (isNaN(lastTime)) return true;

    const intervalMs = AUTO_BACKUP_INTERVAL_DAYS * 24 * 60 * 60 * 1000;

    return (Date.now() - lastTime) >= intervalMs;
}

function runAutoBackupIfNeeded() {
    if (!isAutoBackupEnabled()) return;
    if (!isAutoBackupDue()) return;

    saveAutoBackup();
}