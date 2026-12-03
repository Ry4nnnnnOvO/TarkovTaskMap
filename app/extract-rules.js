/* ==========================================================================
   PMC extraction rules (name -> condition label).
   Sources cross-checked against the in-game/community extraction lists
   (tarkov-market map pages, escapefromtarkov.fandom.com, consolepcgaming
   extraction reference, tarkov.dev map data). Conditions change between
   wipes; treat these labels as guidance, not as hard guarantees.
   ========================================================================== */
(() => {
    "use strict";

    // Every PMC extract gets an explicit entry: condition text ("" = none),
    // or coop: true for co-op extracts (always excluded from planning).
    const RULES = {
        /* Customs */
        ex_customs_pmc_crossroads: { cond: "" },
        "RUAF Roadblock": { cond: "随机撤离点", random: true },
        ex_customs_coop_boiler: { cond: "合作撤离（需组队）", coop: true },
        ex_customs_pmc_flare: { cond: "需绿色信号弹" },
        ex_customs_pmc_zb1013: { cond: "需 ZB-1013 钥匙" },
        ex_customs_pmc_zb1011: { cond: "需 ZB-1011 钥匙" },
        ex_customs_pmc_trailerpark: { cond: "" },
        ex_customs_pmc_auto: { cond: "需支付 5000₽（载具撤离）" },
        ex_customs_pmc_gasstation: { cond: "" },
        ex_customs_secret_voron_boat: { cond: "" },
        ex_customs_secret_voron_bunker: { cond: "" },

        /* Factory / Night factory */
        "Gate m": { cond: "" },
        Cellars: { cond: "" },
        "Gate 3": { cond: "" },
        factory_secret_ark: { cond: "" },
        Gate_o: { cond: "" },
        "Gate 2": { cond: "" },
        "Gate 0": { cond: "" },
        "Camera Bunker Door": { cond: "" },
        "Office Window": { cond: "" },

        /* Woods */
        "ZB-016": { cond: "" },
        wood_sniper_exit: { cond: "" },
        Outskirts: { cond: "" },
        "UN Roadblock": { cond: "" },
        "RUAF Gate": { cond: "随机撤离点", random: true },
        "ZB-014": { cond: "需 ZB-014 钥匙" },
        "Factory Gate": { cond: "" },
        woods_secret_minefield: { cond: "" },
        "un-sec": { cond: "" },
        "South V-Ex": { cond: "需支付 5000₽（载具撤离）" },

        /* Lighthouse */
        EXFIL_Train: { cond: "定时装甲列车（无装备要求）" },
        Coastal_South_Road: { cond: "" },
        Alpinist_light: { cond: "" },
        lighthouse_secret_minefield: { cond: "" },
        Nothern_Checkpoint: { cond: "" },
        tunnel_shared: { cond: "" },
        Shorl_free: { cond: "" },

        /* Shoreline */
        RedRebel_alp: { cond: "需 Red Rebel 冰镐 + 伞绳" },
        Tunnel: { cond: "" },
        "Rock Passage": { cond: "随机撤离点", random: true },
        Smugglers_Trail_coop: { cond: "合作撤离（需组队）", coop: true },
        Lighthouse_pass: { cond: "" },
        "Road to Customs": { cond: "" },
        Road_at_railbridge: { cond: "" },
        "Pier Boat": { cond: "随机撤离点", random: true },
        shoreline_secret_heartbeat: { cond: "" },
        "Shorl_V-Ex": { cond: "需支付 5000₽（载具撤离）" },
        Alpinist: { cond: "需 Red Rebel 冰镐 + 伞绳" },

        /* Reserve */
        reserve_secret_minefield: { cond: "" },
        Alpinist: { cond: "需 Red Rebel 冰镐 + 伞绳" },
        EXFIL_vent: { cond: "" },
        EXFIL_Bunker_D2: { cond: "需拉闸供电后进入 D-2" },
        EXFIL_Bunker: { cond: "需拉闸供电" },
        EXFIL_ScavCooperation: { cond: "合作撤离（需组队）", coop: true },

        /* Interchange */
        ex_interchange_pmc_saferoom: { cond: "需安全屋钥匙" },
        ex_interchange_pmc_railway: { cond: "" },
        ex_interchange_pmc_emercom: { cond: "" },
        ex_interchange_coop_basement: { cond: "合作撤离（需组队）", coop: true },
        ex_interchange_pmc_sniper: { cond: "" },
        ex_interchange_pmc_auto: { cond: "需支付 5000₽（载具撤离）" },
        "Hole Exfill": { cond: "" },

        /* Streets of Tarkov */
        E5: { cond: "" },
        E4: { cond: "" },
        E3: { cond: "" },
        Exit_E10_coop: { cond: "合作撤离（需组队）", coop: true },
        E1: { cond: "" },
        E9_sniper: { cond: "" },
        E8_yard: { cond: "" },
        E7: { cond: "" },
        streets_secret_onyx: { cond: "" },
        E2: { cond: "" },
        E6: { cond: "" },
        E7_car: { cond: "需支付 5000₽（载具撤离）" },

        /* Ground Zero */
        Nakatani_stairs_free_exit: { cond: "" },
        Scav_coop_exit: { cond: "合作撤离（需组队）", coop: true },
        groundzero_secret_adaptation: { cond: "" },
        Sniper_exit: { cond: "" },
        Unity_free_exit: { cond: "" },
        Sandbox_VExit: { cond: "需支付 5000₽（载具撤离）" },

        /* The Lab */
        lab_Hangar_Gate: { cond: "" },
        lab_Elevator_Med: { cond: "" },
        lab_Vent: { cond: "" },
        lab_Elevator_Cargo: { cond: "" },
        lab_Elevator_Main: { cond: "" },
        lab_Parking_Gate: { cond: "" },
        lab_Under_Storage_Collector: { cond: "" },

        /* Labyrinth / Icebreaker */
        labir_exit: { cond: "" },
        labyrinth_secret_tagilla_key: { cond: "需 Tagilla 钥匙" },
        Heli: { cond: "" },
    };

    const COOP_PATTERN = /coop|co-op|cooperation|scavcooperation/i;

    window.RR_EXTRACT_RULES = RULES;
    window.RR_EXTRACT_COOP_PATTERN = COOP_PATTERN;
})();
