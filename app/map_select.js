(() => {
    "use strict";
    let open = false;

    function wrapEl() { return document.getElementById("rrMapSelect"); }

    function setOpen(next) {
        const wrap = wrapEl();
        if (!wrap) return;
        open = Boolean(next);
        const menu = wrap.querySelector("#rrMapMenu");
        if (menu) menu.hidden = !open;
        wrap.classList.toggle("is-open", open);
        if (open) {
            const current = wrap.querySelector(".rr-select-option.is-selected");
            if (current) current.scrollIntoView({ block: "nearest" });
        }
    }

    function build() {
        const chips = document.querySelector("#mapChips");
        const field = chips && chips.closest(".field-block");
        if (!field) return null;
        let wrap = wrapEl();
        if (!wrap) {
            wrap = document.createElement("div");
            wrap.className = "rr-select";
            wrap.id = "rrMapSelect";
            wrap.innerHTML =
                '<button type="button" class="rr-select-trigger" id="rrMapTrigger" aria-haspopup="listbox" aria-expanded="false">' +
                '<span id="rrMapLabel">选择地图</span></button>' +
                '<div class="rr-select-menu" id="rrMapMenu" role="listbox" hidden></div>';
            field.insertBefore(wrap, chips);
            const trigger = wrap.querySelector("#rrMapTrigger");
            const menu = wrap.querySelector("#rrMapMenu");
            trigger.addEventListener("click", (event) => {
                event.stopPropagation();
                setOpen(!open);
                trigger.setAttribute("aria-expanded", String(open));
            });
            menu.addEventListener("click", (event) => {
                const row = event.target.closest("[data-map-key]");
                if (!row) return;
                setOpen(false);
                document.querySelector('.map-chip[data-map="' + row.dataset.mapKey + '"]')?.click();
            });
            document.addEventListener("click", (event) => {
                if (open && !wrap.contains(event.target)) setOpen(false);
            });
            document.addEventListener("keydown", (event) => {
                if (event.key === "Escape") setOpen(false);
            });
        }
        return wrap;
    }

    function sync() {
        const wrap = build();
        if (!wrap) return;
        const chips = [...document.querySelectorAll("#mapChips .map-chip")];
        const keys = chips.map((chip) => chip.dataset.map).join(",");
        const menu = wrap.querySelector("#rrMapMenu");
        const label = wrap.querySelector("#rrMapLabel");
        if (chips.length && wrap.dataset.keys !== keys) {
            wrap.dataset.keys = keys;
            menu.innerHTML = chips
                .map((chip) => {
                    const name = (chip.querySelector("b") || chip).textContent.trim();
                    return '<button type="button" class="rr-select-option" role="option" data-map-key="' +
                        chip.dataset.map + '"><span>' + name + "</span></button>";
                })
                .join("");
        }
        const current = window.RR_MAP_KEY || (window.RR_STATE && window.RR_STATE.mapKey);
        if (!current) return;
        const chip = chips.find((c) => c.dataset.map === current);
        if (chip && label) label.textContent = (chip.querySelector("b") || chip).textContent.trim();
        menu.querySelectorAll(".rr-select-option").forEach((row) => {
            row.classList.toggle("is-selected", row.dataset.mapKey === current);
        });
    }

    function start() {
        sync();
        const chips = document.querySelector("#mapChips");
        if (chips && window.MutationObserver) new MutationObserver(sync).observe(chips, { childList: true });
        window.addEventListener("rr:map-ready", sync);
        // phone mirror / programmatic switches do not always re-render chips
        setInterval(() => { if (!document.hidden) sync(); }, 4000);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
})();
