/* ==========================================================================
   RAID ROUTER — phone sync (LAN mirror + remote map/task picking)
   Host:  pushes planner snapshots; top-bar "手机" button opens the QR dialog.
   Phone: opens http://<PC-IP>:47654/?remote=1&token=...  (map only + sidebar).
   ========================================================================== */
(() => {
    "use strict";

    const params = new URLSearchParams(location.search);
    const isRemote = params.get("remote") === "1";
    const token = params.get("token") || "";
    const desktop = window.RR_DESKTOP && window.RR_DESKTOP.isDesktop;

    if (isRemote) {
        startRemote(token);
        mountPositionHud();
        return;
    }
    if (desktop) {
        startHost();
        mountPositionHud();
    }

    /* ------------------------------------------------- realtime position HUD */

    function mountPositionHud() {
        return; // HUD removed; the 500 ms render loop was pure overhead
        let hud = null;
        function ensureHud() {
            if (hud || !document.body) return hud;
            hud = document.createElement("div");
            hud.className = "pos-hud";
            hud.hidden = true;
            document.body.appendChild(hud);
            return hud;
        }
        function render() {
            const el = ensureHud();
            if (!el) return;
            const st = window.RR_STATE;
            const pos = st && st.currentPosition;
            if (!pos) {
                el.hidden = true;
                el.textContent = "";
                el.classList.remove("is-live");
                return;
            }
            let heading = "";
            if (Number.isFinite(pos.dirX) && Number.isFinite(pos.dirZ)) {
                const deg = (Math.atan2(pos.dirX, pos.dirZ) * 180) / Math.PI;
                heading = ` · 朝向 ${Math.round((deg + 360) % 360)}°`;
            }
            const source = pos.source === "screenshot" ? "截图" : pos.source === "manual" ? "手动" : "同步";
            el.hidden = false;
            el.textContent = `${Math.round(pos.x)} / ${Math.round(pos.z)}${heading} · ${source}`;
            el.classList.toggle("is-live", pos.source === "screenshot");
        }
        setInterval(render, 500);
        setTimeout(render, 800);
    }

    /* ------------------------------------------------------------------ host */

    function startHost() {
        let info = null;
        let starting = null;
        let lastPayload = "";
        let modal = null;

        async function ensureStart() {
            if (info) return info;
            if (!starting) {
                starting = window.RR_DESKTOP.startSync().then((result) => {
                    info = result;
                    buildEntry();
                    return result;
                }).catch(() => null).finally(() => { starting = null; });
            }
            return starting;
        }

        function buildEntry() {
            if (!info || document.getElementById("syncBtn")) return;

            const button = document.createElement("button");
            button.id = "syncBtn";
            button.type = "button";
            button.className = "sync-btn";
            button.title = "手机同步";
            button.textContent = "手机";
            document.body.appendChild(button);
            button.addEventListener("click", () => openModal());

            const el = document.createElement("div");
            el.id = "syncModal";
            el.className = "sync-modal";
            el.hidden = true;
            el.innerHTML =
                '<div class="sync-card" role="dialog" aria-modal="true" aria-label="手机同步">' +
                '<div class="sync-card-head"><b>手机同步</b>' +
                '<button type="button" class="sync-close" id="syncClose" aria-label="关闭">×</button></div>' +
                '<img id="syncQr" alt="手机扫码打开同步页面" width="180" height="180">' +
                '<code id="syncUrl"></code>' +
                '<div class="sync-actions"><button type="button" class="text-btn" id="syncCopy">复制地址</button>' +
                '<button type="button" class="text-btn" id="syncAgain">重新检测地址</button></div>' +
                '<p class="sync-tip">手机和电脑连同一热点/Wi-Fi，扫码打开；不要用 localhost。</p>' +
                '</div>';
            document.body.appendChild(el);
            modal = el;
            el.addEventListener("click", (event) => { if (event.target === el) closeModal(); });
            el.querySelector("#syncClose").addEventListener("click", () => closeModal());
            el.querySelector("#syncCopy").addEventListener("click", () => {
                navigator.clipboard?.writeText(info.url).then(() => {
                    el.querySelector("#syncCopy").textContent = "已复制";
                }).catch(() => {});
            });
            el.querySelector("#syncAgain").addEventListener("click", async () => {
                try {
                    const fresh = await window.RR_DESKTOP.startSync();
                    if (fresh) { info = fresh; updateModal(); }
                } catch (error) { /* ignore */ }
            });
            updateModal();
        }

        function updateModal() {
            if (!modal || !info) return;
            modal.querySelector("#syncUrl").textContent = info.url;
            const img = modal.querySelector("#syncQr");
            if (img && typeof qrcode === "function") {
                try {
                    const qr = qrcode(0, "M");
                    qr.addData(info.url);
                    qr.make();
                    img.src = qr.createDataURL(4, 8);
                } catch (error) { /* keep empty */ }
            }
        }

        function openModal() {
            if (!modal) return;
            modal.hidden = false;
            updateModal();
        }
        function closeModal() {
            if (modal) modal.hidden = true;
        }

        function snapshot() {
            const st = window.RR_STATE;
            if (!st || !st.booted) return null;
            const pos = st.currentPosition;
            return {
                map: st.mapKey,
                mode: st.mode,
                style: st.mapStyle || "vector",
                labels: st.showLabels !== false,
                extracts: st.showExtracts !== false,
                bosses: st.showBosses !== false,
                sel: [...st.selectedTaskIds],
                pos: pos ? {
                    x: Math.round(pos.x * 10) / 10,
                    z: Math.round(pos.z * 10) / 10,
                    dirX: pos.dirX,
                    dirZ: pos.dirZ,
                    source: pos.source || "manual",
                } : null,
                spawnId: st.selectedSpawnId || null,
                extractId: st.selectedExtractId || null,
                route: st.route ? {
                    total: Math.round(st.route.totalDistance || 0),
                    stops: st.route.stops.map((stop) => ({
                        x: stop.point && stop.point.x,
                        z: stop.point && stop.point.z,
                        name: stop.name || stop.label || (stop.task && stop.task._name) || "",
                    })),
                    end: st.route.end || null,
                } : null,
                ts: Date.now(),
            };
        }

        async function push() {
            if (!info) return;
            const payload = snapshot();
            if (!payload) return;
            const body = JSON.stringify(payload);
            if (body === lastPayload) return;
            lastPayload = body;
            try {
                await fetch(`http://127.0.0.1:${info.port}/api/state?token=${encodeURIComponent(info.token)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body,
                });
            } catch (error) {
                lastPayload = "";
            }
        }

        window.RR_DESKTOP.onRemoteControl?.((message) => {
            if (!message) return;
            if (message.type === "tasks") {
                const st = window.RR_STATE;
                if (!st) return;
                st.selectedTaskIds = new Set(Array.isArray(message.ids) ? message.ids : []);
                st.route = null;
                window.RR_AUTO_ROUTE?.();
            } else if (message.type === "map" && message.key) {
                document.querySelector(`.map-chip[data-map="${message.key}"]`)?.click();
            } else if (message.type === "extract" && message.id) {
                const st = window.RR_STATE;
                if (!st) return;
                st.selectedExtractId = message.id;
                st.route = null;
                window.RR_AUTO_ROUTE?.();
            } else if (message.type === "bosses") {
                window.RR_SET_BOSSES?.(message.show !== false);
            } else if (message.type === "extracts") {
                window.RR_SET_EXTRACTS?.(message.show !== false);
            } else if (message.type === "labels") {
                window.RR_SET_LABELS?.(message.show !== false);
            } else if (message.type === "style" && message.style) {
                window.RR_SET_MAP_STYLE?.(message.style);
            } else if (message.type === "replan") {
                window.RR_FORCE_REPLAN?.();
            }
        });

        window.RR_DESKTOP.onPushNow?.(() => push());
        setInterval(push, 1000);
        setTimeout(ensureStart, 900);
        setInterval(async () => {
            try {
                const fresh = await window.RR_DESKTOP.startSync();
                if (fresh && (!info || fresh.url !== info.url)) {
                    info = fresh;
                    updateModal();
                }
            } catch (error) { /* ignore */ }
        }, 5000);
        document.addEventListener("click", (event) => {
            const hit = event.target && event.target.closest && event.target.closest("#prepGoSpawn");
            if (hit) { ensureStart(); setTimeout(openModal, 250); }
        }, true);
        window.RR_DESKTOP.onSyncReady?.((ready) => {
            info = ready;
            buildEntry();
        });
    }

    /* ---------------------------------------------------------------- remote */

    function startRemote(remoteToken) {
        try {
            navigator.serviceWorker?.getRegistrations?.().then((regs) => regs.forEach((reg) => reg.unregister())).catch(() => {});
            if (window.caches) caches.keys().then((keys) => keys.forEach((key) => caches.delete(key))).catch(() => {});
        } catch (error) { /* ignore */ }

        let source = null;
        let retry = 0;
        let entered = false;
        let sized = false;
        let firstFit = true;
        let lastSignature = "";
        let replanTimer = null;
        let sidebar = null;
        let sidebarOpen = false;
        let searchText = "";

        function ensurePlanVisible() {
            if (entered) return;
            const home = document.getElementById("homeScreen");
            if (home && !home.classList.contains("is-hidden")) {
                document.getElementById("homeTasks")?.click();
            }
            entered = true;
        }

        function fitRoute() {
            try {
                window.RR_STATE?.map?.invalidateSize?.();
                document.getElementById("fitBtn")?.click();
            } catch (error) { /* ignore */ }
        }

        const TRADER_NAMES = {
            "54cb50c76803fa8b248b4571": "俄商", "54cb57776803fa99248b456e": "大妈",
            "579dc571d53a0658a154fbec": "黑商", "58330581ace78e27b8b10cee": "化学商",
            "5935c25fb3acc3127c3d8cd9": "美商", "5a7c2eca46aef81a7ca2145d": "机械师",
            "5ac3b934156ae10c4430e83c": "服装商", "5c0647fdd443bc2504c2d371": "耶格",
            "638f541a29ffd1183d187f57": "Lightkeeper", "656f0f98d80a697f855d34b1": "BTR",
            "656f0f98d80a697f855c2340": "BTR", "6617beeaa9cfa777ca915b7c": "竞技场商人",
        };

        /* ---------------- sidebar (map + tasks) ---------------- */

        function buildSidebar() {
            if (sidebar) return sidebar;
            const fab = document.createElement("button");
            fab.className = "task-fab";
            fab.id = "taskFab";
            fab.type = "button";
            fab.textContent = "任务";
            document.body.appendChild(fab);
            fab.addEventListener("click", () => setSidebar(true));

            const options = document.createElement("div");
            options.className = "phone-options";
            options.innerHTML =
                '<div class="phone-option"><span>Boss</span><button class="switch" id="phoneBossesSwitch" type="button" aria-label="显示Boss"></button></div>' +
                '<div class="phone-option"><span>地名</span><button class="switch" id="phoneLabelsSwitch" type="button" aria-label="显示地名"></button></div>' +
                '<div class="phone-option"><span>撤离点</span><button class="switch" id="phoneExtractsSwitch" type="button" aria-label="显示撤离点"></button></div>' +
                '<div class="phone-option"><span>卫星图</span><button class="switch" id="phoneStyleSwitch" type="button" aria-label="使用卫星图"></button></div>';
            document.body.appendChild(options);
            const labelsSwitch = options.querySelector("#phoneLabelsSwitch");
            const extractsSwitch = options.querySelector("#phoneExtractsSwitch");
            const bossesSwitch = options.querySelector("#phoneBossesSwitch");
            const styleSwitch = options.querySelector("#phoneStyleSwitch");
            const syncSwitches = () => {
                const st = window.RR_STATE;
                if (!st) return;
                labelsSwitch.classList.toggle("is-on", st.showLabels !== false);
                extractsSwitch.classList.toggle("is-on", st.showExtracts !== false);
                bossesSwitch.classList.toggle("is-on", st.showBosses !== false);
                styleSwitch.classList.toggle("is-on", st.mapStyle === "satellite" && !!st.baseTileLayer);
            };
            syncSwitches();
            bossesSwitch.addEventListener("click", () => {
                const next = !(window.RR_STATE && window.RR_STATE.showBosses);
                window.RR_SET_BOSSES?.(next);
                bossesSwitch.classList.toggle("is-on", next);
                postControl({ type: "bosses", show: next });
            });
            labelsSwitch.addEventListener("click", () => {
                const next = !(window.RR_STATE && window.RR_STATE.showLabels);
                window.RR_SET_LABELS?.(next);
                labelsSwitch.classList.toggle("is-on", next);
                postControl({ type: "labels", show: next });
            });
            extractsSwitch.addEventListener("click", () => {
                const next = !(window.RR_STATE && window.RR_STATE.showExtracts);
                window.RR_SET_EXTRACTS?.(next);
                extractsSwitch.classList.toggle("is-on", next);
                postControl({ type: "extracts", show: next });
            });
            styleSwitch.addEventListener("click", () => {
                const next = (window.RR_STATE && window.RR_STATE.mapStyle === "satellite") ? "vector" : "satellite";
                window.RR_SET_MAP_STYLE?.(next);
                styleSwitch.classList.toggle("is-on", next === "satellite");
                postControl({ type: "style", style: next });
            });
            const el = document.createElement("aside");
            el.className = "task-sidebar";
            el.id = "taskSidebar";
            el.innerHTML =
                '<div class="task-sidebar-head"><span>地图 / 任务</span>' +
                '<span><button type="button" id="taskSidebarReplan" title="重新规划路线">重规划</button> ' +
                '<button type="button" id="taskSidebarFit" title="全览">全</button> ' +
                '<button type="button" id="taskSidebarClose" title="收起">×</button></span></div>' +
                '<div class="task-sidebar-maps" id="taskSidebarMaps"></div>' +
                '<div class="task-sidebar-extracts"><span>撤离点</span><select id="taskSidebarExtractSelect" aria-label="选择撤离点"></select></div>' +
                '<div class="task-sidebar-search"><input id="taskSidebarSearch" type="search" placeholder="搜索任务名" autocomplete="off"></div>' +
                '<div class="task-sidebar-list" id="taskSidebarList"></div>';
            document.body.appendChild(el);
            sidebar = el;

            el.querySelector("#taskSidebarClose").addEventListener("click", () => setSidebar(false));
            el.querySelector("#taskSidebarFit").addEventListener("click", () => fitRoute());
            el.querySelector("#taskSidebarReplan").addEventListener("click", () => {
                window.RR_FORCE_REPLAN?.();
                postControl({ type: "replan" });
            });
            el.querySelector("#taskSidebarExtractSelect").addEventListener("change", (event) => {
                selectExtract(event.target.value);
            });
            el.querySelector("#taskSidebarSearch").addEventListener("input", (event) => {
                searchText = event.target.value.trim().toLowerCase();
                renderSidebarList();
            });
            el.querySelector("#taskSidebarMaps").addEventListener("click", (event) => {
                const chip = event.target.closest("[data-map-key]");
                if (!chip) return;
                selectMap(chip.dataset.mapKey);
            });
            el.querySelector("#taskSidebarList").addEventListener("click", (event) => {
                const item = event.target.closest(".task-sidebar-item");
                if (!item) return;
                toggleTask(item.dataset.taskId);
            });
            return el;
        }

        function setSidebar(open) {
            const el = buildSidebar();
            sidebarOpen = open;
            el.classList.toggle("is-open", open);
            document.getElementById("taskFab")?.classList.toggle("is-hidden", open);
            if (open) {
                el.querySelector("#taskSidebarSearch").value = searchText;
                renderSidebarMaps();
                renderSidebarExtracts();
                renderSidebarList();
            }
        }

        function selectMap(key) {
            const st = window.RR_STATE;
            if (!st || !key) return;
            document.querySelector(`.map-chip[data-map="${key}"]`)?.click();
            postControl({ type: "map", key });
            setSidebar(false);
        }

        function toggleTask(taskId) {
            const st = window.RR_STATE;
            if (!st || !taskId) return;
            if (st.selectedTaskIds.has(taskId)) st.selectedTaskIds.delete(taskId);
            else st.selectedTaskIds.add(taskId);
            renderSidebarList();
            st.route = null;
            window.RR_AUTO_ROUTE?.();
            postControl({ type: "tasks", ids: [...st.selectedTaskIds] });
        }

        function postControl(payload) {
            try {
                fetch(`${location.origin}/api/control?token=${encodeURIComponent(remoteToken)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }).catch(() => {});
            } catch (error) { /* ignore */ }
        }

        function renderSidebarMaps() {
            const host = document.getElementById("taskSidebarMaps");
            if (!host) return;
            const st = window.RR_STATE;
            const catalog = (st && st.mapCatalog) || [];
            host.innerHTML = catalog.map((item) => {
                const active = st && st.mapKey === item.key ? " is-active" : "";
                return `<button type="button" class="task-sidebar-map${active}" data-map-key="${escapeHtml(item.key)}">` +
                    `${escapeHtml(item.name)}</button>`;
            }).join("");
        }

        function extractOptionId(extract) {
            const round = (value) => Math.round(Number(value || 0) * 10) / 10;
            return `${extract._displayName}:${round(extract.x)}:${round(extract.z)}`;
        }

        function selectExtract(id) {
            const st = window.RR_STATE;
            if (!st || !id) return;
            st.selectedExtractId = id;
            renderSidebarExtracts();
            st.route = null;
            window.RR_AUTO_ROUTE?.();
            postControl({ type: "extract", id });
        }

        function renderSidebarExtracts() {
            const select = document.getElementById("taskSidebarExtractSelect");
            if (!select) return;
            const st = window.RR_STATE;
            const list = ((st && st.extracts) || []).filter((extract) => !/coop|co-op|cooperation/i.test(`${extract.name || ""} ${extract._displayName || ""}`) && !extract._coop);
            if (!list.length) {
                select.innerHTML = '<option value="">无可用撤离点</option>';
                return;
            }
            select.innerHTML = list.map((extract) => {
                const id = extractOptionId(extract);
                const cond = extract._condition || "";
                const label = `${extract._displayName || "撤离点"}${cond ? " · " + cond : ""}`;
                const selected = st && st.selectedExtractId === id ? " selected" : "";
                return `<option value="${escapeHtml(id)}"${selected}>${escapeHtml(label)}</option>`;
            }).join("");
            if (st && st.selectedExtractId) select.value = st.selectedExtractId;
        }

        function renderSidebarList() {
            const list = document.getElementById("taskSidebarList");
            if (!list) return;
            const st = window.RR_STATE;
            const seenKeys = new Set();
            const tasks = ((st && st.currentTasks) || []).filter((task) => {
                const key = task._name || task.name || task.normalizedName || task.id;
                if (seenKeys.has(key)) return false;
                seenKeys.add(key);
                return true;
            });
            const filtered = tasks.filter((task) => {
                if (!searchText) return true;
                const name = String(task._name || task.name || "").toLowerCase();
                return name.includes(searchText);
            });
            if (!filtered.length) {
                list.innerHTML = '<div class="task-sidebar-empty">这张地图没有匹配的任务</div>';
                return;
            }
            list.innerHTML = filtered.map((task) => {
                const selected = st.selectedTaskIds.has(task.id) ? " is-selected" : "";
                const name = escapeHtml(task._name || task.name || task.id);
                const trader = task.trader ? (TRADER_NAMES[task.trader] || "") : "";
                const count = Array.isArray(task.objectives) ? task.objectives.length : 0;
                const meta = [trader, count ? `${count} 个目标` : "无固定坐标"].filter(Boolean).join(" · ");
                return `<button type="button" class="task-sidebar-item${selected}" data-task-id="${escapeHtml(task.id)}">` +
                    `<span class="task-sidebar-check">${selected ? "✓" : ""}</span>` +
                    `<span><b>${name}</b><small>${meta}</small></span></button>`;
            }).join("");
        }

        function escapeHtml(value) {
            return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
        }

        /* ---------------- snapshot application ---------------- */

        function connect() {
            try {
                source = new EventSource(`/api/events?token=${encodeURIComponent(remoteToken)}`);
            } catch (error) {
                return;
            }
            source.onmessage = (event) => {
                retry = 0;
                try { apply(JSON.parse(event.data)); } catch (error) { /* ignore */ }
            };
            source.onerror = () => {
                source.close();
                retry = Math.min(retry + 1, 6);
                setTimeout(connect, 800 * retry);
            };
        }

        function apply(snapshot) {
            const st = window.RR_STATE;
            if (!st || !st.booted || !snapshot) return;
            ensurePlanVisible();
            if (!sized) {
                sized = true;
                setTimeout(() => {
                    try {
                        st.map?.invalidateSize?.();
                        if (firstFit) {
                            firstFit = false;
                            fitRoute();
                            if (st.map.getZoom() < 2.6) st.map.setZoom(2.6);
                        }
                    } catch (error) { /* ignore */ }
                }, 700);
            }
            if (snapshot.map && st.mapKey !== snapshot.map) {
                const chip = document.querySelector(`.map-chip[data-map="${snapshot.map}"]`);
                if (chip) {
                    chip.click();
                    setTimeout(() => apply(snapshot), 700);
                }
                return;
            }

            const sig = JSON.stringify({ m: snapshot.map, s: snapshot.sel, sp: snapshot.spawnId, ex: snapshot.extractId });
            const inputsChanged = sig !== lastSignature;
            lastSignature = sig;

            if (typeof snapshot.bosses === "boolean" && st.showBosses !== snapshot.bosses) {
                window.RR_SET_BOSSES?.(snapshot.bosses);
            }
            if (typeof snapshot.extracts === "boolean" && st.showExtracts !== snapshot.extracts) {
                window.RR_SET_EXTRACTS?.(snapshot.extracts);
            }
            if (typeof snapshot.labels === "boolean" && st.showLabels !== snapshot.labels) {
                window.RR_SET_LABELS?.(snapshot.labels);
                document.getElementById("phoneLabelsSwitch")?.classList.toggle("is-on", snapshot.labels !== false);
            }
            if (snapshot.style && st.mapStyle !== snapshot.style) {
                window.RR_SET_MAP_STYLE?.(snapshot.style);
                document.getElementById("phoneStyleSwitch")?.classList.toggle("is-on", window.RR_STATE && window.RR_STATE.mapStyle === "satellite" && !!window.RR_STATE.baseTileLayer);
            }
            st.selectedTaskIds = new Set(snapshot.sel || []);
            st.selectedSpawnId = snapshot.spawnId || null;
            st.selectedExtractId = snapshot.extractId || null;

            let moved = false;
            if (snapshot.pos && Number.isFinite(snapshot.pos.x) && Number.isFinite(snapshot.pos.z)) {
                const previous = st.currentPosition;
                moved = !previous || Math.hypot(previous.x - snapshot.pos.x, previous.z - snapshot.pos.z) > 12;
                st.currentPosition = {
                    x: snapshot.pos.x,
                    z: snapshot.pos.z,
                    dirX: snapshot.pos.dirX,
                    dirZ: snapshot.pos.dirZ,
                    source: snapshot.pos.source || "screenshot",
                };
                try { window.dispatchEvent(new CustomEvent("rr:present-step")); } catch (error) { /* ignore */ }
            }

            const bs = document.getElementById("phoneBossesSwitch");
            if (bs) bs.classList.toggle("is-on", st.showBosses !== false);
            const es = document.getElementById("phoneExtractsSwitch");
            if (es) es.classList.toggle("is-on", st.showExtracts !== false);
            const ls = document.getElementById("phoneLabelsSwitch");
            if (ls) ls.classList.toggle("is-on", st.showLabels !== false);
            const ss = document.getElementById("phoneStyleSwitch");
            if (ss) ss.classList.toggle("is-on", st.mapStyle === "satellite" && !!st.baseTileLayer);

            if (sidebarOpen && inputsChanged) {
                renderSidebarMaps();
                renderSidebarExtracts();
                renderSidebarList();
            }

            if (inputsChanged || moved) {
                clearTimeout(replanTimer);
                replanTimer = setTimeout(() => {
                    st.route = null;
                    window.RR_AUTO_ROUTE?.();
                }, inputsChanged ? 120 : 260);
            }
        }

        setInterval(() => {
            if (window.RR_STATE?.booted && !sidebar) buildSidebar();
        }, 1500);

        connect();
    }
})();
