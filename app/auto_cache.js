(() => {
    "use strict";
    const log = (window.RR_PREFETCH_LOG = []);
    const keys = () => [...document.querySelectorAll("#mapChips .map-chip")].map((chip) => chip.dataset.map);

    async function run() {
        const api = window.RR_DESKTOP;
        if (!api || typeof api.prefetchSatellite !== "function") return;
        for (const key of keys()) {
            try {
                const result = await api.prefetchSatellite(key, 6);
                log.push(Object.assign({ key }, result));
            } catch (error) {
                log.push({ key, error: String(error) });
            }
            await new Promise((r) => setTimeout(r, 600));
        }
    }

    function start() {
        // give the first map a moment, then cache every map in the background
        setTimeout(run, 4000);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
})();
