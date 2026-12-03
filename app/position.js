(() => {
    "use strict";

    const $ = (sel) => document.querySelector(sel);
    const els = {
        status: $("#positionStatus"),
        shotStatus: $("#shotStatus"),
        shotPath: $("#shotPath"),
        pick: $("#pickPositionBtn"),
        chooseDir: $("#chooseShotDirBtn"),
        mini: $("#miniWindowBtn"),
        setup: $("#positionSetup"),
        follow: $("#setupFollow"),
        fixed: $("#setupFixed"),
        change: $("#changeStartModeBtn"),
        nextKey: $("#nextKeyBtn"),
        prevKey: $("#prevKeyBtn"),
        globalToggle: $("#globalShortcutToggle"),
        miniOpacity: $("#miniOpacity"),
        miniOpacityValue: $("#miniOpacityValue"),
        miniOpacityRow: $("#miniOpacityRow"),
        refresh: $("#refreshShotsBtn"),
        importInput: $("#importShotInput"),
        presentMini: $("#presentMini"),
    };
    if (!els.status) return;

    function setShotPath(folder) {
        if (!els.shotPath) return;
        if (folder) {
            els.shotPath.hidden = false;
            els.shotPath.textContent = `截图路径：${folder}`;
        } else {
            els.shotPath.hidden = true;
            els.shotPath.textContent = "";
        }
    }


    const state = () => window.RR_STATE || null;
    const nativeDesktop = window.RR_DESKTOP || null;
    const canPickFolder = Boolean(nativeDesktop) || typeof window.showDirectoryPicker === "function";
    const canPip = "documentPictureInPicture" in window;
    const isDesktop = Boolean(nativeDesktop) || (canPickFolder && window.matchMedia("(pointer: fine)").matches);
    let startMode = "";
    let setupOpen = false;
    let positionAwaiting = false;
    let armedAt = 0;
    let lastMapKey = "";
    let miniTaskIndex = 0;
    let miniOverview = false;
    let lastAdvanceAt = 0;
    let lastAdvanceSource = "";
    let replanTimer = null;
    let capturingShortcut = null;
    let nextKey = "f1";
    let prevKey = "f2";
    let globalShortcutEnabled = false;
    let miniOpacity = 100;
    try {
        nextKey = localStorage.getItem("rr.nextKey") || "f1";
        prevKey = localStorage.getItem("rr.prevKey") || "f2";
        const shortcutVersion = localStorage.getItem("rr.shortcutVersion");
        if (shortcutVersion !== "3") {
            if (!nextKey || nextKey === "n" || nextKey === "/") nextKey = "f1";
            if (!prevKey || prevKey === "p" || prevKey === "*") prevKey = "f2";
            localStorage.setItem("rr.nextKey", nextKey);
            localStorage.setItem("rr.prevKey", prevKey);
            localStorage.setItem("rr.shortcutVersion", "3");
        }
        miniOpacity = Math.min(100, Math.max(40, Number(localStorage.getItem("rr.miniOpacity")) || 100));
        const storedGlobal = localStorage.getItem("rr.globalShortcut");
        // Default to on so N/P work while the game has focus. Users can
        // uncheck "游戏内全局" if those keys conflict with the game.
        globalShortcutEnabled = storedGlobal === null ? true : storedGlobal === "1";
        // If the user is using the new default / or * shortcuts, make the
        // global registration active even if an older build saved it as off.
        if (nextKey === "/" || prevKey === "*" || nextKey === "f1" || prevKey === "f2") {
            globalShortcutEnabled = true;
        }
        if (storedGlobal === null || globalShortcutEnabled) {
            localStorage.setItem("rr.globalShortcut", "1");
        }
    } catch (error) { /* private mode */ }
    let mapRef = null;
    let layerRef = null;
    let pickMode = false;
    let lastSignature = "";
    let directory = null;
    let watchTimer = null;
    let watcherWorker = null;
    let fileObserver = null;
    let lastScreenshotName = "";
    let scanning = false;
    let nativeAttached = false;
    let mini = null;

    const HANDLE_DB = "rr-web";
    const HANDLE_STORE = "handles";
    const HANDLE_KEY = "screenshot-dir";

    function openHandleDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(HANDLE_DB, 1);
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains(HANDLE_STORE)) {
                    req.result.createObjectStore(HANDLE_STORE);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function saveDirectoryHandle(handle) {
        try {
            const db = await openHandleDb();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(HANDLE_STORE, "readwrite");
                tx.objectStore(HANDLE_STORE).put(handle, HANDLE_KEY);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
        } catch (error) { /* private mode */ }
    }

    async function loadDirectoryHandle() {
        try {
            const db = await openHandleDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(HANDLE_STORE, "readonly");
                const req = tx.objectStore(HANDLE_STORE).get(HANDLE_KEY);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        } catch (error) {
            return null;
        }
    }

    const NUM = String.raw`-?\d+(?:\.\d+)?`;
    const SHOT_RE = new RegExp(
        String.raw`^\d{4}-\d{2}-\d{2}\[\d{2}-\d{2}\]_` +
        String.raw`(${NUM}),\s*(${NUM}),\s*(${NUM})_` +
        String.raw`(${NUM}),\s*(${NUM}),\s*(${NUM}),\s*(${NUM})_` +
        String.raw`${NUM}\s+\(\d+\)\.(?:png|jpe?g)$`,
        "i"
    );

    function forwardFromQuaternion(x, y, z, w) {
        const fx = 2 * (x * z + w * y);
        const fz = 1 - 2 * (x * x + y * y);
        const length = Math.hypot(fx, fz);
        if (!Number.isFinite(length) || length < 1e-6) return null;
        return { dirX: fx / length, dirZ: fz / length };
    }

    function pointToLatLng(point) {
        return [Number(point.z), Number(point.x)];
    }

    function showToast(message, duration = 2800) {
        const toast = $("#toast");
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("is-visible");
        clearTimeout(showToast.timer);
        showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), duration);
    }

    function normalizeKey(key) {
        if (!key) return "";
        if (key === " ") return "space";
        return key.length === 1 ? key.toLowerCase() : key.toLowerCase();
    }

    function keyLabel(key) {
        if (!key) return "—";
        if (key === "space") return "空格";
        if (key === "arrowup") return "↑";
        if (key === "arrowdown") return "↓";
        if (key === "arrowleft") return "←";
        if (key === "arrowright") return "→";
        if (key === "pagedown") return "PgDn";
        if (key === "pageup") return "PgUp";
        if (/^f\d{1,2}$/i.test(key)) return key.toUpperCase();
        return key.length === 1 ? key.toUpperCase() : key;
    }

    function syncMiniOpacity() {
        if (els.miniOpacityValue) els.miniOpacityValue.textContent = `${miniOpacity}%`;
        if (els.miniOpacity) els.miniOpacity.value = String(miniOpacity);
        if (nativeDesktop?.setMiniOpacity) nativeDesktop.setMiniOpacity(miniOpacity / 100);
    }

    async function syncGlobalShortcuts(notify = false) {
        if (!nativeDesktop?.setGlobalShortcuts) return;
        try {
            const result = await nativeDesktop.setGlobalShortcuts({
                enabled: globalShortcutEnabled,
                nextKey,
                prevKey,
            });
            if (notify) {
                if (!globalShortcutEnabled) showToast("游戏内全局快捷键已关闭。", 2400);
                else if (result?.ok) showToast(`全局快捷键已启用：${keyLabel(nextKey)} / ${keyLabel(prevKey)}`, 2800);
                else showToast(`全局快捷键注册失败：${(result?.failed || []).join("，") || "该键不支持"}`, 3800);
            }
        } catch (error) {
            if (notify) showToast("全局快捷键注册失败。", 3000);
        }
    }

    function renderShortcuts() {
        if (els.nextKey) {
            els.nextKey.classList.toggle("is-capturing", capturingShortcut === "next");
            els.nextKey.textContent = capturingShortcut === "next" ? "按下按键…" : `下一个 ${keyLabel(nextKey)}`;
        }
        if (els.prevKey) {
            els.prevKey.classList.toggle("is-capturing", capturingShortcut === "prev");
            els.prevKey.textContent = capturingShortcut === "prev" ? "按下按键…" : `上一个 ${keyLabel(prevKey)}`;
        }
    }

    function beginShortcutCapture(kind) {
        capturingShortcut = kind;
        renderShortcuts();
        showToast("按下新的快捷键；Esc 取消。", 2600);
    }

    function finishShortcutCapture(event) {
        if (event.key === "Escape") {
            capturingShortcut = null;
            renderShortcuts();
            showToast("已取消快捷键修改。", 2200);
            return;
        }
        const key = normalizeKey(event.key);
        if (!key || ["shift", "control", "alt", "meta", "capslock", "tab"].includes(key)) return;
        const other = capturingShortcut === "next" ? prevKey : nextKey;
        if (key === other) {
            showToast("两个快捷键不能相同。", 2600);
            return;
        }
        if (capturingShortcut === "next") nextKey = key;
        else prevKey = key;
        try {
            localStorage.setItem("rr.nextKey", nextKey);
            localStorage.setItem("rr.prevKey", prevKey);
        } catch (error) { /* private */ }
        capturingShortcut = null;
        if (nextKey !== "n" || prevKey !== "p") {
            globalShortcutEnabled = true;
            if (els.globalToggle) els.globalToggle.checked = true;
            try { localStorage.setItem("rr.globalShortcut", "1"); } catch (error) { /* ignore */ }
        }
        renderShortcuts();
        postMiniState();
        syncGlobalShortcuts(true);
        showToast(`快捷键已改为：${keyLabel(key)}`, 2400);
    }

    function scheduleReplan() {
        if (!state()?.route) return;
        clearTimeout(replanTimer);
        replanTimer = setTimeout(() => {
            window.RR_REPLAN_ROUTE?.();
        }, 420);
    }

    function advanceTask(delta, source = "local") {
        const now = Date.now();
        if (now - lastAdvanceAt < 140 && source !== lastAdvanceSource) {
            lastAdvanceAt = now;
            return;
        }
        lastAdvanceAt = now;
        lastAdvanceSource = source;
        const st = state();
        const stops = taskStops();
        if (!stops.length) {
            showToast("还没有任务路线，先生成路线。", 2600);
            return;
        }
        if (st?.routeComplete && delta > 0) {
            if (!miniOverview) setMiniOverview();
            else sync();
            return;
        }
        const currentIndex = st?.routePresentMode ? Number(st.presentIndex) || 0 : miniTaskIndex;
        if (delta > 0 && !miniOverview && currentIndex >= stops.length - 1) {
            setMiniOverview();
            return;
        }
        if (st?.routePresentMode && window.RR_ROUTE_MOVE) {
            window.RR_ROUTE_MOVE(delta);
            lastSignature = "";
            setTimeout(sync, 30);
            return;
        }
        miniTaskIndex = (miniTaskIndex + delta + stops.length) % stops.length;
        lastSignature = "";
        sync();
        const target = currentTarget();
        if (target) {
            els.shotStatus.textContent = `B 点：${target.name}（第 ${target.index + 1} / ${target.total} 个任务）`;
        }
    }

    function taskStops() {
        const st = state();
        // Count every actual route step, including key pickups. The mini map
        // must show 1/2, 2/2, etc. and stay in sync with the main route panel.
        return (st?.route?.stops || []).filter((stop) => stop.point);
    }

    function currentTarget() {
        const st = state();
        if (!st) return null;
        // In desktop screenshot mode, do not preview a task before the first
        // landing screenshot and before a route is generated. The first
        // destination must be decided from the actual landing point.
        if (st.desktopStartMode && !st.route) return null;
        if (st.routePresentMode && st.route?.stops?.length) {
            const index = Math.min(Math.max(Number(st.presentIndex) || 0, 0), st.route.stops.length - 1);
            const presentStop = st.route.stops[index];
            if (presentStop?.point) {
                return {
                    x: Number(presentStop.point.x),
                    z: Number(presentStop.point.z),
                    name: presentStop.keyPickup
                        ? (presentStop.keyName || presentStop.keyLabel || "钥匙")
                        : (presentStop.task?._name || "当前步骤"),
                    index,
                    total: st.route.stops.length,
                    find:
                        presentStop.objective?.type === "findQuestItem" &&
                        (presentStop.objective?.possibleLocations || []).reduce(
                            (count, location) => count + (location?.positions?.length || 0),
                            0
                        ) > 1,
                };
            }
        }
        const stops = taskStops();
        if (stops.length) {
            const index = Math.min(Math.max(miniTaskIndex, 0), stops.length - 1);
            const taskStop = stops[index];
            return {
                x: Number(taskStop.point.x),
                z: Number(taskStop.point.z),
                name: taskStop.keyPickup
                    ? (taskStop.keyName || taskStop.keyLabel || "钥匙")
                    : (taskStop.task?._name || "当前任务目标"),
                index,
                total: stops.length,
                find:
                    taskStop.objective?.type === "findQuestItem" &&
                    (taskStop.objective?.possibleLocations || []).reduce(
                        (count, location) => count + (location?.positions?.length || 0),
                        0
                    ) > 1,
            };
        }
        // Before a route is generated, use the first selected task's first
        // placed objective so A -> B already makes sense on the plan map.
        const selected = (st.currentTasks || []).filter((task) => st.selectedTaskIds?.has(task.id));
        for (const task of selected) {
            for (const objective of task.objectives || []) {
                const zone = (objective.zones || []).find((item) => item && item.position);
                if (zone?.position) {
                    return {
                        x: Number(zone.position.x),
                        z: Number(zone.position.z),
                        name: task._name || "任务目标",
                    };
                }
            }
        }
        return null;
    }

    function setStatus(text, muted = false) {
        els.status.textContent = text;
        els.status.style.color = muted ? "var(--dim)" : "";
    }

    function updatePositionUI() {
        const st = state();
        const pos = st?.currentPosition;
        if (positionAwaiting) {
            setStatus("等待进图截图…", true);
            return;
        }
        if (!pos) {
            setStatus("未设置", true);
            return;
        }
        setStatus(`A · ${Math.round(pos.x)} / ${Math.round(pos.z)}`, false);
        if (pos.source === "screenshot" && pos.file) {
            els.shotStatus.textContent = `截图跟随：${pos.file}`;
        }
    }

    function ensureLayer() {
        const st = state();
        if (!st?.map) return false;
        if (st.map !== mapRef) {
            mapRef = st.map;
            layerRef = L.layerGroup().addTo(mapRef);
            mapRef.on("click", onMapClick);
        }
        if (!layerRef) {
            layerRef = L.layerGroup().addTo(mapRef);
        }
        return true;
    }

    function positionIcon(kind, label, heading = null) {
        const arrow = Number.isFinite(heading)
            ? `<i class="heading-arrow" style="--heading:${heading.toFixed(1)}deg"></i>`
            : "";
        return L.divIcon({
            className: "position-marker-wrap",
            html: `<div class="position-marker pin-${kind}"><b>${label}</b><span>${kind === "a" ? "当前" : "目标"}</span>${arrow}</div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
        });
    }

    function drawPosition() {
        if (!ensureLayer()) return;
        const st = state();
        const pos = st.currentPosition;
        const target = currentTarget();
        layerRef.clearLayers();
        if (!pos) return;

        const a = pointToLatLng(pos);
        let aHeading = null;
        if (Number.isFinite(pos.dirX) && Number.isFinite(pos.dirZ)) {
            const p1 = mapRef.latLngToContainerPoint(a);
            const p2 = mapRef.latLngToContainerPoint([
                Number(pos.z) + pos.dirZ * 20,
                Number(pos.x) + pos.dirX * 20,
            ]);
            aHeading = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
        }
        L.marker(a, { icon: positionIcon("a", "A", aHeading), interactive: false, zIndexOffset: 1200 })
            .addTo(layerRef);
        if (Number.isFinite(pos.dirX) && Number.isFinite(pos.dirZ)) {
            const length = 22;
            const end = [Number(pos.z) + pos.dirZ * length, Number(pos.x) + pos.dirX * length];
            L.polyline([a, end], {
                color: "#c9f25b",
                weight: 3,
                opacity: 0.95,
                interactive: false,
            }).addTo(layerRef);
            const back = [end[0] - pos.dirZ * 6, end[1] - pos.dirX * 6];
            const perp = [-pos.dirZ, pos.dirX];
            L.polygon([
                end,
                [back[0] + perp[0] * 3.5, back[1] + perp[1] * 3.5],
                [back[0] - perp[0] * 3.5, back[1] - perp[1] * 3.5],
            ], {
                color: "#c9f25b",
                fillColor: "#c9f25b",
                fillOpacity: 0.95,
                weight: 1,
                interactive: false,
            }).addTo(layerRef);
        }
        if (target) {
            const b = pointToLatLng(target);
            L.polyline([a, b], {
                color: "#57d8d2",
                weight: 2.4,
                opacity: 0.9,
                dashArray: "5 7",
                interactive: false,
            }).addTo(layerRef);
            L.marker(b, { icon: positionIcon("b", "B"), interactive: false, zIndexOffset: 1100 })
                .addTo(layerRef);
        }
    }

    function fitPosition() {
        const st = state();
        if (!st?.map) return;
        const pos = st.currentPosition;
        if (!pos) return;
        const a = pointToLatLng(pos);
        const target = currentTarget();
        let bounds;
        if (target) {
            bounds = L.latLngBounds([a, pointToLatLng(target)]);
        } else {
            const half = 80;
            bounds = L.latLngBounds([a[0] - half, a[1] - half], [a[0] + half, a[1] + half]);
        }
        // Keep at least roughly 160 m of context. A tiny window zoomed to the
        // player alone is technically centered but tells you nothing.
        const center = bounds.getCenter();
        const diagonal = bounds.getNorthEast().distanceTo(bounds.getSouthWest());
        const span = Math.max(diagonal, 220);
        const padded = L.latLngBounds(
            [center.lat - span / 2, center.lng - span / 2],
            [center.lat + span / 2, center.lng + span / 2]
        );
        st.map.fitBounds(padded, {
            padding: [30, 30],
            maxZoom: 5.0,
            animate: true,
            duration: 0.35,
        });
    }

    function inCurrentMap(point) {
        const v = window.RR_MAP_VARIANT;
        if (!v?.bounds) return true;
        const xs = [v.bounds[0][0], v.bounds[1][0]].sort((a, b) => a - b);
        const ys = [v.bounds[0][1], v.bounds[1][1]].sort((a, b) => a - b);
        const pad = 80;
        return point.x >= xs[0] - pad && point.x <= xs[1] + pad &&
            point.z >= ys[0] - pad && point.z <= ys[1] + pad;
    }

    function setPosition(position, options = {}) {
        const st = state();
        if (!st) return;
        st.currentPosition = { ...position };
        window.RR_HIDE_WAIT?.();
        if (position.source === "manual") {
            positionAwaiting = false;
            st.positionAwaiting = false;
        }
        if (!inCurrentMap(position)) {
            els.shotStatus.textContent = "这张截图不在当前地图范围内，请切到对应地图。";
            showToast("截图坐标不在当前地图，请先切到对应地图。", 3600);
        }
        drawPosition();
        updatePositionUI();
        if (options.fit !== false) fitPosition();
        postMiniState();
        scheduleReplan();
    }

    function onMapClick(event) {
        const st = state();
        if (!st || !pickMode || st.spawnPickMode) return;
        pickMode = false;
        els.pick.classList.remove("is-active");
        if (st.map) st.map.getContainer().style.cursor = "";
        setPosition({ x: event.latlng.lng, z: event.latlng.lat, source: "manual" });
        els.shotStatus.textContent = "A 点已手动标记。";
    }

    function applyScreenshotName(name, lastModified = 0) {
        if (!name || name === lastScreenshotName) return false;
        const match = SHOT_RE.exec(name);
        if (!match) return false;
        const wasWaiting = positionAwaiting;
        if (positionAwaiting) {
            if (lastModified && armedAt && lastModified < armedAt - 500) {
                lastScreenshotName = name;
                els.shotStatus.textContent = "这是进图前的旧截图，已忽略；进图后再截一张。";
                return false;
            }
            positionAwaiting = false;
            if (state()) state().positionAwaiting = false;
        }
        lastScreenshotName = name;
        const forward = forwardFromQuaternion(
            Number(match[4]),
            Number(match[5]),
            Number(match[6]),
            Number(match[7])
        );
        setPosition({
            x: Number(match[1]),
            z: Number(match[3]),
            y: Number(match[2]),
            ...(forward || {}),
            source: "screenshot",
            file: name,
        });
        return true;
    }

    async function scanScreenshots() {
        if (startMode !== "follow" || !directory || scanning) return;
        scanning = true;
        try {
            let latest = "";
            for await (const [name] of directory.entries()) {
                if (!/\.(png|jpe?g)$/i.test(name)) continue;
                if (!SHOT_RE.test(name)) continue;
                if (name > latest) latest = name;
            }
            if (latest) {
                let lastModified = 0;
                try {
                    const handle = await directory.getFileHandle(latest);
                    const file = await handle.getFile();
                    lastModified = file.lastModified;
                } catch (error) { /* metadata is optional */ }
                applyScreenshotName(latest, lastModified);
            }
        } catch (error) {
            els.shotStatus.textContent = "截图目录读取失败，请点「刷新截图」或重新选择。";
        } finally {
            scanning = false;
        }
    }

    function applyNativeShot(shot) {
        if (!shot || startMode !== "follow") return false;
        return applyScreenshotName(shot.name, shot.lastModified);
    }

    function mountDesktopLicenseChip() {
        if (!nativeDesktop) return;
        const actions = document.querySelector(".topbar-actions");
        if (!actions || document.getElementById("desktopLicenseBtn")) return;
        const button = document.createElement("button");
        button.id = "desktopLicenseBtn";
        button.type = "button";
        button.className = "desktop-license-btn";
        button.addEventListener("click", () => nativeDesktop.openLicense?.());
        actions.insertBefore(button, actions.querySelector("#helpBtn"));
        const render = (status) => {
            if (!status) return;
            if (status.source === "license") button.textContent = "已授权";
            else if (status.source === "trial") {
                const days = Math.max(1, Math.ceil(status.remainingMs / 86400000));
                button.textContent = `试用 ${days} 天`;
            } else button.textContent = "激活授权";
        };
        nativeDesktop.licenseStatus?.().then(render).catch(() => {});
        nativeDesktop.onLicense?.(render);
    }

    async function attachNativeShots() {
        if (!nativeDesktop || nativeAttached) return;
        nativeAttached = true;
        nativeDesktop.onScreenshot?.((shot) => applyNativeShot(shot));
        // Tauri events can be missed while the main window is occluded by the
        // game. Poll the native watcher as a cheap fallback.
        let nativePolling = false;
        setInterval(async () => {
            if (nativePolling || !nativeDesktop || startMode !== "follow") return;
            nativePolling = true;
            try {
                const nativeState = await nativeDesktop.getScreenshotState();
                if (nativeState?.shot) applyNativeShot(nativeState.shot);
            } catch (error) { /* ignore */ } finally {
                nativePolling = false;
            }
        }, 900);
        nativeDesktop.onScreenshotError?.((message) => {
            els.shotStatus.textContent = `原生截图监听：${message}`;
        });
        try {
            const nativeState = await nativeDesktop.getScreenshotState();
            if (nativeState?.folder) {
                setShotPath(nativeState.folder);
                els.chooseDir.textContent = "截图目录已连接";
                els.shotStatus.textContent = "原生截图监听已连接；进入战局后截一张图。";
                if (nativeState.shot) applyNativeShot(nativeState.shot);
            }
        } catch (error) { /* ignore */ }
    }

    function startWatcher() {
        if (nativeDesktop) {
            attachNativeShots();
            return;
        }
        stopWatcher();
        scanScreenshots();
        startWorkerWatcher();
        startFileObserver();
        watchTimer = setInterval(() => {
            // Do not skip hidden tabs: the game usually has focus while the
            // page sits behind it. Browser throttling is handled by the
            // worker and the refresh button, but this still needs to run.
            scanScreenshots();
        }, 800);
    }

    function startWorkerWatcher() {
        if (!window.Worker || !directory) return;
        try {
            watcherWorker = new Worker("position-watch.js");
            watcherWorker.onmessage = (event) => {
                if (event.data?.type === "shot") applyScreenshotName(event.data.name, event.data.lastModified);
                else if (event.data?.type === "error") {
                    els.shotStatus.textContent = "自动监听失败，请点「刷新截图」。";
                }
            };
            watcherWorker.onerror = () => { /* interval fallback stays active */ };
            watcherWorker.postMessage({ type: "start", handle: directory });
        } catch (error) {
            watcherWorker = null;
        }
    }

    function startFileObserver() {
        if (!("FileSystemObserver" in window) || !directory) return;
        try {
            fileObserver = new FileSystemObserver(() => scanScreenshots());
            fileObserver.observe(directory, { recursive: false });
        } catch (error) {
            fileObserver = null;
        }
    }

    function stopWatcher() {
        if (watchTimer) clearInterval(watchTimer);
        watchTimer = null;
        if (watcherWorker) {
            watcherWorker.postMessage({ type: "stop" });
            watcherWorker.terminate();
            watcherWorker = null;
        }
        if (fileObserver) {
            try { fileObserver.disconnect(); } catch (error) { /* ignore */ }
            fileObserver = null;
        }
    }

    async function chooseScreenshotDir() {
        if (nativeDesktop) {
            try {
                const state = await nativeDesktop.chooseScreenshotDir();
                if (state?.folder) {
                    setShotPath(state.folder);
                    els.chooseDir.textContent = "截图目录已连接";
                    els.shotStatus.textContent = "正在等待新截图…";
                    startWatcher();
                    if (state.shot) applyNativeShot(state.shot);
                }
            } catch (error) {
                showToast("没有拿到截图目录。", 3000);
            }
            return;
        }
        if (!canPickFolder || (isDesktop && startMode !== "follow")) {
            showToast("当前浏览器不支持读取截图目录，请用手动标记。", 3600);
            return;
        }
        try {
            directory = await window.showDirectoryPicker({
                id: "tarkov-screenshots",
                mode: "read",
                startIn: "documents",
            });
            lastScreenshotName = "";
            els.chooseDir.textContent = "截图目录已连接";
            els.shotStatus.textContent = "正在等待新截图…（页面保持打开）";
            await saveDirectoryHandle(directory);
            startWatcher();
        } catch (error) {
            if (error?.name !== "AbortError") {
                els.shotStatus.textContent = "没有拿到截图目录权限。";
                showToast("没有拿到截图目录权限。", 3000);
            }
        }
    }

    function overviewPoints() {
        const st = state();
        if (!st) return [];
        const extracts = (st.extracts || [])
            .filter((extract) => extract && extract.faction === "pmc" && extract.position)
            .map((extract) => ({
                x: Number(extract.position.x),
                z: Number(extract.position.z),
                name: extract.name || extract._displayName || "PMC 撤离点",
                kind: "extract",
            }));
        const transits = (st.mapConfig?.transits || []).map((point) => ({
            x: Number(point.x),
            z: Number(point.z),
            name: point.name || "转移点",
            kind: "transit",
        }));
        return [...extracts, ...transits];
    }

    function setMiniOverview() {
        miniOverview = true;
        lastSignature = "";
        sync();
    }

    function miniPayload() {
        const st = state();
        const v = window.RR_MAP_VARIANT;
        if (!st || !v) return null;
        const target = currentTarget();
        const miniMap = { ...v };
        const stairData = window.RR_STAIR_DATA?.maps?.[st.mapKey];
        const usePack = stairData && (st.mode === "locate" || st.stairRouteEnabled);
        if (usePack) {
            const floor = st.stairFloor || "1F";
            const path = stairData.floorSvgs?.[floor] || stairData.floorSvgs?.["1F"];
            if (path) {
                miniMap.svgPath = path;
                miniMap.svgLayer = "__all__";
                miniMap.tilePath = null;
                // Use the eftarkov map pack's own CRS, exactly like the stair recorder.
                if (Array.isArray(stairData.transform)) miniMap.transform = stairData.transform;
                miniMap.coordinateRotation = Number(stairData.coordinateRotation) || 0;
                if (Array.isArray(stairData.mapBounds)) miniMap.bounds = stairData.mapBounds;
            }
        }
        return {
            type: "rr-mini-state",
            map: {
                key: window.RR_MAP_KEY || st.mapKey,
                svgPath: miniMap.svgPath,
                svgBounds: miniMap.svgBounds || null,
                svgLayer: miniMap.svgLayer || null,
                bounds: miniMap.bounds,
                transform: miniMap.transform,
                coordinateRotation: miniMap.coordinateRotation || 0,
            },
            a: st.currentPosition || null,
            b: target,
            find: Boolean(target?.find),
            overview: (miniOverview || st.routeComplete) ? overviewPoints() : null,
            extracts: (st.extracts || [])
                .filter((extract) => extract && extract.faction === "pmc" && extract.position)
                .map((extract) => ({
                    x: Number(extract.position.x),
                    z: Number(extract.position.z),
                    name: extract._displayName || extract.name || "PMC 撤离点",
                    kind: "extract",
                })),
            transits: (st.mapConfig?.transits || []).map((point) => ({
                x: Number(point.x),
                z: Number(point.z),
                name: point.name || "转移点",
                kind: "transit",
            })),
            route: Boolean(st.route),
            taskIndex: target?.index ?? 0,
            taskTotal: target?.total ?? 0,
            nextKey,
            prevKey,
            nextLabel: keyLabel(nextKey),
            prevLabel: keyLabel(prevKey),
            floor: "手动",
            mode: st.mode || "tasks",
        };
    }

    function postMiniState() {
        const payload = miniPayload();
        if (!payload) return;
        if (nativeDesktop?.postMiniState) {
            nativeDesktop.postMiniState(payload).catch(() => {});
            return;
        }
        if (!mini) return;
        try {
            if (mini.frame?.contentWindow) mini.frame.contentWindow.postMessage(payload, "*");
            if (mini.win && !mini.win.closed) mini.win.postMessage(payload, "*");
        } catch (error) {
            /* window may have gone away */
        }
    }

    function attachMiniFrame(win) {
        const frame = win.document.createElement("iframe");
        frame.src = new URL("mini.html", location.href).href;
        frame.title = "RAID ROUTER 悬浮小窗";
        frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;min-width:0;max-width:100%;border:0;background:#070b0a;";
        win.document.documentElement.style.cssText = "background:#070b0a;overflow:hidden;";
        win.document.body.style.cssText = "margin:0;padding:0;min-width:0;width:100%;overflow:hidden;background:#070b0a;";
        win.document.body.appendChild(frame);
        mini = { ...(mini || {}), frame, win };
        frame.addEventListener("load", () => postMiniState());
        return frame;
    }

    async function openMiniWindow() {
        return;
        if (nativeDesktop?.openMini) {
            mini = mini || { native: true };
            try { await nativeDesktop.openMini(); } catch (error) { /* ignore */ }
            // The mini Webview may still be loading when open_mini resolves.
            // Retry the state a few times; the mini-ready handshake covers
            // slow cold starts as well.
            [0, 120, 350, 800, 1600].forEach((delay) => {
                setTimeout(() => postMiniState(), delay);
            });
            return;
        }
        if (mini?.frame && !mini.win?.closed) {
            postMiniState();
            return;
        }
        if (mini?.win && !mini.win.closed) {
            mini.win.focus();
            postMiniState();
            return;
        }
        if (canPip) {
            try {
                const pip = await window.documentPictureInPicture.requestWindow({ width: 380, height: 520 });
                mini = { win: pip, frame: null };
                pip.addEventListener("message", (event) => {
                    if (event.data?.type === "rr-mini-next") advanceTask(1);
                    else if (event.data?.type === "rr-mini-prev") advanceTask(-1);
                });
                try { pip.resizeTo(380, 520); } catch (error) { /* user can resize manually */ }
                pip.addEventListener("pagehide", () => {
                    mini = null;
                    els.mini.textContent = "悬浮小窗";
                });
                attachMiniFrame(pip);
                els.mini.textContent = "悬浮窗已开";
                return;
            } catch (error) {
                /* fall through to popup */
            }
        }
        const win = window.open(
            new URL("mini.html", location.href).href,
            "rr-mini",
            "popup=yes,width=380,height=520,resizable=yes,scrollbars=no"
        );
        if (!win) {
            showToast("浏览器拦截了悬浮窗，请允许弹窗或使用 Chrome/Edge。", 3600);
            return;
        }
        mini = { win, frame: null };
        els.mini.textContent = "悬浮窗已开";
        const timer = setInterval(() => {
            if (!mini || mini.win?.closed) {
                clearInterval(timer);
                return;
            }
            postMiniState();
        }, 800);
        postMiniState();
    }

    function armForRaid() {
        const st = state();
        if (!isDesktop || startMode !== "follow" || !st?.map) return;
        positionAwaiting = true;
        st.positionAwaiting = true;
        armedAt = Date.now();
        lastMapKey = st.mapKey;
        st.currentPosition = null;
        lastScreenshotName = "";
        lastSignature = "";
        drawPosition();
        updatePositionUI();
        els.shotStatus.textContent = "进入战局后按一次截图；识别到第一张新图后再生成路线。";
        postMiniState();
    }

    function sync() {
        const st = state();
        if (!st?.map) return;
        if (st.mapKey !== lastMapKey) {
            lastMapKey = st.mapKey;
            if (startMode === "follow" && isDesktop) armForRaid();
        }
        ensureLayer();
        if (state()?.currentPosition) window.RR_HIDE_WAIT?.();
        const target = currentTarget();
        const pos = st.currentPosition;
        const planLabel = document.querySelector("#planBtnLabel");
        if (planLabel && nativeDesktop && !st.route) {
            planLabel.textContent = "同步至手机";
        }
        const signature = [
            st.mapKey,
            pos?.x, pos?.z,
            target?.x, target?.z, target?.name,
            st.routePresentMode,
            st.presentIndex,
            miniTaskIndex,
            st.route?.stops?.length || 0,
            miniOverview ? 1 : 0,
            st.routeComplete ? 1 : 0,
            st.stairFloor || "",
            st.stairRouteEnabled ? 1 : 0,
            st.mode || "",
        ].join("|");
        if (signature !== lastSignature) {
            const hadPosition = Boolean(pos);
            lastSignature = signature;
            drawPosition();
            updatePositionUI();
            if (hadPosition && !st.routePresentMode && !document.documentElement.classList.contains("rr-remote")) fitPosition();
            if (st.mode === "locate") window.RR_LOCATE?.();
            postMiniState();
        }
    }

    function applyStartMode(mode) {
        startMode = mode;
        setupOpen = false;
        try { localStorage.setItem("rr.startMode", mode); } catch (error) { /* private */ }
        const st = state();
        if (st) st.desktopStartMode = isDesktop;
        document.body.classList.toggle("rr-desktop-start", isDesktop);
        if (els.setup) els.setup.hidden = true;
        if (els.change) els.change.hidden = !isDesktop;
        if (els.chooseDir) els.chooseDir.hidden = !canPickFolder || mode !== "follow";
        if (els.refresh) els.refresh.hidden = !canPickFolder || mode !== "follow";
        if (els.importInput?.parentElement) els.importInput.parentElement.hidden = !canPickFolder || mode !== "follow";
        if (!isDesktop) {
            if (st) {
                st.desktopStartMode = false;
                st.positionAwaiting = false;
            }
            positionAwaiting = false;
            document.body.classList.remove("rr-desktop-start");
            if (els.setup) els.setup.hidden = true;
            return;
        }
        if (mode === "fixed") {
            stopWatcher();
            positionAwaiting = false;
            if (st) st.positionAwaiting = false;
            els.shotStatus.textContent = "固定落点模式：点「在地图标记 A 点」，再点地图。";
        } else {
            els.shotStatus.textContent = "截图跟随模式：进入战局后截一张图，再生成路线。";
            if (st?.map) armForRaid();
        }
    }

    function showSetup() {
        if (!isDesktop || !els.setup) return;
        setupOpen = true;
        els.setup.hidden = false;
    }

    function setDesktopMode() {
        const st = state();
        if (st) st.desktopStartMode = isDesktop;
        document.body.classList.toggle("rr-desktop-start", isDesktop);
        if (!isDesktop) return;
        if (els.change) els.change.hidden = false;
        try { startMode = localStorage.getItem("rr.startMode") || ""; } catch (error) { startMode = ""; }
        if (startMode === "fixed" || startMode === "follow") {
            applyStartMode(startMode);
        } else {
            showSetup();
        }
    }

    function beginPositionPick() {
        if (pickMode) return;
        pickMode = true;
        els.pick.classList.add("is-active");
        els.shotStatus.textContent = "点地图上的位置，设为 A 点。";
        if (state()?.map) state().map.getContainer().style.cursor = "crosshair";
        showToast("点地图上的位置，设为 A 点。", 2600);
    }

    window.addEventListener("rr:desktop-pick-position", beginPositionPick);

    const prepGo = document.querySelector("#prepGoSpawn");
    if (prepGo && isDesktop) prepGo.textContent = "准备完毕，开启小窗";

    // Buttons
    if (els.setup && els.follow && els.fixed) {
        els.follow.addEventListener("click", () => {
            applyStartMode("follow");
            chooseScreenshotDir();
        });
        els.fixed.addEventListener("click", () => {
            applyStartMode("fixed");
            if (!pickMode) els.pick.click();
        });
    }
    if (els.change) {
        els.change.addEventListener("click", () => {
            if (!isDesktop) return;
            try { localStorage.removeItem("rr.startMode"); } catch (error) { /* ignore */ }
            startMode = "";
            showSetup();
        });
    }

    els.pick.addEventListener("click", () => {
        pickMode = !pickMode;
        els.pick.classList.toggle("is-active", pickMode);
        if (pickMode) {
            els.shotStatus.textContent = "点地图上的位置，设为 A 点。";
            if (state()?.map) state().map.getContainer().style.cursor = "crosshair";
            showToast("点地图上的位置，设为 A 点。", 2600);
        } else {
            els.shotStatus.textContent = "已取消地图选点。";
            if (state()?.map) state().map.getContainer().style.cursor = "";
        }
    });

    if (canPickFolder) {
        els.chooseDir.addEventListener("click", chooseScreenshotDir);
        if (els.refresh) {
            els.refresh.addEventListener("click", () => {
                if (nativeDesktop) {
                    nativeDesktop.refreshScreenshots().then((nativeState) => {
                        if (nativeState?.shot) applyNativeShot(nativeState.shot);
                    }).catch(() => {});
                } else {
                    scanScreenshots();
                }
                els.shotStatus.textContent = "正在扫描截图目录…";
            });
        }
        if (els.importInput) {
            els.importInput.addEventListener("change", () => {
                const file = els.importInput.files?.[0];
                if (file) {
                    if (!applyScreenshotName(file.name, file.lastModified)) {
                        showToast("文件名里没有坐标，或这是进图前的旧截图。", 3200);
                    }
                }
                els.importInput.value = "";
            });
        }
        els.shotStatus.textContent = "连接截图目录自动跟随；也可以手动点地图标记 A 点。";
    } else {
        els.shotStatus.textContent = "手机或当前浏览器：点「在地图标记 A 点」，再点地图上的位置。";
        els.chooseDir.hidden = true;
        document.querySelectorAll(".desktop-only").forEach((el) => { el.hidden = true; });
    }
    if (els.presentMini) {
        if (!canPickFolder && !canPip) els.presentMini.hidden = true;
        els.presentMini.addEventListener("click", openMiniWindow);
    }
    if (canPip) {
        els.mini.hidden = nativeDesktop ? true : false;
        els.mini.addEventListener("click", openMiniWindow);
    } else if (canPickFolder) {
        els.mini.hidden = false;
        els.mini.addEventListener("click", openMiniWindow);
        els.mini.title = "当前浏览器不支持置顶小窗，将打开普通浮窗";
    }

    if (els.miniOpacityRow) {
        if (!nativeDesktop) {
            els.miniOpacityRow.hidden = true;
        } else {
            syncMiniOpacity();
            els.miniOpacity?.addEventListener("input", () => {
                miniOpacity = Math.min(100, Math.max(40, Number(els.miniOpacity.value) || 100));
                try { localStorage.setItem("rr.miniOpacity", String(miniOpacity)); } catch (error) { /* ignore */ }
                syncMiniOpacity();
            });
        }
    }

    if (els.globalToggle) {
        els.globalToggle.checked = globalShortcutEnabled;
        if (!nativeDesktop) {
            els.globalToggle.parentElement.hidden = true;
        } else {
            els.globalToggle.addEventListener("change", () => {
                globalShortcutEnabled = Boolean(els.globalToggle.checked);
                try { localStorage.setItem("rr.globalShortcut", globalShortcutEnabled ? "1" : "0"); } catch (error) { /* ignore */ }
                syncGlobalShortcuts(true);
            });
        }
    }

    if (els.nextKey) els.nextKey.addEventListener("click", () => beginShortcutCapture("next"));
    if (els.prevKey) els.prevKey.addEventListener("click", () => beginShortcutCapture("prev"));
    renderShortcuts();
    syncGlobalShortcuts(false);

    setDesktopMode();

    // Page-level shortcut. This works when the page/mini window has focus; a
    // true global hotkey while the game has focus needs a native companion.
    window.addEventListener("keydown", (event) => {
        if (capturingShortcut) {
            event.preventDefault();
            event.stopPropagation();
            finishShortcutCapture(event);
            return;
        }
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
        const tag = (event.target?.tagName || "").toLowerCase();
        if (["input", "textarea", "select"].includes(tag) || event.target?.isContentEditable) return;
        if (setupOpen) return;
        const key = normalizeKey(event.key);
        if (key === nextKey) {
            event.preventDefault();
            advanceTask(1, "key");
        } else if (key === prevKey) {
            event.preventDefault();
            advanceTask(-1, "key");
        }
    });

    window.addEventListener("rr:open-mini", () => {
        openMiniWindow();
    });

    window.addEventListener("rr:present-step", () => {
        lastSignature = "";
        sync();
    });

    nativeDesktop?.onMiniReady?.(() => postMiniState());
    nativeDesktop?.onMiniRoute?.(() => window.RR_PREPARE_ROUTE?.());
    nativeDesktop?.onMiniStep?.((delta) => advanceTask(Number(delta) || 1, "mini"));
    nativeDesktop?.onMiniOverview?.(() => setMiniOverview());
    nativeDesktop?.onMiniFind?.((payload) => {
        if (!payload) return;
        if (payload.found) {
            window.RR_FIND_RESULT?.({ found: true, index: Number(payload.index) || 0 });
            miniTaskIndex = 0;
            lastSignature = "";
            setTimeout(sync, 80);
        } else {
            advanceTask(1, "mini");
        }
    });
    nativeDesktop?.onGlobalStep?.((delta) => advanceTask(Number(delta) || 1, "global"));

    window.addEventListener("message", (event) => {
        if (event.data?.type === "rr-mini-next") advanceTask(1, "mini");
        else if (event.data?.type === "rr-mini-prev") advanceTask(-1, "mini");
        else if (event.data?.type === "rr-mini-route") window.RR_PREPARE_ROUTE?.();
    });

    if (nativeDesktop) {
        attachNativeShots();
    }

    // Restore a previously granted folder handle when the browser still
    (async () => {
        if (nativeDesktop || !canPickFolder || startMode !== "follow") return;
        const saved = await loadDirectoryHandle();
        if (!saved) return;
        try {
            const permission = await saved.queryPermission({ mode: "read" });
            if (permission === "granted") {
                directory = saved;
                els.chooseDir.textContent = "截图目录已连接";
                els.shotStatus.textContent = "已恢复截图目录，正在等待新截图…";
                startWatcher();
            } else {
                els.shotStatus.textContent = "上次截图目录还在，点「连接截图目录」重新授权即可。";
            }
        } catch (error) {
            /* ignore */
        }
    })();

    // Background tabs throttle timers; when the player alt-tabs back, scan once.
    window.addEventListener("focus", () => {
        if (startMode === "follow" && directory) scanScreenshots();
    });
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && startMode === "follow" && directory) {
            scanScreenshots();
        }
    });

    // Poll map/route changes without coupling to the main app internals.
    setInterval(sync, 800);
    sync();
})();
