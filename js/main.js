/*
 * Общий фронтенд-слой МВД РМРП: шапка, подвал, навигация, API-клиент,
 * уведомления, модальные окна и безопасный вывод текста.
 * Зависит от js/auth.js (объект window.Auth).
 */

(function () {
    "use strict";

    document.documentElement.classList.add("js");

    const $ = function (selector, root) { return (root || document).querySelector(selector); };
    const $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

    /* ---------- безопасный вывод ---------- */

    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatDate(timestamp, withTime) {
        if (!timestamp) return "—";
        const date = new Date(Number(timestamp));
        if (isNaN(date.getTime())) return "—";
        return date.toLocaleString("ru-RU", withTime
            ? { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }
            : { day: "2-digit", month: "2-digit", year: "numeric" });
    }

    function textHtml(text) {
        const safe = esc(text);
        return safe.split(/\n{2,}/).map(function (paragraph) {
            return "<p>" + paragraph.replace(/\n/g, "<br>") + "</p>";
        }).join("");
    }

    function excerpt(text, length) {
        const clean = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
        const limit = length || 160;
        if (clean.length <= limit) return clean;
        return clean.slice(0, limit).replace(/\s+\S*$/, "") + "…";
    }

    /* ---------- API ---------- */

    async function api(path, options) {
        options = options || {};
        const init = {
            method: options.method || "GET",
            credentials: "same-origin",
            headers: {}
        };
        if (options.body !== undefined) {
            init.headers["content-type"] = "application/json";
            init.body = JSON.stringify(options.body);
        }
        let response;
        try {
            response = await fetch(path, init);
        } catch (error) {
            const network = new Error("Нет связи с сервером. Проверьте подключение.");
            network.status = 0;
            throw network;
        }
        const type = response.headers.get("content-type") || "";
        let data = null;
        if (type.includes("application/json")) {
            try { data = await response.json(); } catch (error) { data = null; }
        }
        if (!response.ok) {
            const requestError = new Error((data && data.error) || ("Ошибка запроса (" + response.status + ")."));
            requestError.status = response.status;
            requestError.data = data;
            throw requestError;
        }
        return data;
    }

    /* ---------- уведомления ---------- */

    function toast(text, ok) {
        let host = $(".toasts");
        if (!host) {
            host = document.createElement("div");
            host.className = "toasts";
            host.setAttribute("aria-live", "polite");
            host.setAttribute("role", "status");
            document.body.append(host);
        }
        const item = document.createElement("div");
        item.className = "toast " + (ok === false ? "err" : "ok");
        item.setAttribute("role", "status");
        item.textContent = text;
        host.append(item);
        window.setTimeout(function () {
            item.classList.add("out");
            window.setTimeout(function () { item.remove(); }, 350);
        }, 3600);
    }

    /* ---------- модальные окна ---------- */

    const openModals = [];

    function closeModal(modal) {
        if (!modal || !modal.parentNode) return;
        modal.dispatchEvent(new CustomEvent("modal:close"));
        modal.remove();
        const index = openModals.indexOf(modal);
        if (index >= 0) openModals.splice(index, 1);
        if (!openModals.length) document.body.style.overflow = "";
        if (modal._returnFocus && typeof modal._returnFocus.focus === "function") {
            try { modal._returnFocus.focus(); } catch (error) { /* ignore */ }
        }
    }

    function modal(html, extraClass) {
        const wrapper = document.createElement("div");
        wrapper.className = "md";
        wrapper.innerHTML =
            '<div class="mb ' + esc(extraClass || "") + '" role="dialog" aria-modal="true">' +
            '<button class="x" type="button" aria-label="Закрыть">×</button>' +
            html +
            "</div>";
        wrapper.addEventListener("click", function (event) {
            if (event.target === wrapper || event.target.closest(".x")) closeModal(wrapper);
        });
        wrapper._returnFocus = document.activeElement;
        wrapper.addEventListener("keydown", function (event) {
            if (event.key !== "Tab") return;
            const dialog = wrapper.querySelector(".mb");
            const focusable = $$("a[href], button:not([disabled]), input:not([disabled]), " +
                "select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])", dialog)
                .filter(function (node) { return node.offsetParent !== null; });
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
        document.body.append(wrapper);
        document.body.style.overflow = "hidden";
        openModals.push(wrapper);
        const focusTarget = wrapper.querySelector("input, select, textarea, button:not(.x)") ||
            wrapper.querySelector("button.x");
        if (focusTarget) focusTarget.focus();
        return wrapper;
    }

    addEventListener("keydown", function (event) {
        if (event.key === "Escape" && openModals.length) {
            closeModal(openModals[openModals.length - 1]);
        }
    });

    /* ---------- изображения ---------- */

    function resizeImage(file, maxSize, quality) {
        return new Promise(function (resolve, reject) {
            if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
                reject(new Error("Выберите изображение JPG, PNG или WebP."));
                return;
            }
            if (file.size > 8 * 1024 * 1024) {
                reject(new Error("Файл слишком большой (максимум 8 МБ)."));
                return;
            }
            const objectUrl = URL.createObjectURL(file);
            const image = new Image();
            image.onload = function () {
                try {
                    const limit = maxSize || 900;
                    const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
                    const width = Math.max(1, Math.round(image.naturalWidth * scale));
                    const height = Math.max(1, Math.round(image.naturalHeight * scale));
                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;
                    const context = canvas.getContext("2d");
                    context.fillStyle = "#0B1E36";
                    context.fillRect(0, 0, width, height);
                    context.drawImage(image, 0, 0, width, height);
                    URL.revokeObjectURL(objectUrl);
                    resolve(canvas.toDataURL("image/jpeg", quality || 0.82));
                } catch (error) {
                    URL.revokeObjectURL(objectUrl);
                    reject(new Error("Не удалось обработать изображение."));
                }
            };
            image.onerror = function () {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("Не удалось прочитать изображение."));
            };
            image.src = objectUrl;
        });
    }

    const silhouette = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
        '<circle cx="32" cy="23" r="10" fill="currentColor" opacity=".9"/>' +
        '<path d="M12 56c1.8-11.4 9.7-18 20-18s18.2 6.6 20 18z" fill="currentColor" opacity=".9"/>' +
        '<path d="M32 3.5 53 10v14.5c0 11.5-8.4 19.2-21 25.3-12.6-6.1-21-13.8-21-25.3V10z" ' +
        'fill="none" stroke="currentColor" stroke-width="1.4" opacity=".35"/></svg>';

    function photoHtml(src, alt, fallbackText) {
        if (src) {
            return '<img src="' + esc(src) + '" alt="' + esc(alt || "") +
                '" loading="lazy" decoding="async">';
        }
        return '<span class="photo-fallback" role="img" aria-label="' +
            esc(fallbackText || "Фотография не опубликована") + '">' + silhouette + "</span>";
    }

    /* ---------- фирменный знак ---------- */

    const brandIcon = '<svg viewBox="0 0 48 56" aria-hidden="true" focusable="false">' +
        '<path d="M24 2.5 44 9.5v16.8C44 39.9 35.4 48.9 24 55 12.6 48.9 4 39.9 4 26.3V9.5z" ' +
        'fill="#0A2A52" stroke="#C6A25A" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M24 8 38.5 13v12.5C38.5 35.6 32 42.8 24 47.6 16 42.8 9.5 35.6 9.5 25.5V13z" ' +
        'fill="none" stroke="#C6A25A" stroke-width="1" opacity=".55"/>' +
        '<path d="m24 15.6 2.8 5.9 6.5.9-4.8 4.5 1.2 6.4-5.7-3.2-5.7 3.2 1.2-6.4-4.8-4.5 6.5-.9z" ' +
        'fill="#C6A25A"/></svg>';

    /* ---------- фоновые SVG ---------- */

    const BG = {
        hero: '<path d="M286 34h78v64c0 45-39 72-39 72s-39-27-39-72z"/>' +
            '<path d="M300 54h50v42c0 28-25 46-25 46s-25-18-25-46z"/>' +
            '<path d="M60 40h130M60 64h96M60 88h70M60 220h150M60 244h110M60 268h80"/>' +
            '<circle cx="326" cy="70" r="120"/><circle cx="326" cy="70" r="152"/>',
        star: '<path d="M400 38h92v76c0 52-46 84-46 84s-46-32-46-84z"/>' +
            '<path d="M422 62h48v48c0 29-24 48-24 48s-24-19-24-48z"/>' +
            '<path d="M60 70h190M60 100h140M60 130h170M60 230h220M60 260h160"/>' +
            '<circle cx="438" cy="72" r="150"/>',
        crosshair: '<circle cx="290" cy="150" r="106"/><circle cx="290" cy="150" r="58"/>' +
            '<circle cx="290" cy="150" r="12"/>' +
            '<path d="M290 10v42M290 248v42M150 150h42M388 150h42"/>' +
            '<path d="M214 74l20 20M366 74l-20 20M214 226l20-20M366 226l-20-20"/>' +
            '<path d="M70 60h120M70 84h80M70 220h130M70 244h90"/>',
        radio: '<path d="M290 70v160M250 110a56 56 0 0 1 80 0M222 84a96 96 0 0 1 136 0M194 58a136 136 0 0 1 192 0"/>' +
            '<circle cx="290" cy="70" r="9"/>' +
            '<path d="M70 80h120M70 108h90M70 206h130M70 234h100"/>',
        doc: '<path d="M240 36h84l44 44v184H240z"/><path d="M324 36v44h44"/>' +
            '<path d="M262 112h84M262 140h84M262 168h84M262 196h56"/>' +
            '<path d="M80 72h120M80 100h88M80 220h132M80 248h96"/>',
        mail: '<rect x="210" y="70" width="180" height="130" rx="10"/>' +
            '<path d="M210 84l90 66 90-66M210 200l64-54M390 200l-64-54"/>' +
            '<path d="M70 78h110M70 106h82M70 212h120M70 240h90"/>',
        shield: '<path d="M290 40l60 20v52c0 42-38 66-38 66s-38-24-38-66V60z"/>' +
            '<path d="M290 66v56M266 92h48"/>' +
            '<path d="M100 70h120M100 98h86M100 212h130M100 240h96"/>' +
            '<circle cx="290" cy="150" r="118"/>',
        helmet: '<path d="M232 156c0-34 26-60 58-60s58 26 58 60v22h-116z"/>' +
            '<path d="M232 178v18h22l8-18zM348 178v18h-22l-8-18z"/>' +
            '<path d="M258 156h64v14h-64zM290 96v20"/>' +
            '<path d="M70 78h128M70 106h92M70 220h132M70 248h96"/>'
    };

    const PHOTO_BG = {
        mvd: "img/mvd-building.webp",
        petrovka: "img/petrovka.webp",
        moscow: "img/moscow.webp",
        kremlin: "img/kremlin.webp",
        police: "img/police-car.webp"
    };

    function applyBackgrounds(root) {
        $$("[data-bg]", root).forEach(function (element) {
            if (element.querySelector(":scope > svg.bg, :scope > .bg-photo")) return;
            const key = element.dataset.bg;
            if (PHOTO_BG[key]) {
                element.insertAdjacentHTML("afterbegin",
                    '<span class="bg-photo" aria-hidden="true" style="background-image:url(' +
                    PHOTO_BG[key] + ')"></span>');
                return;
            }
            const shape = BG[key];
            if (!shape) return;
            element.insertAdjacentHTML("afterbegin",
                '<svg class="bg" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                shape + "</svg>");
            $$(".bg *", element).forEach(function (node) { node.setAttribute("pathLength", 1); });
        });
    }

    /* ---------- шапка и подвал ---------- */

    const NAV = [
        ["index.html", "Главная"],
        ["o-ministerstve.html", "О Министерстве"],
        ["sostav.html", "Состав"],
        ["novosti.html", "Новости"],
        ["documents.html", "Документы"],
        ["obrashcheniya.html", "Обращения"],
        ["trudoustroystvo.html", "Трудоустройство"]
    ];

    const TITLES = {
        "index.html": "Главная",
        "o-ministerstve.html": "О Министерстве",
        "sostav.html": "Руководство и состав",
        "novosti.html": "Новости",
        "novost.html": "Новость",
        "documents.html": "Документы",
        "obrashcheniya.html": "Обращения граждан",
        "trudoustroystvo.html": "Трудоустройство",
        "vhod.html": "Вход",
        "registraciya.html": "Регистрация",
        "akkaunt.html": "Личный кабинет",
        "administraciya.html": "Панель управления"
    };

    const currentPage = (function () {
        let file = location.pathname.split("/").pop() || "index.html";
        if (file === "") file = "index.html";
        if (!/\.[a-z0-9]+$/i.test(file)) file += ".html";
        return file;
    })();

    function navHtml() {
        return NAV.map(function (item) {
            const href = item[0];
            const active = href === currentPage || (currentPage === "novost.html" && href === "novosti.html");
            return '<a href="' + href + '"' + (active ? ' class="on" aria-current="page"' : "") + ">" +
                esc(item[1]) + "</a>";
        }).join("");
    }

    if (!document.getElementById("hd")) {
        document.body.insertAdjacentHTML("afterbegin",
            '<a class="skip-link" href="#main-content">Перейти к содержанию</a>' +
            '<header id="hd">' +
            '<div class="utility"><div class="wrap utility-in">' +
            '<p class="motto"><span class="motto-mark" aria-hidden="true"></span>' +
            'Служим России, служим закону!</p>' +
            '<div class="utility-links">' +
            '<a href="obrashcheniya.html">Электронная приёмная</a>' +
            '<a href="documents.html">Документы</a>' +
            '<a href="trudoustroystvo.html">Кадровая служба</a>' +
            '</div></div></div>' +
            '<div class="wrap bar">' +
            '<a class="brand" href="index.html" aria-label="МВД РМРП — на главную">' + brandIcon +
            '<span class="brand-text"><b>МВД<span class="brand-sep">|</span>РМРП</b>' +
            '<small>Министерство внутренних дел</small></span></a>' +
            '<nav id="nav" aria-label="Основная навигация">' + navHtml() + "</nav>" +
            '<div class="authslot" id="authslot"></div>' +
            '<button id="searchToggle" type="button" aria-label="Поиск по новостям" aria-expanded="false" ' +
            'aria-controls="hsearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
            'stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg></button>' +
            '<button id="burger" type="button" aria-label="Открыть меню" aria-expanded="false" ' +
            'aria-controls="nav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
            '</div><div class="hsearch" id="hsearch"><div class="wrap">' +
            '<form role="search" id="headerSearch"><label class="sr-only" for="headerSearchInput">Поиск по новостям</label>' +
            '<input id="headerSearchInput" name="q" type="search" placeholder="Поиск по новостям и сообщениям ведомства" ' +
            'autocomplete="off"><button class="btn" type="submit">Найти</button></form>' +
            '</div></div><div class="prog" id="prog"></div></header>');
    }

    /* подвал добавляем после подстановки шапки */
    if (!document.querySelector("footer.site-footer")) {
        document.body.insertAdjacentHTML("beforeend",
            '<footer class="site-footer"><div class="wrap">' +
            '<div class="footer-grid">' +
            '<div class="footer-brand">' + brandIcon +
            '<div><b>МВД РМРП</b>' +
            '<p>Министерство внутренних дел РМРП. Охрана правопорядка, общественная безопасность ' +
            'и профилактика правонарушений.</p>' +
            '<p class="footer-motto">Служим России, служим закону!</p></div></div>' +
            '<div class="footer-col"><h3>Разделы</h3><ul>' +
            '<li><a href="o-ministerstve.html">О Министерстве</a></li>' +
            '<li><a href="sostav.html">Руководство и состав</a></li>' +
            '<li><a href="novosti.html">Новости</a></li>' +
            '<li><a href="documents.html">Документы</a></li>' +
            '</ul></div>' +
            '<div class="footer-col"><h3>Гражданам</h3><ul>' +
            '<li><a href="obrashcheniya.html">Электронная приёмная</a></li>' +
            '<li><a href="trudoustroystvo.html">Кадровая служба</a></li>' +
            '<li><a href="vhod.html">Вход в личный кабинет</a></li>' +
            '<li><a href="registraciya.html">Регистрация</a></li>' +
            '</ul></div>' +
            '<div class="footer-col"><h3>Приёмная</h3>' +
            '<p>Москва, ул. Житная, 16</p>' +
            '<p>Приём обращений — круглосуточно</p>' +
            '<p>Рассмотрение — до 30 дней</p>' +
            '<a class="contact" href="obrashcheniya.html">Направить обращение</a></div>' +
            '</div>' +
            '<div class="footer-bottom">' +
            '<p>© 2026 Министерство внутренних дел РМРП. Материалы относятся к игровому процессу ' +
            'GTA 5 RP (сервер RMRP) и не являются реальными государственными документами.</p>' +
            '<p><a href="documents.html">Правовая информация</a> · <a href="registraciya.html">Регистрация</a></p>' +
            '</div></div></footer>');
    }

    /* идентификатор для skip-link */
    const mainElement = document.querySelector("main");
    if (mainElement && !mainElement.id) mainElement.id = "main-content";

    /* хлебные крошки */
    if (currentPage !== "index.html" && mainElement) {
        const parent = currentPage === "novost.html" ? "novosti.html" : null;
        let html = '<nav class="crumbs" aria-label="Хлебные крошки"><div class="wrap">' +
            '<a href="index.html">Главная</a>' +
            '<span class="sep" aria-hidden="true">/</span>';
        if (parent) {
            html += '<a href="' + parent + '">Новости</a>' +
                '<span class="sep" aria-hidden="true">/</span>';
        }
        html += '<span aria-current="page">' + esc(TITLES[currentPage] || "Страница") + "</span></div></nav>";
        mainElement.insertAdjacentHTML("beforebegin", html);
    }

    const burger = document.getElementById("burger");
    const nav = document.getElementById("nav");
    if (burger && nav) {
        burger.addEventListener("click", function () {
            const open = nav.classList.toggle("open");
            burger.setAttribute("aria-expanded", open ? "true" : "false");
            burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
        });
        nav.addEventListener("click", function (event) {
            if (event.target.closest("a")) {
                nav.classList.remove("open");
                burger.setAttribute("aria-expanded", "false");
                burger.setAttribute("aria-label", "Открыть меню");
            }
        });
        addEventListener("keydown", function (event) {
            if (event.key === "Escape" && nav.classList.contains("open")) {
                nav.classList.remove("open");
                burger.setAttribute("aria-expanded", "false");
                burger.focus();
            }
        });
    }

    /* поиск в шапке */
    const searchToggle = document.getElementById("searchToggle");
    const hsearch = document.getElementById("hsearch");
    const headerSearch = document.getElementById("headerSearch");
    const headerSearchInput = document.getElementById("headerSearchInput");
    if (searchToggle && hsearch) {
        searchToggle.addEventListener("click", function () {
            const open = hsearch.classList.toggle("open");
            searchToggle.setAttribute("aria-expanded", open ? "true" : "false");
            if (open && headerSearchInput) headerSearchInput.focus();
        });
        addEventListener("keydown", function (event) {
            if (event.key === "Escape" && hsearch.classList.contains("open")) {
                hsearch.classList.remove("open");
                searchToggle.setAttribute("aria-expanded", "false");
                searchToggle.focus();
            }
        });
    }
    if (headerSearch) {
        headerSearch.addEventListener("submit", function (event) {
            event.preventDefault();
            const query = headerSearchInput ? headerSearchInput.value.trim() : "";
            location.href = "novosti.html" + (query ? "?q=" + encodeURIComponent(query) : "");
        });
    }

    if (window.Auth) {
        Auth.mountWidget("#authslot");
        addEventListener("auth:change", function () {
            const slot = document.getElementById("authslot");
            if (slot) Auth.mountWidget("#authslot");
        });
    }

    /* ---------- анимации появления ---------- */

    let observer = null;

    function reveal(root) {
        const elements = $$(".rv", root);
        elements.forEach(function (element, index) {
            if (!element.style.getPropertyValue("--i")) {
                element.style.setProperty("--i", String(index));
            }
        });
        if (!("IntersectionObserver" in window)) {
            elements.forEach(function (element) { element.classList.add("in"); });
            return;
        }
        if (!observer) {
            observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("in");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });
        }
        elements.forEach(function (element) {
            if (!element.classList.contains("in")) observer.observe(element);
        });
        $$(".top, .hero, .steps", root).forEach(function (element) {
            element.classList.add("in");
        });
    }

    /* ---------- прокрутка ---------- */

    const header = document.getElementById("hd");
    const progress = document.getElementById("prog");
    function updateScroll() {
        if (header) header.classList.toggle("sm", window.scrollY > 40);
        if (progress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
        }
    }
    addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();

    /* ---------- статусы ---------- */

    const APPEAL_STATUS_LABELS = {
        new: "Новое",
        in_progress: "В работе",
        answered: "Отвечено",
        rejected: "Отклонено"
    };

    const APPLICATION_STATUS_LABELS = {
        new: "Новая",
        reviewed: "Рассмотрена",
        invited: "Приглашение",
        rejected: "Отказ"
    };

    function statusBadge(kind, status) {
        const labels = kind === "application" ? APPLICATION_STATUS_LABELS : APPEAL_STATUS_LABELS;
        const label = labels[status] || status || "—";
        return '<span class="badge status app-' + esc(status || "") + '">' + esc(label) + "</span>";
    }

    function statusLabel(kind, status) {
        const labels = kind === "application" ? APPLICATION_STATUS_LABELS : APPEAL_STATUS_LABELS;
        return labels[status] || status || "—";
    }

    function newsCard(item) {
        const href = "novost.html?id=" + encodeURIComponent(item.id);
        const media = item.image_url
            ? '<img src="' + esc(item.image_url) + '" alt="' + esc(item.title) + '" loading="lazy" decoding="async">'
            : '<span class="news-placeholder">' + brandIcon + "</span>";
        const date = new Date(Number(item.created_at));
        const iso = isNaN(date.getTime()) ? "" : date.toISOString();
        return '<article class="newscard rv">' +
            '<a class="newscard-img" href="' + href + '" aria-hidden="true" tabindex="-1">' + media + "</a>" +
            '<div class="newscard-body">' +
            '<div class="newsmeta"><span class="badge">' + esc(item.category || "Общее") + "</span>" +
            "<time" + (iso ? ' datetime="' + esc(iso) + '"' : "") + ">" +
            esc(formatDate(item.created_at)) + "</time></div>" +
            '<h3><a href="' + href + '">' + esc(item.title) + "</a></h3>" +
            "<p>" + esc(excerpt(item.content, 170)) + "</p>" +
            '<a class="more" href="' + href + '">Читать далее →</a>' +
            "</div></article>";
    }

    /* ---------- запуск ---------- */

    applyBackgrounds(document);
    reveal(document);

    window.Site = {
        $: $,
        $$: $$,
        esc: esc,
        formatDate: formatDate,
        textHtml: textHtml,
        excerpt: excerpt,
        api: api,
        toast: toast,
        modal: modal,
        closeModal: closeModal,
        resizeImage: resizeImage,
        photoHtml: photoHtml,
        applyBackgrounds: applyBackgrounds,
        reveal: reveal,
        statusBadge: statusBadge,
        statusLabel: statusLabel,
        newsCard: newsCard,
        brandIcon: brandIcon,
        APPEAL_STATUS_LABELS: APPEAL_STATUS_LABELS,
        APPLICATION_STATUS_LABELS: APPLICATION_STATUS_LABELS
    };
})();
