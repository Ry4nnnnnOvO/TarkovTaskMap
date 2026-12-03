(() => {
    "use strict";
    const desktop = window.RR_DESKTOP;
    if (!desktop || !desktop.isDesktop || typeof desktop.onCleanup !== "function") return;

    desktop.onCleanup((info) => {
        if (!info) return;
        const existing = document.getElementById("cleanupToast");
        if (existing) existing.remove();

        const el = document.createElement("div");
        el.id = "cleanupToast";
        el.className = "cleanup-toast";
        el.innerHTML =
            '<div class="cleanup-toast-body"><b>截图清理</b><span></span></div>' +
            '<i class="cleanup-bar"></i>';
        el.querySelector("span").textContent = info.count > 0
            ? `已清理 ${info.count} 张旧截图`
            : "没有需要清理的旧截图";
        document.body.appendChild(el);
        setTimeout(() => {
            el.classList.add("is-out");
            setTimeout(() => el.remove(), 300);
        }, 3000);
    });
})();
