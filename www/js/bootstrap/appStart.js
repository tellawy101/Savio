// ==============================================================
// bootstrap/appStart.js
// نقطة بداية التطبيق: بيتحمّل آخر سكريبت في الصفحة
// ==============================================================
function startSavioApp() {
    migrateDataToIds();
    migrateCategoryTypes();
    if (typeof isTransactionsCorrupted === "function" && isTransactionsCorrupted()) {
    showCorruptedDataRecovery();
    return;
}
    seedDefaultCategories();
    let recurringAdded = 0;
    try {
        recurringAdded = processRecurringTransactions();
    } catch (error) {
        console.error("Recurring transactions failed:", error);
    }

    initIcons();
    navigateTo("home");
    showOnboardingIfNeeded();

    if (recurringAdded > 0) {
        showToast(t("recurring_auto_added_toast") + " " + recurringAdded, "success");
    }
    if (typeof runAutoBackupIfNeeded === "function") {
        runAutoBackupIfNeeded();
    }
}

document.addEventListener("DOMContentLoaded", function () {
    if (window.SavioAuth && typeof window.SavioAuth.requireUser === "function") {
        window.SavioAuth.requireUser();
        return;
    }
    startSavioApp();
});