/* ==========================================================================
   RAID ROUTER — Escape from Tarkov mobile route planner
   Data: tarkov.dev (json.tarkov.dev), map geometry: the-hideout/tarkov-dev
   ========================================================================== */

(() => {
    "use strict";
    const EMBEDDED = window.__RR_EMBEDDED__ || null;

    /* ----------------------------------------------------------------------
       Constants
       ---------------------------------------------------------------------- */

    const API_BASE = "https://json.tarkov.dev/regular";
    const MAP_CONFIG_URLS = [
        "https://cdn.jsdelivr.net/gh/the-hideout/tarkov-dev@main/src/data/maps.json",
        "https://gcore.jsdelivr.net/gh/the-hideout/tarkov-dev@main/src/data/maps.json",
        "https://raw.githubusercontent.com/the-hideout/tarkov-dev/main/src/data/maps.json",
        "https://cdn.statically.io/gh/the-hideout/tarkov-dev/main/src/data/maps.json",
    ];

    const MAP_ORDER = [
        "customs",
        "factory",
        "woods",
        "shoreline",
        "interchange",
        "reserve",
        "lighthouse",
        "streets-of-tarkov",
        "ground-zero",
        "the-lab",
        "the-labyrinth",
    ];

    const REMOVED_MAP_KEYS = new Set(["terminal", "icebreaker"]);

    const MAP_CN = {
        customs: "海关",
        factory: "工厂",
        woods: "森林",
        shoreline: "海岸线",
        interchange: "立交桥",
        reserve: "储备站",
        lighthouse: "灯塔",
        "streets-of-tarkov": "塔科夫街区",
        "ground-zero": "中心区",
        "the-lab": "实验室",
        "the-labyrinth": "迷宫",
        terminal: "终点站",
        icebreaker: "破冰船",
    };

    const MAP_SHORT = {
        customs: "CUSTOMS",
        factory: "FACTORY",
        woods: "WOODS",
        shoreline: "SHORELINE",
        interchange: "INTERCHANGE",
        reserve: "RESERVE",
        lighthouse: "LIGHTHOUSE",
        "streets-of-tarkov": "STREETS",
        "ground-zero": "GROUND ZERO",
        "the-lab": "THE LAB",
        "the-labyrinth": "LABYRINTH",
        terminal: "TERMINAL",
        icebreaker: "ICEBREAKER",
    };

    const MAP_ALIASES = {
        laboratory: "the-lab",
        lab: "the-lab",
        "the-lab": "the-lab",
        "the-laboratory": "the-lab",
        streets: "streets-of-tarkov",
        "streets-of-tarkov": "streets-of-tarkov",
        streetsoftarkov: "streets-of-tarkov",
        groundzero: "ground-zero",
        "ground-zero": "ground-zero",
        labyrinth: "the-labyrinth",
        "the-labyrinth": "the-labyrinth",
        port: "terminal",
        "terminal": "terminal",
        icebreaker: "icebreaker",
        "factory4-day": "factory",
        "factory4-night": "factory",
    };

    const TRADERS = {
        "54cb50c76803fa8b248b4571": { short: "P", name: "Prapor", cn: "俄商", color: "#d9a15d" },
        "54cb57776803fa99248b456e": { short: "T", name: "Therapist", cn: "大妈", color: "#7fc9bb" },
        "579dc571d53a0658a154fbec": { short: "F", name: "Fence", cn: "黑商", color: "#b2a889" },
        "58330581ace78e27b8b10cee": { short: "S", name: "Skier", cn: "化学商", color: "#e0904f" },
        "5935c25fb3acc3127c3d8cd9": { short: "PK", name: "Peacekeeper", cn: "美商", color: "#87acd6" },
        "5a7c2eca46aef81a7ca2145d": { short: "M", name: "Mechanic", cn: "机械师", color: "#c2c7cf" },
        "5ac3b934156ae10c4430e83c": { short: "R", name: "Ragman", cn: "服装商", color: "#b58cff" },
        "5c0647fdd443bc2504c2d371": { short: "J", name: "Jaeger", cn: "耶格", color: "#9bb86b" },
        "638f541a29ffd1183d187f57": { short: "LK", name: "Lightkeeper", cn: "Lightkeeper", color: "#68d9d2" },
        "656f0f98d80a697f855d34b1": { short: "BTR", name: "BTR Driver", cn: "BTR", color: "#c2a878" },
        "656f0f98d80a697f855c2340": { short: "BTR", name: "BTR Driver", cn: "BTR", color: "#c2a878" },
        "6617beeaa9cfa777ca915b7c": { short: "A", name: "Arena", cn: "竞技场商人", color: "#d777c8" },
    };

    const BOSSES = {
        bossSanitar: {
            name: "萨尼塔",
            en: "Sanitar",
            map: "shoreline",
            points: [
                { name: "警局", x: -496, z: 257 },
                { name: "豪宅", x: 128, z: 93 },
                { name: "疗养院", x: -258.2, z: -71.2 },
            ],
        },
        bossKilla: {
            name: "锤哥",
            en: "Killa",
            map: "interchange",
            points: [
                { name: "IDEA", x: -34, z: -235 },
                { name: "OLI", x: -28, z: 140 },
                { name: "Goshan", x: -115, z: -45 },
            ],
        },
        bossBully: {
            name: "雷沙拉",
            en: "Reshala",
            map: "customs",
            points: [
                { name: "宿舍楼", x: 200, z: 150 },
                { name: "新加油站", x: 404, z: 31 },
                { name: "老加油站", x: 331, z: -173 },
            ],
        },
        bossKojaniy: {
            name: "谢图曼",
            en: "Shturman",
            map: "woods",
            points: [{ name: "锯木厂", x: 10, z: -3 }],
        },
        bossGluhar: {
            name: "格鲁哈尔",
            en: "Glukhar",
            map: "reserve",
            points: [
                { name: "火车站", x: 161, z: -149 },
                { name: "白兵", x: -104, z: 93 },
                { name: "黑兵", x: -165, z: 57 },
            ],
        },
        bossTagilla: {
            name: "塔吉拉",
            en: "Tagilla",
            map: "factory",
            points: [{ name: "工厂", x: 0, z: 0 }],
        },
    };

    const KEY_PICKUPS = {
        // 100% spawn, same map as the task. Corrected from the in-game
        // screenshot at 114.62 / 1.87 / 118.65.
        "63a39e1d234195315d4020bd": {
            map: "streets-of-tarkov",
            name: "天桥46-48",
            label: "天桥46-48",
            x: 114.62,
            z: 118.65,
        },
    };
    const BOSS_ALIASES = {
        bossKillaAgro: "bossKilla",
        bossTagillaAgro: "bossTagilla",
        infectedTagilla: "bossTagilla",
        bossBullyBlackDiv: "bossBully",
    };
    const OBJECTIVE_LABELS = {
        visit: "到达",
        mark: "标记",
        place: "放置",
        findItem: "找到物品",
        findQuestItem: "找到任务物品",
        giveItem: "上交",
        giveQuestItem: "上交任务物品",
        shoot: "击杀",
        extract: "撤离",
        build: "改装",
        reputation: "声望",
        skill: "技能",
        taskStatus: "任务状态",
        trader: "商人交互",
        hideout: "藏身处",
        useItem: "使用",
        pickup: "拾取",
        key: "钥匙",
        locate: "找到位置",
        sellItem: "出售",
        playerLevel: "等级",
        achievement: "成就",
        dialogue: "对话",
        weaponAssembly: "改装",
    };

    const LANDMARK_CN = {
        "Big Red": "红厂房",
        Dorms: "宿舍楼",
        "New Gas": "新加油站",
        "Old Gas": "老加油站",
        Fortress: "堡垒",
        Crackhouse: "破屋",
        "Streamer House": "主播房",
        "Stronghold": "强堡",
        "Lumber Mill": "锯木厂",
        "Resort": "疗养院",
        "Power Station": "发电站",
        "Gas Station": "加油站",
        "Weather Station": "气象站",
        "Radio Tower": "信号塔",
        "Pier": "码头",
        "Village": "村庄",
        "Cottages": "小屋",
        "Boathouses": "船屋",
        "Construction": "建筑工地",
        "Train Yard": "火车站场",
        "Water Treatment": "污水处理厂",
        "Island": "岛屿",
        "Chalet": "度假木屋",
        "Mall": "商场",
        "Garage": "车库",
        "Tarmac": "停机坪",
        "White Queen": "白后",
        "Black Pawn": "黑兵",
        "White Pawn": "白兵",
        "Black Bishop": "黑象",
        "White Bishop": "白象",
        "White King": "白王",
        "Black Knight": "黑骑士",
        "White Knight": "白骑士",
        "White Rook": "白车",
        "Barracks": "兵营",
        "Dome": "穹顶",
        "Showroom": "展厅",
        "TerraGroup": "TerraGroup",
        "Skyside": "Skyside",
        "Fusion": "Fusion",
        "Empire": "Empire",
        "Capital Insight": "Capital Insight",
        "Nakatani": "Nakatani",
        "Oasis": "Oasis",
        "ASAP Winery": "ASAP 酒庄",
        "Tarbank": "Tarbank",
        "GAGRIN Hotel": "Gagrin 酒店",
        "M Showroom": "M 展厅",
        "Science Office": "科学办公室",
        "Primorsky Ave.": "Primorsky 大道",
        "Klimov St.": "Klimov 街",
        "Nikitskaya St.": "Nikitskaya 街",
        "Verhnyaya St.": "Verhnyaya 街",
        "Malevecha St.": "Malevecha 街",
        "Chekannaya St.": "Chekannaya 街",
        "Nizhnyaya St.": "Nizhnyaya 街",
        "Razvedchikov St.": "Razvedchikov 街",
        "Zmejskij Alley": "Zmejskij 巷",
        "Kamchatskaya St.": "Kamchatskaya 街",
        "Klimov Shopping Mall": "Klimov 商场",
        "Beluga": "Beluga",
        "Cardinal Apartments": "Cardinal 公寓",
        "Cardinal Bank": "Cardinal 银行",
        "LERM Expo": "LERM 展览馆",
        "Sparja Grocery": "Sparja 超市",
        "Sparja Express": "Sparja 便利店",
        "Cinema": "影院",
        "Shestyorochka": "Shestyorochka",
        "Pinewood Hotel": "Pinewood 酒店",
        "Teppakot / Koener": "Teppakot / Koener",
        "Concordia": "Concordia",
        "Burger Spot": "汉堡店",
        "Post Office": "邮局",
        "Pharmacy 1": "药房 1",
        "Pharmacy 2": "药房 2",
        "Pharmacy 3": "药房 3",
        "Office": "办公室",
        "Corner Restaurant": "街角餐厅",
        "Hive": "Hive",
        "Family Market": "家庭市场",
        "Marked Hotel": "标记酒店",
        "South Hotel": "南部酒店",
        "Abandon Factory": "废弃工厂",
        "Diner": "餐馆",
        "Primorskij 49": "Primorskij 49",
        "Prestigio Cafe": "Prestigio 咖啡",
        "Bilbo Coffee": "Bilbo 咖啡",
        "School": "学校",
        "Vet Clinic": "兽医诊所",
        "Old Station": "旧火车站",
        "Scav House": "Scav 小屋",
        "West Border": "西部边界",
        "Mountain Stash": "山间仓库",
        "Outskirts": "郊区",
        "RUAF Gate": "RUAF 大门",
        "Dead Man's Place": "亡者之地",
        "Factory Gate": "工厂大门",
        "The Boat": "那艘船",
        "UN Roadblock": "UN 路障",
        "East Gate": "东门",
        "Sniper Roadblock": "狙击手路障",
        "Factory Shacks": "工厂棚屋",
        "Warehouse 4": "4 号仓库",
        "Old Road Gate": "老路大门",
        "RUAF Roadblock": "RUAF 路障",
        "Tunnel": "隧道",
        "Rock Passage": "岩石通道",
        "Smugglers_Trail_coop": "走私者之路",
        "Svetliy Dead End": "Svetliy 死胡同",
        "Wrecked Road": "被毁的道路",
        "CCP Temporary": "临时指挥所",
        "Scav Road to Customs": "通往海关的路",
        "Road to Customs": "通往海关的路",
        "Road_at_railbridge": "铁路桥",
        "Ruined House Fence": "毁坏的房屋围栏",
        "Pier Boat": "码头的船",
        "Adm Basement": "行政楼地下室",
        "RedRebel_alp": "攀岩者之路",
        "Lighthouse": "灯塔",
        "Lighthouse_pass": "通往灯塔的路",
    };

    const TASK_COLORS = ["#f0a84b", "#c9f25b", "#57d8d2", "#f06b55", "#b58cff", "#f0d24b", "#7fe07a", "#ff91b5"];

    const FALLBACK_MAP_CONFIGS = [
        {
            normalizedName: "customs",
            primaryPath: "/map/customs",
            maps: [
                {
                    key: "customs",
                    projection: "interactive",
                    minZoom: 2,
                    maxZoom: 6,
                    transform: [0.239, 168.65, 0.239, 136.35],
                    coordinateRotation: 180,
                    bounds: [[698, -307], [-372, 237]],
                    svgPath: "https://assets.tarkov.dev/maps/svg/Customs.svg",
                    svgLayer: "Ground_Level",
                    labels: [
                        { position: [-215, -119], text: "Big Red" },
                        { position: [200, 150], text: "Dorms" },
                        { position: [404, 31], text: "New Gas" },
                        { position: [331, -173], text: "Old Gas" },
                        { position: [201, -127], text: "Fortress" },
                        { position: [83, -153], text: "Crackhouse" },
                        { position: [567, -67], text: "Streamer House" },
                        { position: [430, 140], text: "Train Yard" },
                        { position: [610, -130], text: "Scav Base" },
                    ],
                },
            ],
        },
    ];

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /* ----------------------------------------------------------------------
       State
       ---------------------------------------------------------------------- */

    const state = {
        booted: false,
        loading: false,
        mapKey: "customs",
        mapCatalog: [],
        mapConfigs: [],
        mapConfigsAvailable: false,
        maps: [],
        mapsById: new Map(),
        mapsZh: {},
        tasks: [],
        tasksById: new Map(),
        zh: {},
        questItemsById: new Map(),
        selectedTaskIds: new Set(),
        spawns: [],
        extracts: [],
        selectedSpawnId: null,
        allowEmptySpawn: false,
        customSpawns: {},
        customWaypoints: {},
        customWaypointPick: false,
        completedObjectives: new Set(),
        excludedObjectives: new Set(),
        taskPriorities: {},
        acceptedKeyPlan: [],
        keyPointOverrides: {},
        keyCalibrateHandler: null,
        includeKeyRoute: false,
        selectedExtractId: null,
        route: null,
        routeComplete: false,
        stairRouteEnabled: false,
        stairFloor: "1F",
        stairData: window.RR_STAIR_DATA || null,
        desktopStartMode: false,
        map: null,
        mapLoadSeq: 0,
        mapConfig: null,
        apiMap: null,
        layers: {
            base: null,
            route: null,
            points: null,
            zones: null,
            custom: null,
            labels: null,
            preview: null,
        },
        markerByRef: new Map(),
        extractCache: new Map(),
        refsCache: new Map(),
        tasksByMapCache: new Map(),
        taskColors: new Map(),
        sheetTaskId: null,
        prefs: loadPrefs(),
        currentTasks: [],
        taskQuery: "",
        traderFilter: "all",
        keyNames: {},
        lastFocusedMarker: null,
        spawnPickMode: false,
        spawnPickCandidate: null,
        spawnPickLayer: null,
        spawnPickHandler: null,
        spawnPickRouteWasVisible: false,
        spawnPickPointsWereVisible: false,
        mode: "tasks",
        seasonData: null,
        seasonTypes: new Set(),
        seasonLanding: null,
        seasonRoute: null,
        seasonLayers: { base: null, markers: null, route: null },
        mapSvgRoot: null,
        mapSvgGroups: null,
        mapFloorOverlay: null,
        stairFloorOverlay: null,
        stairSvgSeq: 0,
        stairSvgCache: new Map(),
        locateLayer: null,
        previewLayer: null,
        previewTasks: new Set(),
        previewExtracts: false,
        previewOpen: false,
        seasonMapToken: 0,
        seasonStepMode: false,
        seasonStepIndex: 0,
        routePresentMode: false,
        presentIndex: 0,
        presentLandscape: false,
        pendingBossTask: null,
        pendingKeyPlan: [],
        pendingRouteOptions: null,
        presentLayer: null,
        presentRouteWasVisible: false,
        presentPointsWereVisible: false,
    };

    window.RR_STATE = state;
    state.mapStyle = "satellite";
    state.showBosses = (() => { try { return localStorage.getItem("rr.showBosses") !== "0"; } catch (error) { return true; } })();
    state.showExtracts = (() => { try { return localStorage.getItem("rr.showExtracts") !== "0"; } catch (error) { return true; } })();
    state.showLabels = (() => { try { return localStorage.getItem("rr.showLabels") !== "0"; } catch (error) { return true; } })();
    state.baseTileLayer = null;
    state.baseSvgOverlay = null;

    window.RR_SET_MAP_STYLE = (style) => {
        state.mapStyle = style === "satellite" ? "satellite" : "vector";
        try { localStorage.setItem("rr.mapStyle.v2", state.mapStyle); } catch (error) { /* ignore */ }
        applyMapStyle();
        return state.mapStyle;
    };

    window.RR_SET_LABELS = (show) => {
        state.showLabels = Boolean(show);
        try { localStorage.setItem("rr.showLabels", state.showLabels ? "1" : "0"); } catch (error) { /* ignore */ }
        els.labelsBtn?.classList.toggle("is-on", state.showLabels);
        drawMapLabels();
        return state.showLabels;
    };

    window.RR_SET_EXTRACTS = (show) => {
        state.showExtracts = Boolean(show);
        try { localStorage.setItem("rr.showExtracts", state.showExtracts ? "1" : "0"); } catch (error) { /* ignore */ }
        els.extractsBtn?.classList.toggle("is-on", state.showExtracts);
        drawExtractMarkers();
        return state.showExtracts;
    };

    window.RR_SET_BOSSES = (show) => {
        state.showBosses = Boolean(show);
        try { localStorage.setItem("rr.showBosses", state.showBosses ? "1" : "0"); } catch (error) { /* ignore */ }
        els.bossesBtn?.classList.toggle("is-on", state.showBosses);
        drawBossMarkers();
        return state.showBosses;
    };

    window.RR_LOCATE = () => locateNavigation();
    window.RR_FORCE_REPLAN = () => {
        state.route = null;
        state.routeComplete = false;
        const ok = window.RR_AUTO_ROUTE();
        setTimeout(() => {
            try { document.getElementById("fitBtn")?.click(); } catch (error) { /* ignore */ }
        }, 450);
        return ok;
    };
    window.RR_REPLAN_ROUTE = () => {
        if (state.route && typeof makeRoute === "function") {
            makeRoute({ includeKeys: Boolean(state.includeKeyRoute) });
        }
    };
    window.RR_FIND_RESULT = (payload = {}) => {
        if (!state.route) return false;
        const index = Math.max(0, Math.min(Number(payload.index) || 0, state.route.stops.length - 1));
        state.presentIndex = index;
        if (payload.found) markPresentFound();
        else if (state.routePresentMode) moveRoutePresentation(1);
        return true;
    };
    window.RR_PREPARE_ROUTE = () => {
        if (state.route || !state.currentPosition || state.positionAwaiting) return false;
        const selected = state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id));
        if (!selected.length && !currentCustomWaypoints().length) return false;
        makeRoute({ includeKeys: Boolean(state.includeKeyRoute) });
        return true;
    };
    window.RR_AUTO_ROUTE = () => {
        if (state.route || !state.currentPosition || state.positionAwaiting) return false;
        const selected = state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id));
        if (!selected.length && !currentCustomWaypoints().length) return false;
        // Auto route skips the optional key prompt; the player can re-plan
        // with keys later if needed.
        makeRoute({ includeKeys: false });
        return true;
    };
    window.RR_ROUTE_MOVE = (delta) => {
        if (state.routePresentMode && typeof moveRoutePresentation === "function") {
            moveRoutePresentation(Number(delta) || 0);
        }
    };

    const els = {
        boot: $("#bootScreen"),
        homeScreen: $("#homeScreen"),
        homeTasks: $("#homeTasks"),
        homeSeason: $("#homeSeason"),
        homeBtn: $("#homeBtn"),
        supportSheet: $("#supportSheet"),
        supportClose: $("#supportClose"),
        supportDone: $("#supportDone"),
        bootStatus: $("#bootStatus"),
        bootBar: $("#bootBar"),
        bootTip: $("#bootTip"),
        bootRetry: $("#bootRetry"),
        mapChips: $("#mapChips"),
        mapCount: $("#mapCount"),
        mapScrollRange: $("#mapScrollRange"),
        addCustomWaypoint: $("#addCustomWaypointBtn"),
        customWaypointList: $("#customWaypointList"),
        spawnSelect: $("#spawnSelect"),
        spawnHint: $("#spawnHint"),
        spawnCard: $("#spawnCard"),
        spawnName: $("#spawnName"),
        spawnDetail: $("#spawnDetail"),
        extractSelect: $("#extractSelect"),
        extractTrigger: $("#extractTrigger"),
        extractTriggerName: $("#extractTriggerName"),
        extractMenu: $("#extractMenu"),
        replanExtractBtn: $("#replanExtractBtn"),
        mapStyleBtn: $("#mapStyleBtn"),
        cacheMapBtn: $("#cacheMapBtn"),
        labelsBtn: $("#labelsBtn"),
        extractsBtn: $("#extractsBtn"),
        bossesBtn: $("#bossesBtn"),
        selectedTaskChips: $("#selectedTaskChips"),
        modeSwitch: $("#modeSwitch"),
        taskField: $("#taskField"),
        spawnField: $("#spawnField"),
        extractField: $("#extractField"),
        routeOptions: $("#routeOptions"),
        seasonFields: $("#seasonFields"),
        seasonTypeChips: $("#seasonTypeChips"),
        seasonPerRaid: $("#seasonPerRaid"),
        seasonLandingCard: $("#seasonLandingCard"),
        seasonLandingName: $("#seasonLandingName"),
        seasonLandingDetail: $("#seasonLandingDetail"),
        seasonHint: $("#seasonHint"),
        seasonMapUI: $("#seasonMapUI"),
        seasonMapCount: $("#seasonMapCount"),
        introTitle: $("#introTitle"),
        introText: $("#introText"),
        routeEyebrow: $("#routeEyebrow"),
        routeHeading: $("#routeHeading"),
        prepCard: $("#prepCard"),
        prepCardText: $("#prepCardText"),
        prepSheet: $("#prepSheet"),
        prepBody: $("#prepBody"),
        prepClose: $("#prepClose"),
        prepGoSpawn: $("#prepGoSpawn"),
        openTaskPicker: $("#openTaskPicker"),
        taskPicker: $("#taskPicker"),
        taskPickerClose: $("#taskPickerClose"),
        taskPickerDone: $("#taskPickerDone"),
        spawnPickerUI: $("#spawnPickerUI"),
        customSpawnSheet: $("#customSpawnSheet"),
        customSpawnList: $("#customSpawnList"),
        customSpawnClose: $("#customSpawnClose"),
        customSpawnDone: $("#customSpawnDone"),
        manageCustomSpawns: $("#manageCustomSpawns"),
        prioritySheet: $("#prioritySheet"),
        priorityList: $("#priorityList"),
        priorityClose: $("#priorityClose"),
        priorityDone: $("#priorityDone"),
        priorityBtn: $("#priorityBtn"),
        spawnPickerClose: $("#spawnPickerClose"),
        spawnPickLabel: $("#spawnPickLabel"),
        spawnPickConfirm: $("#spawnPickConfirm"),
        spawnPickCancel: $("#spawnPickCancel"),
        routePresentUI: $("#routePresentUI"),
        presentKicker: $("#presentKicker"),
        presentTitle: $("#presentTitle"),
        presentObjective: $("#presentObjective"),
        presentReq: $("#presentReq"),
        presentFind: $("#presentFind"),
        presentFindYes: $("#presentFindYes"),
        presentFindNo: $("#presentFindNo"),
        bossHud: $("#bossHud"),
        bossHudName: $("#bossHudName"),
        bossHudPoints: $("#bossHudPoints"),
        bossHudDone: $("#bossHudDone"),
        bossFinish: $("#bossFinish"),
        bossFinishBody: $("#bossFinishBody"),
        bossFinishBack: $("#bossFinishBack"),
        keyPrompt: $("#keyPrompt"),
        keyPromptBody: $("#keyPromptBody"),
        keyPromptCalibrate: $("#keyPromptCalibrate"),
        keyPromptYes: $("#keyPromptYes"),
        keyPromptNo: $("#keyPromptNo"),
        presentPrev: $("#presentPrev"),
        presentNext: $("#presentNext"),
        presentClose: $("#presentClose"),
        presentRotate: $("#presentRotate"),
        startPresentBtn: $("#startPresentBtn"),
        taskSearch: $("#taskSearch"),
        taskList: $("#taskList"),
        traderFilters: $("#traderFilters"),
        taskSummary: $("#taskSummary"),
        selectedSummary: $("#selectedSummary"),
        selectVisibleBtn: $("#selectVisibleBtn"),
        clearTasksBtn: $("#clearTasksBtn"),
        skipOptional: $("#skipOptional"),
        loopRoute: $("#loopRoute"),
        stairRouteRow: $("#stairRouteRow"),
        stairRouteEnabled: $("#stairRouteEnabled"),
        stairModeSwitch: $("#stairModeSwitch"),
        stairFloorUI: $("#stairFloorUI"),
        stairFloorBtns: $("#stairFloorBtns"),
        settingsBtn: $("#settingsBtn"),
        fontPopover: $("#fontPopover"),
        planBtn: $("#planBtn"),
        planBtnLabel: $("#planBtnLabel"),
        dockScroll: $("#dockScroll"),
        footerMap: $("#footerMap"),
        footerTasks: $("#footerTasks"),
        stage: $("#stage"),
        mapEl: $("#map"),
        mapLoading: $("#mapLoading"),
        mapEmptyNote: $("#mapEmptyNote"),
        routeStats: $("#routeStats"),
        statDistance: $("#statDistance"),
        statTime: $("#statTime"),
        statStops: $("#statStops"),
        stageMapName: $("#stageMapName"),
        stageSubline: $("#stageSubline"),
        routeContent: $("#routeContent"),
        selectedTasksContent: $("#selectedTasksContent"),
        routeBadge: $("#routeBadge"),
        taskBadge: $("#taskBadge"),
        copyRouteBtn: $("#copyRouteBtn"),
        openPlanBtn: $("#openPlanBtn"),
        locateStartBtn: $("#locateStartBtn"),
        previewPointsBtn: $("#previewPointsBtn"),
        previewPointsPanel: $("#previewPointsPanel"),
        previewPointsClose: $("#previewPointsClose"),
        previewTaskList: $("#previewTaskList"),
        previewExtracts: $("#previewExtracts"),
        fitBtn: $("#fitBtn"),
        fullscreenBtn: $("#fullscreenBtn"),
        mapCollapseBtn: $("#mapCollapseBtn"),
        modalBackdrop: $("#modalBackdrop"),
        taskSheet: $("#taskSheet"),
        sheetTrader: $("#sheetTrader"),
        sheetKicker: $("#sheetKicker"),
        sheetTitle: $("#sheetTitle"),
        sheetMeta: $("#sheetMeta"),
        sheetBody: $("#sheetBody"),
        sheetWiki: $("#sheetWiki"),
        sheetSelectBtn: $("#sheetSelectBtn"),
        sheetClose: $("#sheetClose"),
        helpSheet: $("#helpSheet"),
        helpBtn: $("#helpBtn"),
        helpClose: $("#helpClose"),
        helpOk: $("#helpOk"),
        toast: $("#toast"),
        waitingHint: $("#waitingHint"),
        waitingPath: $("#waitingPath"),
        netDot: $("#netDot"),
    };

    /* ----------------------------------------------------------------------
       Small utilities
       ---------------------------------------------------------------------- */

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }

    function normalizeMapKey(raw) {
        if (!raw) {
            return "";
        }
        let key = String(raw).trim().toLowerCase().replace(/[\s_]+/g, "-");
        key = key.replace(/-+/g, "-");
        return MAP_ALIASES[key] || key;
    }

    function idOf(value) {
        return value && typeof value === "object" ? value.id : value;
    }

    function titleFromSlug(slug) {
        if (!slug) {
            return "";
        }
        return String(slug)
            .replace(/-/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function roundCoord(value) {
        return Math.round(Number(value || 0) * 10) / 10;
    }

    function distance(a, b) {
        if (!a || !b) {
            return 0;
        }
        return Math.hypot(Number(a.x) - Number(b.x), Number(a.z) - Number(b.z));
    }

    const STAIR_SUPPORTED = new Set(["ground-zero", "streets-of-tarkov"]);

    function stairMapData(mapKey = state.mapKey) {
        return state.stairData && state.stairData.maps ? state.stairData.maps[mapKey] || null : null;
    }

    function stairSupported(mapKey = state.mapKey) {
        return Boolean(stairMapData(mapKey)?.stairs?.length);
    }

    function floorMapSupported(mapKey = state.mapKey) {
        return Boolean(stairMapData(mapKey)?.floorSvgs && Object.keys(stairMapData(mapKey).floorSvgs).length);
    }

    function stairFloorRank(floor) {
        if (floor === "B1") return -1;
        return Number(String(floor || "1F").replace("F", "")) || 1;
    }

    function stairFloorLabel(floor) {
        return floor === "B1" ? "地下" : `${stairFloorRank(floor)}楼`;
    }

    function stairFloorForPoint(point) {
        if (!point) return "1F";
        if (point.floor) return point.floor;
        const data = stairMapData();
        if (!data) return "1F";
        let best = null;
        let bestD = 2.2;
        for (const p of data.floorPoints || []) {
            const d = Math.hypot(Number(point.x) - p.x, Number(point.z) - p.z);
            if (d < bestD) { best = p; bestD = d; }
        }
        return best ? best.floor : "1F";
    }

    function stairCeilCandidates(fromFloor, toFloor, data) {
        return (data.stairs || []).filter((s) => s.floors.includes(fromFloor) && s.floors.includes(toFloor));
    }

    function stairFloorChain(fromFloor, toFloor, data) {
        const floors = new Set(["1F"]);
        for (const s of data.stairs || []) for (const f of s.floors) floors.add(f);
        const adj = new Map();
        for (const f of floors) adj.set(f, new Set());
        for (const s of data.stairs || []) {
            for (const a of s.floors) for (const b of s.floors) if (a !== b) adj.get(a)?.add(b);
        }
        if (!adj.has(fromFloor) || !adj.has(toFloor)) return null;
        const queue = [fromFloor];
        const prev = new Map([[fromFloor, null]]);
        while (queue.length) {
            const cur = queue.shift();
            if (cur === toFloor) break;
            for (const nxt of adj.get(cur) || []) {
                if (prev.has(nxt)) continue;
                prev.set(nxt, cur);
                queue.push(nxt);
            }
        }
        if (!prev.has(toFloor)) return null;
        const chain = [];
        let cur = toFloor;
        while (cur) { chain.unshift(cur); cur = prev.get(cur); }
        return chain;
    }

    function stairPathForLeg(from, to) {
        const data = stairMapData();
        const direct = { path: [from, to], stairs: [], distance: distance(from, to), fromFloor: stairFloorForPoint(from), toFloor: stairFloorForPoint(to) };
        if (!state.stairRouteEnabled || !data) return direct;
        const fromFloor = direct.fromFloor;
        const toFloor = direct.toFloor;
        if (fromFloor === toFloor) return direct;
        const chain = stairFloorChain(fromFloor, toFloor, data);
        if (!chain || chain.length < 2) return direct;
        let cur = from;
        const path = [from];
        const used = [];
        for (let i = 0; i < chain.length - 1; i += 1) {
            const candidates = stairCeilCandidates(chain[i], chain[i + 1], data);
            if (!candidates.length) return direct;
            const last = i === chain.length - 2;
            let best = null;
            let bestScore = Infinity;
            for (const s of candidates) {
                const score = Math.hypot(cur.x - s.x, cur.z - s.z) + (last ? Math.hypot(to.x - s.x, to.z - s.z) : 0);
                if (score < bestScore) { bestScore = score; best = s; }
            }
            if (!best) return direct;
            path.push({ x: best.x, z: best.z, stair: best, floor: chain[i + 1] });
            used.push(best);
            cur = best;
        }
        path.push(to);
        let dist = 0;
        for (let i = 1; i < path.length; i += 1) dist += distance(path[i - 1], path[i]);
        // vertical cost makes a stair route comparable to walking, not shorter.
        dist += used.length * 9;
        return { path, stairs: used, distance: dist, fromFloor, toFloor };
    }

    function updateStairControls() {
        if (!els.stairModeSwitch) return;
        if (state.mode === "season") {
            els.stairModeSwitch.hidden = true;
            if (els.stairFloorUI) els.stairFloorUI.hidden = true;
            document.body.classList.remove("stair-floor-dim");
            if (state.stairFloorOverlay && state.map) {
                state.map.removeLayer(state.stairFloorOverlay);
                state.stairFloorOverlay = null;
            }
            if (state.layers?.base && state.map && !state.map.hasLayer(state.layers.base)) state.layers.base.addTo(state.map);
            return;
        }
        if (state.mode === "locate") {
            els.stairModeSwitch.hidden = true;
            document.body.classList.remove("stair-floor-dim");
            if (floorMapSupported()) {
                state.stairFloor = state.stairFloor || "1F";
                renderStairFloorUI();
                renderStairFloorLayer();
            } else {
                if (els.stairFloorUI) els.stairFloorUI.hidden = true;
                if (state.layers?.base && state.map && !state.map.hasLayer(state.layers.base)) {
                    state.layers.base.addTo(state.map);
                }
            }
            return;
        }
        const supported = state.mode === "tasks" && stairSupported(state.mapKey);
        if (els.stairModeSwitch) {
            els.stairModeSwitch.hidden = false;
            els.stairModeSwitch.querySelectorAll("[data-stair-mode]").forEach((btn) => {
                const isOn = btn.dataset.stairMode === "on";
                btn.disabled = isOn && !supported;
                btn.title = isOn && !supported ? "这张地图暂未加入楼梯寻路" : "";
                btn.classList.toggle("is-active", isOn === Boolean(state.stairRouteEnabled));
            });
        }
        state.stairRouteEnabled = Boolean(supported);
        if (!state.stairRouteEnabled) {
            document.body.classList.remove("stair-floor-dim");
            if (els.stairFloorUI) els.stairFloorUI.hidden = true;
            if (state.stairFloorOverlay && state.map) {
                state.map.removeLayer(state.stairFloorOverlay);
                state.stairFloorOverlay = null;
            }
            if (state.layers?.base && state.map && !state.map.hasLayer(state.layers.base)) state.layers.base.addTo(state.map);
        }
        if (supported) {
            renderStairFloorUI();
            if (state.stairRouteEnabled) applyStairFloor();
        }
    }

    let fontScaleValue = "medium";
    let fontObserver = null;

    function applyFontScale(scale) {
        const value = ["small", "medium", "large"].includes(scale) ? scale : "medium";
        const factor = { small: 0.92, medium: 1, large: 1.12 }[value];
        state.prefs.fontScale = value;
        fontScaleValue = value;
        if (fontObserver) fontObserver.disconnect();
        const parents = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                const parent = node.parentElement;
                if (!parent || parent.closest("script,style,svg,canvas")) return NodeFilter.FILTER_REJECT;
                if (parent.closest(".leaflet-container")) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            },
        });
        while (walker.nextNode()) parents.add(walker.currentNode.parentElement);
        for (const el of parents) {
            if (!el.dataset.rrFontBase) {
                const base = parseFloat(getComputedStyle(el).fontSize);
                if (!Number.isFinite(base)) continue;
                el.dataset.rrFontBase = String(base);
            }
            const base = parseFloat(el.dataset.rrFontBase);
            if (Number.isFinite(base)) el.style.fontSize = `${(base * factor).toFixed(2)}px`;
        }
        document.querySelectorAll("[data-font-size]").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.fontSize === value));
        fontObserver = new MutationObserver(() => {
            if (fontScaleValue === "medium") return;
            clearTimeout(fontObserver._timer);
            fontObserver._timer = setTimeout(() => applyFontScale(fontScaleValue), 80);
        });
        // MutationObserver disabled: it re-walked the whole text tree while the map panned
    }

    function renderStairFloorUI() {
        if (!els.stairFloorUI) return;
        const data = stairMapData();
        const hasFloors = Boolean(data?.floorSvgs && Object.keys(data.floorSvgs).length);
        const available = hasFloors && (state.mode === "locate" || (state.mode === "tasks" && state.stairRouteEnabled));
        els.stairFloorUI.hidden = !available;
        if (!available) {
            document.body.classList.remove("stair-floor-dim");
            return;
        }
        const floorSource = data.floorSvgs ? Object.keys(data.floorSvgs) : [...new Set((data.stairs || []).flatMap((s) => s.floors))];
        const floors = [...new Set(floorSource)].sort((a, b) => {
            if (a === "B1") return -1;
            if (b === "B1") return 1;
            return stairFloorRank(a) - stairFloorRank(b);
        });
        if (!floors.includes(state.stairFloor)) state.stairFloor = floors[0] || "1F";
        els.stairFloorBtns.innerHTML = floors.map((f) => `<button type="button" data-stair-floor="${f}" class="${f === state.stairFloor ? "is-active" : ""}">${stairFloorLabel(f)}</button>`).join("");
        els.stairFloorBtns.querySelectorAll("[data-stair-floor]").forEach((btn) => {
            btn.onclick = () => {
                state.stairFloor = btn.dataset.stairFloor;
                applyStairFloor();
                renderStairFloorUI();
            };
        });
    }

    async function renderStairFloorLayer() {
        if (!state.map || !state.mapConfig) return;
        const data = stairMapData();
        const variant = interactiveVariant(state.mapConfig);
        if (!data || !variant || !Array.isArray(variant.bounds)) return;
        const seq = ++state.stairSvgSeq;
        const enabled = (state.mode === "locate" && floorMapSupported()) || (state.stairRouteEnabled && state.mode === "tasks");
        const restoreBase = () => {
            if (state.layers.base && !state.map.hasLayer(state.layers.base)) state.layers.base.addTo(state.map);
        };
        if (state.stairFloorOverlay) {
            state.map.removeLayer(state.stairFloorOverlay);
            state.stairFloorOverlay = null;
        }
        if (!enabled || !data.floorSvgs) {
            restoreBase();
            return;
        }
        if (!state.map.getPane("stairFloorPane")) {
            const pane = state.map.createPane("stairFloorPane");
            pane.style.zIndex = "260";
            pane.style.pointerEvents = "none";
        }
        const bounds = getBounds(variant.bounds);
        const selected = data.floorSvgs[state.stairFloor] || data.floorSvgs["1F"];
        // 1F is exactly what the satellite tiles show - keep the satellite base there
        // instead of swapping the whole map for the eftarkov floor pack.
        if (state.stairFloor === "1F" && state.baseTileLayer) {
            restoreBase();
            applyMapStyle();
            return;
        }
        // upper / underground floors have no satellite imagery: use the floor pack.
        if (state.layers.base && state.map.hasLayer(state.layers.base)) state.map.removeLayer(state.layers.base);
        state.stairFloorOverlay = L.layerGroup().addTo(state.map);
        const order = selected ? [selected] : [];
        try {
            for (let orderIndex = 0; orderIndex < order.length; orderIndex += 1) {
                const path = order[orderIndex];
                let text = state.stairSvgCache.get(path);
                if (!text) {
                    const response = await fetch(path, { cache: "force-cache" });
                    if (!response.ok) throw new Error(`floor svg ${response.status}`);
                    text = await response.text();
                    state.stairSvgCache.set(path, text);
                }
                if (seq !== state.stairSvgSeq || !state.map) return;
                const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
                const root = parsed.documentElement;
                if (!root || root.nodeName.toLowerCase() !== "svg") throw new Error("floor svg parse");
                const svg = document.importNode(root, true);
                svg.setAttribute("preserveAspectRatio", "none");
                svg.setAttribute("focusable", "false");
                L.svgOverlay(svg, bounds, { opacity: orderIndex === order.length - 1 ? 1 : 0.8, interactive: false, pane: "stairFloorPane" }).addTo(state.stairFloorOverlay);
            }
        } catch (error) {
            if (seq !== state.stairSvgSeq) return;
            if (state.stairFloorOverlay) state.stairFloorOverlay.clearLayers();
            restoreBase();
            toast("楼层地图包加载失败，已恢复原地图。", 2600);
        }
    }

    function applyStairFloor() {
        const dim = state.stairRouteEnabled && state.mode === "tasks" && Boolean(stairMapData()?.stairs?.length);
        document.body.classList.toggle("stair-floor-dim", dim);
        renderStairFloorLayer();
        if (!state.map || !state.layers.points) return;
        state.layers.points.eachLayer((layer) => {
            const el = layer.getElement?.();
            if (!el) return;
            const stop = layer._rrStop;
            const match = !stop || !dim || stop.floor === state.stairFloor;
            el.classList.toggle("is-stair-floor", match);
        });
        if (state.layers.route) {
            state.layers.route.eachLayer((layer) => {
                if (layer.options?.className?.includes("route-path")) {
                    layer.setStyle({ opacity: dim ? 0.32 : 0.96 });
                }
            });
        }
    }

    function formatDistance(meters) {
        if (!Number.isFinite(meters)) {
            return "—";
        }
        if (meters >= 1000) {
            return `${(meters / 1000).toFixed(2)} km`;
        }
        return `${Math.round(meters)} m`;
    }

    function formatMinutes(meters, stops) {
        if (!Number.isFinite(meters)) {
            return "—";
        }
        const seconds = meters / 1.5 + stops * 25;
        const minutes = Math.max(1, Math.round(seconds / 60));
        return `${minutes} min`;
    }

    function hashColor(id) {
        if (!state.taskColors.has(id)) {
            let hash = 0;
            for (let i = 0; i < id.length; i += 1) {
                hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
            }
            state.taskColors.set(id, TASK_COLORS[hash % TASK_COLORS.length]);
        }
        return state.taskColors.get(id);
    }

    function mapLabel(mapKey) {
        const found = state.mapCatalog.find((item) => item.key === mapKey);
        return found ? found.name : MAP_CN[mapKey] || mapKey;
    }

    function mapShort(mapKey) {
        return MAP_SHORT[mapKey] || String(mapKey || "").toUpperCase();
    }

    function traderInfo(traderId) {
        return TRADERS[traderId] || {
            short: "?",
            name: "Trader",
            cn: "商人",
            color: "#9aa89a",
        };
    }

    function loadPrefs() {
        try {
            const raw = localStorage.getItem("trr.prefs");
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === "object" ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function savePrefs() {
        try {
            localStorage.setItem(
                "trr.prefs",
                JSON.stringify({
                    mapKey: state.mapKey,
                    skipOptional: true,
                    loopRoute: false,
                    stairRouteEnabled: state.stairRouteEnabled,
                    fontScale: state.prefs.fontScale || "medium",
                    taskPriorities: state.taskPriorities,
                })
            );
        } catch (error) {
            /* private mode — no problem */
        }
    }

    async function refreshWaitingPath() {
        const el = document.getElementById("waitingPath");
        if (!el) return;
        let folder = "";
        try {
            const info = await window.RR_DESKTOP?.getScreenshotState?.();
            folder = (info && info.folder) || "";
        } catch (error) { /* bridge optional */ }
        if (!folder) {
            const raw = (document.getElementById("shotPath") || {}).textContent || "";
            folder = raw.replace(/^截图路径：/, "").trim();
        }
        el.textContent = folder || "截图目录未设置（点击设置）";
        el.title = folder || "点击选择《逃离塔科夫》截图目录";
    }

    function showWaitingHint() {
        if (!els.waitingHint) return;
        refreshWaitingPath();
        els.waitingHint.hidden = false;
        if (!window.__rrWaitingPoll) {
            window.__rrWaitingPoll = setInterval(() => {
                if (els.waitingHint && !els.waitingHint.hidden) refreshWaitingPath();
            }, 3000);
        }
    }

    function hideWaitingHint() {
        if (els.waitingHint) els.waitingHint.hidden = true;
    }
    window.RR_HIDE_WAIT = hideWaitingHint;

    function toast(message, duration = 2600) {
        els.toast.textContent = message;
        els.toast.classList.add("is-visible");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => els.toast.classList.remove("is-visible"), duration);
    }

    function setBoot(status, percent, tip) {
        if (status) {
            els.bootStatus.textContent = status;
        }
        if (Number.isFinite(percent)) {
            els.bootBar.style.width = `${clamp(percent, 0, 100)}%`;
        }
        if (tip) {
            els.bootTip.textContent = tip;
        }
    }

    function showBootError(message) {
        state.loading = false;
        els.bootStatus.textContent = "数据链接失败";
        els.bootTip.textContent = message;
        els.bootRetry.hidden = false;
        els.bootBar.style.width = "100%";
        els.bootBar.style.background = "var(--red)";
    }

    function hideBoot() {
        els.boot.classList.add("is-hidden");
        setTimeout(() => {
            els.boot.hidden = true;
        }, 650);
    }

    /* ----------------------------------------------------------------------
       Data loading
       ---------------------------------------------------------------------- */

    async function fetchJSON(url, timeout = 50000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: { Accept: "application/json" },
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    }

    async function fetchMapConfigs() {
        for (const url of MAP_CONFIG_URLS) {
            try {
                const payload = await fetchJSON(url, 30000);
                if (Array.isArray(payload) && payload.length) {
                    return payload;
                }
            } catch (error) {
                /* try next mirror */
            }
        }
        throw new Error("地图配置不可用");
    }

    function taskTranslation(task) {
        const zh = state.zh;
        const candidates = [
            zh[`${task.id} name`],
            zh[`${task.id} Name`],
            zh[task.id],
            task.name && !/^[a-f0-9]{24}\s+name$/i.test(task.name) ? task.name : "",
        ];
        return candidates.find(Boolean) || titleFromSlug(task.normalizedName) || "未命名任务";
    }

    function questItemName(id) {
        if (!id) {
            return "";
        }
        const item = state.questItemsById.get(id);
        const zh = state.zh;
        return (
            zh[`${id} Name`] ||
            zh[`${id} name`] ||
            (item && item.name && !/name$/i.test(item.name) ? item.name : "") ||
            "任务物品"
        );
    }

    function objectiveTranslation(objective) {
        const direct = state.zh[objective.id];
        if (direct) {
            return direct;
        }
        if (
            objective.description &&
            !/^[a-f0-9]{24}$/i.test(objective.description) &&
            !/name$/i.test(objective.description)
        ) {
            return objective.description;
        }
        return fallbackObjectiveText(objective);
    }

    function fallbackObjectiveText(objective) {
        const type = OBJECTIVE_LABELS[objective.type] || "完成目标";
        const count = objective.count ? ` ×${objective.count}` : "";
        const targets = Array.isArray(objective.targetNames)
            ? objective.targetNames
                  .map((name) => {
                      if (name === "Any") return "任意目标";
                      if (name === "AnyPmc") return "PMC";
                      if (name === "Scavs") return "Scav";
                      if (name === "PMCs") return "PMC";
                      return name;
                  })
                  .filter(Boolean)
                  .join(" / ")
            : "";
        if (objective.type === "findItem" && Array.isArray(objective.items) && objective.items.length) {
            return `找到目标物品${count}`;
        }
        if (objective.type === "findQuestItem") {
            return `${questItemName(idOf(objective.questItem)) || "任务物品"}${count}`;
        }
        if (objective.type === "extract") {
            return `以指定状态撤离${count}`;
        }
        return `${type}${targets ? `：${targets}` : ""}${count}`;
    }

    function mapNameFromId(mapId) {
        const map = state.mapsById.get(mapId);
        if (map) {
            return map._name;
        }
        const translated = state.mapsZh[`${mapId} Name`];
        return translated || MAP_CN[normalizeMapKey(mapId)] || "未知地图";
    }

    function normalizeMaps(rawMaps, mapsZh) {
        const maps = [];
        const byId = new Map();
        for (const map of Object.values(rawMaps || {})) {
            if (!map || !map.id) {
                continue;
            }
            const normalized = normalizeMapKey(map.normalizedName);
            const translated = mapsZh[`${map.id} Name`] || mapsZh[`${map.id} name`];
            const normalizedMap = {
                id: map.id,
                normalizedName: map.normalizedName,
                name: map.name,
                raidDuration: map.raidDuration,
                players: map.players,
                spawns: map.spawns || [],
                extracts: map.extracts || [],
                _key: normalized,
                _name: translated || MAP_CN[normalized] || titleFromSlug(map.normalizedName),
                _rawName: map.name,
            };
            maps.push(normalizedMap);
            byId.set(map.id, normalizedMap);
        }
        return { maps, byId };
    }

    function normalizeTasks(rawTasks, zh, questItems) {
        const tasks = [];
        const byId = new Map();
        const questItemsById = new Map();

        for (const item of Object.values(questItems || {})) {
            if (item && item.id) {
                questItemsById.set(item.id, item);
            }
        }

        for (const task of Object.values(rawTasks || {})) {
            if (!task || !task.id) {
                continue;
            }
            const trader = traderInfo(idOf(task.trader));
            const objectives = (task.objectives || [])
                .filter(Boolean)
                .map((objective) => {
                    const typeLabel = OBJECTIVE_LABELS[objective.type] || "目标";
                    return {
                        ...objective,
                        _desc: objectiveTranslation(objective),
                        _typeLabel: typeLabel,
                        _count: objective.count ?? null,
                        _optional: Boolean(objective.optional),
                    };
                });

            const normalizedTask = {
                id: task.id,
                name: task.name,
                normalizedName: task.normalizedName,
                description: task.description,
                trader: task.trader,
                map: task.map,
                minPlayerLevel: task.minPlayerLevel,
                factionName: task.factionName,
                kappaRequired: task.kappaRequired,
                lightkeeperRequired: task.lightkeeperRequired,
                taskRequirements: task.taskRequirements || [],
                traderRequirements: task.traderRequirements || [],
                _requirementsText: task._requirementsText || "",
                _notes: task._notes || "",
                failConditions: task.failConditions || [],
                objectives,
                _name: taskTranslation(task),
                _trader: trader,
                _wiki: task.wikiLink || "",
                _mapIds: new Set(),
                _mapKeys: new Set(),
            };

            if (idOf(task.map)) {
                normalizedTask._mapIds.add(idOf(task.map));
            }
            for (const objective of objectives) {
                for (const mapId of objectiveMapIds(objective)) {
                    normalizedTask._mapIds.add(mapId);
                }
            }
            for (const mapId of normalizedTask._mapIds) {
                const map = state.mapsById.get(mapId);
                normalizedTask._mapKeys.add(map ? map._key : normalizeMapKey(mapId));
            }

            tasks.push(normalizedTask);
            byId.set(task.id, normalizedTask);
        }

        return { tasks, byId, questItemsById };
    }

    function objectiveMapIds(objective) {
        const ids = new Set();
        for (const zone of objective.zones || []) {
            if (zone && idOf(zone.map)) {
                ids.add(idOf(zone.map));
            }
        }
        for (const location of objective.possibleLocations || []) {
            if (location && idOf(location.map)) {
                ids.add(idOf(location.map));
            }
        }
        for (const id of objective.maps || []) {
            if (idOf(id)) {
                ids.add(idOf(id));
            }
        }
        return ids;
    }

    function objectiveMapKeys(objective) {
        const keys = new Set();
        for (const id of objectiveMapIds(objective)) {
            const map = state.mapsById.get(id);
            keys.add(map ? map._key : normalizeMapKey(id));
        }
        return keys;
    }

    function getMapConfig(mapKey) {
        const wanted = normalizeMapKey(mapKey);
        return (
            state.mapConfigs.find((config) => {
                if (normalizeMapKey(config.normalizedName) === wanted) {
                    return true;
                }
                return (config.maps || []).some((variant) => {
                    if (normalizeMapKey(variant.key) === wanted) {
                        return true;
                    }
                    return (variant.altMaps || []).some((alt) => normalizeMapKey(alt) === wanted);
                });
            }) || null
        );
    }

    function interactiveVariant(config) {
        if (!config || !Array.isArray(config.maps)) {
            return null;
        }
        return (
            config.maps.find(
                (variant) =>
                    variant.projection === "interactive" &&
                    Array.isArray(variant.bounds) &&
                    (variant.svgPath || variant.tilePath)
            ) ||
            config.maps.find(
                (variant) => Array.isArray(variant.bounds) && (variant.svgPath || variant.tilePath)
            ) ||
            null
        );
    }

    function mapVariants(mapKey) {
        return state.maps.filter((map) => map._key === normalizeMapKey(mapKey));
    }

    function primaryApiMap(mapKey) {
        const variants = mapVariants(mapKey);
        return variants.find((map) => Array.isArray(map.extracts) && map.extracts.length) || variants[0] || null;
    }

    function buildMapCatalog() {
        const list = [];
        const seen = new Set();
        for (const config of state.mapConfigs) {
            const key = normalizeMapKey(config.normalizedName);
            const variant = interactiveVariant(config);
            if (!key || !variant || seen.has(key) || REMOVED_MAP_KEYS.has(key)) {
                continue;
            }
            const apiMap = primaryApiMap(key);
            if (!apiMap) {
                continue;
            }
            list.push({
                key,
                name: apiMap._name || MAP_CN[key] || key,
                short: MAP_SHORT[key] || key.toUpperCase(),
                config,
                variant,
                apiMap,
            });
            seen.add(key);
        }
        if (!list.length) {
            for (const config of state.mapConfigs) {
                const key = normalizeMapKey(config.normalizedName);
                const variant = interactiveVariant(config);
                if (!key || !variant || seen.has(key) || REMOVED_MAP_KEYS.has(key)) {
                    continue;
                }
                list.push({
                    key,
                    name: MAP_CN[key] || key,
                    short: MAP_SHORT[key] || key.toUpperCase(),
                    config,
                    variant,
                    apiMap: primaryApiMap(key),
                });
                seen.add(key);
            }
        }
        list.sort((a, b) => {
            const ai = MAP_ORDER.indexOf(a.key);
            const bi = MAP_ORDER.indexOf(b.key);
            return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.name.localeCompare(b.name);
        });
        return list;
    }

    async function loadBundledData() {
        if (EMBEDDED && EMBEDDED.data) {
            return EMBEDDED.data;
        }
        const response = await fetch("./data/game-data.json", {
            headers: { Accept: "application/json" },
        });
        if (!response.ok) {
            throw new Error(`bundled data HTTP ${response.status}`);
        }
        const payload = await response.json();
        if (!payload || !payload.tasks || !payload.maps || !Array.isArray(payload.configs)) {
            throw new Error("bundled data is incomplete");
        }
        return payload;
    }

    async function loadAllData() {
        state.loading = true;
        setBoot("读取战术档案…", 10, "正在读取随应用打包的任务、地图与出生点数据。");

        let bundled = null;
        try {
            bundled = await loadBundledData();
        } catch (error) {
            console.warn("Bundled data unavailable, falling back to live tarkov.dev APIs.", error);
        }

        let tasksRaw;
        let questItemsRaw;
        let tasksZhRaw;
        let mapsRaw;
        let mapsZhRaw;
        let configsRaw = null;

        if (bundled) {
            tasksRaw = bundled.tasks;
            questItemsRaw = bundled.questItems;
            tasksZhRaw = bundled.tasksZh;
            mapsRaw = bundled.maps;
            mapsZhRaw = bundled.mapsZh;
            configsRaw = bundled.configs;
            setBoot("解码战术档案…", 42, `已载入 ${Object.keys(tasksRaw).length} 个任务与 ${Object.keys(mapsRaw).length} 张地图。`);
        } else {
            setBoot("建立数据链…", 12, "离线档案不可用，正在连接 tarkov.dev 实时数据。");
            const [tasksSettled, zhSettled, mapsSettled, mapsZhSettled] = await Promise.allSettled([
                fetchJSON(`${API_BASE}/tasks`, 120000),
                fetchJSON(`${API_BASE}/tasks_zh`, 60000),
                fetchJSON(`${API_BASE}/maps`, 180000),
                fetchJSON(`${API_BASE}/maps_zh`, 60000),
            ]);

            if (tasksSettled.status === "rejected" || mapsSettled.status === "rejected") {
                const reason =
                    tasksSettled.status === "rejected"
                        ? tasksSettled.reason
                        : mapsSettled.status === "rejected"
                          ? mapsSettled.reason
                          : null;
                throw new Error(`无法读取任务或地图数据${reason ? `（${reason.message || reason}）` : ""}`);
            }

            tasksRaw = tasksSettled.value?.data?.tasks;
            questItemsRaw = tasksSettled.value?.data?.questItems;
            tasksZhRaw = zhSettled.status === "fulfilled" ? zhSettled.value?.data || {} : {};
            mapsRaw = mapsSettled.value?.data?.maps;
            mapsZhRaw = mapsZhSettled.status === "fulfilled" ? mapsZhSettled.value?.data || {} : {};
        }

        setBoot("整理任务目标…", 56, "合并中文任务名与目标描述。");

        state.zh = tasksZhRaw || {};
        state.keyNames = (bundled && bundled.keyNames) || {};
        state.mapsZh = mapsZhRaw || {};
        state.questItemsById = new Map();
        for (const item of Object.values(questItemsRaw || {})) {
            if (item && item.id) {
                state.questItemsById.set(item.id, item);
            }
        }

        const normalizedMaps = normalizeMaps(mapsRaw, state.mapsZh);
        state.maps = normalizedMaps.maps;
        state.mapsById = normalizedMaps.byId;

        const normalizedTasks = normalizeTasks(tasksRaw, state.zh, questItemsRaw);
        state.tasks = normalizedTasks.tasks;
        state.tasksById = normalizedTasks.byId;
        state.questItemsById = normalizedTasks.questItemsById;

        setBoot("读取地图配置…", 74, "加载可缩放地图、出生点与撤离点。");

        try {
            if (Array.isArray(configsRaw) && configsRaw.length) {
                state.mapConfigs = configsRaw;
            } else {
                state.mapConfigs = await fetchMapConfigs();
            }
            state.mapConfigsAvailable = true;
        } catch (error) {
            state.mapConfigs = FALLBACK_MAP_CONFIGS;
            state.mapConfigsAvailable = false;
        }

        try {
            state.seasonData = (EMBEDDED && EMBEDDED.season)
                ? EMBEDDED.season
                : bundled && bundled.season
                    ? bundled.season
                    : await fetchJSON("./data/season-data.json", 30000);
        } catch (error) {
            state.seasonData = null;
        }

        state.mapCatalog = buildMapCatalog();
        if (!state.mapCatalog.length) {
            throw new Error("没有可用的地图配置");
        }

        setBoot("生成战术索引…", 90, "准备出生点、任务目标与撤离点。");

        const preferredMap =
            state.prefs.mapKey && state.mapCatalog.some((item) => item.key === state.prefs.mapKey)
                ? state.prefs.mapKey
                : state.mapCatalog[0].key;

        els.skipOptional.checked = true;
        els.loopRoute.checked = false;
        renderMapChips();
        await selectMap(preferredMap, { preselect: true, initial: true });

        setBoot(
            "就绪",
            100,
            bundled ? "战术档案已载入，可离线使用。" : "数据链已建立。"
        );
        await new Promise((resolve) => setTimeout(resolve, 280));
        hideBoot();
        state.booted = true;
        state.loading = false;

        if (!state.mapConfigsAvailable) {
            toast("地图配置镜像暂不可用，当前仅内置海关地图。", 4200);
        }
    }

    /* ----------------------------------------------------------------------
       Spawns / extracts
       ---------------------------------------------------------------------- */

    function mapCenter(mapKey) {
        const config = getMapConfig(mapKey);
        const variant = interactiveVariant(config);
        if (variant && Array.isArray(variant.bounds)) {
            const [[x1, z1], [x2, z2]] = variant.bounds;
            return { x: (x1 + x2) / 2, z: (z1 + z2) / 2 };
        }
        return { x: 0, z: 0 };
    }

    function labelsForMap(mapKey) {
        const config = getMapConfig(mapKey);
        const variant = interactiveVariant(config);
        return (variant && Array.isArray(variant.labels) ? variant.labels : [])
            .filter((label) => label && Array.isArray(label.position))
            .map((label) => ({
                x: Number(label.position[0]),
                z: Number(label.position[1]),
                text: label.text || "",
            }));
    }

    function landmarkName(text) {
        return LANDMARK_CN[text] || text || "地标";
    }

    function nearestLabel(point, labels) {
        let best = null;
        let bestDistance = Infinity;
        for (const label of labels) {
            const d = Math.hypot(point.x - label.x, point.z - label.z);
            if (d < bestDistance) {
                best = label;
                bestDistance = d;
            }
        }
        return best ? { label: best, distance: bestDistance } : null;
    }

    function clusterPoints(points, radius = 58) {
        const clusters = [];
        for (const point of points) {
            let near = null;
            let nearDistance = Infinity;
            for (const cluster of clusters) {
                const d = Math.hypot(point.x - cluster.x, point.z - cluster.z);
                if (d <= radius && d < nearDistance) {
                    near = cluster;
                    nearDistance = d;
                }
            }
            if (near) {
                near.count += 1;
                near.x = (near.x * (near.count - 1) + point.x) / near.count;
                near.z = (near.z * (near.count - 1) + point.z) / near.count;
                near.y = (near.y * (near.count - 1) + (point.y || 0)) / near.count;
                near.members.push(point);
            } else {
                clusters.push({
                    x: point.x,
                    z: point.z,
                    y: point.y || 0,
                    count: 1,
                    members: [point],
                });
            }
        }
        return clusters;
    }

    const CUSTOM_SPAWNS_KEY = "trr.customSpawns";

    function loadCustomSpawns() {
        try {
            const raw = localStorage.getItem(CUSTOM_SPAWNS_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === "object" ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function persistCustomSpawns() {
        try {
            localStorage.setItem(CUSTOM_SPAWNS_KEY, JSON.stringify(state.customSpawns));
        } catch (error) { /* private mode */ }
    }

    function customSpawnsForMap(mapKey) {
        return (state.customSpawns[mapKey] || []).map((spawn) => ({
            ...spawn,
            custom: true,
            count: 1,
        }));
    }

    function saveCustomSpawnRecord(record) {
        const list = state.customSpawns[state.mapKey] || [];
        const index = list.findIndex((item) => item.id === record.id);
        if (index >= 0) list[index] = record;
        else list.push(record);
        state.customSpawns[state.mapKey] = list;
        persistCustomSpawns();
    }

    function renderCustomSpawnSheet() {
        if (!els.customSpawnList) return;
        const list = state.customSpawns[state.mapKey] || [];
        if (!list.length) {
            els.customSpawnList.innerHTML = '<div class="prep-empty">当前地图还没有自定义出生点。生成路线时在选出生点流程里点地图新增。</div>';
            return;
        }
        els.customSpawnList.innerHTML = list
            .map(
                (spawn) => `<div class="custom-spawn-row" data-custom-id="${escapeHtml(spawn.id)}">
                    <div class="custom-spawn-main">
                        <input class="custom-spawn-name" value="${escapeHtml(spawn.name)}" aria-label="自定义出生点名称">
                        <small>坐标 ${Math.round(spawn.x)} / ${Math.round(spawn.z)} · 只能改名字</small>
                    </div>
                    <div class="custom-spawn-actions">
                        <button class="text-btn" type="button" data-custom-save>保存</button>
                        <button class="text-btn danger" type="button" data-custom-delete>删除</button>
                    </div>
                </div>`
            )
            .join("");
    }

    function updateCustomSpawnInState(record) {
        state.spawns = state.spawns.map((spawn) => (spawn.id === record.id ? { ...spawn, name: record.name } : spawn));
        if (state.selectedSpawnId === record.id) {
            els.spawnName.textContent = record.name;
        }
    }

    function buildSpawns(mapKey) {
        const variants = mapVariants(mapKey);
        const raw = [];
        const seen = new Set();
        for (const map of variants) {
            for (const spawn of map.spawns || []) {
                if (!spawn || !spawn.position) {
                    continue;
                }
                if (Array.isArray(spawn.categories) && !spawn.categories.includes("player")) {
                    continue;
                }
                if (Array.isArray(spawn.sides) && !spawn.sides.some((side) => side === "pmc" || side === "all")) {
                    continue;
                }
                const x = Number(spawn.position.x);
                const z = Number(spawn.position.z);
                if (!Number.isFinite(x) || !Number.isFinite(z)) {
                    continue;
                }
                const dedupeKey = `${roundCoord(x)}:${roundCoord(z)}`;
                if (seen.has(dedupeKey)) {
                    continue;
                }
                seen.add(dedupeKey);
                raw.push({ x, z, y: Number(spawn.position.y) || 0 });
            }
        }

        const labels = labelsForMap(mapKey);
        let clusters = clusterPoints(raw, 58);
        if (clusters.length > 14) {
            clusters = clusters.sort((a, b) => b.count - a.count).slice(0, 14);
        }
        clusters.sort((a, b) => a.x - b.x || a.z - b.z);

        if (!clusters.length) {
            const center = mapCenter(mapKey);
            return [
                {
                    id: "center",
                    x: center.x,
                    z: center.z,
                    y: 0,
                    name: "地图中心",
                    detail: "未获取到出生点刷新数据",
                },
            ];
        }

        return clusters.map((cluster, index) => {
            const letter = String.fromCharCode(65 + index);
            const nearest = nearestLabel(cluster, labels);
            let area = "地图边缘";
            let detail = `${cluster.count} 个玩家刷新点`;
            if (nearest && nearest.distance < 230) {
                area = landmarkName(nearest.label.text);
                detail = `距 ${area} 约 ${Math.round(nearest.distance)}m · ${cluster.count} 个刷新点`;
            } else if (labels.length) {
                detail = `网格 ${Math.round(cluster.x)} / ${Math.round(cluster.z)} · ${cluster.count} 个刷新点`;
            }
            return {
                id: `spawn-${index}`,
                x: cluster.x,
                z: cluster.z,
                y: cluster.y,
                name: `出生点 ${letter} · ${area}`,
                detail,
                count: cluster.count,
            };
        });
    }

    function extractDisplayName(extract) {
        if (!extract) {
            return "撤离点";
        }
        const known = {
            "Lighthouse_pass": "Path to Lighthouse / 通往灯塔",
            "Lighthouse": "Lighthouse / 灯塔",
            "shoreline_secret_heartbeat": "Mountain Bunker / 山间地堡（秘密）",
            "CCP Temporary": "临时指挥所",
        };
        const localized = known[extract.name];
        if (localized) {
            return localized;
        }
        const direct =
            state.mapsZh[extract.name] ||
            state.mapsZh[extract.id] ||
            state.mapsZh[`${extract.name} Name`] ||
            "";
        if (direct) {
            return direct;
        }
        return String(extract.name || extract.id || "撤离点")
            .replace(/^ex_/, "")
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    }

    function extractFactionLabel(faction) {
        if (faction === "pmc") {
            return "PMC";
        }
        if (faction === "scav") {
            return "Scav";
        }
        return "通用";
    }

    function buildExtracts(mapKey) {
        if (state.extractCache.has(mapKey)) {
            return state.extractCache.get(mapKey);
        }
        const extracts = [];
        const seen = new Set();
        for (const map of mapVariants(mapKey)) {
            for (const extract of map.extracts || []) {
                if (!extract || !extract.position) {
                    continue;
                }
                if (extract.faction === "scav") {
                    continue;
                }
                const name = extractDisplayName(extract);

                const dedupeKey = `${name}:${roundCoord(extract.position.x)}:${roundCoord(extract.position.z)}`;
                if (seen.has(dedupeKey)) {
                    continue;
                }
                seen.add(dedupeKey);
                const rule = extractRule(extract);
                extracts.push({
                    ...extract,
                    _displayName: rule.name || name,
                    _condition: rule.cond,
                    _conditional: rule.conditional,
                    _coop: rule.coop,
                    x: Number(extract.position.x),
                    z: Number(extract.position.z),
                    y: Number(extract.position.y) || 0,
                });
            }
        }
        extracts.sort((a, b) => a._displayName.localeCompare(b._displayName, "zh-CN"));
        state.extractCache.set(mapKey, extracts);
        return extracts;
    }

    function findExtract(exitName, mapKey) {
        if (!exitName) {
            return null;
        }
        const extracts = buildExtracts(mapKey);
        return (
            extracts.find((extract) => extract.id === exitName || extract.name === exitName) ||
            extracts.find((extract) => extract._displayName === exitName) ||
            extracts.find((extract) => exitName.includes(extract.name) || extract.name.includes(exitName)) ||
            null
        );
    }

    /* ----------------------------------------------------------------------
       Objective refs
       ---------------------------------------------------------------------- */

    function addPoint(points, seen, point, label, zone) {
        const x = Number(point?.x);
        const z = Number(point?.z);
        if (!Number.isFinite(x) || !Number.isFinite(z)) {
            return;
        }
        const key = `${roundCoord(x)}:${roundCoord(z)}`;
        if (seen.has(key)) {
            return;
        }
        seen.add(key);
        points.push({
            x,
            z,
            y: Number(point.y) || 0,
            label: label || "",
            outline: zone && Array.isArray(zone.outline) ? zone.outline : null,
        });
    }

    function buildObjectiveRef(task, objective, mapKey) {
        const points = [];
        const seen = new Set();

        for (const zone of objective.zones || []) {
            if (!zone || !idOf(zone.map)) {
                continue;
            }
            const zoneMap = state.mapsById.get(idOf(zone.map));
            const zoneKey = zoneMap ? zoneMap._key : normalizeMapKey(idOf(zone.map));
            if (zoneKey !== mapKey) {
                continue;
            }
            const position = zone.position || outlineCenter(zone.outline);
            addPoint(points, seen, position, zone.id || "", zone);
        }

        for (const location of objective.possibleLocations || []) {
            if (!location || !idOf(location.map)) {
                continue;
            }
            const locationMap = state.mapsById.get(idOf(location.map));
            const locationKey = locationMap ? locationMap._key : normalizeMapKey(idOf(location.map));
            if (locationKey !== mapKey) {
                continue;
            }
            (location.positions || []).forEach((position, index) => {
                addPoint(points, seen, position, `可能位置 ${index + 1}`, null);
            });
        }

        if (objective.type === "extract") {
            const extract = findExtract(objective.exitName, mapKey);
            if (extract) {
                addPoint(points, seen, extract.position, extract._displayName, null);
            }
        }

        if (!points.length) {
            return null;
        }

        return {
            task,
            objective,
            mapKey,
            points,
            point: points[0],
            optional: Boolean(objective.optional),
        };
    }

    function outlineCenter(outline) {
        if (!Array.isArray(outline) || !outline.length) {
            return null;
        }
        let x = 0;
        let z = 0;
        for (const point of outline) {
            x += Number(point.x) || 0;
            z += Number(point.z) || 0;
        }
        return { x: x / outline.length, z: z / outline.length, y: 0 };
    }

    function bossTargetsForObjective(objective) {
        const targets = Array.isArray(objective.targetNames) ? objective.targetNames : [];
        const out = [];
        for (const raw of targets) {
            const id = BOSS_ALIASES[raw] || raw;
            if (BOSSES[id] && !out.some((item) => item.id === id)) {
                out.push({ id, ...BOSSES[id] });
            }
        }
        return out;
    }

    function refsForTaskOnMap(task, mapKey) {
        const cacheKey = `${task.id}:${mapKey}`;
        if (state.refsCache.has(cacheKey)) {
            return state.refsCache.get(cacheKey);
        }
        const refs = [];
        for (const objective of task.objectives || []) {
            if (state.excludedObjectives.has(`${task.id}:${objective.id}`)) {
                continue;
            }
            if (!objectiveMapKeys(objective).has(mapKey)) {
                continue;
            }
            const bosses = bossTargetsForObjective(objective).filter((boss) => boss.map === mapKey);
            if (bosses.length) {
                for (const boss of bosses) {
                    for (const [index, point] of boss.points.entries()) {
                        refs.push({
                            task,
                            objective,
                            point: { x: point.x, z: point.z },
                            zone: null,
                            boss: boss.id,
                            bossName: boss.name,
                            bossPoint: point.name,
                            bossIndex: index,
                            bossGroup: `${task.id}:${objective.id}:${boss.id}`,
                        });
                    }
                }
                continue;
            }
            const ref = buildObjectiveRef(task, objective, mapKey);
            if (!ref) {
                continue;
            }
            // A find-item objective can list several possible spawn points.
            // Each point is a separate optional stop so the player can search
            // them in order and mark the item found at one of them.
            if (objective.type === "findQuestItem" && ref.points.length > 1) {
                ref.points.forEach((point, index) => {
                    refs.push({
                        ...ref,
                        point,
                        points: [point],
                        possibleIndex: index,
                        possibleTotal: ref.points.length,
                    });
                });
            } else {
                refs.push(ref);
            }
        }
        state.refsCache.set(cacheKey, refs);
        return refs;
    }

    function refsForTask(task) {
        const byMap = new Map();
        for (const mapKey of task._mapKeys) {
            const refs = refsForTaskOnMap(task, mapKey);
            if (refs.length) {
                byMap.set(mapKey, refs);
            }
        }
        return byMap;
    }

    function refForObjective(objective) {
        const task = state.tasksById.get(state.sheetTaskId) || null;
        for (const mapKey of objectiveMapKeys(objective)) {
            const owner = task || null;
            if (!owner) {
                continue;
            }
            const ref = buildObjectiveRef(owner, objective, mapKey);
            if (ref) {
                return ref;
            }
        }
        return null;
    }

    /* ----------------------------------------------------------------------
       Rendering: map chips, selects
       ---------------------------------------------------------------------- */

    function loadCustomWaypoints() {
        try {
            const raw = localStorage.getItem("trr.customWaypoints");
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === "object" ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function saveCustomWaypoints() {
        try { localStorage.setItem("trr.customWaypoints", JSON.stringify(state.customWaypoints)); } catch (error) { /* ignore */ }
    }

    function currentCustomWaypoints() {
        // custom waypoints removed from this build
        return [];
    }

    function customWaypointRef(point) {
        return {
            task: {
                id: `custom-${point.id}`,
                _name: point.name,
                _mapKeys: new Set([state.mapKey]),
                _trader: { cn: "自定义", short: "C", color: "#f0a84b" },
                objectives: [],
            },
            objective: {
                id: `${point.id}-objective`,
                _desc: "自定义路径点",
                _typeLabel: "自定义",
                _count: 0,
            },
            point: { x: Number(point.x), z: Number(point.z) },
            zone: null,
            keyPickup: false,
            optional: false,
            custom: true,
            priority: Number(point.priority) || 3,
            mapKey: state.mapKey,
        };
    }

    function drawMapLabels() {
        if (!state.map || !state.layers?.labels) return;
        state.layers.labels.clearLayers();
        if (!state.showLabels) return;
        let labels = labelsForMap(state.mapKey);
        if (!labels.length) {
            const group = state.mapConfig;
            const variant = group?.maps?.find((item) => item.key === "customs") || group?.maps?.[0];
            labels = (variant?.labels || [])
                .filter((label) => label && Array.isArray(label.position))
                .map((label) => ({ x: Number(label.position[0]), z: Number(label.position[1]), text: label.text || "" }));
        }
        const seen = new Set();
        labels = labels.filter((label) => {
            const key = `${label.x}:${label.z}:${label.text}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        for (const label of labels) {
            if (!label.text) continue;
            label.text = String(label.text || "").replace(/<[^>]*>/g, "").trim();
            if (!label.text || /[<>]/.test(label.text)) continue;
            const keep = window.RR_LABEL_KEEP && window.RR_LABEL_KEEP[state.mapKey];
            if (keep && !keep.includes(label.text)) continue;
            const hide = window.RR_LABEL_HIDE && window.RR_LABEL_HIDE[state.mapKey];
            if (hide && hide.includes(label.text)) continue;
            const dict = Object.assign({}, window.RR_LABEL_ZH || {}, window.RR_LABEL_ZH_CUSTOM || {});
            label.text = dict[label.text] || landmarkName(label.text);
            L.marker(pointToLatLng({ x: label.x, z: label.z }), {
                icon: L.divIcon({
                    className: "map-label-marker",
                    html: `<span>${escapeHtml(label.text)}</span>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                }),
                interactive: false,
                zIndexOffset: -100,
            }).addTo(state.layers.labels);
        }
    }

    function drawExtractMarkers() {
        const layer = state.layers && state.layers.extracts;
        if (!layer) return;
        layer.clearLayers();
        if (!state.showExtracts) return;
        for (const extract of availableExtracts()) {
            const rule = extractRule(extract);
            const name = extract._displayName || "撤离点";
            const cond = rule.cond || "无条件";
            const html = '<div class="extract-pin"></div>' +
                '<div class="extract-name">' + escapeHtml(name) + '</div>';
            const marker = L.marker(pointToLatLng(extract), {
                icon: L.divIcon({ className: "extract-icon", html, iconSize: [0, 0], iconAnchor: [0, 0] }),
                interactive: true,
                zIndexOffset: 700,
                title: name,
            }).addTo(layer);
            marker.bindTooltip(cond, {
                direction: "top",
                offset: [0, -10],
                className: "extract-tooltip",
                opacity: 1,
            });
            marker.bindPopup('<b>' + escapeHtml(name) + '</b><br>' + escapeHtml(cond), mapPopupOptions());
        }
    }

    function drawBossMarkers() {
        const layer = state.layers && state.layers.bosses;
        if (!layer) return;
        layer.clearLayers();
        if (!state.showBosses) return;
        for (const boss of Object.values(BOSSES)) {
            if (boss.map !== state.mapKey) continue;
            for (const point of boss.points || []) {
                const skull = '<svg viewBox="0 0 24 24"><path d="M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.6 3 5.8V19a2 2 0 0 0 2 2h1v-2h2v2h1a2 2 0 0 0 2-2v-3.2c1.8-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8Zm-3 9a1.6 1.6 0 1 1 0-3.2A1.6 1.6 0 0 1 9 11Zm6 0a1.6 1.6 0 1 1 0-3.2A1.6 1.6 0 0 1 15 11Z"/></svg>';
                const html = '<div class="boss-skull">' + skull + '</div>' +
                    '<div class="boss-name">' + escapeHtml(boss.en || boss.name) + '</div>';
                const marker = L.marker(pointToLatLng(point), {
                    icon: L.divIcon({ className: "boss-icon", html, iconSize: [0, 0], iconAnchor: [0, 0] }),
                    interactive: true,
                    zIndexOffset: 760,
                    title: boss.name,
                }).addTo(layer);
                marker.bindTooltip(boss.en || boss.name, { direction: "top", offset: [0, -9], className: "boss-tooltip" });
            }
        }
    }

    function drawDangerZones(svgDoc, variant) {
        const layer = state.layers && state.layers.zones;
        if (!layer) return;
        layer.clearLayers();
        const box = (svgDoc.documentElement.getAttribute("viewBox") || "").trim().split(/\s+/).map(Number);
        if (box.length < 4 || !box[2] || !box[3]) return;
        const rect = variant.svgBounds || variant.bounds;
        if (!rect) return;
        const [w0, w1] = rect;
        const minX = Math.min(w0[0], w1[0]);
        const maxX = Math.max(w0[0], w1[0]);
        const minZ = Math.min(w0[1], w1[1]);
        const maxZ = Math.max(w0[1], w1[1]);
        const all = [...svgDoc.querySelectorAll('[class*="danger"]')];
        if (!all.length) return;
        const roots = all.filter((node) => !all.some((other) => other !== node && other.contains(node)));
        const ns = "http://www.w3.org/2000/svg";
        const probe = document.createElementNS(ns, "svg");
        probe.setAttribute("viewBox", box.join(" "));
        probe.setAttribute("preserveAspectRatio", "none");
        probe.style.cssText = `position:absolute;left:-99999px;top:-99999px;width:${box[2]}px;height:${box[3]}px;visibility:hidden`;
        document.body.appendChild(probe);
        const toWorld = (pt) => {
            const x = minX + (pt.x / box[2]) * (maxX - minX);
            const z = minZ + (pt.y / box[3]) * (maxZ - minZ);
            return pointToLatLng({ x, z });
        };
        try {
            for (const node of roots) {
                probe.appendChild(document.importNode(node, true));
            }
            const shapes = [...probe.querySelectorAll("path,polygon,rect")];
            for (const shape of shapes) {
                let points = [];
                try {
                    if (shape.tagName.toLowerCase() === "path") {
                        const len = shape.getTotalLength();
                        if (!len) continue;
                        const step = Math.max(4, len / 120);
                        const ctm = shape.getCTM();
                        for (let t = 0; t <= len; t += step) {
                            const pt = shape.getPointAtLength(t);
                            const q = new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
                            points.push(toWorld(q));
                        }
                    } else if (shape.tagName.toLowerCase() === "polygon") {
                        const raw = (shape.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number);
                        const ctm = shape.getCTM();
                        for (let i = 0; i + 1 < raw.length; i += 2) {
                            const q = new DOMPoint(raw[i], raw[i + 1]).matrixTransform(ctm);
                            points.push(toWorld(q));
                        }
                    } else {
                        const x = Number(shape.getAttribute("x") || 0);
                        const y = Number(shape.getAttribute("y") || 0);
                        const w = Number(shape.getAttribute("width") || 0);
                        const h = Number(shape.getAttribute("height") || 0);
                        const ctm = shape.getCTM();
                        for (const [px, py] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
                            const q = new DOMPoint(px, py).matrixTransform(ctm);
                            points.push(toWorld(q));
                        }
                    }
                } catch (error) {
                    points = [];
                }
                if (points.length < 3) continue;
                L.polygon(points, {
                    color: "#ff4d4d",
                    weight: 1,
                    opacity: 0.85,
                    fillColor: "#ff4d4d",
                    fillOpacity: 0.16,
                    dashArray: "4 3",
                    interactive: false,
                    className: "danger-zone",
                }).addTo(layer);
            }
        } finally {
            probe.remove();
        }
    }

    function drawCustomWaypoints() {
        if (!state.map || !state.layers?.custom) return;
        state.layers.custom.clearLayers();
        for (const point of currentCustomWaypoints()) {
            L.circleMarker([Number(point.z), Number(point.x)], {
                radius: 7,
                color: "#f0a84b",
                weight: 2,
                fillColor: "#f0a84b",
                fillOpacity: 0.15,
                interactive: false,
            })
                .bindTooltip(point.name, {
                    permanent: true,
                    direction: "top",
                    offset: [0, -5],
                    className: "custom-waypoint-tooltip",
                })
                .addTo(state.layers.custom);
        }
    }

    function renderCustomWaypoints() {
        if (!els.customWaypointList) return;
        const points = currentCustomWaypoints();
        if (!points.length) {
            els.customWaypointList.innerHTML = '<div class="custom-waypoint-empty">还没有自定义路径点；加入后会像任务点一样参与路线排序。</div>';
            return;
        }
        els.customWaypointList.innerHTML = points.map((point) => `<div class="custom-waypoint-item">
            <button class="custom-waypoint-name" type="button" data-custom-focus="${escapeHtml(point.id)}">${escapeHtml(point.name)}</button>
            <div class="custom-waypoint-priority">
                ${[1, 2, 3].map((p) => `<button type="button" class="${Number(point.priority) === p ? "is-active" : ""}" data-custom-priority="${p}" data-custom-id="${escapeHtml(point.id)}">P${p}</button>`).join("")}
            </div>
            <button class="custom-waypoint-remove" type="button" data-custom-remove="${escapeHtml(point.id)}" aria-label="删除 ${escapeHtml(point.name)}">×</button>
        </div>`).join("");
    }

    function updateMapScrollRange() {
        if (!els.mapChips || !els.mapScrollRange) return;
        const max = Math.max(0, els.mapChips.scrollWidth - els.mapChips.clientWidth);
        els.mapScrollRange.max = "1000";
        els.mapScrollRange.value = max ? String(Math.round(els.mapChips.scrollLeft / max * 1000)) : "0";
        els.mapScrollRange.disabled = max <= 0;
    }

    function beginCustomWaypointPick() {
        if (!state.map) {
            toast("地图还没有加载完成。", 2400);
            return;
        }
        state.customWaypointPick = true;
        state.map.getContainer().style.cursor = "crosshair";
        toast("点地图上的位置，加入自定义路径点。", 2800);
    }

    function addCustomWaypoint(x, z) {
        return;
        if (!state.map) return;
        const list = currentCustomWaypoints().slice();
        const point = {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: `自定义点 ${list.length + 1}`,
            x: Number(x),
            z: Number(z),
            priority: 3,
        };
        list.push(point);
        state.customWaypoints[state.mapKey] = list;
        state.customWaypointPick = false;
        state.map.getContainer().style.cursor = "";
        saveCustomWaypoints();
        state.route = null;
        drawRoute();
        drawCustomWaypoints();
        renderCustomWaypoints();
        renderRoutePanel();
        updateSelectedSummary();
        toast(`已加入 ${point.name}，P3；可在任务下方改优先级。`, 2800);
    }

    function removeCustomWaypoint(id) {
        state.customWaypoints[state.mapKey] = currentCustomWaypoints().filter((point) => point.id !== id);
        saveCustomWaypoints();
        state.route = null;
        drawRoute();
        drawCustomWaypoints();
        renderCustomWaypoints();
        renderRoutePanel();
        updateSelectedSummary();
    }

    function setCustomWaypointPriority(id, priority) {
        const point = currentCustomWaypoints().find((item) => item.id === id);
        if (!point) return;
        point.priority = Number(priority) || 3;
        saveCustomWaypoints();
        renderCustomWaypoints();
        if (state.route) makeRoute({ includeKeys: state.includeKeyRoute });
    }

    function focusCustomWaypoint(id) {
        const point = currentCustomWaypoints().find((item) => item.id === id);
        if (point) focusPoint({ x: point.x, z: point.z });
    }

    function renderMapChips() {
        els.mapChips.innerHTML = state.mapCatalog
            .map((item) => {
                const active = item.key === state.mapKey ? " is-active" : "";
                return `<button class="map-chip${active}" type="button" data-map="${escapeHtml(item.key)}" aria-pressed="${item.key === state.mapKey}">
                    <b>${escapeHtml(item.name)}</b>
                    <small>${escapeHtml(item.short)}</small>
                </button>`;
            })
            .join("");
        els.mapCount.textContent = `${state.mapCatalog.length} 张地图`;
        if (els.mapChips && els.mapChips.offsetParent) requestAnimationFrame(updateMapScrollRange);
        const activeChip = $(".map-chip.is-active", els.mapChips);
        if (activeChip) {
            // Only scroll the horizontal chip rail. scrollIntoView(block: "nearest")
            // also dragged the whole plan panel down on phones, hiding the intro.
            const target = activeChip.offsetLeft - (els.mapChips.clientWidth - activeChip.offsetWidth) / 2;
            els.mapChips.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
        }
    }

    function requiredExtractTokens() {
        const tokens = new Set();
        for (const task of selectedCurrentTasks()) {
            for (const objective of task.objectives || []) {
                if (objective.exitName) {
                    tokens.add(String(objective.exitName));
                }
            }
        }
        return tokens;
    }

    function extractRule(extract) {
        const rules = window.RR_EXTRACT_RULES || {};
        const raw = rules[extract && extract.name] || rules[extract && extract.id] || {};
        const rawName = `${(extract && extract.name) || ""} ${(extract && extract.id) || ""}`;
        const coop = raw.coop === true || /coop|co-op|cooperation/i.test(rawName);
        const cond = typeof raw.cond === "string" ? raw.cond : "";
        return { name: raw.name || "", cond, coop, conditional: raw.conditional === true || coop || Boolean(cond) };
    }

    function extractOptionId(extract) {
        return `${extract._displayName}:${roundCoord(extract.x)}:${roundCoord(extract.z)}`;
    }

    function defaultExtractId(list) {
        const usable = (list || []).filter((extract) => !extractRule(extract).coop);
        const free = usable.find((extract) => !extractRule(extract).conditional);
        const pick = free || usable[0];
        return pick ? extractOptionId(pick) : null;
    }

    function isConditionalExtract(extract) {
        if (!extract) {
            return false;
        }
        if (extract.transferItem) {
            return true;
        }
        const raw = `${extract.id || ""} ${extract.name || ""} ${extract._displayName || ""}`.toLowerCase();
        return /coop|co-op|flare|signal|smoke|train|paid|switch|electric|d2|scav_coop/.test(raw);
    }

    function extractRequiredByTask(extract, tokens) {
        for (const token of tokens) {
            const raw = String(token).toLowerCase();
            if (
                raw === String(extract.id || "").toLowerCase() ||
                raw === String(extract.name || "").toLowerCase() ||
                raw === String(extract._displayName || "").toLowerCase() ||
                raw.includes(String(extract._displayName || "").toLowerCase()) ||
                String(extract.name || "").toLowerCase().includes(raw)
            ) {
                return true;
            }
        }
        return false;
    }

    function availableExtracts() {
        const tokens = requiredExtractTokens();
        return state.extracts.filter((extract) => !extractRule(extract).coop);
    }
    function renderSelects() {
        const placeholder = '<option value="">未选择出生点</option>';
        els.spawnSelect.innerHTML = placeholder + state.spawns
            .map(
                (spawn) =>
                    `<option value="${escapeHtml(spawn.id)}">${escapeHtml(spawn.name)} — ${escapeHtml(spawn.detail)}</option>`
            )
            .join("");
        if (!state.spawns.length) {
            els.spawnSelect.innerHTML = '<option value="">暂无出生点数据</option>';
            els.spawnHint.textContent = "无数据";
            els.spawnName.textContent = "暂无出生点";
            els.spawnDetail.textContent = "当前地图没有出生点数据";
        } else if (state.allowEmptySpawn && !state.selectedSpawnId) {
            els.spawnSelect.value = "";
            els.spawnHint.textContent = "点地图选点";
            els.spawnName.textContent = "未选择出生点";
            els.spawnDetail.textContent = "在地图上点一个出生区域，或从列表选择";
        } else {
            const selected =
                state.spawns.find((spawn) => spawn.id === state.selectedSpawnId) || state.spawns[0];
            state.selectedSpawnId = selected.id;
            els.spawnSelect.value = selected.id;
            els.spawnHint.textContent = "点地图选点";
            els.spawnName.textContent = selected.name;
            els.spawnDetail.textContent = selected.detail;
        }

        const extractOptions = ['<option value="">不指定 · 自动靠近最后一个目标</option>'].concat(
            availableExtracts().map((extract) => {
                const cond = extractRule(extract).cond;
                return `<option value="${escapeHtml(extractOptionId(extract))}">${escapeHtml(extract._displayName)}${cond ? " · " + escapeHtml(cond) : ""}</option>`;
            })
        );
        els.extractSelect.innerHTML = extractOptions.join("");
        if (state.selectedExtractId) {
            const option = Array.from(els.extractSelect.options).find((item) => item.value === state.selectedExtractId);
            if (option) {
                els.extractSelect.value = state.selectedExtractId;
            } else {
                state.selectedExtractId = null;
                els.extractSelect.value = "";
            }
        } else {
            els.extractSelect.value = "";
        }
        renderExtractMenu();
    }

    function renderExtractMenu() {
        if (!els.extractMenu) return;
        const rows = ['<button type="button" class="extract-option' + (state.selectedExtractId ? "" : " is-selected") + '" data-value=""><span>不指定 · 自动靠近最后一个目标</span></button>'];
        for (const extract of availableExtracts()) {
            const rule = extractRule(extract);
            const id = extractOptionId(extract);
            const selected = state.selectedExtractId === id ? " is-selected" : "";
            rows.push('<button type="button" class="extract-option' + selected + '" data-value="' + escapeHtml(id) + '">' +
                '<span>' + escapeHtml(extract._displayName) + '</span>' +
                (rule.cond ? '<em class="extract-cond">' + escapeHtml(rule.cond) + '</em>' : "") +
                '</button>');
        }
        els.extractMenu.innerHTML = rows.join("");
        updateExtractTrigger();
    }

    function updateExtractTrigger() {
        if (!els.extractTriggerName) return;
        const extract = selectedExtract();
        if (!extract) {
            els.extractTriggerName.textContent = "不指定 · 自动靠近最后一个目标";
            return;
        }
        const rule = extractRule(extract);
        els.extractTriggerName.innerHTML = escapeHtml(extract._displayName) +
            (rule.cond ? ' <em class="extract-cond">' + escapeHtml(rule.cond) + '</em>' : "");
    }

    function updateExtractCondition() {
        updateExtractTrigger();
    }

    const SEASON_LAYERED_MAPS = new Set(["the-lab", "reserve"]);
    const SEASON_START_FLOOR = { "the-lab": "1F", reserve: "1F" };

    function seasonForMap(mapKey) {
        return state.seasonData && state.seasonData.maps ? state.seasonData.maps[mapKey] || null : null;
    }
    function seasonIsLayered(mapKey = state.mapKey) {
        return SEASON_LAYERED_MAPS.has(mapKey);
    }

﻿    const FLOOR_CN = {
        "Ground Level": "1楼",
        "Ground_Level": "1楼",
        "Ground Floor": "1楼",
        "Ground_Floor": "1楼",
        "Surface": "1楼",
        "1st Floor": "1楼",
        "2nd Floor": "2楼",
        "Second Level": "2楼",
        "2F": "2楼",
        "3rd Floor": "3楼",
        "Third Level": "3楼",
        "4th Floor": "4楼",
        "Fifth Floor": "5楼",
        "5th Floor": "5楼",
        "Underground": "地下",
        "Tunnels": "地下",
        "Bunkers": "地下",
        "Technical": "地下",
    };

    function seasonFloorKey(label) {
        if (label === "地下") return "B1";
        if (label === "2楼") return "2F";
        if (label === "3楼") return "3F";
        if (label === "4楼") return "4F";
        if (label === "5楼") return "5F";
        return "1F";
    }

    function seasonBoundsRects(node, out) {
        if (!Array.isArray(node)) return;
        if (
            node.length >= 2 &&
            Array.isArray(node[0]) &&
            Array.isArray(node[1]) &&
            node[0].length >= 2 &&
            node[1].length >= 2 &&
            typeof node[0][0] === "number" &&
            typeof node[0][1] === "number" &&
            typeof node[1][0] === "number" &&
            typeof node[1][1] === "number"
        ) {
            out.push(node);
            return;
        }
        for (const child of node) seasonBoundsRects(child, out);
    }

    function seasonPointInBounds(spot, bounds) {
        if (!Array.isArray(bounds) || !bounds.length) return true;
        const rects = [];
        seasonBoundsRects(bounds, rects);
        if (!rects.length) return true;
        return rects.some((rect) => {
            const [a, b] = rect;
            const minX = Math.min(Number(a[0]), Number(b[0]));
            const maxX = Math.max(Number(a[0]), Number(b[0]));
            const minZ = Math.min(Number(a[1]), Number(b[1]));
            const maxZ = Math.max(Number(a[1]), Number(b[1]));
            return spot.x >= minX && spot.x <= maxX && spot.z >= minZ && spot.z <= maxZ;
        });
    }

﻿    function seasonMatchingRect(spot, bounds) {
        if (!Array.isArray(bounds) || !bounds.length) return null;
        const rects = [];
        seasonBoundsRects(bounds, rects);
        for (const rect of rects) {
            const [a, b] = rect;
            const minX = Math.min(Number(a[0]), Number(b[0]));
            const maxX = Math.max(Number(a[0]), Number(b[0]));
            const minZ = Math.min(Number(a[1]), Number(b[1]));
            const maxZ = Math.max(Number(a[1]), Number(b[1]));
            if (spot.x >= minX && spot.x <= maxX && spot.z >= minZ && spot.z <= maxZ) {
                return rect;
            }
        }
        return null;
    }

    function seasonRectDistance(spot, rect) {
        const [a, b] = rect;
        const minX = Math.min(Number(a[0]), Number(b[0]));
        const maxX = Math.max(Number(a[0]), Number(b[0]));
        const minZ = Math.min(Number(a[1]), Number(b[1]));
        const maxZ = Math.max(Number(a[1]), Number(b[1]));
        const dx = spot.x < minX ? minX - spot.x : spot.x > maxX ? spot.x - maxX : 0;
        const dz = spot.z < minZ ? minZ - spot.z : spot.z > maxZ ? spot.z - maxZ : 0;
        return Math.hypot(dx, dz);
    }

    function seasonNearestArea(spot) {
        const variant = interactiveVariant(state.mapConfig);
        const layers = variant?.layers || [];
        const includeUnderground = Number(spot.y) < -2;
        let best = null;
        for (const layer of layers) {
            const isUnderground = /bunkers|underground|tunnels|technical/i.test(layer.name);
            if (isUnderground && !includeUnderground) continue;
            for (const extent of layer.extents || []) {
                const rects = [];
                seasonBoundsRects(extent.bounds, rects);
                for (const rect of rects) {
                    const area = rect[2] || layer.name;
                    const distance = seasonRectDistance(spot, rect);
                    if (!best || distance < best.distance) {
                        best = { area, distance };
                    }
                }
            }
        }
        return best?.area || "";
    }

    function seasonAreaFloorInfo(spot, area) {
        const variant = interactiveVariant(state.mapConfig);
        const layers = variant?.layers || [];
        let best = null;
        for (const layer of layers) {
            for (const extent of layer.extents || []) {
                const rects = [];
                seasonBoundsRects(extent.bounds, rects);
                const matchesArea = rects.some((rect) => (rect[2] || layer.name) === area) || layer.name === area;
                if (!matchesArea) continue;
                const range = extent.height;
                if (!Array.isArray(range)) continue;
                const y = Number(spot.y);
                const distance = y < range[0] ? range[0] - y : y > range[1] ? y - range[1] : 0;
                if (!best || distance < best.distance) {
                    best = { name: layer.name, distance };
                }
            }
        }
        if (!best) return null;
        const label = FLOOR_CN[best.name] || (best.name ? best.name.replace(/ Floor$/i, "楼") : "1楼");
        return { key: seasonFloorKey(label), label, rawName: best.name };
    }

    function seasonBuildingLabel(area) {
        const names = {
            pawns: "Pawns 楼",
            "black bishop": "黑主教楼",
            "white bishop": "白主教楼",
            "white king": "白王楼",
            knights: "骑士楼",
            dome: "圆顶",
            "dome tunnels": "圆顶通道",
            "train depot": "火车站",
            towers: "哨塔",
            "scav lands": "Scav 营地",
            "checkpoint fence tower": "检查站哨塔",
            "command bunkers": "指挥地堡",
            D2: "D2 地堡",
            "storage bunker": "储备地堡",
            "E1 bunkers": "E1 地堡",
            "bunker hermetic door bunkers": "密封门地堡",
            bunkers: "地堡",
        };
        return names[area] || area || "地面";
    }

    function seasonFloorInfo(spot) {
        const variant = interactiveVariant(state.mapConfig);
        const layers = variant?.layers || [];
        const matches = [];
        layers.forEach((layer, layerIndex) => {
            const extents = layer.extents || [];
            extents.forEach((extent) => {
                const range = extent.height;
                if (!Array.isArray(range) || range.length < 2) return;
                const y = Number(spot.y);
                if (y < Number(range[0]) || y > Number(range[1])) return;
                const rect = seasonMatchingRect(spot, extent.bounds);
                if (Array.isArray(extent.bounds) && extent.bounds.length && !rect) return;
                const area = rect?.[2] || layer.name;
                const areaSize = rect
                    ? Math.abs(Number(rect[1][0]) - Number(rect[0][0])) * Math.abs(Number(rect[1][1]) - Number(rect[0][1]))
                    : Number.POSITIVE_INFINITY;
                const width = Math.abs(Number(range[1]) - Number(range[0]));
                matches.push({ name: layer.name, area, areaSize, width, layerIndex });
            });
        });
        matches.sort((a, b) => a.areaSize - b.areaSize || a.width - b.width || a.layerIndex - b.layerIndex);
        if (matches.length) {
            const match = matches[0];
            const label = FLOOR_CN[match.name] || (match.name ? match.name.replace(/ Floor$/i, "楼") : "1楼");
            return { key: seasonFloorKey(label), label, rawName: match.name, area: match.area };
        }
        const area = seasonNearestArea(spot);
        const alt = seasonAreaFloorInfo(spot, area);
        if (alt && (Number(spot.y) > 3 || alt.label === "地下")) return { ...alt, area };
        return { key: "1F", label: "1楼", rawName: "", area };
    }

    function seasonLayerByName(name) {
        const variant = interactiveVariant(state.mapConfig);
        return (variant?.layers || []).find((layer) => layer.name === name) || null;
    }

    function seasonTileLayer(path, variant, extra = {}) {
        return L.tileLayer(path, {
            tileSize: variant?.tileSize || 256,
            bounds: getBounds(variant?.bounds),
            maxZoom: Math.max(7, variant?.maxZoom || 6),
            maxNativeZoom: variant?.maxZoom || 6,
            className: "map-base-svg",
            ...extra,
        });
    }

    function setSeasonFloorLayer(floorKey) {
        if (state.mode !== "season" || !state.map || !state.layers || !state.layers.base) return;
        if (!seasonIsLayered()) return;
        const variant = interactiveVariant(state.mapConfig);
        if (!variant) return;

        if (state.mapKey === "the-lab") {
            state.layers.base.clearLayers();
            let path = variant.tilePath;
            if (floorKey === "2F") {
                const layer = seasonLayerByName("Second Level");
                path = layer?.tilePath || path;
            } else if (floorKey === "B1") {
                const layer = seasonLayerByName("Technical");
                path = layer?.tilePath || path;
            }
            if (path) seasonTileLayer(path, variant).addTo(state.layers.base);
            return;
        }

        if (state.mapKey === "reserve") {
            const names = {
                "2F": "2nd Floor",
                "3F": "3rd Floor",
                "4F": "4th Floor",
                "5F": "5th Floor",
                B1: "Bunkers",
            };
            const layer = names[floorKey] ? seasonLayerByName(names[floorKey]) : null;
            showMapSvgGroup(floorKey === "B1" ? "Bunkers" : variant.svgLayer);
            if (state.mapFloorOverlay) {
                state.map.removeLayer(state.mapFloorOverlay);
                state.mapFloorOverlay = null;
            }
            if (layer && floorKey !== "B1") {
                if (!state.map.getPane("seasonFloorPane")) {
                    const pane = state.map.createPane("seasonFloorPane");
                    pane.style.zIndex = "450";
                    pane.style.pointerEvents = "none";
                }
                state.mapFloorOverlay = L.layerGroup().addTo(state.map);
                seasonTileLayer(layer.tilePath, variant, { opacity: 1, pane: "seasonFloorPane" }).addTo(state.mapFloorOverlay);
            }
        }
    }
    function seasonSelectedTypes() {
        return Array.from(state.seasonTypes);
    }

    function seasonVisibleSpots() {
        const season = seasonForMap(state.mapKey);
        return season ? season.spots.filter((spot) => state.seasonTypes.has(spot.type)) : [];
    }

    function seasonTypeInfo(season, typeId) {
        return (season.types || []).find((type) => type.id === typeId) || {
            id: typeId,
            name: typeId,
            color: "#f0a84b",
        };
    }

    function renderSeasonFields() {
        const season = seasonForMap(state.mapKey);
        if (!season) {
            els.seasonTypeChips.innerHTML = '<span class="season-hint">这张地图没有赛季文件数据。</span>';
            els.seasonPerRaid.textContent = "无数据";
            return;
        }
        if (!state.seasonTypes.size) {
            state.seasonTypes = new Set(season.types.map((type) => type.id));
        }
        els.seasonTypeChips.innerHTML = season.types
            .map((type) => {
                const active = state.seasonTypes.has(type.id);
                const count = season.spots.filter((spot) => spot.type === type.id).length;
                return `<button class="season-type-chip${active ? " is-active" : ""}" type="button"
                    data-season-type="${escapeHtml(type.id)}" style="--type-color:${escapeHtml(type.color)}">
                    <i></i><span>${escapeHtml(type.name)}</span><small>${count} 点 · 每局 ${type.perRaid}</small>
                </button>`;
            })
            .join("");
        els.seasonPerRaid.textContent = season.types
            .map((type) => `${type.name} 每局 ${type.perRaid}`)
            .join(" · ");
        const layered = seasonIsLayered();
        els.seasonHint.textContent = layered
            ? `已选 ${seasonSelectedTypes().length} 类 · ${seasonVisibleSpots().length} 个刷新点。实验室/储备站会按高度分层规划。`
            : `已选 ${seasonSelectedTypes().length} 类 · ${seasonVisibleSpots().length} 个刷新点。选落点后逐点查看。`;
        els.seasonLandingName.textContent = state.seasonLanding
            ? `落点 ${Math.round(state.seasonLanding.x)} / ${Math.round(state.seasonLanding.z)}`
            : "未选择落点";
        els.seasonLandingDetail.textContent = state.seasonLanding
            ? "已在地图上选定，点地图可重选"
            : "在地图上点一下作为起点";
    }

    function seasonMarkerIcon(spot, label) {
        const season = seasonForMap(state.mapKey);
        const type = seasonTypeInfo(season, spot.type);
        return L.divIcon({
            className: "season-marker-wrap",
            html: `<div class="season-step-marker" style="--type-color:${escapeHtml(type.color)}">${escapeHtml(String(label))}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
        });
    }

    function seasonPopup(spot) {
        const season = seasonForMap(state.mapKey);
        const type = seasonTypeInfo(season, spot.type);
        return `<div class="popup-kicker">${escapeHtml(type.name)} · ${escapeHtml(spot.floorLabel || "1楼")}</div>` +
            `<b>${escapeHtml(spot.name)}</b>` +
            `<div class="popup-objective">网格 ${Math.round(spot.x)} / ${Math.round(spot.z)} · 高度 ${spot.y.toFixed(1)}m</div>`;
    }

    function ensureSeasonLayers() {
        if (!state.map) return false;
        if (!state.seasonLayers || !state.seasonLayers.markers) {
            state.seasonLayers = {
                markers: L.layerGroup().addTo(state.map),
                route: L.layerGroup().addTo(state.map),
            };
        }
        return true;
    }

    function renderSeasonSpots() {
        if (!ensureSeasonLayers()) return;
        const season = seasonForMap(state.mapKey);
        if (!season) return;
        state.seasonLayers.markers.clearLayers();
        state.seasonLayers.route.clearLayers();
        if (state.seasonStepMode) {
            renderSeasonStep();
            return;
        }
        if (state.seasonLanding) {
            L.marker(pointToLatLng(state.seasonLanding), {
                icon: presentMarkerIcon("L", "spawn"),
                zIndexOffset: 1400,
                interactive: false,
            }).addTo(state.seasonLayers.markers);
        }
        els.seasonMapCount.textContent = `${seasonVisibleSpots().length} 个刷新点`;
        els.seasonMapUI.hidden = false;
        els.mapEmptyNote.classList.add("is-hidden");
        els.routeStats.hidden = true;
        renderSeasonFields();
    }

    function renderSeasonStep() {
        if (!state.seasonStepMode || !state.seasonRoute || !state.map) return;
        const stops = state.seasonRoute.stops;
        const index = clamp(state.seasonStepIndex, 0, stops.length - 1);
        const stop = stops[index];
        const previous = index === 0 ? state.seasonRoute.landing : stops[index - 1].spot;
        const season = seasonForMap(state.mapKey);
        const type = seasonTypeInfo(season, stop.spot.type);
        ensureSeasonLayers();
        state.seasonLayers.markers.clearLayers();
        state.seasonLayers.route.clearLayers();

        const points = [pointToLatLng(previous), pointToLatLng(stop.spot)];
        const floorChanged = index > 0 && stop.floor !== stops[index - 1].floor;
        const buildingChanged = index > 0 && (stop.building || "") !== (stops[index - 1].building || "");
        const buildingLabel = stop.buildingLabel || "";
        const previousBuildingLabel = stops[index - 1]?.buildingLabel || "";
        L.polyline(points, {
            color: floorChanged ? "rgba(240,168,75,0.55)" : "rgba(0,0,0,0.62)",
            weight: 8,
            opacity: 0.85,
            interactive: false,
            className: "route-path-shadow",
        }).addTo(state.seasonLayers.route);
        L.polyline(points, {
            color: floorChanged ? "#ffcf6b" : "#ffb347",
            weight: 3.2,
            opacity: 1,
            dashArray: floorChanged ? "2 6" : "7 5",
            interactive: false,
            className: "route-path",
        }).addTo(state.seasonLayers.route);

        L.marker(pointToLatLng(previous), {
            icon: index === 0 ? presentMarkerIcon("L", "spawn") : seasonMarkerIcon(previous, index),
            zIndexOffset: 1300,
            interactive: false,
        }).addTo(state.seasonLayers.markers);
        L.marker(pointToLatLng(stop.spot), {
            icon: seasonMarkerIcon(stop.spot, index + 1),
            zIndexOffset: 1400,
            bubblingMouseEvents: false,
        }).bindPopup(seasonPopup(stop.spot), mapPopupOptions()).addTo(state.seasonLayers.markers);

        setSeasonFloorLayer(stop.floor);
        const floorLabel = stop.floorLabel ? ` · ${stop.floorLabel}` : "";
        const buildingPrefix = buildingLabel ? `${buildingLabel} · ` : "";
        els.presentKicker.textContent = `STEP ${String(index + 1).padStart(2, "0")} / ${String(stops.length).padStart(2, "0")}${floorLabel}${buildingLabel ? ` · ${buildingLabel}` : ""}`;
        els.presentTitle.textContent = `${buildingPrefix}${stop.spot.name} · #${index + 1}`;
        els.presentObjective.textContent = buildingChanged
            ? `${seasonBuildingTransitionHint(stops[index - 1], stop)}，前往 ${buildingLabel} · ${stop.floorLabel} · 网格 ${Math.round(stop.spot.x)} / ${Math.round(stop.spot.z)}`
            : floorChanged
                ? `楼层切换：${stops[index - 1].floorLabel} → ${stop.floorLabel}${seasonTransitionHint(stops[index - 1].floor, stop.floor)} · 网格 ${Math.round(stop.spot.x)} / ${Math.round(stop.spot.z)}`
                : `${stop.floorLabel} · 网格 ${Math.round(stop.spot.x)} / ${Math.round(stop.spot.z)} · 高度 ${stop.spot.y.toFixed(1)}m`;
        els.presentReq.innerHTML = `<b>${escapeHtml(type.name)}</b> · 文件点 ${index + 1}/${stops.length}${buildingLabel ? ` · ${escapeHtml(buildingLabel)}` : ""}${stop.floorLabel ? ` · ${escapeHtml(stop.floorLabel)}` : ""}`;
        els.presentPrev.disabled = index === 0;
        els.presentNext.textContent = index === stops.length - 1 ? "完成" : "下一个文件点";
        els.seasonMapCount.textContent = `STEP ${index + 1} / ${stops.length}`;

        const mapHeight = state.map.getSize().y;
        const topPad = mapHeight < 500 ? 82 : 118;
        const bottomPad = mapHeight < 500 ? 72 : 100;
        state.map.fitBounds(L.latLngBounds(points).pad(0.32), {
            paddingTopLeft: [24, topPad],
            paddingBottomRight: [24, bottomPad],
            maxZoom: 5.5,
            animate: true,
        });
    }

    function startSeasonStep(index = 0) {
        if (!state.seasonRoute || !state.map) return;
        state.seasonStepMode = true;
        state.seasonStepIndex = clamp(index, 0, state.seasonRoute.stops.length - 1);
        closeSheets();
        els.toast.classList.remove("is-visible");
        els.routePresentUI.hidden = false;
        els.seasonMapUI.hidden = true;
        els.stage.classList.add("is-map-fullscreen", "is-route-present");
        setLandscapeMode(true);
        switchTab("route");
        setTimeout(() => {
            if (!state.seasonStepMode) return;
            state.map.invalidateSize();
            renderSeasonStep();
        }, 360);
    }

    function moveSeasonStep(delta) {
        if (!state.seasonStepMode || !state.seasonRoute) return;
        const next = state.seasonStepIndex + delta;
        if (next < 0) return;
        if (next >= state.seasonRoute.stops.length) {
            closeSeasonStep();
            return;
        }
        state.seasonStepIndex = next;
        renderSeasonStep();
    }

    function closeSeasonStep() {
        if (!state.seasonStepMode) return;
        state.seasonStepMode = false;
        els.routePresentUI.hidden = true;
        els.stage.classList.remove("is-route-present", "is-map-fullscreen");
        els.seasonMapUI.hidden = false;
        setLandscapeMode(false);
        if (state.map) {
            state.map.invalidateSize();
            setSeasonFloorLayer("1F");
            renderSeasonSpots();
            fitMap();
        }
        switchTab("route");
    }

    function seasonSetLanding(x, z) {
        const entry = state.mapCatalog.find((item) => item.key === state.mapKey);
        const bounds = entry?.config?.maps?.[0]?.bounds;
        let nx = Number(x);
        let nz = Number(z);
        if (Array.isArray(bounds) && bounds.length === 2) {
            const xs = bounds.map((p) => Number(p[0]));
            const zs = bounds.map((p) => Number(p[1]));
            nx = clamp(nx, Math.min(...xs), Math.max(...xs));
            nz = clamp(nz, Math.min(...zs), Math.max(...zs));
        }
        state.seasonLanding = { x: nx, z: nz };
        state.seasonRoute = null;
        renderSeasonFields();
        renderSeasonSpots();
        makeSeasonRoute();
    }

    function seasonFloorDistance(a, b) {
        return Math.hypot(Number(a.x) - Number(b.x), Number(a.z) - Number(b.z));
    }

    function seasonPermutations(items) {
        if (items.length <= 1) return [items.slice()];
        const result = [];
        for (let i = 0; i < items.length; i += 1) {
            const rest = items.slice(0, i).concat(items.slice(i + 1));
            for (const perm of seasonPermutations(rest)) {
                result.push([items[i], ...perm]);
            }
        }
        return result;
    }

    function seasonBuildingTransitionHint(fromStop, toStop) {
        const from = fromStop.floor;
        const to = toStop.floor;
        if (from === "B1" && to === "B1") return "经地下通道";
        if (from === "B1") return "从地下回到地面";
        if (to === "B1") return "先回到1楼再下地下";
        return "先回到1楼";
    }

    function seasonTransitionHint(fromKey, toKey) {
        const from = seasonFloorLevel(fromKey);
        const to = seasonFloorLevel(toKey);
        if (to < 0 && from > 0) return "（经1楼楼梯下到地下）";
        if (from < 0 && to > 0) return "（经1楼楼梯回到地面）";
        return "";
    }

    function seasonFloorLevel(key) {
        return { B1: -1, "1F": 0, "2F": 1, "3F": 2, "4F": 3, "5F": 4 }[key] ?? 0;
    }

    function seasonBuildingRoute(spots, landing) {
        const groups = new Map();
        for (const spot of spots) {
            const area = spot.area || "地面";
            if (!groups.has(area)) groups.set(area, []);
            groups.get(area).push(spot);
        }
        const groupList = Array.from(groups.entries()).map(([area, list]) => ({
            area,
            label: seasonBuildingLabel(area),
            spots: list,
        }));
        const internalRoute = (group, start) => {
            const floors = new Map();
            for (const spot of group.spots) {
                if (!floors.has(spot.floorKey)) floors.set(spot.floorKey, []);
                floors.get(spot.floorKey).push(spot);
            }
            const keys = Array.from(floors.keys());
            const above = keys.filter((key) => seasonFloorLevel(key) >= 0).sort((a, b) => seasonFloorLevel(a) - seasonFloorLevel(b));
            const below = keys.filter((key) => seasonFloorLevel(key) < 0).sort((a, b) => seasonFloorLevel(a) - seasonFloorLevel(b));
            let current = start;
            let cost = 0;
            const stops = [];
            for (const floor of [...above, ...below]) {
                const refs = floors.get(floor).map((spot) => ({ spot, point: { x: spot.x, z: spot.z } }));
                const ordered = optimizeOrder(current, refs, null);
                for (const ref of ordered) {
                    stops.push({
                        spot: ref.spot,
                        floor,
                        floorLabel: ref.spot.floorLabel,
                        building: group.area,
                        buildingLabel: group.label,
                    });
                    cost += seasonFloorDistance(current, ref.spot);
                    current = ref.spot;
                }
            }
            return { stops, end: current, cost };
        };
        const routeFor = (order) => {
            let current = landing;
            let cost = 0;
            const stops = [];
            for (const group of order) {
                const part = internalRoute(group, current);
                stops.push(...part.stops);
                cost += part.cost;
                current = part.end;
            }
            return { stops, cost };
        };
        let remaining = groupList.slice();
        let current = landing;
        let order = [];
        while (remaining.length) {
            let best = null;
            for (const group of remaining) {
                const part = internalRoute(group, current);
                if (!best || part.cost < best.cost) best = { group, part };
            }
            order.push(best.group);
            current = best.part.end;
            remaining = remaining.filter((group) => group !== best.group);
        }
        let bestRoute = routeFor(order);
        let improved = true;
        let guard = 0;
        while (improved && guard < 30) {
            improved = false;
            guard += 1;
            for (let i = 0; i < order.length - 1; i += 1) {
                for (let j = i + 1; j < order.length; j += 1) {
                    const candidate = order.slice(0, i).concat(order.slice(i, j + 1).reverse(), order.slice(j + 1));
                    const route = routeFor(candidate);
                    if (route.cost + 0.01 < bestRoute.cost) {
                        order = candidate;
                        bestRoute = route;
                        improved = true;
                    }
                }
            }
        }
        return {
            stops: bestRoute.stops,
            floors: [...new Set(bestRoute.stops.map((stop) => stop.floorLabel))],
            layered: true,
        };
    }

    function seasonRouteForSpots(spots, landing) {
        const layered = seasonIsLayered();
        const decorated = spots.map((spot) => {
            const info = seasonFloorInfo(spot);
            return { ...spot, floorKey: info.key, floorLabel: info.label, area: info.area || "地面" };
        });
        if (!layered) {
            const refs = decorated.map((spot) => ({ spot, point: { x: spot.x, z: spot.z } }));
            const ordered = optimizeOrder(landing, refs, null);
            const labels = [...new Set(ordered.map((ref) => ref.spot.floorLabel))];
            return {
                stops: ordered.map((ref) => ({
                    spot: ref.spot,
                    floor: ref.spot.floorKey,
                    floorLabel: ref.spot.floorLabel,
                })),
                floors: labels,
                layered: false,
            };
        }
        if (state.mapKey === "reserve") {
            return seasonBuildingRoute(decorated, landing);
        }
        const groups = new Map();
        for (const spot of decorated) {
            if (!groups.has(spot.floorKey)) groups.set(spot.floorKey, []);
            groups.get(spot.floorKey).push(spot);
        }
        const floorKeys = Array.from(groups.keys());
        const preferred = SEASON_START_FLOOR[state.mapKey];
        const startFloor = groups.has(preferred) ? preferred : floorKeys.slice().sort((a, b) => Math.abs(seasonFloorLevel(a)) - Math.abs(seasonFloorLevel(b)))[0];
        const startLevel = seasonFloorLevel(startFloor);
        const above = floorKeys.filter((key) => seasonFloorLevel(key) > startLevel).sort((a, b) => seasonFloorLevel(a) - seasonFloorLevel(b));
        const below = floorKeys.filter((key) => seasonFloorLevel(key) < startLevel).sort((a, b) => seasonFloorLevel(b) - seasonFloorLevel(a));
        // Ground floor first, then ascend one floor at a time, and finish underground.
        // This avoids the old "1F -> B1 -> 2F" zig-zag.
        const order = [startFloor, ...above, ...below];
        const stops = [];
        let current = landing;
        for (const floor of order) {
            const refs = groups.get(floor).map((spot) => ({ spot, point: { x: spot.x, z: spot.z } }));
            const ordered = optimizeOrder(current, refs, null);
            for (const ref of ordered) {
                stops.push({ spot: ref.spot, floor, floorLabel: ref.spot.floorLabel });
                current = ref.spot;
            }
        }
        return {
            stops,
            floors: order.map((floor) => groups.get(floor)[0].floorLabel),
            layered: true,
        };
    }

    function makeSeasonRoute() {
        if (state.mode !== "season") return;
        const season = seasonForMap(state.mapKey);
        if (!season) {
            toast("当前地图没有赛季文件数据。");
            return;
        }
        if (!state.seasonLanding) {
            toast("先在图上点一下作为落点。");
            return;
        }
        const spots = seasonVisibleSpots();
        if (!spots.length) {
            toast("至少选择一种文件。");
            return;
        }
        const plan = seasonRouteForSpots(spots, state.seasonLanding);
        state.seasonRoute = {
            landing: { ...state.seasonLanding },
            stops: plan.stops,
            floors: plan.floors,
            layered: plan.layered,
            types: Array.from(state.seasonTypes),
        };
        renderSeasonRoutePanel();
        updateSelectedSummary();
        toast(`文件路线已生成：${plan.stops.length} 个刷新点${plan.layered ? "，按楼层逐点查看" : "，逐点查看"}。`, 2600);
        startSeasonStep(0);
    }

    function renderSeasonRoutePanel() {
        const season = seasonForMap(state.mapKey);
        if (!season || !state.seasonRoute) {
            els.routeContent.innerHTML = `<div class="empty-state">
                <span class="empty-icon">⌁</span>
                <strong>还没有文件路线</strong>
                <p>选文件种类 → 在图上点落点 → 自动生成路线。</p>
            </div>`;
            return;
        }
        const typeNames = state.seasonRoute.types.map((id) => seasonTypeInfo(season, id).name).join(" / ");
        const groupCount = new Set(state.seasonRoute.stops.map((stop) => stop.building || stop.floorLabel)).size;
        const groupLabel = state.mapKey === "reserve" ? "建筑" : "楼层";
        const rows = state.seasonRoute.stops.map((stop, index) => {
            const type = seasonTypeInfo(season, stop.spot.type);
            return `<li class="step-item" data-season-step="${index}" tabindex="0">
                <div class="step-card">
                    <div class="step-card-head">
                        <strong>${escapeHtml(stop.buildingLabel ? `${stop.buildingLabel} · ${stop.spot.name}` : stop.spot.name)}</strong>
                        <span class="step-index">${String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <p class="step-objective">${stop.buildingLabel ? `${escapeHtml(stop.buildingLabel)} · ` : ""}${state.seasonRoute.layered ? `楼层 ${escapeHtml(stop.floorLabel)} · ` : ""}网格 ${Math.round(stop.spot.x)} / ${Math.round(stop.spot.z)} · 高度 ${stop.spot.y.toFixed(1)}m</p>
                    <div class="step-meta"><span class="step-tag" style="color:${escapeHtml(type.color)}">${escapeHtml(type.name)}</span>${stop.buildingLabel ? `<i></i><span>${escapeHtml(stop.buildingLabel)}</span>` : ""}${stop.floorLabel ? `<i></i><span>${escapeHtml(stop.floorLabel)}</span>` : ""}</div>
                    <span class="step-focus">⌖</span>
                </div>
            </li>`;
        }).join("");
        els.routeContent.innerHTML = `<div class="route-summary">
            <div class="route-summary-head">
                <div><h3>${escapeHtml(season.name)} · 文件路线</h3><p>${state.seasonRoute.stops.length} 个刷新点 · ${escapeHtml(typeNames)}</p></div>
                <span class="mini-btn" style="border:0;padding:0;color:var(--dim)">SEASON</span>
            </div>
            <div class="route-kpis">
                <div class="route-kpi"><small>刷新点</small><strong>${state.seasonRoute.stops.length}</strong></div>
                <div class="route-kpi"><small>文件种类</small><strong>${state.seasonRoute.types.length}</strong></div>
                <div class="route-kpi"><small>${groupLabel}</small><strong>${groupCount}</strong></div>
            </div>
        </div>
        <p class="season-route-note">${state.mapKey === "reserve" ? "储备站按建筑分组：先清一栋楼的 1/2/3/4 楼，再下地下，然后走地下/地面到下一栋楼。" : state.seasonRoute.layered ? "实验室按 1楼 → 2楼 → 地下顺序，层内最近点排序。" : "按所有可能刷新点的 2D 最短巡视顺序排列。"} 每局只刷新其中一部分，边走边搜。</p>
        <div class="route-toolbar"><strong>SEQUENCE</strong><small>点击定位地图</small></div>
        <ol class="step-list">${rows}</ol>`;
    }

    function selectSeasonSpot(index) {
        if (!state.seasonRoute?.stops?.[index]) return;
        startSeasonStep(index);
    }

    async function selectSeasonMap(mapKey) {
        if (state.seasonStepMode) closeSeasonStep();
        const entry = state.mapCatalog.find((item) => item.key === mapKey);
        if (!entry) return false;
        const season = seasonForMap(entry.key);
        if (!season) {
            toast("这张地图暂时没有赛季文件数据。", 2600);
            return false;
        }
        if (state.routePresentMode) closeRoutePresentation();
        if (state.spawnPickMode) closeSpawnPicker();
        closeSheets();
        state.mapKey = entry.key;
        state.apiMap = entry.apiMap;
        state.mapConfig = entry.config;
        state.seasonRoute = null;
        state.seasonLanding = null;
        state.seasonTypes = new Set(season.types.map((type) => type.id));
        state.seasonLayers = { markers: null, route: null };
        state.route = null;
        state.currentTasks = tasksForMap(entry.key);
        updateStairControls();
        renderMapChips();
        renderSeasonFields();
        updateStageHeader();
        updateSelectedSummary();
        renderSeasonRoutePanel();
        els.routeStats.hidden = true;
        els.mapEmptyNote.classList.add("is-hidden");
        els.seasonMapUI.hidden = false;
        await mountMap();
        if (!state.map) return false;
        state.seasonLayers = {
            markers: L.layerGroup().addTo(state.map),
            route: L.layerGroup().addTo(state.map),
        };
        state.map.on("click", (event) => {
            if (state.mode === "season" && !state.seasonStepMode && !state.spawnPickMode) {
                seasonSetLanding(event.latlng.lng, event.latlng.lat);
            }
        });
        fitMap();
        setSeasonFloorLayer("1F");
        renderSeasonSpots();
        return true;
    }

    function setMode(mode) {
        mode = "tasks"; // season / locate modes removed in this build
        if (mode === "season" && !state.seasonData) {
            toast("赛季文件数据还没有加载。", 2800);
            return;
        }
        if (state.mode === mode) return;
        if (state.seasonStepMode) closeSeasonStep();
        state.mode = mode;
        document.querySelectorAll(".mode-btn").forEach((button) => {
            button.classList.toggle("is-active", button.dataset.mode === mode);
        });
        const season = mode === "season";
        const locate = mode === "locate";
        document.body.classList.toggle("is-locate-mode", locate);
        document.body.classList.toggle("is-season-mode", season);
        els.stage.classList.toggle("is-season", season);
        els.stage.classList.toggle("is-locate", locate);
        els.taskField.hidden = season || locate;
        els.spawnField.hidden = season || locate;
        els.extractField.hidden = season || locate;
        els.routeOptions.hidden = season || locate;
        els.seasonFields.hidden = !season;
        els.startPresentBtn.hidden = locate;
        els.startPresentBtn.textContent = season ? "逐点查看" : "分步查看";
        const tasksTab = document.querySelector('[data-tab="tasks"]');
        if (tasksTab) tasksTab.hidden = season || locate;
        els.planBtn.hidden = locate;
        if (locate) els.mapEmptyNote.classList.add("is-hidden");
        if (els.locateStartBtn) els.locateStartBtn.hidden = !locate;
        els.planBtnLabel.textContent = season ? "生成文件路线" : "生成行动路线";
        els.introTitle.innerHTML = locate
            ? "截一张图，<br><em>看见你在哪。</em>"
            : season
                ? "把这一圈，<br><em>搜成一条线。</em>"
                : "把这一局，<br><em>走成一条线。</em>";
        els.introText.textContent = locate
            ? "定位导航只读取截图位置并显示在地图上，不选任务、不排路线。连接截图目录后进图截一张图即可。"
            : season
                ? "选地图和文件种类，在地图上点落点；系统按真实坐标和楼层排出巡视顺序。"
                : "先选地图和任务，再在地图上指定出生区域。系统按目标坐标重新排序，并逐步展示每一段路线。";
        els.routeEyebrow.textContent = locate ? "LOCATE ONLY" : season ? "SEASON FILES" : "ROUTE OUTPUT";
        els.routeHeading.textContent = locate ? "定位导航" : season ? "文件路线" : "行动路线";
        if (season) {
            selectSeasonMap(state.mapKey);
        } else {
            state.seasonRoute = null;
            state.seasonLanding = null;
            els.seasonMapUI.hidden = true;
            selectMap(state.mapKey, { keepTasks: true });
            if (locate) renderRoutePanel();
        }
    }
    function setLandscapeMode(enabled) {
        // v1.7: never force the native Activity orientation.  Forcing landscape
        // on MIUI/ColorOS/One UI produced a rotated letterboxed WebView (black
        // bars and a blank map).  The CSS media query handles wide screens.
        void enabled;
    }
    function spawnPickerIcon(spawn, index, selected) {
        const match = /出生点\s*([A-Z])/.exec(spawn.name || "");
        const letter = match ? match[1] : String.fromCharCode(65 + (index % 26));
        const shortName = String(spawn.name || "出生点").replace(/^出生点\s*[A-Z]\s*·\s*/, "");
        return L.divIcon({
            className: "spawn-pick-wrap",
            html: `<div class="spawn-pick-pin${selected ? " is-selected" : ""}">
                <b>${escapeHtml(letter)}</b>
                <span>${escapeHtml(shortName)}</span>
            </div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
        });
    }

    function drawSpawnPickerPins() {
        if (!state.map || !state.spawnPickLayer) {
            return;
        }
        state.spawnPickLayer.clearLayers();
        state.spawns.forEach((spawn, index) => {
            const selected = state.spawnPickCandidate && state.spawnPickCandidate.id === spawn.id;
            L.marker(pointToLatLng(spawn), {
                icon: spawnPickerIcon(spawn, index, selected),
                zIndexOffset: 1200 + index,
                interactive: false,
                title: spawn.name,
            }).addTo(state.spawnPickLayer);
        });
    }

    function drawSpawnSelection() {
        if (!state.map || !state.spawnPickSelectionLayer) {
            return;
        }
        state.spawnPickSelectionLayer.clearLayers();
        const candidate = state.spawnPickCandidate;
        if (!candidate) {
            return;
        }
        L.circle([candidate.z, candidate.x], {
            radius: 65,
            color: "#c9f25b",
            weight: 1,
            opacity: 0.9,
            fillColor: "#c9f25b",
            fillOpacity: 0.12,
            interactive: false,
        }).addTo(state.spawnPickSelectionLayer);
        L.circleMarker([candidate.z, candidate.x], {
            radius: 6,
            color: "#c9f25b",
            weight: 2,
            fillColor: "#10150c",
            fillOpacity: 1,
            interactive: false,
        }).addTo(state.spawnPickSelectionLayer);
        if (candidate.pickType === "custom") {
            L.marker([candidate.z, candidate.x], {
                icon: spawnPickerIcon(candidate, 0, true),
                zIndexOffset: 1500,
                interactive: false,
            }).addTo(state.spawnPickSelectionLayer);
        }
    }

    function chooseSpawnCandidate(candidate) {
        state.spawnPickCandidate = candidate;
        els.spawnPickLabel.textContent =
            candidate.pickType === "custom"
                ? `${candidate.name} · 自定义位置`
                : `${candidate.name} · ${candidate.detail || "地图出生区域"}`;
        els.spawnPickConfirm.disabled = false;
        drawSpawnPickerPins();
        drawSpawnSelection();
    }

    function pickSpawnAt(latlng) {
        if (!state.spawnPickMode) {
            return;
        }
        const x = Number(latlng.lng);
        const z = Number(latlng.lat);
        let nearest = null;
        let nearestDistance = Infinity;
        for (const spawn of state.spawns) {
            const d = Math.hypot(x - spawn.x, z - spawn.z);
            if (d < nearestDistance) {
                nearest = spawn;
                nearestDistance = d;
            }
        }
        if (nearest && nearestDistance <= 20) {
            chooseSpawnCandidate({
                ...nearest,
                pickType: nearest.custom ? "custom" : "existing",
            });
            return;
        }
        chooseSpawnCandidate({
            id: `custom-${Date.now()}`,
            x,
            z,
            y: 0,
            name: `自定义出生点 ${Math.round(x)} / ${Math.round(z)}`,
            detail: "地图点选的自定义起始位置",
            pickType: "custom",
        });
    }

    function fitSpawnPickerView() {
        if (!state.map || !state.spawns.length) {
            fitMap();
            return;
        }
        const bounds = L.latLngBounds(state.spawns.map((spawn) => pointToLatLng(spawn))).pad(0.18);
        state.map.fitBounds(bounds, {
            paddingTopLeft: [34, 108],
            paddingBottomRight: [34, 116],
            maxZoom: 5.3,
            animate: false,
        });
    }

    function openSpawnPicker() {
        if (state.desktopStartMode) {
            closeSheets();
            if (state.currentPosition) {
                toast("电脑端不用选出生点；A 点已经是当前位置，直接生成路线。", 3000);
                return;
            }
            window.dispatchEvent(new CustomEvent("rr:desktop-pick-position"));
            toast("电脑端不用选出生点；先等截图读取 A 点，或手动点图设置。", 3200);
            return;
        }
        if (state.routePresentMode) {
            closeRoutePresentation();
        }
        if (!state.map || !state.mapConfig) {
            toast("地图还没有加载完成。");
            return;
        }
        if (!state.spawns.length) {
            toast("当前地图没有出生点数据。");
            return;
        }
        closeSheets();
        state.spawnPickMode = true;
        state.spawnPickCandidate = null;
        els.spawnPickLabel.textContent = "点选一个出生区域";
        els.spawnPickConfirm.disabled = true;
        els.spawnPickerUI.hidden = false;
        els.stage.classList.add("is-map-fullscreen", "is-spawn-picker");

        state.spawnPickRouteWasVisible = Boolean(state.layers.route && state.map.hasLayer(state.layers.route));
        state.spawnPickPointsWereVisible = Boolean(state.layers.points && state.map.hasLayer(state.layers.points));
        if (state.layers.route) {
            state.map.removeLayer(state.layers.route);
        }
        if (state.layers.points) {
            state.map.removeLayer(state.layers.points);
        }

        if (!state.spawnPickLayer) {
            state.spawnPickLayer = L.layerGroup();
        }
        if (!state.spawnPickSelectionLayer) {
            state.spawnPickSelectionLayer = L.layerGroup();
        }
        state.spawnPickLayer.addTo(state.map);
        state.spawnPickSelectionLayer.addTo(state.map);
        drawSpawnPickerPins();
        drawSpawnSelection();

        state.spawnPickHandler = (event) => pickSpawnAt(event.latlng);
        state.map.on("click", state.spawnPickHandler);

        setLandscapeMode(true);
        setTimeout(() => {
            state.map.invalidateSize();
            fitSpawnPickerView();
        }, 320);
    }

    function closeSpawnPicker() {
        if (!state.spawnPickMode) {
            return;
        }
        state.spawnPickMode = false;
        if (state.map && state.spawnPickHandler) {
            state.map.off("click", state.spawnPickHandler);
            state.spawnPickHandler = null;
        }
        if (state.spawnPickLayer) {
            state.spawnPickLayer.clearLayers();
            if (state.map) {
                state.map.removeLayer(state.spawnPickLayer);
            }
        }
        if (state.spawnPickSelectionLayer) {
            state.spawnPickSelectionLayer.clearLayers();
            if (state.map) {
                state.map.removeLayer(state.spawnPickSelectionLayer);
            }
        }
        els.spawnPickerUI.hidden = true;
        els.stage.classList.remove("is-spawn-picker", "is-map-fullscreen");
        if (state.layers.route && state.spawnPickRouteWasVisible) {
            state.layers.route.addTo(state.map);
        }
        if (state.layers.points && state.spawnPickPointsWereVisible) {
            state.layers.points.addTo(state.map);
        }
        state.spawnPickCandidate = null;
        setLandscapeMode(false);
        setTimeout(() => {
            if (!state.map) {
                return;
            }
            state.map.invalidateSize();
            if (state.route) {
                fitRoute();
            } else {
                fitMap();
            }
        }, 360);
    }

    function confirmSpawnPick() {
        const candidate = state.spawnPickCandidate;
        if (!candidate) {
            return;
        }
        let spawn = candidate;
        if (candidate.pickType === "custom") {
            spawn = {
                id: `custom-${Date.now()}`,
                x: candidate.x,
                z: candidate.z,
                y: 0,
                name: candidate.name,
                detail: candidate.detail,
                count: 1,
                custom: true,
            };
            state.spawns.push(spawn);
            saveCustomSpawnRecord({ ...spawn });
        }
        state.selectedSpawnId = spawn.id;
        state.allowEmptySpawn = false;
        const displayName = spawn.name;
        closeSpawnPicker();
        renderSelects();
        if (selectedCurrentTasks().length) {
            beginRoutePlanning({ present: true });
        }
        toast(`出生点已设为：${displayName}`, 2800);
    }

    function normalizeSearchText(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/[\s\-_/·:：,，。.、\\()（）\[\]【】"'“”‘’]/g, "");
    }

    function levenshtein(a, b) {
        if (a === b) {
            return 0;
        }
        if (!a.length) {
            return b.length;
        }
        if (!b.length) {
            return a.length;
        }
        let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
        for (let i = 1; i <= a.length; i += 1) {
            const current = [i];
            for (let j = 1; j <= b.length; j += 1) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
            }
            previous = current;
        }
        return previous[b.length];
    }

    function bigramDice(a, b) {
        if (a.length < 2 || b.length < 2) {
            return a === b ? 1 : 0;
        }
        const grams = new Map();
        for (let i = 0; i < a.length - 1; i += 1) {
            const gram = a.slice(i, i + 2);
            grams.set(gram, (grams.get(gram) || 0) + 1);
        }
        let overlap = 0;
        for (let i = 0; i < b.length - 1; i += 1) {
            const gram = b.slice(i, i + 2);
            const count = grams.get(gram) || 0;
            if (count > 0) {
                overlap += 1;
                grams.set(gram, count - 1);
            }
        }
        return (2 * overlap) / (a.length + b.length - 2);
    }

    function searchScore(text, query) {
        if (!text || !query) {
            return 0;
        }
        if (text === query) {
            return 100;
        }
        if (text.startsWith(query)) {
            return 92 - Math.min(10, text.length - query.length);
        }
        const index = text.indexOf(query);
        if (index >= 0) {
            return 82 - Math.min(15, index);
        }
        const dice = bigramDice(text, query);
        const distance = levenshtein(text, query);
        return Math.max(dice * 66, (1 - distance / Math.max(text.length, query.length)) * 58);
    }

    function taskSearchScore(task, normalizedQuery) {
        let score = searchScore(normalizeSearchText(task._name), normalizedQuery);
        score = Math.max(score, searchScore(normalizeSearchText(task.normalizedName), normalizedQuery) * 0.72);
        const extra = [
            task._trader.cn,
            task._trader.name,
            ...task.objectives.map((objective) => objective._desc),
        ].join(" ");
        score = Math.max(score, searchScore(normalizeSearchText(extra), normalizedQuery) * 0.5);
        return score;
    }

    const TRADER_ORDER = ["54cb50c76803fa8b248b4571", "54cb57776803fa99248b456e", "5935c25fb3acc3127c3d8cd9", "5a7c2eca46aef81a7ca2145d", "5ac3b934156ae10c4430e83c", "58330581ace78e27b8b10cee", "5c0647fdd443bc2504c2d371", "6617beeaa9cfa777ca915b7c", "656f0f98d80a697f855d34b1", "579dc571d53a0658a154fbec", "638f541a29ffd1183d187f57"];

    function renderTraderFilters() {
        if (!els.traderFilters) return;
        const available = new Set(state.currentTasks.map((task) => idOf(task.trader)).filter(Boolean));
        const order = TRADER_ORDER.filter((id) => available.has(id));
        for (const id of available) if (!order.includes(id)) order.push(id);
        const all = `<button class="trader-filter-chip${state.traderFilter === "all" ? " is-active" : ""}" type="button" data-trader="all">全部</button>`;
        els.traderFilters.innerHTML = all + order.map((id) => {
            const trader = traderInfo(id);
            return `<button class="trader-filter-chip${state.traderFilter === id ? " is-active" : ""}" type="button" data-trader="${escapeHtml(id)}">${escapeHtml(trader.cn)}</button>`;
        }).join("");
    }

    function getVisibleTasks() {
        const rawQuery = state.taskQuery.trim();
        let base = state.currentTasks;
        if (state.traderFilter !== "all") {
            base = base.filter((task) => idOf(task.trader) === state.traderFilter);
        }
        if (!rawQuery) {
            return base;
        }
        const query = normalizeSearchText(rawQuery);
        if (!query) {
            return base;
        }
        return base
            .map((task) => ({ task, score: taskSearchScore(task, query) }))
            .filter((item) => item.score >= 22)
            .sort((a, b) => {
                return (
                    b.score - a.score ||
                    (a.task.minPlayerLevel || 1) - (b.task.minPlayerLevel || 1) ||
                    a.task._name.localeCompare(b.task._name, "zh-CN")
                );
            })
            .slice(0, 20)
            .map((item) => item.task);
    }

    function priorityForTask(taskId) {
        const value = Number(state.taskPriorities[taskId]);
        return value === 1 || value === 2 ? value : 3;
    }

    function renderPrioritySheet() {
        if (!els.priorityList) return;
        const tasks = selectedCurrentTasks();
        if (!tasks.length) {
            els.priorityList.innerHTML = '<div class="priority-empty">先选择任务，再调整优先级。</div>';
            return;
        }
        els.priorityList.innerHTML = tasks
            .map(
                (task) => `<div class="priority-row" data-priority-task="${escapeHtml(task.id)}">
                    <div class="priority-row-main">
                        <strong>${escapeHtml(task._name)}</strong>
                        <small>${escapeHtml(task._trader.cn)} · 当前 P${priorityForTask(task.id)}</small>
                    </div>
                    <div class="priority-options">
                        ${[1, 2, 3].map((p) => `<button class="priority-option${priorityForTask(task.id) === p ? " is-active" : ""}" type="button" data-set-priority="${p}" data-task-id="${escapeHtml(task.id)}">${p}</button>`).join("")}
                    </div>
                </div>`
            )
            .join("");
    }

    function setTaskPriority(taskId, priority) {
        if (!state.selectedTaskIds.has(taskId)) return;
        state.taskPriorities[taskId] = priority;
        savePrefs();
        renderPrioritySheet();
        renderTaskChips();
        renderTaskList();
        if (state.route) {
            makeRoute({ includeKeys: state.includeKeyRoute });
        }
    }

    function renderTaskChips() {
        renderCustomWaypoints();
        const selected = state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id));
        if (!selected.length) {
            els.selectedTaskChips.innerHTML =
                '<button class="task-empty-trigger" type="button" data-open-picker>+ 搜索并添加任务</button>';
            return;
        }
        els.selectedTaskChips.innerHTML =
            selected
                .map((task) => {
                    const refs = refsForTaskOnMap(task, state.mapKey);
                    return `<div class="task-chip">
                        <button class="task-chip-open" type="button" data-open-task="${escapeHtml(task.id)}">
                            <strong>${escapeHtml(task._name)}</strong>
                            <small>${escapeHtml(task._trader.cn)} · P${priorityForTask(task.id)} · ${refs.length} 个目标点</small>
                        </button>
                        <button class="task-chip-remove" type="button" data-remove-task="${escapeHtml(task.id)}" aria-label="移除 ${escapeHtml(task._name)}">×</button>
                    </div>`;
                })
                .join("") + '<button class="task-add-more" type="button" data-open-picker>+ 添加任务</button>';
    }

    function formatTimeWindow(objective) {
        const from = objective.timeFromHour;
        const until = objective.timeUntilHour;
        if (from == null && until == null) {
            return "";
        }
        if (Number(from) === 0 && Number(until) === 0) {
            return "";
        }
        if (from != null && until != null && Number(from) === Number(until)) {
            return "";
        }
        const fmt = (value) => (value == null ? "?" : `${String(value).padStart(2, "0")}:00`);
        return `${fmt(from)} - ${fmt(until)}`;
    }

    function keyName(id) {
        return state.keyNames[id] || `未知钥匙（${String(id || "").slice(0, 6)}）`;
    }
    function collectTaskPrep(task) {
        const carry = [];
        const keys = [];
        const times = [];
        const seen = new Set();
        const add = (list, kind, text, meta, keyIds = []) => {
            const key = `${kind}:${text}`;
            if (!text || seen.has(key)) {
                return;
            }
            seen.add(key);
            list.push({ text, meta: meta || "", keyIds });
        };

        for (const objective of task.objectives || []) {
            if (objective.optional) {
                continue;
            }
            const text = objective._desc || "";
            if (["plantItem", "plantQuestItem", "useItem", "mark"].includes(objective.type)) {
                add(
                    carry,
                    "carry",
                    text,
                    `${task._name} · ${objective._typeLabel}${objective._count ? ` ×${objective._count}` : ""}${objective.foundInRaid ? " · 需战局中找到" : ""}`
                );
            }
            if (Array.isArray(objective.requiredKeys) && objective.requiredKeys.length) {
                const ids = [];
                for (const row of objective.requiredKeys) {
                    if (Array.isArray(row)) ids.push(...row);
                    else if (row) ids.push(row);
                }
                const names = [...new Set(ids.map(keyName))];
                if (names.length) {
                    add(keys, "key", names.join("、"), `${task._name} · 此目标需要钥匙`, ids);
                }
            }
            const timeWindow = formatTimeWindow(objective);
            if (timeWindow) {
                add(times, "time", text, `${task._name} · 游戏内时间 ${timeWindow}`);
            }
        }
        if (Array.isArray(task.neededKeys) && task.neededKeys.length) {
            const names = [];
            const ids = [];
            for (const needed of task.neededKeys) {
                for (const id of needed?.keys || []) {
                    ids.push(id);
                    names.push(keyName(id));
                }
            }
            const unique = [...new Set(names)];
            if (unique.length) {
                add(keys, "key", unique.join("、"), `${task._name} · 此任务需要钥匙`, ids);
            }
        }
        return { carry, keys, times };
    }

    function collectPrepForTasks(tasks) {
        const carry = [];
        const keys = [];
        const times = [];
        const seen = new Set();
        for (const task of tasks) {
            const prep = collectTaskPrep(task);
            for (const [list, target] of [
                [prep.carry, carry],
                [prep.keys, keys],
                [prep.times, times],
            ]) {
                for (const item of list) {
                    const key = `${item.text}:${item.meta}`;
                    if (!seen.has(key)) {
                        seen.add(key);
                        target.push(item);
                    }
                }
            }
        }
        return {
            carry,
            keys,
            times,
            total: carry.length + keys.length + times.length,
        };
    }

    function selectedCurrentTasks() {
        return state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id));
    }

    function renderPrepCard() {
        const prep = collectPrepForTasks(selectedCurrentTasks());
        if (!prep.total) {
            els.prepCard.hidden = true;
            return;
        }
        els.prepCard.hidden = false;
        const parts = [];
        if (prep.carry.length) {
            parts.push(`携带/放置 ${prep.carry.length}`);
        }
        if (prep.keys.length) {
            parts.push(`钥匙 ${prep.keys.length}`);
        }
        if (prep.times.length) {
            parts.push(`时间限制 ${prep.times.length}`);
        }
        els.prepCardText.textContent = parts.join(" · ") || "出发前需要确认";
    }

    function prepItemRow(item, kind) {
        const detail = [item.meta || "", kind === "key" ? keyUsageText(item) : ""].filter(Boolean).join(" · ");
        return `<div class="prep-item">
            <span class="prep-item-mark">${kind === "time" ? "◷" : kind === "key" ? "⌑" : "!"}</span>
            <span class="prep-item-main">
                <strong>${escapeHtml(item.text)}</strong>
                <small>${escapeHtml(detail)}</small>
            </span>
        </div>`;
    }

    function openPrepSheet() {
        const prep = collectPrepForTasks(selectedCurrentTasks());
        const groups = [
            ["需要携带 / 放置", prep.carry, "carry"],
            ["需要钥匙", prep.keys, "key"],
            ["时间要求", prep.times, "time"],
        ].filter(([, items]) => items.length);
        const keyPlan = keyPickupPlan(selectedCurrentTasks());
        if (!groups.length) {
            els.prepBody.innerHTML =
                '<div class="prep-empty">当前选择的任务没有识别到需要携带的物品、钥匙或时间限制。</div>';
        } else {
            els.prepBody.innerHTML = groups
                .map(
                    ([title, items, kind]) => `<div class="prep-group">
                        <h3>${title}</h3>
                        ${items.map((item) => prepItemRow(item, kind)).join("")}
                    </div>`
                )
                .join("");
        }
        if (keyPlan.length) {
            els.prepBody.insertAdjacentHTML("beforeend", `<div class="prep-key-choice">
                <label><input id="prepIncludeKeys" type="checkbox" ${state.includeKeyRoute ? "checked" : ""}>
                把钥匙加入路线，先去拿钥匙</label>
                <small>不勾选就只规划任务点；勾选后路线会先经过钥匙点。</small>
            </div>`);
        }
        openSheet(els.prepSheet);
    }

    function finishTaskPicking() {
        closeSheets();
        // 选完任务后进入等待状态：截图定位到 A 点即视为"游戏开始"
        showWaitingHint();
    }

    function renderTaskList() {
        renderTraderFilters();
        const visible = getVisibleTasks();
        const selectedOnMap = visible.filter((task) => state.selectedTaskIds.has(task.id)).length;

        if (!visible.length) {
            els.taskList.innerHTML = `<div class="task-empty">${
                state.taskQuery.trim()
                    ? "当前地图没有匹配任务。换个关键词，或先切换到任务所在的地图。"
                    : "这张地图暂时没有可定位的任务。"
            }</div>`;
        } else {
            els.taskList.innerHTML = visible
                .map((task) => {
                    const selected = state.selectedTaskIds.has(task.id);
                    const refs = refsForTaskOnMap(task, state.mapKey);
                    const optionalCount = refs.filter((ref) => ref.optional).length;
                    const locatedText = refs.length
                        ? `${refs.length} 个目标点${optionalCount ? ` · ${optionalCount} 可选` : ""}`
                        : "无固定坐标 · 可查看要求";
                    const meta = [
                        `<span class="trader-tag">${escapeHtml(task._trader.cn)}</span>`,
                        `<span class="level-tag">Lv.${task.minPlayerLevel || 1}</span>`,
                        `<span class="objective-tag">${locatedText}</span>`,
                    ].join("");
                    return `<div class="task-item${selected ? " is-checked" : ""}" data-task="${escapeHtml(task.id)}" role="checkbox" aria-checked="${selected}" tabindex="0">
                        <span class="task-check" aria-hidden="true"></span>
                        <span class="task-main">
                            <span class="task-name">${escapeHtml(task._name)}</span>
                            ${task._requirementsText ? `<span class="task-requirement" title="${escapeHtml(task._requirementsText)}">${escapeHtml(task._requirementsText.split("；")[0])}</span>` : ""}
                            <span class="task-meta">${meta}</span>
                        </span>
                        <button class="task-info" type="button" data-info="${escapeHtml(task.id)}" aria-label="查看 ${escapeHtml(task._name)} 的目标">i</button>
                    </div>`;
                })
                .join("");
        }

        const allVisibleSelected =
            visible.length > 0 && visible.every((task) => state.selectedTaskIds.has(task.id));
        els.selectVisibleBtn.textContent = allVisibleSelected ? "取消结果" : "全选结果";
        const traderName = state.traderFilter !== "all" ? traderInfo(state.traderFilter).cn : "";
        els.taskSummary.textContent = state.taskQuery.trim()
            ? `${visible.length} 个相似任务${traderName ? ` · ${traderName}` : ""}`
            : `${visible.length} 个本图任务${traderName ? ` · ${traderName}` : ""}`;
        els.selectedSummary.textContent = `已选 ${state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id)).length} / ${state.currentTasks.length}`;
        renderTaskChips();
        renderPrepCard();
        updateSelectedSummary();
    }

    function updateSelectedSummary() {
        if (state.mode === "season") {
            const season = seasonForMap(state.mapKey);
            const spots = seasonVisibleSpots();
            els.footerTasks.textContent = `${spots.length} 个文件点`;
            els.taskBadge.textContent = String(state.seasonTypes.size);
            els.taskBadge.classList.toggle("has-value", state.seasonTypes.size > 0);
            els.routeBadge.textContent = String(state.seasonRoute ? state.seasonRoute.stops.length : 0);
            els.routeBadge.classList.toggle("has-value", Boolean(state.seasonRoute && state.seasonRoute.stops.length));
            els.planBtnLabel.textContent = "生成文件路线";
            els.footerMap.textContent = `${season ? season.name : mapLabel(state.mapKey)} · ${state.seasonTypes.size} 类`;
            return;
        }
        const count = state.selectedTaskIds.size;
        const customCount = currentCustomWaypoints().length;
        els.footerTasks.textContent = customCount
            ? `${count} 任务 · ${customCount} 自定义`
            : `${count} 个任务`;
        els.taskBadge.textContent = String(count + customCount);
        els.taskBadge.classList.toggle("has-value", count > 0);
        els.routeBadge.textContent = String(state.route ? state.route.stops.length : 0);
        els.routeBadge.classList.toggle("has-value", Boolean(state.route && state.route.stops.length));
        els.planBtnLabel.textContent = state.desktopStartMode && !state.route
            ? "同步至手机"
            : state.route ? "重新规划路线" : "生成行动路线";
        const selectedOnMap = state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id)).length;
        els.footerMap.textContent = `${mapLabel(state.mapKey)} · 本图已选 ${selectedOnMap}`;
    }

    /* ----------------------------------------------------------------------
       Rendering: selected tasks
       ---------------------------------------------------------------------- */

    function renderSelectedTasks() {
        const selected = state.tasks
            .filter((task) => state.selectedTaskIds.has(task.id))
            .sort((a, b) => (a.minPlayerLevel || 1) - (b.minPlayerLevel || 1) || a._name.localeCompare(b._name, "zh-CN"));

        if (!selected.length) {
            els.selectedTasksContent.innerHTML = `<div class="empty-state">
                <span class="empty-icon">◎</span>
                <strong>尚未选择任务</strong>
                <p>在“规划”里点“搜索 / 添加任务”，输入名字选择任务。</p>
            </div>`;
            return;
        }

        els.selectedTasksContent.innerHTML = selected
            .map((task) => {
                const refs = refsForTask(task);
                const locatedMaps = Array.from(refs.keys());
                const total = Array.from(refs.values()).reduce((sum, list) => sum + list.length, 0);
                return `<div class="selected-task" data-open-task="${escapeHtml(task.id)}" role="button" tabindex="0">
                    <span class="selected-task-mark">${escapeHtml(task._trader.short)}</span>
                    <span class="selected-task-main">
                        <strong>${escapeHtml(task._name)}</strong>
                        <small>${escapeHtml(task._trader.cn)} · Lv.${task.minPlayerLevel || 1} · ${total} 个可定位目标${locatedMaps.length ? ` · ${locatedMaps.map(mapLabel).map(escapeHtml).join(" / ")}` : ""}</small>
                    </span>
                    <span class="selected-task-arrow">›</span>
                </div>`;
            })
            .join("");
    }

    /* ----------------------------------------------------------------------
       Map
       ---------------------------------------------------------------------- */

    function getCRS(mapData) {
        let scaleX = 1;
        let scaleY = 1;
        let marginX = 0;
        let marginY = 0;
        if (mapData) {
            if (mapData.transform) {
                scaleX = mapData.transform[0];
                scaleY = mapData.transform[2] * -1;
                marginX = mapData.transform[1];
                marginY = mapData.transform[3];
            }
        }
        return L.extend({}, L.CRS.Simple, {
            transformation: new L.Transformation(scaleX, marginX, scaleY, marginY),
            projection: L.extend({}, L.Projection.LonLat, {
                project: (latLng) => L.Projection.LonLat.project(applyRotation(latLng, mapData.coordinateRotation)),
                unproject: (point) =>
                    applyRotation(L.Projection.LonLat.unproject(point), (mapData.coordinateRotation || 0) * -1),
            }),
        });
    }

    function applyRotation(latLng, rotation) {
        if (!latLng.lng && !latLng.lat) {
            return L.latLng(0, 0);
        }
        if (!rotation) {
            return latLng;
        }
        const angle = (rotation * Math.PI) / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const { lng: x, lat: y } = latLng;
        const rotatedX = x * cos - y * sin;
        const rotatedY = x * sin + y * cos;
        return L.latLng(rotatedY, rotatedX);
    }

    function getScaledBounds(bounds, scaleFactor) {
        const centerX = (bounds[0][0] + bounds[1][0]) / 2;
        const centerY = (bounds[0][1] + bounds[1][1]) / 2;
        const width = bounds[1][0] - bounds[0][0];
        const height = bounds[1][1] - bounds[0][1];
        const newWidth = width * scaleFactor;
        const newHeight = height * scaleFactor;
        return [
            [centerY - newHeight / 2, centerX - newWidth / 2],
            [centerY + newHeight / 2, centerX + newWidth / 2],
        ];
    }

    function getBounds(bounds) {
        if (!bounds) {
            return null;
        }
        return L.latLngBounds([bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]);
    }

    function mapPopupOptions() {
        return {
            closeButton: false,
            autoPanPaddingTopLeft: L.point(16, 108),
            autoPanPaddingBottomRight: L.point(16, 80),
            keepInView: true,
        };
    }

    function embeddedMapSvg(path) {
        if (!EMBEDDED || !EMBEDDED.maps || !path) return null;
        if (EMBEDDED.maps[path]) return EMBEDDED.maps[path];
        const lower = String(path).toLowerCase();
        const key = Object.keys(EMBEDDED.maps).find((name) => name.toLowerCase() === lower);
        return key ? EMBEDDED.maps[key] : null;
    }

    function pointToLatLng(point) {
        return [Number(point.z), Number(point.x)];
    }

    function showMapSvgGroup(groupId) {
        if (!state.mapSvgGroups) return;
        for (const [id, group] of state.mapSvgGroups) {
            group.style.display = id === groupId ? "" : "none";
        }
    }

    function clearMapLayers() {
        if (!state.map) {
            return;
        }
        for (const layer of Object.values(state.layers)) {
            if (layer) {
                state.map.removeLayer(layer);
            }
        }
        state.layers = { base: null, route: null, points: null, zones: null, custom: null, labels: null, preview: null };
        state.markerByRef.clear();
        state.lastFocusedMarker = null;
    }

    async function mountMap() {
        const seq = ++state.mapLoadSeq;
        const config = state.mapConfig;
        const variant = interactiveVariant(config);

        els.mapLoading.classList.remove("is-hidden");
        els.mapLoading.querySelector("span").textContent = "正在接入战术地图";

        if (state.map) {
            state.map.remove();
            state.map = null;
        }
        els.mapEl.innerHTML = "";
        state.markerByRef.clear();
        state.mapSvgRoot = null;
        state.mapSvgGroups = null;
        state.mapFloorOverlay = null;
        state.stairFloorOverlay = null;
        state.locateLayer = null;

        if (!variant || !Array.isArray(variant.bounds)) {
            els.mapLoading.classList.add("is-hidden");
            els.mapEl.innerHTML =
                '<div style="position:absolute;inset:0;display:grid;place-items:center;color:#5c695b;font-family:monospace;font-size:10px;text-align:center;padding:30px;">这张地图暂时没有可用的交互地图配置<br>任务目标仍可在右侧查看</div>';
            return;
        }

        document.querySelector(".map")?.classList.remove("map-fallback-grid");
        const map = L.map(els.mapEl, {
            crs: L.CRS.Simple,
            zoomControl: false,
            attributionControl: false,
            zoomSnap: 1,
            zoomDelta: 1,
            minZoom: 0.4,
            maxZoom: Math.max(7, variant.maxZoom || 6),
            maxBoundsViscosity: 0.5,
            preferCanvas: true,
            renderer: L.canvas({ padding: 0.6 }),
            fadeAnimation: false,
            zoomAnimation: false,
        });

        state.map = map;
        map.options.crs = getCRS(variant);
        const bounds = getBounds(variant.bounds);
        map.options.maxBounds = getScaledBounds(variant.bounds, 1.6);
        map.setMaxBounds(map.options.maxBounds);
        map.setMinZoom(0.4);
        map.setView(bounds.getCenter(), 0.8);
        map.fitBounds(bounds, { padding: [14, 14] });

        const layerGroup = {
            base: L.layerGroup().addTo(map),
            zones: L.layerGroup().addTo(map),
            route: L.layerGroup().addTo(map),
            points: L.layerGroup().addTo(map),
            custom: L.layerGroup().addTo(map),
            labels: L.layerGroup().addTo(map),
            extracts: L.layerGroup().addTo(map),
            bosses: L.layerGroup().addTo(map),
            preview: L.layerGroup().addTo(map),
        };
        state.layers = layerGroup;
        map.on("click", (event) => {
            if (state.customWaypointPick && !state.spawnPickMode) {
                addCustomWaypoint(event.latlng.lng, event.latlng.lat);
            }
        });
        drawCustomWaypoints();
        drawMapLabels();
        drawExtractMarkers();
        drawBossMarkers();
        drawPreviewPoints();
        window.RR_MAP_KEY = state.mapKey;
        window.RR_MAP_VARIANT = variant;
        window.dispatchEvent(new CustomEvent("rr:map-ready"));

        if (variant.tilePath) {
            const tileKey = variant.key || state.mapKey;
            const tiles = L.tileLayer(`/sat/${tileKey}/{z}/{x}/{y}.png?v=2`, {
                tileSize: variant.tileSize || 256,
                bounds,
                maxZoom: Math.max(7, variant.maxZoom || 6),
                maxNativeZoom: variant.maxZoom || 6,
                className: "map-base-svg map-base-satellite",
                updateWhenIdle: true,
                updateWhenZooming: false,
                keepBuffer: 2,
                attribution: "tarkov.dev",
            });
            // Missing tiles at the map edge are normal; keep the satellite base
            // and let Leaflet show blank cells instead of falling back.
            tiles.on("tileerror", () => {});
            state.baseTileLayer = tiles;
        }
        if (!variant.svgPath) {
            state.mapStyle = "satellite";
        }

        if (variant.svgPath) {
            try {
                let svgText;
                const embeddedSvg = embeddedMapSvg(variant.svgPath);
                if (embeddedSvg) {
                    svgText = embeddedSvg;
                } else {
                    const svgController = new AbortController();
                    const svgTimer = setTimeout(() => svgController.abort(), 30000);
                    svgText = await fetch(variant.svgPath, {
                        mode: "cors",
                        signal: svgController.signal,
                    })
                        .then((response) => {
                            if (!response.ok) {
                                throw new Error(`SVG ${response.status}`);
                            }
                            return response.text();
                        })
                        .finally(() => clearTimeout(svgTimer));
                }
                if (seq !== state.mapLoadSeq || !state.map) {
                    return;
                }
                const parser = new DOMParser();
                const parsed = parser.parseFromString(svgText, "image/svg+xml");
                const root = parsed.documentElement;
                if (!root || root.nodeName.toLowerCase() !== "svg") {
                    throw new Error("SVG 解析失败");
                }
                const svg = document.importNode(root, true);
                state.mapSvgRoot = svg;
                state.mapSvgGroups = new Map(
                    Array.from(svg.children)
                        .filter((group) => group.nodeName.toLowerCase() === "g" && group.id)
                        .map((group) => [group.id, group])
                );
                const baseLayer = variant.svgLayer;
                if (baseLayer && state.mapSvgGroups.has(baseLayer)) {
                    showMapSvgGroup(baseLayer);
                }
                svg.setAttribute("class", "map-base-svg");
                svg.setAttribute("preserveAspectRatio", "none");
                svg.setAttribute("focusable", "false");
                const overlay = L.svgOverlay(svg, variant.svgBounds ? getBounds(variant.svgBounds) : bounds, {
                    interactive: false,
                    className: "map-base-svg",
                });
                state.baseSvgOverlay = overlay;
                state.baseDangerOverlay = null;
                state.baseRailOverlay = null;
                rasterizeAccentLayer(parsed, root, variant, bounds).then((accent) => {
                    if (seq !== state.mapLoadSeq || !state.map) return;
                    state.baseDangerOverlay = accent;
                    applyMapStyle();
                }).catch(() => {});
                overlay.addTo(layerGroup.base);
                els.mapLoading.classList.add("is-hidden");
            } catch (error) {
                if (seq !== state.mapLoadSeq) {
                    return;
                }
                showMapFallback(layerGroup.base, bounds);
            }
        } else {
            if (!variant.tilePath) {
                showMapFallback(layerGroup.base, bounds);
            } else {
                els.mapLoading.classList.add("is-hidden");
            }
        }

        applyMapStyle();
        setTimeout(() => {
            if (state.map && seq === state.mapLoadSeq) {
                state.map.invalidateSize();
                if (state.route) {
                    fitRoute();
                } else {
                    fitMap();
                }
            }
        }, 180);
    }

    function showMapFallback(group, bounds) {
        L.rectangle(bounds, {
            color: "rgba(191, 219, 177, 0.24)",
            weight: 1,
            fillColor: "#111a14",
            fillOpacity: 1,
        }).addTo(group);
        els.mapEl.classList.add("map-fallback-grid");
        els.mapLoading.classList.add("is-hidden");
        toast("地图绘制文件加载失败，仅显示目标点。", 3600);
    }

    function fitMap() {
        if (!state.map || !state.mapConfig) {
            return;
        }
        const variant = interactiveVariant(state.mapConfig);
        if (!variant) {
            return;
        }
        state.map.fitBounds(getBounds(variant.bounds), { padding: [16, 16] });
    }

    function fitRoute() {
        if (!state.map || !state.route) {
            fitMap();
            return;
        }
        const points = [];
        if (state.route.spawn) {
            points.push(pointToLatLng(state.route.spawn));
        }
        for (const stop of state.route.stops) {
            points.push(pointToLatLng(stop.point));
        }
        if (state.route.end) {
            points.push(pointToLatLng(state.route.end));
        }
        if (!points.length) {
            fitMap();
            return;
        }
        if (points.length === 1) {
            state.map.setView(points[0], Math.min(6, (interactiveVariant(state.mapConfig)?.maxZoom || 6) - 1));
            return;
        }
        const bounds = L.latLngBounds(points).pad(0.18);
        state.map.fitBounds(bounds, { padding: [20, 20], maxZoom: 6 });
    }

    function presentSteps() {
        if (!state.route) {
            return [];
        }
        const steps = state.route.stops.map((stop, index) => ({
            kind: "stop",
            stop,
            prev: index === 0 ? state.route.spawn : state.route.stops[index - 1].point,
            point: stop.point,
        }));
        if (state.route.end) {
            steps.push({
                kind: "end",
                prev: state.route.stops.length
                    ? state.route.stops[state.route.stops.length - 1].point
                    : state.route.spawn,
                point: state.route.end,
            });
        }
        return steps;
    }

    const KEY_USAGE = {
        "63a39e1d234195315d4020bd": "天桥46-48 · Primorsky 46 公寓 4 楼天桥门",
    };

    function keyUsageText(item) {
        return [...new Set((item.keyIds || []).map((id) => KEY_USAGE[id]).filter(Boolean))].join("；");
    }

    function keyUseLabel(item) {
        const usage = keyUsageText(item);
        return usage ? `${item.text} → ${usage}` : item.text;
    }

    function presentRequirementText(step) {
        if (step.kind === "end") {
            return state.route && state.route.loop
                ? "<b>返回出生点</b> · 本路线设置为闭环"
                : "<b>撤离</b> · 默认已排除合作撤离点";
        }
        if (step.stop.keyPickup) {
            return `<b>拾取钥匙</b> · ${escapeHtml(step.stop.keyLabel || "")}`;
        }
        const prep = collectTaskPrep(step.stop.task);
        const parts = [];
        if (prep.carry.length) {
            parts.push(`携带/放置：${prep.carry.map((item) => item.text).join("；")}`);
        }
        if (prep.keys.length) {
            parts.push(`钥匙：${prep.keys.map(keyUseLabel).join("；")}`);
        }
        if (prep.times.length) {
            const windows = prep.times
                .map((item) => {
                    const match = /游戏内时间\s+([^·]+)/.exec(item.meta || "");
                    return match ? match[1].trim() : "";
                })
                .filter(Boolean);
            if (windows.length) {
                parts.push(`时间：${windows.join(" / ")}`);
            }
        }
        const objectiveMeta = `${step.stop.objective._typeLabel}${
            step.stop.objective._count ? ` ×${step.stop.objective._count}` : ""
        }`;
        if (!parts.length) {
            return `<b>${escapeHtml(objectiveMeta)}</b>`;
        }
        return `<b>${escapeHtml(objectiveMeta)}</b> · ${escapeHtml(parts.join(" · "))}`;
    }

    function presentMarkerIcon(label, kind) {
        const cls = kind === "spawn" ? " is-spawn" : kind === "extract" ? " is-extract" : "";
        return L.divIcon({
            className: "present-marker-wrap",
            html: `<div class="present-marker${cls}"><span>${escapeHtml(label)}</span></div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
        });
    }

    function bossPointsForStop(stop) {
        if (!stop || !stop.bossGroup) return [];
        return state.route.stops.filter((item) => item.bossGroup === stop.bossGroup);
    }

    function renderBossHud(step) {
        const stop = step && step.kind === "stop" ? step.stop : null;
        const isKill = stop && stop.objective && stop.objective.type === "shoot";
        if (!stop || !isKill) {
            els.bossHud.hidden = true;
            return;
        }
        const points = bossPointsForStop(stop);
        const bossName = stop.bossName || (Array.isArray(stop.objective.targetNames) ? stop.objective.targetNames.join(" / ") : "击杀目标");
        els.bossHud.hidden = false;
        els.bossHudName.textContent = bossName;
        if (points.length > 1) {
            els.bossHudPoints.textContent = `刷新点：${points.map((item) => item.bossPoint || "刷新点").join(" / ")}`;
        } else if (points.length === 1) {
            els.bossHudPoints.textContent = `位置：${points[0].bossPoint || "目标区域"}`;
        } else {
            els.bossHudPoints.textContent = "按目标说明击杀";
        }
        els.bossHudDone.hidden = false;
    }

    function recalcRouteAfterRemoval() {
        if (!state.route) return;
        const stops = state.route.stops;
        let current = state.route.spawn;
        let total = 0;
        stops.forEach((stop, index) => {
            stop.order = index + 1;
            stop.legDistance = distance(current, stop.point);
            total += stop.legDistance;
            current = stop.point;
        });
        if (state.route.end) total += distance(current, state.route.end);
        state.route.totalDistance = total;
        state.route.tasksUsed = new Set(stops.map((stop) => stop.task.id)).size;
        if (els.routeStats) {
            els.statDistance.textContent = formatDistance(total);
            els.statTime.textContent = formatMinutes(total, stops.length);
            els.statStops.textContent = String(stops.length);
        }
        renderRoutePanel();
        drawRoute();
        updateSelectedSummary();
    }

    function removeBossTaskStops(taskId) {
        if (!state.route) return;
        state.route.stops = state.route.stops.filter((stop) => stop.task.id !== taskId);
        recalcRouteAfterRemoval();
    }

    function completeCurrentKill() {
        if (!state.route || !state.routePresentMode) return;
        const steps = presentSteps();
        const step = steps[state.presentIndex];
        if (!step || step.kind !== "stop") return;
        const stop = step.stop;
        if (stop.objective.type !== "shoot") return;
        const task = stop.task;
        if (stop.bossGroup) {
            const pickups = (task.objectives || [])
                .filter((objective) => !objective.optional && ["findItem", "findQuestItem", "pickup"].includes(objective.type))
                .map((objective) => objective._desc)
                .filter(Boolean);
            removeBossTaskStops(task.id);
            if (pickups.length) {
                state.pendingBossTask = task;
                els.bossFinishBody.innerHTML = `<p>任务「${escapeHtml(task._name)}」还需要拾取：</p><ul>${pickups
                    .map((item) => `<li>${escapeHtml(item)}</li>`)
                    .join("")}</ul><p>点“返回”表示已经拿到，任务完成。</p>`;
                els.bossFinish.hidden = false;
                return;
            }
            toast(`已标记击杀：${stop.bossName || task._name}。`, 2400);
        } else {
            state.route.stops = state.route.stops.filter((item) => item !== stop);
            recalcRouteAfterRemoval();
        }
        const remaining = presentSteps();
        if (!remaining.length) {
            closeRoutePresentation();
            return;
        }
        state.presentIndex = clamp(state.presentIndex, 0, remaining.length - 1);
        renderPresentStep();
    }

    function markPresentFound() {
        if (!state.route) return;
        const steps = presentSteps();
        const step = steps[state.presentIndex];
        if (!step || step.kind !== "stop") return;
        const stop = step.stop;
        toast("已拾取任务物品，正在重新规划剩余路线…", 1600);
        const key = `${stop.task.id}:${stop.objective.id}`;
        state.completedObjectives.add(key);
        const remaining = state.route.stops.filter(
            (item) => item.task.id !== stop.task.id || item.objective.id !== stop.objective.id
        );
        if (!remaining.length) {
            state.route = null;
            closeRoutePresentation();
            drawRoute();
            renderRoutePanel();
            updateSelectedSummary();
            toast("已找到任务道具；这条路线没有其他目标了。", 3200);
            return;
        }
        const startPoint = { ...step.point };
        state.currentPosition = { ...step.point, source: "route" };
        state.route = null;
        makeRoute({ includeKeys: state.includeKeyRoute, startPoint });
        if (!state.route) {
            closeRoutePresentation();
            toast("其余目标没有可规划的路线。", 3200);
            return;
        }
        state.presentIndex = 0;
        renderPresentStep();
        toast("已找到任务道具，剩余刷新点已从路线删除并重新规划。", 3200);
    }

    function renderPresentStep() {
        if (!state.routePresentMode || !state.map || !state.route) {
            return;
        }
        const steps = presentSteps();
        if (!steps.length) {
            closeRoutePresentation();
            return;
        }
        state.presentIndex = clamp(state.presentIndex, 0, steps.length - 1);
        const step = steps[state.presentIndex];
        renderBossHud(step);
        if (state.presentLayer) {
            state.presentLayer.clearLayers();
        }

        const line = [pointToLatLng(step.prev), pointToLatLng(step.point)];
        L.polyline(line, {
            color: "rgba(0,0,0,0.62)",
            weight: 8,
            opacity: 0.8,
            interactive: false,
            className: "route-path-shadow",
        }).addTo(state.presentLayer);
        L.polyline(line, {
            color: "#f0a84b",
            weight: 2.8,
            opacity: 0.98,
            interactive: false,
            className: "route-path",
        }).addTo(state.presentLayer);

        if (state.presentIndex === 0) {
            L.marker(pointToLatLng(state.route.spawn), {
                icon: presentMarkerIcon("S", "spawn"),
                interactive: false,
                zIndexOffset: 1000,
            }).addTo(state.presentLayer);
        } else {
            L.marker(pointToLatLng(step.prev), {
                icon: presentMarkerIcon(String(state.presentIndex), ""),
                interactive: false,
                zIndexOffset: 900,
            }).addTo(state.presentLayer);
        }

        L.marker(pointToLatLng(step.point), {
            icon:
                step.kind === "end"
                    ? presentMarkerIcon(state.route.loop ? "S" : "E", state.route.loop ? "spawn" : "extract")
                    : presentMarkerIcon(String(state.presentIndex + 1), ""),
            interactive: false,
            zIndexOffset: 1100,
        }).addTo(state.presentLayer);

        if (step.kind === "stop") {
            els.presentTitle.textContent = step.stop.task._name;
            els.presentObjective.textContent = step.stop.objective._desc;
            els.presentReq.innerHTML = presentRequirementText(step);
        } else {
            els.presentTitle.textContent = state.route.loop ? "返回出生点" : "撤离点";
            els.presentObjective.textContent = state.route.end?.name || "撤离";
            els.presentReq.innerHTML = presentRequirementText(step);
        }
        let showFind = false;
        if (
            step.kind === "stop" &&
            !step.stop.custom &&
            step.stop.objective &&
            step.stop.task &&
            step.stop.objective.type === "findQuestItem"
        ) {
            const key = `${step.stop.task.id}:${step.stop.objective.id}`;
            const possibleCount = (step.stop.objective?.possibleLocations || []).reduce(
                (count, location) => count + (location?.positions?.length || 0),
                0
            );
            showFind = possibleCount > 1 && !state.completedObjectives.has(key);
        }
        if (els.presentFind) els.presentFind.hidden = !showFind;

        els.presentKicker.textContent = `STEP ${String(state.presentIndex + 1).padStart(2, "0")} / ${String(
            steps.length
        ).padStart(2, "0")}`;
        els.presentPrev.disabled = state.presentIndex === 0;
        els.presentNext.textContent = state.presentIndex === steps.length - 1 ? "完成" : "下一个任务";
        window.dispatchEvent(new CustomEvent("rr:present-step", {
            detail: { index: state.presentIndex, total: steps.length },
        }));

        const bounds = L.latLngBounds(line);
        if (line[0][0] === line[1][0] && line[0][1] === line[1][1]) {
            state.map.setView(line[0], 3.6);
        } else {
            const mapHeight = state.map.getSize().y;
            const topPad = mapHeight < 500 ? 82 : 118;
            const bottomPad = mapHeight < 500 ? 72 : 100;
            state.map.fitBounds(bounds.pad(0.32), {
                paddingTopLeft: [24, topPad],
                paddingBottomRight: [24, bottomPad],
                maxZoom: 5.5,
                animate: true,
            });
        }
    }

    function updatePresentRotateLabel() {
        if (!els.presentRotate) return;
        els.presentRotate.textContent = state.presentLandscape ? "竖屏" : "横屏";
        els.presentRotate.setAttribute("aria-pressed", state.presentLandscape ? "true" : "false");
    }

    function applyPresentOrientation(landscape) {
        const desired = Boolean(landscape);
        const previous = state.presentLandscape;
        state.presentLandscape = desired;
        updatePresentRotateLabel();
        let handled = false;
        try {
            if (window.AndroidHost && typeof window.AndroidHost.setLandscape === "function") {
                window.AndroidHost.setLandscape(Boolean(landscape));
                handled = true;
            } else if (window.screen && screen.orientation && typeof screen.orientation.lock === "function") {
                handled = true;
                if (landscape) {
                    const root = document.documentElement;
                    const full = root.requestFullscreen ? root.requestFullscreen() : Promise.resolve();
                    Promise.resolve(full)
                        .then(() => screen.orientation.lock("landscape"))
                        .catch(() => {
                            state.presentLandscape = previous;
                            updatePresentRotateLabel();
                            toast("当前系统不允许自动转屏，请手动旋转设备。", 3000);
                        });
                } else {
                    screen.orientation.unlock();
                    if (document.fullscreenElement && document.exitFullscreen) {
                        document.exitFullscreen().catch(() => {});
                    }
                }
            }
        } catch (error) {
            handled = false;
        }
        if (!handled) {
            state.presentLandscape = previous;
            updatePresentRotateLabel();
            toast("当前系统不支持自动转屏，请手动旋转设备。", 3000);
        }
        setTimeout(() => {
            if (state.map && state.routePresentMode) {
                state.map.invalidateSize();
                renderPresentStep();
            }
        }, 420);
    }

    function togglePresentOrientation() {
        applyPresentOrientation(!state.presentLandscape);
    }

    function startRoutePresentation(index = 0) {
        if (!state.route || !state.map) {
            toast("先生成一条路线。");
            return;
        }
        if (state.spawnPickMode) {
            closeSpawnPicker();
        }
        closeSheets();
        els.toast.classList.remove("is-visible");
        state.routePresentMode = true;
        state.presentIndex = index;
        state.presentLandscape = Boolean(window.matchMedia && window.matchMedia("(orientation: landscape)").matches);
        updatePresentRotateLabel();
        els.routePresentUI.hidden = false;
        els.stage.classList.add("is-map-fullscreen", "is-route-present");
        state.presentRouteWasVisible = Boolean(state.layers.route && state.map.hasLayer(state.layers.route));
        state.presentPointsWereVisible = Boolean(state.layers.points && state.map.hasLayer(state.layers.points));
        if (state.layers.route) {
            state.map.removeLayer(state.layers.route);
        }
        if (state.layers.points) {
            state.map.removeLayer(state.layers.points);
        }
        if (!state.presentLayer) {
            state.presentLayer = L.layerGroup();
        }
        state.presentLayer.addTo(state.map);
        setLandscapeMode(true);
        setTimeout(() => {
            state.map.invalidateSize();
            renderPresentStep();
        }, 360);
    }

    function closeRoutePresentation() {
        if (!state.routePresentMode) {
            return;
        }
        state.routePresentMode = false;
        if (state.presentLayer) {
            state.presentLayer.clearLayers();
            if (state.map) {
                state.map.removeLayer(state.presentLayer);
            }
        }
        els.routePresentUI.hidden = true;
        els.bossHud.hidden = true;
        els.stage.classList.remove("is-route-present", "is-map-fullscreen");
        if (state.presentLandscape) {
            try {
                if (window.AndroidHost && typeof window.AndroidHost.setLandscape === "function") window.AndroidHost.setLandscape(false);
                else if (window.screen && screen.orientation && typeof screen.orientation.unlock === "function") screen.orientation.unlock();
            } catch (error) { /* ignore */ }
            state.presentLandscape = false;
            updatePresentRotateLabel();
        }
        if (state.map && state.layers.route && state.presentRouteWasVisible) {
            state.layers.route.addTo(state.map);
        }
        if (state.map && state.layers.points && state.presentPointsWereVisible) {
            state.layers.points.addTo(state.map);
        }
        setLandscapeMode(false);
        switchTab("route");
        setTimeout(() => {
            if (state.map) {
                state.map.invalidateSize();
                fitRoute();
            }
        }, 360);
    }

    function moveRoutePresentation(delta) {
        const steps = presentSteps();
        const next = state.presentIndex + delta;
        if (next < 0 || next >= steps.length) {
            if (next >= steps.length) state.routeComplete = true;
            closeRoutePresentation();
            return;
        }
        state.presentIndex = next;
        renderPresentStep();
    }

    function stopIcon(stop, index) {
        const color = hashColor(stop.task.id);
        const optionalClass = stop.optional ? " is-optional" : "";
        return L.divIcon({
            className: "stop-marker-wrap",
            html: `<div class="map-pin pin-stop${optionalClass}" style="color:${color}">
                <span>${index + 1}</span>
                <span class="pin-task">${escapeHtml(stop.task._name)}</span>
            </div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
            popupAnchor: [0, -13],
        });
    }

    function spawnIcon() {
        return L.divIcon({
            className: "spawn-marker-wrap",
            html: '<div class="map-pin pin-spawn"><span>S</span></div>',
            iconSize: [23, 23],
            iconAnchor: [11.5, 11.5],
            popupAnchor: [0, -13],
        });
    }

    function extractIcon() {
        return L.divIcon({
            className: "extract-marker-wrap",
            html: '<div class="map-pin pin-extract"><span>E</span></div>',
            iconSize: [23, 23],
            iconAnchor: [11.5, 11.5],
            popupAnchor: [0, -13],
        });
    }

    function addRouteLine() {
        if (!state.map || !state.route) {
            return;
        }
        const latLngs = [];
        if (Array.isArray(state.route.legs) && state.route.legs.length) {
            for (const leg of state.route.legs) {
                for (const point of leg.path || []) {
                    const latlng = pointToLatLng(point);
                    const prev = latLngs[latLngs.length - 1];
                    if (!prev || prev[0] !== latlng[0] || prev[1] !== latlng[1]) latLngs.push(latlng);
                }
            }
        } else {
            if (state.route.spawn) latLngs.push(pointToLatLng(state.route.spawn));
            for (const stop of state.route.stops) latLngs.push(pointToLatLng(stop.point));
            if (state.route.end) latLngs.push(pointToLatLng(state.route.end));
        }
        if (latLngs.length < 2) {
            return;
        }
        L.polyline(latLngs, {
            color: "rgba(0,0,0,0.6)",
            weight: 8,
            opacity: 0.8,
            lineCap: "round",
            lineJoin: "round",
            interactive: false,
            className: "route-path-shadow",
        }).addTo(state.layers.route);
        const LEG_COLORS = ["#f0a84b", "#57d8d2", "#c9f25b", "#f06b55", "#b58cff", "#f0d24b", "#7fe07a", "#ff91b5"];
        const legPolylines = (Array.isArray(state.route.legs) && state.route.legs.length)
            ? state.route.legs.map((leg) => (leg.path || []).map((point) => pointToLatLng(point)))
            : [latLngs];
        legPolylines.forEach((points, legIndex) => {
            const clean = points.filter((point, i) => i === 0 || point[0] !== points[i - 1][0] || point[1] !== points[i - 1][1]);
            if (clean.length < 2) return;
            L.polyline(clean, {
                color: LEG_COLORS[legIndex % LEG_COLORS.length],
                weight: 2.6,
                opacity: 0.96,
                lineCap: "round",
                lineJoin: "round",
                interactive: false,
                className: "route-path route-leg",
            }).addTo(state.layers.route);
        });

        if (state.route.stairMode && Array.isArray(state.route.legs)) {
            for (const leg of state.route.legs) {
                for (const stair of leg.stairs || []) {
                    if (!leg.path?.length) continue;
                    L.polyline([pointToLatLng(leg.path[0]), pointToLatLng(stair)], {
                        color: "#c9f25b",
                        weight: 1.8,
                        opacity: 0.3,
                        dashArray: "5 7",
                        interactive: false,
                        className: "route-stair-dash",
                    }).addTo(state.layers.route);
                    L.marker(pointToLatLng(stair), {
                        interactive: false,
                        icon: L.divIcon({
                            className: "route-stair-node",
                            html: '<span>梯</span>',
                            iconSize: [18, 18],
                            iconAnchor: [9, 9],
                        }),
                    }).addTo(state.layers.route);
                }
            }
        }

        for (let i = 1; i < latLngs.length; i += 1) {
            const a = latLngs[i - 1];
            const b = latLngs[i];
            const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const angle = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
            L.marker(mid, {
                interactive: false,
                icon: L.divIcon({
                    className: "route-arrow",
                    html: `<span style="transform:rotate(${-angle}deg)">›</span>`,
                    iconSize: [14, 14],
                    iconAnchor: [7, 7],
                }),
            }).addTo(state.layers.route);
        }
    }

    function addSpawnExtractMarkers() {
        if (!state.map || !state.route) {
            return;
        }
        const spawn = state.route.spawn;
        if (spawn) {
            const marker = L.marker(pointToLatLng(spawn), {
                icon: spawnIcon(),
                zIndexOffset: 900,
                title: "出生点",
            }).addTo(state.layers.points);
            marker.bindPopup(
                `<div class="popup-kicker">INSERTION</div><b>${escapeHtml(spawn.name || "出生点")}</b><div class="popup-objective">${escapeHtml(spawn.detail || "")}</div>`,
                mapPopupOptions()
            );
            state.markerByRef.set("spawn", marker);
        }

        if (state.route.end && !state.route.loop) {
            const end = state.route.end;
            const marker = L.marker(pointToLatLng(end), {
                icon: extractIcon(),
                zIndexOffset: 880,
                title: "撤离点",
            }).addTo(state.layers.points);
            marker.bindPopup(
                `<div class="popup-kicker">EXFIL</div><b>${escapeHtml(end.name || "撤离点")}</b><div class="popup-objective">${escapeHtml(end.detail || "")}</div>`,
                mapPopupOptions()
            );
            state.markerByRef.set("extract", marker);
        }
    }

    function addStopMarkers() {
        if (!state.map || !state.route) {
            return;
        }
        const markerByPoint = new Map();
        state.route.stops.forEach((stop, index) => {
            const pointKey = `${roundCoord(stop.point.x)}:${roundCoord(stop.point.z)}`;
            if (markerByPoint.has(pointKey)) {
                state.markerByRef.set(`${stop.objective.id}:${stop.mapKey}`, markerByPoint.get(pointKey));
                return;
            }
            if (stop.point.outline && Array.isArray(stop.point.outline)) {
                const polygon = stop.point.outline
                    .map((point) => [Number(point.z), Number(point.x)])
                    .filter((pair) => Number.isFinite(pair[0]) && Number.isFinite(pair[1]));
                if (polygon.length > 2) {
                    L.polygon(polygon, {
                        color: hashColor(stop.task.id),
                        weight: 1,
                        fillColor: hashColor(stop.task.id),
                        fillOpacity: 0.08,
                        opacity: 0.32,
                        interactive: false,
                    }).addTo(state.layers.zones);
                }
            }

            const marker = L.marker(pointToLatLng(stop.point), {
                icon: stopIcon(stop, index),
                zIndexOffset: 700 + index,
                title: `${index + 1}. ${stop.task._name}`,
            }).addTo(state.layers.points);

            marker.bindPopup(
                `<div class="popup-kicker">STOP ${String(index + 1).padStart(2, "0")} · ${escapeHtml(mapShort(stop.mapKey))}</div>` +
                    `<b>${escapeHtml(stop.task._name)}</b>` +
                    `<div class="popup-objective">${escapeHtml(stop.objective._desc)}</div>` +
                    `<div class="popup-objective">${escapeHtml(stop.objective._typeLabel)}${stop.objective._count ? ` ×${stop.objective._count}` : ""}${stop.optional ? " · 可选" : ""}</div>`,
                mapPopupOptions()
            );

            marker._rrStop = stop;
            marker.on("popupopen", () => {
                marker.getElement()?.querySelector(".map-pin")?.classList.add("is-focus");
            });
            marker.on("popupclose", () => {
                marker.getElement()?.querySelector(".map-pin")?.classList.remove("is-focus");
            });

            state.markerByRef.set(`${stop.objective.id}:${stop.mapKey}`, marker);
            markerByPoint.set(pointKey, marker);
        });
    }

    function drawRoute() {
        if (!state.map) {
            return;
        }
        if (state.layers.route) {
            state.layers.route.clearLayers();
        }
        if (state.layers.points) {
            state.layers.points.clearLayers();
        }
        if (state.layers.zones) {
            state.layers.zones.clearLayers();
        }
        state.markerByRef.clear();

        if (!state.route) {
            return;
        }
        addRouteLine();
        addSpawnExtractMarkers();
        addStopMarkers();
        applyStairFloor();
        updateStairControls();
        fitRoute();
    }

    function previewPointsForTask(task) {
        return refsForTaskOnMap(task, state.mapKey).filter((ref) => ref.point);
    }

    function renderPreviewList() {
        if (!els.previewTaskList) return;
        const tasks = (state.currentTasks || []).filter((task) => previewPointsForTask(task).length);
        els.previewTaskList.innerHTML = tasks.length
            ? tasks.map((task) => {
                  const refs = previewPointsForTask(task);
                  return `<label class="preview-check"><input type="checkbox" data-preview-task="${escapeHtml(task.id)}" ${state.previewTasks.has(task.id) ? "checked" : ""}><span>${escapeHtml(task._name)} · ${refs.length}</span></label>`;
              }).join("")
            : '<p class="preview-empty">当前地图没有可显示的任务点。</p>';
        els.previewTaskList.querySelectorAll("[data-preview-task]").forEach((cb) => {
            cb.addEventListener("change", () => {
                const id = cb.dataset.previewTask;
                if (cb.checked) state.previewTasks.add(id); else state.previewTasks.delete(id);
                drawPreviewPoints();
            });
        });
        if (els.previewExtracts) els.previewExtracts.checked = Boolean(state.previewExtracts);
    }

    function drawPreviewPoints() {
        if (!state.map || !state.layers.preview) return;
        state.layers.preview.clearLayers();
        return;
        for (const task of state.currentTasks || []) {
            if (!state.previewTasks.has(task.id)) continue;
            const color = hashColor(task.id);
            for (const ref of previewPointsForTask(task)) {
                const icon = L.divIcon({
                    className: "preview-point-wrap",
                    html: `<div class="preview-pin" style="color:${color}"></div>`,
                    iconSize: [11, 11], iconAnchor: [5.5, 5.5],
                });
                L.marker(pointToLatLng(ref.point), { icon, zIndexOffset: 400 })
                    .bindPopup(`<div class="popup-kicker">PREVIEW</div><b>${escapeHtml(task._name)}</b><div class="popup-objective">${escapeHtml(ref.objective?._desc || "")}</div>`, mapPopupOptions())
                    .addTo(state.layers.preview);
            }
        }
        if (state.previewExtracts) {
            for (const extract of state.extracts || []) {
                const p = extract.position || extract;
                if (!Number.isFinite(Number(p?.x)) || !Number.isFinite(Number(p?.z))) continue;
                const exfilName = extract._displayName || extract.name || "撤离点";
                const icon = L.divIcon({
                    className: "preview-extract-wrap",
                    html: `<div class="preview-extract-marker"><b>E</b><span>${escapeHtml(exfilName)}</span></div>`,
                    iconSize: [180, 24], iconAnchor: [10, 12],
                });
                L.marker(pointToLatLng({ x: p.x, z: p.z }), { icon, zIndexOffset: 390 })
                    .bindPopup(`<div class="popup-kicker">EXFIL PREVIEW</div><b>${escapeHtml(exfilName)}</b>`, mapPopupOptions())
                    .addTo(state.layers.preview);
            }
        }
    }

    function setPreviewPanel(open) {
        state.previewOpen = false;
        if (els.previewPointsPanel) els.previewPointsPanel.hidden = true;
        return;
        if (!els.previewPointsPanel) return;
        els.previewPointsPanel.hidden = !state.previewOpen;
        if (state.previewOpen) {
            renderPreviewList();
            drawPreviewPoints();
        }
    }

    function locateNavigation() {
        if (!state.map) return;
        const point = state.currentPosition || state.route?.spawn || selectedSpawn() || null;
        if (!point) {
            toast("还没有可定位的位置：先连接截图或在地图标记 A 点。", 3000);
            return;
        }
        if (state.locateLayer) state.map.removeLayer(state.locateLayer);
        state.locateLayer = L.layerGroup().addTo(state.map);
        const icon = L.divIcon({
            className: "locate-nav-wrap",
            html: '<div class="locate-nav-marker">⌖</div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
        });
        L.marker(pointToLatLng(point), { icon, zIndexOffset: 1500, interactive: false })
            .bindPopup(`<div class="popup-kicker">LOCATE</div><b>当前位置</b><div class="popup-objective">x ${Number(point.x).toFixed(2)} / z ${Number(point.z).toFixed(2)}</div>`, mapPopupOptions())
            .addTo(state.locateLayer)
            .openPopup();
        L.circle(pointToLatLng(point), { radius: 45, color: "#57d8d2", weight: 1, opacity: 0.5, fillColor: "#57d8d2", fillOpacity: 0.08, interactive: false }).addTo(state.locateLayer);
        focusPoint(point);
        toast("定位导航：只显示当前位置，不改变路线。", 2400);
    }

    function focusPoint(point, markerKey = null) {
        if (!state.map || !point) {
            return;
        }
        const variant = interactiveVariant(state.mapConfig);
        const maxZoom = Math.max(5, Math.min(7, variant?.maxZoom || 6));
        const zoom = Math.min(maxZoom - 1, Math.max(4, state.map.getZoom()));
        state.map.setView(pointToLatLng(point), zoom, { animate: true });
        const marker = markerKey ? state.markerByRef.get(markerKey) : null;
        if (marker) {
            if (state.lastFocusedMarker && state.lastFocusedMarker !== marker) {
                state.lastFocusedMarker.getElement()?.querySelector(".map-pin")?.classList.remove("is-focus");
            }
            state.lastFocusedMarker = marker;
            marker.openPopup();
            marker.getElement()?.querySelector(".map-pin")?.classList.add("is-focus");
            setTimeout(() => marker.getElement()?.querySelector(".map-pin")?.classList.remove("is-focus"), 2600);
        }
    }

    /* ----------------------------------------------------------------------
       Map selection and route planning
       ---------------------------------------------------------------------- */

    /* danger + railway/power lines never change: rasterise them once so the
       compositor stops re-rasterising two big SVG overlays on every frame. */
    function rasterizeAccentLayer(parsed, root, variant, mapBounds) {
        return new Promise((resolve) => {
            const ns = "http://www.w3.org/2000/svg";
            const dangerAll = [...parsed.querySelectorAll('[class*="danger"]')];
            const dangerNodes = dangerAll.filter((node) => !dangerAll.some((other) => other !== node && other.contains(node)));
            const railGroups = ["Railway", "Powerlines"].map((id) => parsed.querySelector("#" + id)).filter(Boolean);
            if (!dangerNodes.length && !railGroups.length) { resolve(null); return; }
            const svg = document.createElementNS(ns, "svg");
            const viewBox = root.getAttribute("viewBox") || "0 0 1000 1000";
            svg.setAttribute("viewBox", viewBox);
            svg.setAttribute("preserveAspectRatio", "none");
            const style = document.createElementNS(ns, "style");
            style.textContent = ".danger,.danger_small{fill:rgba(255,45,45,0.32)!important;stroke:#ff4d4d!important;stroke-dasharray:4 2;stroke-width:1.4}.railroad{fill:none;stroke:#d8ae4a!important;stroke-width:2.2;stroke-dasharray:10 6}.powerline{fill:none;stroke:#ffd400!important;stroke-width:1.4;stroke-dasharray:4 4}";
            svg.appendChild(style);
            for (const node of dangerNodes) svg.appendChild(document.importNode(node, true));
            for (const group of railGroups) svg.appendChild(document.importNode(group, true));
            const box = viewBox.trim().split(/\s+/).map(Number);
            const ratio = box[2] && box[3] ? box[2] / box[3] : 1;
            const size = 2048;
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(ratio >= 1 ? size : size * ratio);
            canvas.height = Math.round(ratio >= 1 ? size / ratio : size);
            const img = new Image();
            img.onload = () => {
                try {
                    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(L.imageOverlay(canvas.toDataURL("image/png"), variant.svgBounds ? getBounds(variant.svgBounds) : mapBounds, { interactive: false, className: "map-accent-image" }));
                } catch (error) { resolve(null); }
            };
            img.onerror = () => resolve(null);
            img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        });
    }

    function applyMapStyle() {
        const base = state.layers && state.layers.base;
        if (!base) return;
        const tiles = state.baseTileLayer;
        const svg = state.baseSvgOverlay;
        const danger = state.baseDangerOverlay;
        const rail = state.baseRailOverlay;
        for (const layer of [tiles, svg, danger, rail]) {
            if (layer && base.hasLayer(layer)) base.removeLayer(layer);
        }
        const satellite = state.mapStyle === "satellite" && tiles;
        if (satellite) {
            tiles.addTo(base);
            if (danger) danger.addTo(base);
            if (rail) rail.addTo(base);
        } else if (svg) {
            svg.addTo(base);
        } else if (tiles) {
            tiles.addTo(base);
        }
        const button = els.mapStyleBtn;
        if (button) {
            button.hidden = !tiles || !svg;
            button.classList.toggle("is-on", Boolean(satellite));
            button.setAttribute("aria-checked", satellite ? "true" : "false");
        }
    }

    async function selectMap(mapKey, options = {}) {
        if (mapKey !== state.mapKey) state.completedObjectives.clear();
        const entry = state.mapCatalog.find((item) => item.key === mapKey);
        if (!entry) {
            toast("这张地图暂时没有可用的交互地图。", 2600);
            return false;
        }
        if (state.mode === "season") {
            return selectSeasonMap(entry.key);
        }
        els.seasonMapUI.hidden = true;
        els.stage.classList.remove("is-season");
        if (state.routePresentMode) {
            closeRoutePresentation();
        }
        if (state.spawnPickMode) {
            closeSpawnPicker();
        }
        closeSheets();
        state.taskQuery = "";
        state.traderFilter = "all";
        els.taskSearch.value = "";
        if (state.layers) {
            for (const group of Object.values(state.layers)) {
                try { group.clearLayers(); } catch (error) { /* ignore */ }
            }
        }
        document.querySelectorAll('.map-danger-svg, .map-rail-svg').forEach((node) => node.remove());
        const stageEl = document.getElementById('stage');
        if (stageEl) {
            stageEl.classList.add('is-map-switching');
            setTimeout(() => stageEl.classList.remove('is-map-switching'), 1100);
        }
        state.mapKey = entry.key;
        state.mapConfig = entry.config;
        state.apiMap = entry.apiMap;
        state.spawns = buildSpawns(entry.key).concat(customSpawnsForMap(entry.key));
        state.extracts = buildExtracts(entry.key);
        state.baseTileLayer = null;
        state.baseSvgOverlay = null;
        state.baseDangerOverlay = null;
        state.baseRailOverlay = null;
        state.selectedSpawnId = state.spawns[0]?.id || null;
        state.selectedExtractId = defaultExtractId(state.extracts);
        state.route = null;
        state.currentTasks = tasksForMap(entry.key);
        updateStairControls();

        if (!options.keepTasks) {
            // Task selection is intentionally empty on a fresh map. The player
            // should never have to delete auto-selected starter tasks.
            state.selectedTaskIds.clear();
            state.taskPriorities = {};
        }

        window.scrollTo(0, 0);
        if (els.dockScroll) els.dockScroll.scrollTop = 0;
        renderMapChips();
        renderSelects();
        renderTaskList();
        renderSelectedTasks();
        renderRoutePanel();
        renderPreviewList();
        updateStageHeader();
        updateSelectedSummary();
        savePrefs();

        els.routeStats.hidden = true;
        els.mapEmptyNote.classList.remove("is-hidden");
        els.mapLoading.classList.remove("is-hidden");

        // Do not make the whole app wait for a large SVG map. The map object is
        // created synchronously inside mountMap; the visual overlay streams in.
        mountMap().then(() => updateStairControls()).catch((error) => {
            console.error(error);
            els.mapLoading.classList.add("is-hidden");
            toast("地图加载失败，任务与路线数据仍可使用。", 3400);
        });

        if (state.route) {
            drawRoute();
        }
        return true;
    }

    function tasksForMap(mapKey) {
        if (state.tasksByMapCache.has(mapKey)) {
            return state.tasksByMapCache.get(mapKey);
        }
        const candidates = state.tasks
            .filter((task) => task._mapKeys.has(mapKey))
            .map((task) => ({
                task,
                located: refsForTaskOnMap(task, mapKey).length > 0,
            }));
        candidates.sort((a, b) => {
            return (
                Number(b.located) - Number(a.located) ||
                (a.task.minPlayerLevel || 1) - (b.task.minPlayerLevel || 1) ||
                Number(a.task.kappaRequired) - Number(b.task.kappaRequired) ||
                a.task._name.localeCompare(b.task._name, "zh-CN")
            );
        });
        const result = candidates.map((candidate) => candidate.task);
        state.tasksByMapCache.set(mapKey, result);
        return result;
    }

    function selectedSpawn() {
        if (state.desktopStartMode) {
            if (!state.currentPosition) return null;
            return {
                id: "current-position",
                x: Number(state.currentPosition.x),
                z: Number(state.currentPosition.z),
                y: Number(state.currentPosition.y || 0),
                name: "当前位置",
                detail: "电脑端 A 点 · 截图 / 鼠标落点",
                count: 1,
                custom: true,
            };
        }
        if (state.allowEmptySpawn && !state.selectedSpawnId) return null;
        return state.spawns.find((spawn) => spawn.id === state.selectedSpawnId) || state.spawns[0] || null;
    }

    function selectedExtract() {
        return state.extracts.find((extract) => `${extract._displayName}:${roundCoord(extract.x)}:${roundCoord(extract.z)}` === state.selectedExtractId) || null;
    }

    function nearestExtractTo(point) {
        let best = null;
        let bestDistance = Infinity;
        for (const extract of availableExtracts()) {
            const d = distance(point, extract);
            if (d < bestDistance) {
                best = extract;
                bestDistance = d;
            }
        }
        return best ? { ...best, _distance: bestDistance } : null;
    }

    function optimizeOrder(start, items, end) {
        if (!items.length) {
            return [];
        }
        if (items.length === 1) {
            return items.slice();
        }
        const remaining = items.slice();
        const ordered = [];
        let current = start;
        while (remaining.length) {
            let bestIndex = 0;
            let bestDistance = Infinity;
            for (let i = 0; i < remaining.length; i += 1) {
                const d = distance(current, remaining[i].point || remaining[i]);
                if (d < bestDistance) {
                    bestDistance = d;
                    bestIndex = i;
                }
            }
            const next = remaining.splice(bestIndex, 1)[0];
            ordered.push(next);
            current = next.point || next;
        }

        if (ordered.length <= 2) {
            return ordered;
        }

        // Keep the start fixed and (when supplied) the end fixed. 2-opt works on
        // node wrappers so the item order can be reconstructed afterwards.
        const nodes = [{ item: null, point: start }];
        for (const item of ordered) {
            nodes.push({ item, point: item.point || item });
        }
        if (end) {
            nodes.push({ item: null, point: end });
        }

        let improved = true;
        let guard = 0;
        while (improved && guard < 80) {
            improved = false;
            for (let i = 0; i < nodes.length - 3; i += 1) {
                for (let j = i + 2; j < nodes.length - 1; j += 1) {
                    const a = nodes[i].point;
                    const b = nodes[i + 1].point;
                    const c = nodes[j].point;
                    const d = nodes[j + 1].point;
                    const delta = distance(a, c) + distance(b, d) - distance(a, b) - distance(c, d);
                    if (delta < -0.05) {
                        const reversed = nodes.slice(i + 1, j + 1).reverse();
                        nodes.splice(i + 1, j - i, ...reversed);
                        improved = true;
                        guard += 1;
                    }
                }
            }
        }

        const endIndex = end ? nodes.length - 1 : nodes.length;
        return nodes
            .slice(1, endIndex)
            .map((node) => node.item)
            .filter(Boolean);
    }

    function resetPlanning() {
        closeSheets();
        if (state.routePresentMode) closeRoutePresentation();
        if (state.spawnPickMode) closeSpawnPicker();
        state.route = null;
        state.routeComplete = false;
        state.selectedTaskIds.clear();
        state.taskPriorities = {};
        state.completedObjectives.clear();
        state.customWaypoints[state.mapKey] = [];
        saveCustomWaypoints();
        state.acceptedKeyPlan = [];
        state.includeKeyRoute = false;
        state.selectedSpawnId = null;
        state.allowEmptySpawn = true;
        state.selectedExtractId = null;
        if (state.layers.route) state.layers.route.clearLayers();
        if (state.presentLayer) state.presentLayer.clearLayers();
        els.routeStats.hidden = true;
        els.mapEmptyNote.classList.remove("is-hidden");
        renderSelects();
        renderTaskList();
        renderSelectedTasks();
        renderRoutePanel();
        updateSelectedSummary();
        els.planBtnLabel.textContent = "生成行动路线";
        switchTab("plan");
        els.dockScroll.scrollTop = 0;
        window.scrollTo(0, 0);
        savePrefs();
        toast("已回到规划：任务和出生点已重置。", 2600);
    }
    function keyPickupPlan(tasks) {
        const plan = [];
        const seen = new Set();
        for (const task of tasks) {
            const ids = new Set();
            for (const objective of task.objectives || []) {
                for (const row of objective.requiredKeys || []) {
                    if (Array.isArray(row)) row.forEach((id) => ids.add(id));
                    else if (row) ids.add(row);
                }
            }
            for (const needed of task.neededKeys || []) {
                for (const id of needed?.keys || []) ids.add(id);
            }
            for (const id of ids) {
                const pickup = KEY_PICKUPS[id];
                if (!pickup || pickup.map !== state.mapKey || seen.has(id)) continue;
                seen.add(id);
                const objective =
                    (task.objectives || []).find((item) =>
                        (item.requiredKeys || []).some((row) =>
                            Array.isArray(row) ? row.includes(id) : row === id
                        )
                    ) || (task.objectives || [])[0];
                if (!objective) continue;
                const override = (state.keyPointOverrides[state.mapKey] || {})[id];
                const point = override ? { ...pickup, ...override } : pickup;
                plan.push({ task, objective, keyId: id, ...point });
            }
        }
        return plan;
    }

    function keyRefsFromPlan(plan) {
        return plan.map((item) => ({
            task: item.task,
            objective: item.objective,
            point: { x: item.x, z: item.z },
            zone: null,
            keyPickup: true,
            keyName: state.keyNames[item.keyId] || item.name,
            keyLabel: item.label,
        }));
    }

    function beginKeyCalibration() {
        if (!state.pendingKeyPlan.length || !state.map) return;
        const options = state.pendingRouteOptions || {};
        const first = state.pendingKeyPlan[0];
        els.keyPrompt.hidden = true;
        closeSheets();
        if (state.spawnPickMode) closeSpawnPicker();
        if (state.keyCalibrateHandler) {
            state.map.off("click", state.keyCalibrateHandler);
        }
        state.keyCalibrateHandler = (event) => {
            const x = Number(event.latlng.lng);
            const z = Number(event.latlng.lat);
            state.keyPointOverrides[state.mapKey] = state.keyPointOverrides[state.mapKey] || {};
            state.keyPointOverrides[state.mapKey][first.keyId] = { x, z };
            try {
                localStorage.setItem("trr.keyPoints", JSON.stringify(state.keyPointOverrides));
            } catch (error) { /* storage can be unavailable */ }
            state.map.off("click", state.keyCalibrateHandler);
            state.keyCalibrateHandler = null;
            toast("钥匙点已校准，正在按新位置重新规划。", 3200);
            beginRoutePlanning(options);
        };
        state.map.once("click", state.keyCalibrateHandler);
        toast("点击 Brodion 酒吧吧台的位置（只校准钥匙点）", 5000);
    }

    function beginRoutePlanning(options = {}) {
        if (state.desktopStartMode && state.positionAwaiting) {
            toast("先进入战局并截一张图，识别到新位置后再生成路线。", 3600);
            return;
        }
        const plan = keyPickupPlan(selectedCurrentTasks());
        if (!plan.length) {
            state.acceptedKeyPlan = [];
            state.includeKeyRoute = false;
            makeRoute(options);
            return;
        }
        state.pendingKeyPlan = plan;
        state.pendingRouteOptions = options;
        els.keyPromptBody.innerHTML = `<p>这些钥匙和任务在同一张地图，并且是 100% 刷新：</p><ul>${plan
            .map((item) => `<li><b>${escapeHtml(state.keyNames[item.keyId] || item.name)}</b><br><small>${escapeHtml(item.label)}</small></li>`)
            .join("")}</ul><p>加入路线后，会先去拿钥匙，再去任务点。</p>`;
        els.keyPrompt.hidden = false;
    }

    function makeRoute(options = {}) {
        if (state.desktopStartMode && state.positionAwaiting) {
            toast("先进入战局并截一张图，识别到新位置后再生成路线。", 3600);
            return;
        }
        const spawn = options.startPoint ? { ...options.startPoint } : selectedSpawn();
        if (!spawn) {
            toast(state.desktopStartMode ? "先在「当前位置」设置 A 点，再生成路线。" : "当前地图没有可用的出生点数据。", 3200);
            return;
        }

        const selectedTasks = state.currentTasks.filter((task) => state.selectedTaskIds.has(task.id));
        const customPoints = currentCustomWaypoints();
        if (!selectedTasks.length && !customPoints.length) {
            toast("先勾选至少一个本图任务，或加入自定义路径点。");
            switchTab("plan");
            return;
        }

        const skipOptional = true;
        let refs = [];
        let noCoordTasks = 0;
        for (const task of selectedTasks) {
            const taskRefs = refsForTaskOnMap(task, state.mapKey);
            if (!taskRefs.length) {
                noCoordTasks += 1;
                continue;
            }
            for (const ref of taskRefs) {
                if (skipOptional && ref.optional) {
                    continue;
                }
                if (state.completedObjectives?.has(`${ref.task.id}:${ref.objective.id}`)) {
                    continue;
                }
                refs.push(ref);
            }
        }

        for (const point of customPoints) {
            refs.push(customWaypointRef(point));
        }

        if (!refs.length) {
            toast("所选任务只有可选目标，或目标没有固定坐标。");
            return;
        }

        const seen = new Set();
        refs = refs.filter((ref) => {
            const key = `${ref.objective.id}:${roundCoord(ref.point.x)}:${roundCoord(ref.point.z)}`;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });

        if (refs.length > 30) {
            refs = refs.slice(0, 30);
            toast("目标点超过 30 个，只规划前 30 个。");
        }

        if (typeof options.includeKeys === "boolean") {
            state.includeKeyRoute = options.includeKeys;
        }
        const keyRefs = state.includeKeyRoute ? keyRefsFromPlan(state.acceptedKeyPlan) : [];
        let end = null;
        let loop = false;
        if (false) {
            end = { ...spawn };
            loop = true;
        } else if (selectedExtract()) {
            end = { ...selectedExtract(), name: selectedExtract()._displayName };
        }

        keyRefs.forEach((ref) => { ref.priority = priorityForTask(ref.task.id); });
        refs.forEach((ref) => {
            ref.priority = ref.custom ? (Number(ref.priority) || 3) : priorityForTask(ref.task.id);
        });

        // Priorities are strict tiers: all P1 first, then P2, then P3.  Inside
        // each tier the normal nearest-neighbour + 2-opt order is used, with
        // key pickups pinned ahead of their task.
        const activePriorities = [1, 2, 3].filter(
            (p) => keyRefs.some((ref) => ref.priority === p) || refs.some((ref) => ref.priority === p)
        );
        let ordered = [];
        let current = spawn;
        activePriorities.forEach((priority, index) => {
            const isLast = index === activePriorities.length - 1;
            const keyPart = keyRefs.filter((ref) => ref.priority === priority);
            const taskPart = refs.filter((ref) => ref.priority === priority);
            if (keyPart.length) {
                const keyEnd = isLast && !taskPart.length ? end : null;
                const keyOrdered = optimizeOrder(current, keyPart, keyEnd);
                ordered.push(...keyOrdered);
                current = keyOrdered[keyOrdered.length - 1]?.point || current;
            }
            if (taskPart.length) {
                const taskOrdered = optimizeOrder(current, taskPart, isLast ? end : null);
                ordered.push(...taskOrdered);
                current = taskOrdered[taskOrdered.length - 1]?.point || current;
            }
        });
        if (!ordered.length) {
            ordered = optimizeOrder(spawn, refs, end);
        }
        // Extraction objectives are route endings, never intermediate tasks.
        const extractRefs = ordered.filter((ref) => ref.objective?.type === "extract");
        if (extractRefs.length) {
            ordered = ordered.filter((ref) => ref.objective?.type !== "extract").concat(extractRefs);
        }

        if (!end && ordered.length) {
            const nearest = nearestExtractTo(ordered[ordered.length - 1].point);
            if (nearest) {
                end = {
                    x: nearest.x,
                    z: nearest.z,
                    name: nearest._displayName,
                    detail: `自动建议 · 距最后目标 ${formatDistance(nearest._distance)}`,
                    id: nearest.id,
                    recommended: true,
                };
            }
        }

        const stairMode = Boolean(state.stairRouteEnabled && stairSupported(state.mapKey));
        const stops = ordered.map((ref, index) => ({
            ...ref,
            order: index + 1,
            floor: stairFloorForPoint(ref.point),
            legDistance: index === 0 ? distance(spawn, ref.point) : distance(ordered[index - 1].point, ref.point),
        }));

        const legAnchors = [spawn, ...stops.map((stop) => ({ ...stop.point, floor: stop.floor })), ...(end ? [{ ...end, floor: stairFloorForPoint(end) }] : [])];
        const legs = [];
        for (let i = 1; i < legAnchors.length; i += 1) {
            const leg = stairMode
                ? stairPathForLeg(legAnchors[i - 1], legAnchors[i])
                : { path: [legAnchors[i - 1], legAnchors[i]], stairs: [], distance: distance(legAnchors[i - 1], legAnchors[i]), fromFloor: stairFloorForPoint(legAnchors[i - 1]), toFloor: stairFloorForPoint(legAnchors[i]) };
            legs.push(leg);
        }
        stops.forEach((stop, index) => {
            stop.legDistance = legs[index]?.distance ?? stop.legDistance;
            stop.stairTransition = legs[index]?.stairs?.length ? legs[index].stairs[legs[index].stairs.length - 1] : null;
        });
        let totalDistance = legs.reduce((sum, leg) => sum + leg.distance, 0);

        const tasksUsed = new Set(stops.map((stop) => stop.task.id)).size;

        state.routeComplete = false;
        state.route = {
            spawn,
            stops,
            end,
            loop,
            totalDistance,
            tasksUsed,
            noCoordTasks,
            skippedOptional: skipOptional,
            stairMode,
            legs,
            generatedAt: Date.now(),
        };

        renderRoutePanel();
        drawRoute();
        updateSelectedSummary();
        els.routeStats.hidden = false;
        els.statDistance.textContent = formatDistance(totalDistance);
        els.statTime.textContent = formatMinutes(totalDistance, stops.length);
        els.statStops.textContent = String(stops.length);
        els.mapEmptyNote.classList.add("is-hidden");
        els.planBtnLabel.textContent = "重新规划路线";
        switchTab("route");
        savePrefs();
        if (options.present) {
            setTimeout(() => startRoutePresentation(0), 520);
        }
    }

    function renderRoutePanel() {
        if (state.mode === "locate") {
            els.routeContent.innerHTML = `<div class="empty-state">
                <span class="empty-icon">⌖</span>
                <strong>定位导航</strong>
                <p>只显示截图识别到的当前位置，不选择任务，不生成路线。</p>
            </div>`;
            return;
        }
        if (state.mode === "season") {
            renderSeasonRoutePanel();
            return;
        }
        if (!state.route) {
            els.routeContent.innerHTML = `<div class="empty-state">
                <span class="empty-icon">⌁</span>
                <strong>还没有路线</strong>
                <p>在“规划”里搜索任务，然后生成行动路线。</p>
            </div>`;
            return;
        }

        const route = state.route;
        const endName = route.end ? route.end.name : "最后一个目标";
        const stopRows = route.stops
            .map((stop, index) => {
                const taskStart = index === 0 || route.stops[index - 1].task.id !== stop.task.id;
                const isKey = Boolean(stop.keyPickup);
                const stopTitle = isKey
                    ? `钥匙 · ${stop.keyName || stop.keyLabel || "钥匙"}`
                    : stop.task._name;
                const stopDesc = isKey
                    ? `拾取钥匙${stop.keyLabel ? ` · ${stop.keyLabel}` : ""}`
                    : stop.objective._desc;
                const meta = [
                    `<span class="step-tag">${isKey ? "钥匙" : escapeHtml(stop.objective._typeLabel)}</span>`,
                    route.stairMode ? `<span class="step-tag stair-floor-tag">${escapeHtml(stairFloorLabel(stop.floor))}</span>` : "",
                    route.stairMode && stop.stairTransition ? `<span class="step-tag stair-use-tag">经楼梯 ${escapeHtml(String(stop.stairTransition.id || "").split("-").pop())}</span>` : "",
                    stop.objective._count ? `${stop.objective._count}` : "",
                    stop.optional ? '<span class="step-tag optional">可选</span>' : "",
                    `<i></i><span>+${formatDistance(stop.legDistance)}</span>`,
                ]
                    .filter(Boolean)
                    .join("");
                return `<li class="step-item${taskStart ? " is-task-start" : ""}" data-step="${index}" tabindex="0">
                    <div class="step-card">
                        <div class="step-card-head">
                            <strong>${escapeHtml(stopTitle)}</strong>
                            <span class="step-index">${String(index + 1).padStart(2, "0")}</span>
                        </div>
                        <p class="step-objective">${escapeHtml(stopDesc)}</p>
                        <div class="step-meta">${meta}</div>
                        <span class="step-focus">⌖</span>
                    </div>
                </li>`;
            })
            .join("");

        const noCoordNote = route.noCoordTasks
            ? `<p class="route-note">${route.noCoordTasks} 个任务没有固定坐标，未画入路线，但仍可在“目标”里查看。</p>`
            : "";

        els.routeContent.innerHTML = `<div class="route-summary">
                <div class="route-summary-head">
                    <div>
                        <h3>${escapeHtml(mapLabel(state.mapKey))} · 行动序列</h3>
                        <p>${route.stops.length} 个目标点 / ${route.tasksUsed} 个任务 · 终点：${escapeHtml(endName)}</p>
                    </div>
                    <span class="mini-btn" style="border:0;padding:0;color:var(--dim)">${route.loop ? "LOOP" : "ONE WAY"}</span>
                </div>
                <div class="route-kpis">
                    <div class="route-kpi"><small>总距离</small><strong>${formatDistance(route.totalDistance)}</strong></div>
                    <div class="route-kpi"><small>预计耗时</small><strong>${formatMinutes(route.totalDistance, route.stops.length)}</strong></div>
                    <div class="route-kpi"><small>目标点</small><strong>${route.stops.length}</strong></div>
                </div>
            </div>
            ${route.end && route.end.recommended ? `<p class="route-note">建议撤离点：${escapeHtml(route.end.name)}。可在规划里手动指定其他撤离点。</p>` : ""}
            ${route.stairMode ? `<p class="route-note stair-route-note">已加入楼梯寻路：跨楼层点会经过楼梯节点，虚线指向需要使用的楼梯。</p>` : ""}
            ${noCoordNote}
            <div class="route-toolbar"><strong>SEQUENCE</strong><small>点击目标，地图定位</small></div>
            <ol class="step-list">${stopRows}</ol>
            <details class="route-explainer">
                <summary>这条路线是怎么排的？</summary>
                <p>以出生点为起点，先按最近目标贪心排序，再用 2-opt 反复交换路段缩短总距离；如果指定了撤离点，会把它固定在终点。距离按地图坐标的直线距离估算，耗时按 1.5m/s 步行与每个目标 25 秒交互估算。</p>
            </details>`;
    }

    /* ----------------------------------------------------------------------
       Task sheet
       ---------------------------------------------------------------------- */

    function openTaskSheet(taskId) {
        return; // requirement viewer removed in this build
        const task = state.tasksById.get(taskId);
        if (!task) {
            return;
        }
        state.sheetTaskId = taskId;

        const allMapKeys = Array.from(task._mapKeys);
        const locatedRefs = refsForTask(task);
        const selected = state.selectedTaskIds.has(task.id);
        const trader = task._trader;

        els.sheetTrader.textContent = trader.short;
        els.sheetTrader.style.color = trader.color;
        els.sheetTrader.style.borderColor = `${trader.color}44`;
        els.sheetTrader.style.background = `${trader.color}14`;
        els.sheetKicker.textContent = `TASK FILE // ${trader.name.toUpperCase()}`;
        els.sheetTitle.textContent = task._name;

        const meta = [
            `<span class="meta-chip">${escapeHtml(trader.cn)}</span>`,
            `<span class="meta-chip">Lv.${task.minPlayerLevel || 1}</span>`,
            `<span class="meta-chip">${escapeHtml(allMapKeys.map(mapLabel).join(" / ") || "无地图限制")}</span>`,
            task.kappaRequired ? '<span class="meta-chip accent">Kappa</span>' : "",
            task.lightkeeperRequired ? '<span class="meta-chip accent">Lightkeeper</span>' : "",
            task.factionName && task.factionName !== "Any" ? `<span class="meta-chip">${escapeHtml(task.factionName)}</span>` : "",
        ]
            .filter(Boolean)
            .join("");
        els.sheetMeta.innerHTML = meta;

        const objectiveRows = task.objectives
            .map((objective, index) => {
                const refs = [];
                for (const mapKey of objectiveMapKeys(objective)) {
                    const ref = buildObjectiveRef(task, objective, mapKey);
                    if (ref) {
                        refs.push(ref);
                    }
                }
                const current = refs.find((ref) => ref.mapKey === state.mapKey) || refs[0] || null;
                const located = Boolean(current);
                const mapText = current ? mapLabel(current.mapKey) : "";
                const optional = objective._optional ? '<span class="obj-optional">可选</span>' : "";
                const count = objective._count ? `<span>×${objective._count}</span>` : "";
                const pointsText = current && current.points.length > 1 ? `<span>${current.points.length} 个可能点</span>` : "";
                const multiPoint = refs.some((ref) => ref.points.length > 1);
                const excluded = state.excludedObjectives.has(`${task.id}:${objective.id}`);
                const objectiveButton = `<button class="objective-row${located ? " is-located" : ""}" type="button" data-objective-index="${index}" ${located ? "" : "disabled"}>
                    <span class="obj-index">${index + 1}</span>
                    <span class="obj-main">
                        <span class="obj-text">${escapeHtml(objective._desc)}</span>
                        <span class="obj-meta">
                            <span>${escapeHtml(objective._typeLabel)}</span>
                            ${count}
                            ${optional}
                            ${mapText ? `<span class="obj-map">${escapeHtml(mapText)}</span>` : ""}
                            ${pointsText}
                        </span>
                    </span>
                    ${located ? '<span class="obj-locate">定位 ⌖</span>' : ""}
                </button>`;
                return multiPoint ? `<div class="objective-row-wrap">${objectiveButton}<label class="obj-exclude" title="取消后这个目标的点位不参与寻路"><input type="checkbox" data-exclude-objective="${escapeHtml(`${task.id}:${objective.id}`)}" ${excluded ? "" : "checked"}><span>参与</span></label></div>` : objectiveButton;
            })
            .join("");

        const prereqs = (task.taskRequirements || [])
            .filter(Boolean)
            .map((requirement) => {
                const prereqTask = state.tasksById.get(idOf(requirement.task));
                return prereqTask ? prereqTask._name : "";
            })
            .filter(Boolean);

        const desc =
            task.description && !/^[a-f0-9]{24}\s+(name|description)$/i.test(task.description)
                ? task.description
                : "";
        const failConditions = (task.failConditions || [])
            .filter(Boolean)
            .map((condition) => objectiveTranslation(condition))
            .filter(Boolean);
        const failSection = failConditions.length
            ? `<div class="sheet-section">
                    <h3>失败条件</h3>
                    <div class="prereq-list">${failConditions
                        .map((text) => `<span class="prereq-chip fail">${escapeHtml(text)}</span>`)
                        .join("")}</div>
               </div>`
            : "";
        const noRouteNote =
            !locatedRefs.size
                ? '<div class="sheet-section"><h3>路线提示</h3><p class="task-desc">这个任务在当前数据中没有固定坐标目标（可能是全局击杀、上交或技能类任务），因此不会画入地图路线。</p></div>'
                : "";

        els.sheetBody.innerHTML = `
            ${desc ? `<div class="sheet-section"><h3>简报</h3><p class="task-desc">${escapeHtml(desc)}</p></div>` : ""}
            ${task._requirementsText ? `<div class="sheet-section"><h3>获取条件</h3><p class="task-desc">${escapeHtml(task._requirementsText)}</p></div>` : ""}
            <div class="sheet-section">
                <h3>任务要求 · ${task.objectives.length} 项</h3>
                ${objectiveRows || '<p class="task-desc">这个任务没有可解析的目标条目。</p>'}
            </div>
            ${task._notes ? `<div class="sheet-section"><h3>任务备注</h3><p class="task-desc">${escapeHtml(task._notes)}</p></div>` : ""}
            ${failSection}
            ${noRouteNote}
            <div class="sheet-section">
                <h3>前置条件</h3>
                ${
                    prereqs.length
                        ? `<div class="prereq-list">${prereqs.map((name) => `<span class="prereq-chip">${escapeHtml(name)}</span>`).join("")}</div>`
                        : `<p class="task-desc">${task._requirementsText ? escapeHtml(task._requirementsText) : "无前置任务。等级与商人条件请以游戏内任务页为准。"}</p>`
                }
            </div>
        `;

        els.sheetWiki.href = task._wiki || "https://tarkov.dev/tasks";
        els.sheetSelectBtn.textContent = selected ? "从路线移除" : "加入路线";
        els.sheetSelectBtn.dataset.taskId = task.id;
        els.sheetSelectBtn.classList.toggle("is-remove", selected);

        openSheet(els.taskSheet);
    }

    async function locateObjective(taskId, objectiveIndex) {
        const task = state.tasksById.get(taskId);
        const objective = task?.objectives?.[objectiveIndex];
        if (!task || !objective) {
            return;
        }
        let ref = null;
        const mapKeys = Array.from(objectiveMapKeys(objective));
        const orderedKeys = [state.mapKey, ...mapKeys.filter((key) => key !== state.mapKey)];
        for (const mapKey of orderedKeys) {
            ref = buildObjectiveRef(task, objective, mapKey);
            if (ref) {
                break;
            }
        }
        if (!ref) {
            toast("这个目标没有可定位的坐标。");
            return;
        }

        closeSheets();
        if (ref.mapKey !== state.mapKey) {
            const switched = await selectMap(ref.mapKey, { keepTasks: true });
            if (!switched) {
                return;
            }
            await new Promise((resolve) => setTimeout(resolve, 220));
        }
        switchTab("plan");
        setTimeout(() => {
            focusPoint(ref.point, `${ref.objective.id}:${ref.mapKey}`);
            toast(`${task._name} · ${objective._typeLabel}`, 2400);
        }, 300);
    }

    /* ----------------------------------------------------------------------
       Route interactions
       ---------------------------------------------------------------------- */

    function focusStep(index) {
        const stop = state.route?.stops?.[index];
        if (!stop) {
            return;
        }
        focusPoint(stop.point, `${stop.objective.id}:${stop.mapKey}`);
        if (window.innerWidth < 880) {
            els.stage.classList.remove("is-collapsed");
        }
    }

    function routeAsText() {
        if (state.mode === "season") {
            if (!state.seasonRoute) return "";
            const season = seasonForMap(state.mapKey);
            const lines = [`塔科夫赛季文件路线 · ${season ? season.name : mapLabel(state.mapKey)}`];
            state.seasonRoute.stops.forEach((stop, index) => {
                lines.push(`${index + 1}. [${stop.spot.name}] ${stop.floorLabel || ""} · 网格 ${Math.round(stop.spot.x)} / ${Math.round(stop.spot.z)}`);
            });
            lines.push("由 RAID ROUTER 生成 · 所有可能刷新点的最短巡视顺序。");
            return lines.join("\n");
        }
        if (!state.route) {
            return "";
        }
        const lines = [`塔科夫行动路线 · ${mapLabel(state.mapKey)}`, `出生点：${state.route.spawn.name}`];
        state.route.stops.forEach((stop, index) => {
            lines.push(`${index + 1}. [${stop.task._name}] ${stop.objective._desc}`);
        });
        if (state.route.end) {
            lines.push(`撤离：${state.route.end.name}`);
        }
        lines.push(`总距离：${formatDistance(state.route.totalDistance)} · 预计 ${formatMinutes(state.route.totalDistance, state.route.stops.length)}`);
        lines.push("由 RAID ROUTER 生成 · 路线为直线估算，请结合实际地形。");
        return lines.join("\n");
    }

    async function copyRoute() {
        const text = routeAsText();
        if (!text) {
            toast("还没有可复制的路线。");
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            toast("路线清单已复制。");
        } catch (error) {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            textarea.remove();
            toast("路线清单已复制。");
        }
    }

    /* ----------------------------------------------------------------------
       UI state
       ---------------------------------------------------------------------- */

    function updateStageHeader() {
        if (state.mode === "locate") {
            els.stageMapName.textContent = mapLabel(state.mapKey);
            els.stageSubline.textContent = "LOCATE ONLY · SCREENSHOT POSITION";
            return;
        }
        const season = state.mode === "season" ? seasonForMap(state.mapKey) : null;
        if (season) {
            els.stageMapName.textContent = season.name;
            els.stageSubline.textContent = "SEASON FILES · KORD BREACH";
            return;
        }
        els.stageMapName.textContent = mapLabel(state.mapKey);
        const map = state.apiMap;
        const parts = [mapShort(state.mapKey)];
        if (map) {
            if (map.raidDuration) {
                parts.push(`${map.raidDuration} MIN`);
            }
            if (map.players) {
                parts.push(`${map.players} PLAYERS`);
            }
        }
        parts.push("PMC RAID");
        els.stageSubline.textContent = parts.join(" · ");
    }

    function switchTab(tabName) {
        tabName = "plan"; // route / tasks pages removed in this build
        const tabs = $$(".dock-tab");
        const panels = $$(".panel");
        for (const tab of tabs) {
            tab.classList.toggle("is-active", tab.dataset.tab === tabName);
        }
        for (const panel of panels) {
            panel.classList.toggle("is-active", panel.dataset.panel === tabName);
        }
        els.dockScroll.scrollTop = 0;
    }

    function openTaskPicker() {
        state.traderFilter = "all";
        if (!state.currentTasks.length) {
            toast("当前地图还没有任务数据。", 2400);
            return;
        }
        state.taskQuery = "";
        els.taskSearch.value = "";
        renderTaskList();
        openSheet(els.taskPicker);
        setTimeout(() => els.taskSearch.focus(), 360);
    }

    function openSheet(sheet) {
        closeSheets();
        els.modalBackdrop.hidden = false;
        sheet.hidden = false;
        requestAnimationFrame(() => {
            els.modalBackdrop.classList.add("is-visible");
            sheet.classList.add("is-open");
        });
        document.body.classList.add("sheet-open");
    }

    function closeSheets() {
        const sheets = [els.taskSheet, els.helpSheet, els.taskPicker, els.prepSheet, els.supportSheet, els.customSpawnSheet, els.prioritySheet].filter(Boolean);
        for (const sheet of sheets) {
            sheet.classList.remove("is-open");
            setTimeout(() => {
                if (!sheet.classList.contains("is-open")) {
                    sheet.hidden = true;
                }
            }, 320);
        }
        els.modalBackdrop.classList.remove("is-visible");
        setTimeout(() => {
            if (!sheets.some((sheet) => sheet.classList.contains("is-open"))) {
                els.modalBackdrop.hidden = true;
            }
        }, 320);
        document.body.classList.remove("sheet-open");
    }

    function toggleTask(taskId) {
        if (state.routePresentMode) {
            closeRoutePresentation();
        }
        if (state.selectedTaskIds.has(taskId)) {
            state.selectedTaskIds.delete(taskId);
            delete state.taskPriorities[taskId];
        } else {
            state.selectedTaskIds.add(taskId);
            if (!state.taskPriorities[taskId]) state.taskPriorities[taskId] = 3;
        }
        if (state.route) {
            state.route = null;
            state.map?.closePopup();
            drawRoute();
            els.routeStats.hidden = true;
            els.mapEmptyNote.classList.remove("is-hidden");
        }
        renderTaskList();
        renderSelectedTasks();
        renderRoutePanel();
        renderSelects();
        updateSelectedSummary();
        if (state.sheetTaskId === taskId) {
            const task = state.tasksById.get(taskId);
            els.sheetSelectBtn.textContent = state.selectedTaskIds.has(taskId) ? "从路线移除" : "加入路线";
        }
    }

    function selectVisibleTasks() {
        const visible = getVisibleTasks();
        if (!visible.length) {
            return;
        }
        const allSelected = visible.every((task) => state.selectedTaskIds.has(task.id));
        for (const task of visible) {
            if (allSelected) {
                state.selectedTaskIds.delete(task.id);
            } else {
                state.selectedTaskIds.add(task.id);
            }
        }
        state.route = null;
        renderTaskList();
        renderSelectedTasks();
        renderRoutePanel();
        updateSelectedSummary();
        drawRoute();
        els.routeStats.hidden = true;
        els.mapEmptyNote.classList.remove("is-hidden");
    }

    function clearTasks() {
        state.selectedTaskIds.clear();
        state.taskPriorities = {};
        state.completedObjectives.clear();
        state.customWaypoints[state.mapKey] = [];
        saveCustomWaypoints();
        state.route = null;
        state.map?.closePopup();
        drawRoute();
        drawCustomWaypoints();
        renderTaskList();
        renderSelectedTasks();
        renderCustomWaypoints();
        renderRoutePanel();
        updateSelectedSummary();
        els.routeStats.hidden = true;
        els.mapEmptyNote.classList.remove("is-hidden");
    }

    /* ----------------------------------------------------------------------
       Event wiring
       ---------------------------------------------------------------------- */

    function wireEvents() {
        $$(".dock-tab").forEach((tab) => {
            tab.addEventListener("click", () => switchTab(tab.dataset.tab));
        });

        els.mapChips.addEventListener("click", (event) => {
            const chip = event.target.closest("[data-map]");
            if (!chip) {
                return;
            }
            selectMap(chip.dataset.map, { keepTasks: false });
        });

        els.spawnSelect.addEventListener("change", () => {
            state.selectedSpawnId = els.spawnSelect.value;
            const spawn = selectedSpawn();
            if (spawn) {
                els.spawnHint.textContent = spawn.detail;
                els.spawnName.textContent = spawn.name;
                els.spawnDetail.textContent = spawn.detail;
            }
            if (state.route) {
                makeRoute();
            }
            savePrefs();
        });

        els.spawnCard.addEventListener("click", openSpawnPicker);
        els.spawnPickerClose.addEventListener("click", closeSpawnPicker);
        els.spawnPickCancel.addEventListener("click", closeSpawnPicker);
        els.spawnPickConfirm.addEventListener("click", confirmSpawnPick);

        els.extractSelect.addEventListener("change", () => {
            state.selectedExtractId = els.extractSelect.value || null;
            renderExtractMenu();
            if (state.route) {
                makeRoute();
            }
            savePrefs();
        });

        els.extractTrigger?.addEventListener("click", (event) => {
            event.stopPropagation();
            if (!els.extractMenu) return;
            if (els.extractMenu.hidden) {
                const rect = els.extractTrigger.getBoundingClientRect();
                els.extractMenu.classList.toggle("opens-up", window.innerHeight - rect.bottom < 280);
                els.extractMenu.hidden = false;
            } else {
                els.extractMenu.hidden = true;
            }
        });

        els.extractMenu?.addEventListener("click", (event) => {
            const row = event.target.closest("[data-value]");
            if (!row) return;
            els.extractSelect.value = row.dataset.value || "";
            els.extractSelect.dispatchEvent(new Event("change"));
            els.extractMenu.hidden = true;
        });

        document.addEventListener("click", (event) => {
            if (!els.extractMenu || els.extractMenu.hidden) return;
            if (!event.target.closest(".extract-select-wrap")) els.extractMenu.hidden = true;
        });

        els.replanExtractBtn?.addEventListener("click", () => {
            if (!window.RR_FORCE_REPLAN()) {
                toast("先设置 A 点或选择任务，再重新规划路线。", 3000);
            }
        });


        els.taskSearch.addEventListener("input", () => {
            state.taskQuery = els.taskSearch.value;
            renderTaskList();
        });

        els.traderFilters.addEventListener("click", (event) => {
            const button = event.target.closest("[data-trader]");
            if (!button) return;
            state.traderFilter = button.dataset.trader || "all";
            renderTaskList();
        });

        els.taskSearch.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                const first = getVisibleTasks()[0];
                if (first) {
                    event.preventDefault();
                    toggleTask(first.id);
                }
            }
        });

        els.modeSwitch.addEventListener("click", (event) => {
            const button = event.target.closest("[data-mode]");
            if (button) {
                setMode(button.dataset.mode);
            }
        });

        els.seasonTypeChips.addEventListener("click", (event) => {
            const button = event.target.closest("[data-season-type]");
            if (!button) return;
            const id = button.dataset.seasonType;
            if (state.seasonTypes.has(id)) {
                if (state.seasonTypes.size <= 1) {
                    toast("至少保留一种文件。");
                    return;
                }
                state.seasonTypes.delete(id);
            } else {
                state.seasonTypes.add(id);
            }
            state.seasonRoute = null;
            renderSeasonSpots();
            renderSeasonRoutePanel();
            if (state.seasonLanding) {
                makeSeasonRoute();
            }
        });

        els.seasonLandingCard.addEventListener("click", () => {
            if (!state.seasonLanding) {
                toast("在地图上点一下选择落点。", 2600);
            } else {
                toast("落点已选；点地图可以重选。", 2200);
            }
        });

        els.openTaskPicker.addEventListener("click", openTaskPicker);
        els.openPlanBtn.addEventListener("click", openTaskPicker);
        els.priorityBtn.addEventListener("click", () => {
            renderPrioritySheet();
            openSheet(els.prioritySheet);
        });
        els.priorityClose.addEventListener("click", closeSheets);
        els.priorityDone.addEventListener("click", closeSheets);
        els.priorityList.addEventListener("click", (event) => {
            const button = event.target.closest("[data-set-priority]");
            if (!button) return;
            setTaskPriority(button.dataset.taskId, Number(button.dataset.setPriority));
        });

        els.manageCustomSpawns.addEventListener("click", () => {
            renderCustomSpawnSheet();
            openSheet(els.customSpawnSheet);
        });
        els.customSpawnClose.addEventListener("click", closeSheets);
        els.customSpawnDone.addEventListener("click", closeSheets);
        els.customSpawnList.addEventListener("click", (event) => {
            const row = event.target.closest("[data-custom-id]");
            if (!row) return;
            const id = row.dataset.customId;
            const list = state.customSpawns[state.mapKey] || [];
            const record = list.find((item) => item.id === id);
            if (!record) return;
            if (event.target.closest("[data-custom-save]")) {
                const input = row.querySelector(".custom-spawn-name");
                const name = String(input?.value || "").trim();
                if (!name) {
                    toast("名字不能为空。");
                    return;
                }
                record.name = name;
                persistCustomSpawns();
                updateCustomSpawnInState(record);
                renderSelects();
                renderCustomSpawnSheet();
                toast("自定义出生点已改名。");
            } else if (event.target.closest("[data-custom-delete]")) {
                state.customSpawns[state.mapKey] = list.filter((item) => item.id !== id);
                persistCustomSpawns();
                state.spawns = state.spawns.filter((item) => item.id !== id);
                if (state.selectedSpawnId === id) {
                    state.selectedSpawnId = null;
                    state.allowEmptySpawn = true;
                    if (state.route) {
                        state.route = null;
                        drawRoute();
                        renderRoutePanel();
                    }
                }
                renderSelects();
                renderCustomSpawnSheet();
                renderRoutePanel();
                updateSelectedSummary();
                toast("自定义出生点已删除。");
            }
        });

        els.taskPickerClose.addEventListener("click", closeSheets);
        els.taskPickerDone.addEventListener("click", finishTaskPicking);

        els.prepCard.addEventListener("click", openPrepSheet);
        els.prepClose.addEventListener("click", closeSheets);
        els.prepGoSpawn.addEventListener("click", () => {
            if (state.desktopStartMode) {
                const toggle = document.querySelector("#prepIncludeKeys");
                state.includeKeyRoute = Boolean(toggle?.checked);
                state.acceptedKeyPlan = state.includeKeyRoute
                    ? keyPickupPlan(selectedCurrentTasks())
                    : [];
                closeSheets();
                window.dispatchEvent(new CustomEvent("rr:open-mini"));
                return;
            }
            closeSheets();
            setTimeout(openSpawnPicker, 320);
        });

        els.startPresentBtn.addEventListener("click", () => {
            if (state.mode === "season") startSeasonStep(0); else startRoutePresentation(0);
        });
        els.presentPrev.addEventListener("click", () => {
            if (state.seasonStepMode) moveSeasonStep(-1); else moveRoutePresentation(-1);
        });
        els.presentNext.addEventListener("click", () => {
            if (state.seasonStepMode) moveSeasonStep(1); else moveRoutePresentation(1);
        });
        els.presentFindYes?.addEventListener("click", (event) => {
            event.stopPropagation();
            if (els.presentFind) els.presentFind.hidden = true;
            markPresentFound();
        });
        els.presentFindNo?.addEventListener("click", (event) => {
            event.stopPropagation();
            moveRoutePresentation(1);
        });
        els.keyPromptCalibrate.addEventListener("click", beginKeyCalibration);
        els.keyPromptYes.addEventListener("click", () => {
            const options = state.pendingRouteOptions || {};
            els.keyPrompt.hidden = true;
            state.acceptedKeyPlan = state.pendingKeyPlan.slice();
            makeRoute({ ...options, includeKeys: true });
            state.pendingKeyPlan = [];
            state.pendingRouteOptions = null;
        });
        els.keyPromptNo.addEventListener("click", () => {
            const options = state.pendingRouteOptions || {};
            els.keyPrompt.hidden = true;
            state.acceptedKeyPlan = [];
            makeRoute({ ...options, includeKeys: false });
            state.pendingKeyPlan = [];
            state.pendingRouteOptions = null;
        });
        els.bossHudDone.addEventListener("click", completeCurrentKill);
        els.bossFinishBack.addEventListener("click", () => {
            els.bossFinish.hidden = true;
            state.pendingBossTask = null;
            if (!state.routePresentMode) return;
            const remaining = presentSteps();
            if (!remaining.length) {
                closeRoutePresentation();
                return;
            }
            state.presentIndex = clamp(state.presentIndex, 0, remaining.length - 1);
            renderPresentStep();
        });
        els.presentRotate.addEventListener("click", togglePresentOrientation);
        els.presentClose.addEventListener("click", () => {
            if (state.seasonStepMode) closeSeasonStep(); else closeRoutePresentation();
        });

        els.selectedTaskChips.addEventListener("click", (event) => {
            const picker = event.target.closest("[data-open-picker]");
            if (picker) {
                openTaskPicker();
                return;
            }
            const remove = event.target.closest("[data-remove-task]");
            if (remove) {
                event.stopPropagation();
                toggleTask(remove.dataset.removeTask);
                return;
            }
            const open = event.target.closest("[data-open-task]");
            if (open) {
                openTaskSheet(open.dataset.openTask);
            }
        });

        els.taskList.addEventListener("click", (event) => {
            const info = event.target.closest("[data-info]");
            if (info) {
                event.stopPropagation();
                openTaskSheet(info.dataset.info);
                return;
            }
            const row = event.target.closest("[data-task]");
            if (!row) {
                return;
            }
            toggleTask(row.dataset.task);
        });

        els.taskList.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }
            if (event.target.closest("[data-info]")) {
                return;
            }
            const row = event.target.closest("[data-task]");
            if (row) {
                event.preventDefault();
                toggleTask(row.dataset.task);
            }
        });

        els.addCustomWaypoint?.addEventListener("click", beginCustomWaypointPick);
        els.customWaypointList?.addEventListener("click", (event) => {
            const remove = event.target.closest("[data-custom-remove]");
            if (remove) {
                event.stopPropagation();
                removeCustomWaypoint(remove.dataset.customRemove);
                return;
            }
            const priority = event.target.closest("[data-custom-priority]");
            if (priority) {
                event.stopPropagation();
                setCustomWaypointPriority(priority.dataset.customId, Number(priority.dataset.customPriority));
                return;
            }
            const focus = event.target.closest("[data-custom-focus]");
            if (focus) {
                focusCustomWaypoint(focus.dataset.customFocus);
            }
        });
        if (els.mapScrollRange) {
            els.mapScrollRange.addEventListener("input", () => {
                const max = Math.max(0, els.mapChips.scrollWidth - els.mapChips.clientWidth);
                els.mapChips.scrollLeft = max * (Number(els.mapScrollRange.value) / 1000);
            });
        }
        els.mapChips.addEventListener("scroll", updateMapScrollRange, { passive: true });
        window.addEventListener("resize", updateMapScrollRange);

        els.selectVisibleBtn.addEventListener("click", selectVisibleTasks);
        els.clearTasksBtn.addEventListener("click", clearTasks);

        els.planBtn.addEventListener("click", () => {
            if (state.mode === "season") {
                makeSeasonRoute();
            } else if (state.desktopStartMode && !state.route) {
                const syncBtn = document.getElementById("syncBtn");
                if (syncBtn) syncBtn.click();
                else window.RR_DESKTOP?.startSync?.();
            } else if (state.route) {
                resetPlanning();
            } else {
                beginRoutePlanning({ present: true });
            }
        });

        els.copyRouteBtn.addEventListener("click", copyRoute);

        els.routeContent.addEventListener("click", (event) => {
            if (state.mode === "season") {
                const seasonStep = event.target.closest("[data-season-step]");
                if (seasonStep) {
                    selectSeasonSpot(Number(seasonStep.dataset.seasonStep));
                }
                return;
            }
            const step = event.target.closest("[data-step]");
            if (!step) {
                return;
            }
            focusStep(Number(step.dataset.step));
        });

        els.routeContent.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }
            if (state.mode === "season") {
                const seasonStep = event.target.closest("[data-season-step]");
                if (seasonStep) {
                    event.preventDefault();
                    selectSeasonSpot(Number(seasonStep.dataset.seasonStep));
                }
                return;
            }
            const step = event.target.closest("[data-step]");
            if (step) {
                event.preventDefault();
                focusStep(Number(step.dataset.step));
            }
        });

        els.selectedTasksContent.addEventListener("click", (event) => {
            const item = event.target.closest("[data-open-task]");
            if (item) {
                openTaskSheet(item.dataset.openTask);
            }
        });

        els.selectedTasksContent.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }
            const item = event.target.closest("[data-open-task]");
            if (item) {
                event.preventDefault();
                openTaskSheet(item.dataset.openTask);
            }
        });

        els.sheetBody.addEventListener("change", (event) => {
            const cb = event.target.closest("[data-exclude-objective]");
            if (!cb) return;
            if (cb.checked) state.excludedObjectives.delete(cb.dataset.excludeObjective);
            else state.excludedObjectives.add(cb.dataset.excludeObjective);
            state.refsCache.clear();
            if (state.route) makeRoute({ includeKeys: Boolean(state.includeKeyRoute) });
        });

        els.sheetBody.addEventListener("click", (event) => {
            const row = event.target.closest("[data-objective-index]");
            if (!row || row.disabled) {
                return;
            }
            locateObjective(state.sheetTaskId, Number(row.dataset.objectiveIndex));
        });

        els.sheetSelectBtn.addEventListener("click", () => {
            if (!state.sheetTaskId) {
                return;
            }
            const taskId = state.sheetTaskId;
            const alreadySelected = state.selectedTaskIds.has(taskId);
            const onCurrentMap = state.currentTasks.some((task) => task.id === taskId);
            if (!alreadySelected && !onCurrentMap) {
                toast(`这个任务不在${mapLabel(state.mapKey)}，请先切到对应地图再加入路线。`, 3200);
                return;
            }
            toggleTask(taskId);
        });

        els.sheetClose.addEventListener("click", closeSheets);
        els.modalBackdrop.addEventListener("click", closeSheets);

        const hideHome = (mode) => {
            closeSheets();
            els.homeScreen.classList.add("is-hidden");
            els.homeScreen.setAttribute("aria-hidden", "true");
            document.body.classList.remove("home-open");
            if (mode && state.mode !== mode) setMode(mode);
        };
        const showHome = () => {
            if (state.seasonStepMode) closeSeasonStep();
            if (state.routePresentMode) closeRoutePresentation();
            closeSheets();
            els.homeScreen.classList.remove("is-hidden");
            els.homeScreen.setAttribute("aria-hidden", "false");
            document.body.classList.add("home-open");
            els.homeScreen.scrollTop = 0;
        };
        els.homeTasks.addEventListener("click", () => hideHome("tasks"));
        els.homeSeason.addEventListener("click", () => hideHome("season"));
        els.homeBtn.addEventListener("click", showHome);

        els.helpBtn.addEventListener("click", () => openSheet(els.helpSheet));
        els.helpClose.addEventListener("click", closeSheets);
        els.helpOk.addEventListener("click", closeSheets);

        els.mapStyleBtn?.addEventListener("click", () => {
            if (!state.baseTileLayer) return;
            state.mapStyle = state.mapStyle === "satellite" ? "vector" : "satellite";
            try { localStorage.setItem("rr.mapStyle.v2", state.mapStyle); } catch (error) { /* ignore */ }
            applyMapStyle();
        });

        els.cacheMapBtn?.addEventListener("click", async () => {
            if (!window.RR_DESKTOP?.prefetchSatellite) return;
            const key = state.mapKey;
            const variant = interactiveVariant(state.mapConfig);
            els.cacheMapBtn.disabled = true;
            els.cacheMapBtn.textContent = "…";
            try {
                const result = await window.RR_DESKTOP.prefetchSatellite(key, variant?.maxZoom || 6);
                toast(`卫星图已缓存：${result.done}/${result.total} 张` + (result.failed ? `（失败 ${result.failed}）` : ""), 3600);
            } catch (error) {
                toast("卫星图缓存失败，请检查网络。", 3000);
            } finally {
                els.cacheMapBtn.disabled = false;
                els.cacheMapBtn.textContent = "下";
            }
        });

        els.labelsBtn?.classList.toggle("is-on", state.showLabels);
        els.extractsBtn?.classList.toggle("is-on", state.showExtracts);
        els.extractsBtn?.addEventListener("click", () => {
            window.RR_SET_EXTRACTS(!state.showExtracts);
        });

        els.bossesBtn?.classList.toggle("is-on", state.showBosses);
        els.bossesBtn?.addEventListener("click", () => {
            window.RR_SET_BOSSES(!state.showBosses);
        });
        els.labelsBtn?.addEventListener("click", () => {
            window.RR_SET_LABELS(!state.showLabels);
        });


        els.previewPointsBtn?.addEventListener("click", () => setPreviewPanel(!state.previewOpen));
        els.previewPointsClose?.addEventListener("click", () => setPreviewPanel(false));
        els.previewExtracts?.addEventListener("change", () => {
            state.previewExtracts = els.previewExtracts.checked;
            drawPreviewPoints();
        });

        els.locateStartBtn?.addEventListener("click", async () => {
            if (window.RR_DESKTOP?.openMini) {
                try { await window.RR_DESKTOP.openMini(); }
                catch (error) { toast("小窗打开失败。", 2600); }
            } else {
                toast("当前构建不支持小窗。", 2600);
            }
        });

        els.fitBtn.addEventListener("click", () => {
            if (state.mode === "season") {
                if (state.seasonStepMode) {
                    renderSeasonStep();
                } else {
                    fitMap();
                }
                return;
            }
            if (state.route) {
                fitRoute();
            } else {
                fitMap();
            }
        });

        els.fullscreenBtn.addEventListener("click", () => {
            els.stage.classList.toggle("is-map-fullscreen");
            const active = els.stage.classList.contains("is-map-fullscreen");
            els.fullscreenBtn.textContent = active ? "×" : "⛶";
            setTimeout(() => {
                state.map?.invalidateSize();
                if (state.seasonStepMode) {
                    renderSeasonStep();
                } else if (state.mode === "season") {
                    fitMap();
                }
            }, 250);
        });

        els.mapCollapseBtn.addEventListener("click", () => {
            els.stage.classList.toggle("is-collapsed");
            setTimeout(() => state.map?.invalidateSize(), 250);
        });

        els.skipOptional.addEventListener("change", () => {
            savePrefs();
            if (state.route) {
                makeRoute();
            }
        });

        els.loopRoute.addEventListener("change", () => {
            savePrefs();
            if (state.route) {
                makeRoute();
            }
        });

        if (els.stairRouteEnabled) {
            els.stairRouteEnabled.addEventListener("change", () => {
                state.stairRouteEnabled = els.stairRouteEnabled.checked;
                if (!stairSupported()) {
                    state.stairRouteEnabled = false;
                    els.stairRouteEnabled.checked = false;
                    toast("这张地图还没有楼梯寻路数据。", 2400);
                }
                savePrefs();
                updateStairControls();
                if (state.route) makeRoute();
                else applyStairFloor();
            });
        }
        if (els.stairModeSwitch) {
            els.stairModeSwitch.querySelectorAll("[data-stair-mode]").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const wanted = btn.dataset.stairMode === "on";
                    if (wanted && !stairSupported()) {
                        toast("这张地图还没有楼梯寻路数据。", 2400);
                        return;
                    }
                    state.stairRouteEnabled = wanted;
                    savePrefs();
                    updateStairControls();
                    if (state.route) makeRoute();
                    else renderStairFloorUI();
                });
            });
        }
        if (els.settingsBtn && els.fontPopover) {
            els.settingsBtn.addEventListener("click", (event) => {
                event.stopPropagation();
                els.fontPopover.hidden = !els.fontPopover.hidden;
            });
            document.addEventListener("click", (event) => {
                if (!els.fontPopover.hidden && !els.fontPopover.contains(event.target) && event.target !== els.settingsBtn) {
                    els.fontPopover.hidden = true;
                }
            });
            els.fontPopover.querySelectorAll("[data-font-size]").forEach((btn) => {
                btn.addEventListener("click", () => {
                    applyFontScale(btn.dataset.fontSize);
                    savePrefs();
                });
            });
        }

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                if (state.seasonStepMode) {
                    closeSeasonStep();
                    return;
                }
                if (state.routePresentMode) {
                    closeRoutePresentation();
                    return;
                }
                if (state.spawnPickMode) {
                    closeSpawnPicker();
                    return;
                }
                closeSheets();
                if (els.stage.classList.contains("is-map-fullscreen")) {
                    els.stage.classList.remove("is-map-fullscreen");
                    els.fullscreenBtn.textContent = "⛶";
                    setTimeout(() => state.map?.invalidateSize(), 200);
                }
            }
        });

        window.addEventListener("orientationchange", () => {
            setTimeout(() => {
                state.map?.invalidateSize();
                if (state.spawnPickMode) {
                    fitSpawnPickerView();
                } else if (state.routePresentMode) {
                    renderPresentStep();
                } else if (state.seasonStepMode) {
                    renderSeasonStep();
                }
            }, 380);
        });
        window.addEventListener("resize", () => {
            setTimeout(() => {
                state.map?.invalidateSize();
                if (state.spawnPickMode) {
                    fitSpawnPickerView();
                } else if (state.routePresentMode) {
                    renderPresentStep();
                } else if (state.seasonStepMode) {
                    renderSeasonStep();
                } else if (state.mode === "season") {
                    fitMap();
                }
            }, 160);
        });

        window.addEventListener("online", () => {
            els.netDot.classList.remove("offline");
            els.netDot.title = "在线";
        });
        window.addEventListener("offline", () => {
            els.netDot.classList.add("offline");
            els.netDot.title = "离线 · 使用缓存数据";
        });

        if (!navigator.onLine) {
            els.netDot.classList.add("offline");
            els.netDot.title = "离线 · 使用缓存数据";
        }

        els.bootRetry.addEventListener("click", () => window.location.reload());
    }


    /* ----------------------------------------------------------------------
       Init
       ---------------------------------------------------------------------- */

    async function init() {
        state.customSpawns = loadCustomSpawns();
        state.keyPointOverrides = (() => {
            try {
                const raw = localStorage.getItem("trr.keyPoints");
                return raw ? JSON.parse(raw) : {};
            } catch (error) {
                return {};
            }
        })();
        // Migration: older builds had a wrong Primorsky skybridge key point
        // saved as a local override. Drop that one override so the corrected
        // coordinate in KEY_PICKUPS takes effect, while preserving other keys.
        if (localStorage.getItem("trr.keyPointVersion") !== "2") {
            const wrongKeyId = "63a39e1d234195315d4020bd";
            for (const mapKey of Object.keys(state.keyPointOverrides)) {
                if (state.keyPointOverrides[mapKey] && wrongKeyId in state.keyPointOverrides[mapKey]) {
                    delete state.keyPointOverrides[mapKey][wrongKeyId];
                }
            }
            try {
                localStorage.setItem("trr.keyPoints", JSON.stringify(state.keyPointOverrides));
                localStorage.setItem("trr.keyPointVersion", "2");
            } catch (error) { /* ignore */ }
        }
        state.customWaypoints = loadCustomWaypoints();
        state.taskPriorities = (state.prefs && state.prefs.taskPriorities) || {};
        state.stairRouteEnabled = true;
        if (els.stairRouteEnabled) els.stairRouteEnabled.checked = state.stairRouteEnabled;
        state.prefs.fontScale = "medium";
        applyFontScale("medium");
        wireEvents();

        if (!window.L) {
            showBootError("地图库加载失败。请检查网络后重试；如果使用本地文件，请改为通过 HTTP 服务器打开。");
            return;
        }

        try {
            await loadAllData();
        } catch (error) {
            console.error(error);
            showBootError(
                `${error.message || "未知错误"}。请检查网络后重试。任务与地图数据来自 tarkov.dev，首次打开需要联网。`
            );
        }
    }

    init();
})();
