const menuToggle = document.querySelector("[data-menu-toggle]");
const siteMenu = document.querySelector("#site-menu");

if (menuToggle && typeof siteMenu?.showModal === "function") {
    // Code (4)(1).zip reveals the navigation by pushing the page downward.
    const pageRoot = document.documentElement;
    const menuMotion = matchMedia("(prefers-reduced-motion: no-preference)");
    let closeTimer;

    function closeMenu(animate = true) {
        if (!siteMenu.open) return;
        pageRoot.removeAttribute("data-menu-open");
        if (!animate || !menuMotion.matches) {
            siteMenu.close();
            return;
        }
        if (siteMenu.hasAttribute("data-closing")) return;
        siteMenu.setAttribute("data-closing", "");
        closeTimer = setTimeout(() => siteMenu.close(), 240);
    }

    menuToggle.addEventListener("click", () => {
        if (siteMenu.open) return;
        siteMenu.showModal();
        pageRoot.setAttribute("data-menu-open", "");
        menuToggle.setAttribute("aria-expanded", "true");
    });

    siteMenu.querySelector("[data-menu-close]").addEventListener("click", () => closeMenu());
    siteMenu.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeMenu();
    });
    siteMenu.addEventListener("click", (event) => {
        if (event.target.closest("a")) closeMenu(false);
        else if (event.target === siteMenu) closeMenu();
    });
    siteMenu.addEventListener("close", () => {
        clearTimeout(closeTimer);
        pageRoot.removeAttribute("data-menu-open");
        siteMenu.removeAttribute("data-closing");
        menuToggle.setAttribute("aria-expanded", "false");
    });

    menuToggle.closest(".site-header").setAttribute("data-menu-ready", "");
    menuToggle.hidden = false;
}

function drawPortraitAscii(image, canvas) {
    // Code (8).zip converts image luminance into a grid of character glyphs.
    const bounds = canvas.parentElement.getBoundingClientRect();
    if (!image.naturalWidth || !bounds.width || !bounds.height) return false;

    const columns = Math.max(34, Math.min(65, Math.round(bounds.width / 7)));
    const rows = Math.max(1, Math.round(columns * bounds.height / bounds.width * 0.59));
    const sampler = document.createElement("canvas");
    sampler.width = columns;
    sampler.height = rows;
    const source = sampler.getContext("2d");
    const output = canvas.getContext("2d");
    if (!source || !output) return false;

    const coverScale = Math.max(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
    const cropWidth = bounds.width / coverScale;
    const cropHeight = bounds.height / coverScale;
    const cropX = (image.naturalWidth - cropWidth) * 0.49;
    const cropY = (image.naturalHeight - cropHeight) * 0.70;
    source.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, columns, rows);
    const pixels = source.getImageData(0, 0, columns, rows).data;

    canvas.width = Math.round(bounds.width * 1.5);
    canvas.height = Math.round(bounds.height * 1.5);
    const cellWidth = canvas.width / columns;
    const cellHeight = canvas.height / rows;
    const characters = " .:-=+*xX#%@0369B&";

    output.fillStyle = "#1b2619";
    output.fillRect(0, 0, canvas.width, canvas.height);
    output.fillStyle = "#e5f36a";
    output.font = Math.round(cellHeight * 0.98) + "px monospace";
    output.textBaseline = "middle";
    output.textAlign = "center";

    for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < columns; col += 1) {
            const offset = (row * columns + col) * 4;
            const light = (pixels[offset] * 0.299 + pixels[offset + 1] * 0.587 + pixels[offset + 2] * 0.114) / 255;
            if (light < 0.10) continue;
            output.globalAlpha = 0.35 + light * 0.65;
            output.fillText(characters[Math.floor(light * (characters.length - 1))], (col + 0.5) * cellWidth, (row + 0.5) * cellHeight);
        }
    }
    return true;
}

function revealHomepage(hero, motion) {
    hero.classList.add("hero--revealing");
    setTimeout(() => hero.classList.remove("hero--revealing"), 1120);
    const image = hero.querySelector(".portrait-image");
    const canvas = hero.querySelector(".portrait-ascii");

    function revealPortrait() {
        if (!motion.matches || hero.getBoundingClientRect().bottom <= 0) return;
        if (!drawPortraitAscii(image, canvas)) return;
        canvas.hidden = false;
        setTimeout(() => { canvas.hidden = true; }, 1110);
    }

    if (image.complete) revealPortrait();
    else image.addEventListener("load", revealPortrait, { once: true });
}

const homeReveal = document.querySelector("[data-home-reveal]");
const siteIntro = document.querySelector("[data-site-intro]");
const entryMotion = matchMedia("(prefers-reduced-motion: no-preference)");

if (homeReveal && siteIntro && entryMotion.matches && !location.hash) {
    // Code (9).zip's letter cascade, rotating glyph, and text scramble form the loader.
    const label = siteIntro.querySelector("[data-intro-label]");
    const loadingText = label.textContent;
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const listeners = new AbortController();
    const { signal } = listeners;
    let step = 0;

    const typing = setInterval(() => {
        step += 1;
        label.textContent = [...loadingText].map((letter, index) => (
            index < step ? letter : glyphs[Math.floor(Math.random() * glyphs.length)]
        )).join("");
        if (step >= loadingText.length) clearInterval(typing);
    }, 62);

    function finishIntro(reveal) {
        if (siteIntro.hidden) return;
        siteIntro.hidden = true;
        clearInterval(typing);
        clearTimeout(timeout);
        listeners.abort();
        if (reveal && entryMotion.matches) revealHomepage(homeReveal, entryMotion);
    }

    const timeout = setTimeout(() => finishIntro(true), 1240);
    siteIntro.addEventListener("animationend", (event) => {
        if (event.target === siteIntro && event.animationName === "intro-exit") finishIntro(true);
    }, { signal });
    window.addEventListener("pointerdown", () => finishIntro(false), { signal, passive: true });
    window.addEventListener("keydown", () => finishIntro(false), { signal });
    window.addEventListener("scroll", () => finishIntro(false), { signal, passive: true });
    entryMotion.addEventListener("change", () => finishIntro(false), { signal });
    siteIntro.hidden = false;
}

const filters = document.querySelector("[data-project-filters]");

if (filters) {
    const buttons = Array.from(filters.querySelectorAll("[data-filter]"));
    const projects = Array.from(document.querySelectorAll("[data-category]"));
    const status = filters.querySelector("[role='status']");

    function showProjects(selected) {
        let visibleCount = 0;

        for (const project of projects) {
            project.hidden = selected !== "all" && project.dataset.category !== selected;
            if (!project.hidden) visibleCount += 1;
        }

        for (const button of buttons) {
            button.setAttribute("aria-pressed", String(button.dataset.filter === selected));
        }

        status.textContent = visibleCount === 1 ? "1 project" : visibleCount + " projects";
    }

    for (const button of buttons) {
        button.addEventListener("click", () => showProjects(button.dataset.filter));
    }

    showProjects("all");
    filters.hidden = false;
}

const trailArea = document.querySelector("[data-image-trail]");

if (trailArea) {
    // Adapted from the image trail in CODE (1).zip.
    const container = trailArea.querySelector(".trail-container");
    const trailMotion = matchMedia("(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const images = [
        "assets/venyuk.webp",
        "assets/mysawit.webp",
        "assets/rimbun.webp",
        "assets/workflow-scele.webp",
    ];
    const mouseThreshold = 85;
    const maxImages = 6;
    let lastPosition;
    let previousImage = -1;

    function createImage(x, y) {
        const image = document.createElement("img");
        const offset = 1 + Math.floor(Math.random() * (images.length - 1));
        previousImage = (previousImage + offset) % images.length;
        const rotation = (Math.random() - 0.5) * 28;

        image.classList.add("trail-img");
        image.alt = "";
        image.decoding = "async";
        image.src = images[previousImage];
        image.style.left = x + "px";
        image.style.top = y + "px";
        image.style.setProperty("--trail-rotation", rotation + "deg");
        image.addEventListener("animationend", () => image.remove(), { once: true });

        if (container.childElementCount >= maxImages) container.firstElementChild.remove();
        container.append(image);
    }

    trailArea.addEventListener("pointermove", (event) => {
        if (!trailMotion.matches || event.pointerType !== "mouse") return;
        if (event.target.closest("a, .portrait, [data-weight-heading]")) {
            lastPosition = undefined;
            return;
        }

        const { clientX: x, clientY: y } = event;
        if (lastPosition && Math.hypot(x - lastPosition.x, y - lastPosition.y) < mouseThreshold) return;

        lastPosition = { x, y };
        const bounds = container.getBoundingClientRect();
        createImage(x - bounds.left, y - bounds.top);
    }, { passive: true });

    trailArea.addEventListener("pointerleave", () => { lastPosition = undefined; });
    trailMotion.addEventListener("change", () => {
        lastPosition = undefined;
        container.replaceChildren();
    });
}

const weightHeading = document.querySelector("[data-weight-heading]");

if (weightHeading) {
    // Adapted from the variable-weight text hover in CODE (5).zip.
    const hoverMotion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const baseWeight = Number(getComputedStyle(weightHeading).fontWeight);
    const thinWeight = 145;
    const proximityRadius = 160;
    let letters;
    let centers;
    let pointer;
    let weightFrame;

    function splitHeading() {
        const glyphs = [];
        for (const line of weightHeading.querySelectorAll(".name-line-text")) {
            line.setAttribute("aria-hidden", "true");
            for (const node of [...line.childNodes]) {
                if (node.nodeType !== Node.TEXT_NODE) continue;
                const fragment = document.createDocumentFragment();
                for (const part of node.textContent.split(/(\s+)/)) {
                    if (!part.trim()) {
                        fragment.append(part);
                        continue;
                    }
                    const word = document.createElement("span");
                    word.className = "name-word";
                    for (const glyph of part) {
                        const element = document.createElement("span");
                        element.className = "name-letter";
                        element.dataset.glyph = glyph;
                        element.textContent = glyph;
                        word.append(element);
                        glyphs.push({ element, weight: baseWeight, rendered: baseWeight });
                    }
                    fragment.append(word);
                }
                node.replaceWith(fragment);
            }
        }
        return glyphs;
    }

    function renderWeights() {
        weightFrame = undefined;
        centers ??= letters.map(({ element }) => {
            const box = element.getBoundingClientRect();
            return { x: box.left + box.width / 2 + scrollX, y: box.top + box.height / 2 + scrollY };
        });

        let animating = false;
        letters.forEach((letter, index) => {
            const center = centers[index];
            const distance = pointer ? Math.hypot(pointer.x - center.x, pointer.y - center.y) : proximityRadius;
            const proximity = Math.max(0, 1 - distance / proximityRadius);
            const target = baseWeight + (thinWeight - baseWeight) * proximity;
            const difference = target - letter.weight;
            letter.weight = Math.abs(difference) < 1 ? target : letter.weight + difference * 0.26;
            animating ||= letter.weight !== target;

            const weight = Math.round(letter.weight);
            if (weight === letter.rendered) return;
            letter.rendered = weight;
            letter.element.style.setProperty("--letter-weight", weight);
            letter.element.toggleAttribute("data-weighted", weight !== baseWeight);
        });
        if (animating) scheduleWeights();
    }

    function scheduleWeights() {
        weightFrame ??= requestAnimationFrame(renderWeights);
    }

    function resetCenters() {
        centers = undefined;
        if (pointer) scheduleWeights();
    }

    document.fonts.ready.then(() => {
        weightHeading.addEventListener("pointermove", (event) => {
            if (!hoverMotion.matches || event.pointerType !== "mouse") return;
            letters ??= splitHeading();
            pointer = { x: event.pageX, y: event.pageY };
            scheduleWeights();
        }, { passive: true });

        weightHeading.addEventListener("pointerleave", () => {
            if (!pointer) return;
            pointer = undefined;
            scheduleWeights();
        });

        new ResizeObserver(resetCenters).observe(weightHeading);
        window.addEventListener("resize", resetCenters);
        hoverMotion.addEventListener("change", () => {
            if (hoverMotion.matches || !letters) return;
            pointer = undefined;
            cancelAnimationFrame(weightFrame);
            weightFrame = undefined;
            for (const letter of letters) {
                letter.weight = baseWeight;
                letter.rendered = baseWeight;
                letter.element.removeAttribute("data-weighted");
                letter.element.style.removeProperty("--letter-weight");
            }
        });
    });
}

const gallery = document.querySelector("[data-project-gallery]");

if (gallery) {
    // Code (3).zip positions the images on a tilted ellipse and eases wheel rotation.
    const player = gallery.querySelector("[data-gallery-player]");
    const stage = player.querySelector("[data-gallery-stage]");
    const status = player.querySelector(".gallery-position");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const cards = [...gallery.querySelectorAll("[data-gallery-projects] .work-card")];
    const angleStep = (Math.PI * 2) / cards.length;
    const frontAngle = (66 * Math.PI) / 180;
    const tilt = (-20 * Math.PI) / 180;
    const tiltCos = Math.cos(tilt);
    const tiltSin = Math.sin(tilt);
    let active = 0;
    let rotation = frontAngle;
    let targetRotation = frontAngle;
    let radiusX;
    let radiusY;
    let galleryFrame;

    const items = cards.map((card, index) => {
        const name = card.dataset.galleryLabel || card.querySelector("h3").textContent;
        const cover = card.querySelector(".cover-art img[alt]:not([alt=''])");
        const thumbnail = document.createElement("button");
        const image = document.createElement("img");
        const label = document.createElement("span");

        thumbnail.type = "button";
        thumbnail.className = "gallery-thumbnail";
        thumbnail.setAttribute("aria-controls", card.id);
        image.src = cover.getAttribute("src");
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        label.textContent = name;
        thumbnail.append(image, label);
        thumbnail.addEventListener("click", () => selectProject(index));
        return { card, name, thumbnail };
    });

    function positionGallery() {
        items.forEach(({ thumbnail }, index) => {
            const angle = index * angleStep + rotation;
            const ovalX = Math.cos(angle) * radiusX;
            const ovalY = Math.sin(angle) * radiusY;
            const x = ovalX * tiltCos - ovalY * tiltSin;
            const y = ovalX * tiltSin + ovalY * tiltCos;
            thumbnail.style.setProperty("--item-x", x + "px");
            thumbnail.style.setProperty("--item-y", y + "px");
            thumbnail.style.setProperty("--item-depth", Math.round(Math.sin(angle + tilt) * 8 + 10));
        });
    }

    function measureGallery() {
        radiusX = stage.clientWidth * 0.33;
        radiusY = stage.clientHeight * 0.34;
        positionGallery();
    }

    function animateGallery() {
        galleryFrame = undefined;
        const remaining = targetRotation - rotation;
        if (reducedMotion.matches || Math.abs(remaining) < 0.001) {
            rotation = targetRotation;
        } else {
            rotation += remaining * 0.16;
            scheduleRotation();
        }
        positionGallery();
    }

    function scheduleRotation() {
        galleryFrame ??= requestAnimationFrame(animateGallery);
    }

    function selectProject(index) {
        active = (index + items.length) % items.length;
        items.forEach(({ card, thumbnail }, itemIndex) => {
            const selected = itemIndex === active;
            card.hidden = !selected;
            thumbnail.setAttribute("aria-pressed", String(selected));
        });
        status.textContent = `${items[active].name} · ${active + 1} of ${items.length}`;
        const distance = frontAngle - active * angleStep - rotation;
        targetRotation = rotation + Math.atan2(Math.sin(distance), Math.cos(distance));
        scheduleRotation();
    }

    stage.append(...items.map(({ thumbnail }) => thumbnail));
    gallery.classList.add("project-gallery--ready");
    player.hidden = false;
    selectProject(0);
    measureGallery();
    new ResizeObserver(measureGallery).observe(stage);

    player.querySelector("[data-gallery-previous]").addEventListener("click", () => selectProject(active - 1));
    player.querySelector("[data-gallery-next]").addEventListener("click", () => selectProject(active + 1));

    stage.addEventListener("wheel", (event) => {
        if (reducedMotion.matches || event.ctrlKey || stage.querySelector(":focus-visible")) return;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
        targetRotation += Math.max(-0.55, Math.min(0.55, event.deltaY * unit * 0.0045));
        scheduleRotation();
    }, { passive: true });

    stage.addEventListener("keydown", (event) => {
        const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
        if (!step) return;
        event.preventDefault();
        const focused = items.findIndex(({ thumbnail }) => thumbnail === event.target);
        selectProject((focused < 0 ? active : focused) + step);
        items[active].thumbnail.focus({ preventScroll: true });
    });
}
