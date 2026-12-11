
/* ========================================
   BranBed — Interactive Landscape
   ======================================== */

(() => {
    "use strict";

    const scene = document.querySelector(".home-scene");

    if (!scene) return;

    const landscapeGroup =
        scene.querySelector(".landscape-group");

    const navigation =
        scene.querySelector(".navigation");

    const ALPHA_THRESHOLD = 48;
    const BACKGROUND_THRESHOLD = 18;

    /* ====================================
       Landscape elements
       ==================================== */

    const elements = {
        ecosystem: {
            image: scene.querySelector(".landscape-base"),
            target: landscapeGroup,
            url: "ecosystem.html"
        },

        flow: {
            image: scene.querySelector(".flow-layer"),
            target: scene.querySelector(".flow-layer"),
            url: "flow.html"
        },

        strata: {
            image: scene.querySelector(".strata-layer"),
            target: scene.querySelector(".strata-layer"),
            url: "strata.html"
        },

        grove: {
            image: scene.querySelector(".grove-layer"),
            target: scene.querySelector(".grove-layer"),
            url: "grove.html"
        },

        cabin: {
            image: scene.querySelector(".cabin-layer"),
            target: scene.querySelector(".cabin-layer"),
            url: "cabin.html"
        }
    };

    // Individual motifs take priority.
    const hitOrder = [
        "cabin",
        "grove",
        "flow",
        "strata",
        "ecosystem"
    ];

    let activeElement = null;

    for (const item of Object.values(elements)) {
        item.link = navigation.querySelector(
            `a[href="${item.url}"]`
        );

        item.mask = null;
    }


    /* ====================================
       Highlight control
       ==================================== */

    function highlight(name) {
        if (activeElement === name) return;

        activeElement = name;

        for (const [key, item] of Object.entries(elements)) {
            const active = key === name;

            item.target.classList.toggle(
                "is-highlighted", active
            );

            item.link?.classList.toggle(
                "is-highlighted", active
            );
        }

        scene.classList.toggle(
            "is-interactive", name !== null
        );
    }


    /* ====================================
       Image fitting
       ==================================== */

    function getImageFit(image, width, height) {
        const scale = Math.min(
            width / image.naturalWidth,
            height / image.naturalHeight
        );

        const fittedWidth =
            image.naturalWidth * scale;

        const fittedHeight =
            image.naturalHeight * scale;

        return {
            scale,
            x: (width - fittedWidth) / 2,
            y: (height - fittedHeight) / 2
        };
    }


    /* ====================================
       Pixel-based hit detection
       ==================================== */

    async function createMask(name, item) {
        const image = item.image;

        if (!image.complete) {
            await image.decode();
        }

        const width = image.naturalWidth;
        const height = image.naturalHeight;

        if (!width || !height) return;

        const canvas =
            document.createElement("canvas");

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext(
            "2d",
            { willReadFrequently: true }
        );

        context.drawImage(image, 0, 0);

        const pixels = context.getImageData(
            0, 0, width, height
        ).data;

        const mask = new Uint8Array(width * height);

        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;

        const hasOpaqueBackground =
            name === "ecosystem" &&
            pixels[3] >= ALPHA_THRESHOLD;

        const background = [
            pixels[0],
            pixels[1],
            pixels[2]
        ];

        for (let p = 0; p < mask.length; p++) {
            const i = p * 4;

            // Ignore transparent pixels.
            if (pixels[i + 3] < ALPHA_THRESHOLD) {
                continue;
            }

            // Ignore the base image background.
            if (hasOpaqueBackground) {
                const difference = Math.max(
                    Math.abs(pixels[i] - background[0]),
                    Math.abs(pixels[i + 1] - background[1]),
                    Math.abs(pixels[i + 2] - background[2])
                );

                if (difference < BACKGROUND_THRESHOLD) {
                    continue;
                }
            }

            mask[p] = 1;

            const x = p % width;
            const y = Math.floor(p / width);

            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        }

        item.mask = {
            data: mask,
            width,
            height
        };

        // Transform around the motif itself.
        if (maxX >= 0 && maxY >= 0) {
            const fit = getImageFit(
                image,
                scene.clientWidth,
                scene.clientHeight
            );

            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;

            const originX =
                (fit.x + centerX * fit.scale) /
                scene.clientWidth * 100;

            const originY =
                (fit.y + centerY * fit.scale) /
                scene.clientHeight * 100;

            item.target.style.transformOrigin =
                `${originX}% ${originY}%`;
        }
    }


    /* ====================================
       Identify hovered motif
       ==================================== */

function detectElement(event) {

    const isMobile = window.matchMedia(
        "(max-width: 767px)"
    ).matches;

    const rect = isMobile
        ? elements.ecosystem.image.getBoundingClientRect()
        : scene.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        for (const name of hitOrder) {
            const item = elements[name];
            const mask = item.mask;

            if (!mask) continue;

            const fit = getImageFit(
                item.image,
                rect.width,
                rect.height
            );

            const px = Math.floor(
                (x - fit.x) / fit.scale
            );

            const py = Math.floor(
                (y - fit.y) / fit.scale
            );

            if (
                px < 0 ||
                py < 0 ||
                px >= mask.width ||
                py >= mask.height
            ) {
                continue;
            }

            if (mask.data[py * mask.width + px]) {
                return name;
            }
        }

        return null;
    }


    /* ====================================
       Mouse interaction
       ==================================== */

    scene.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;

        const link = event.target.closest(
            ".navigation a"
        );

        if (link) {
            const name = Object.keys(elements).find(
                key => elements[key].link === link
            );

            highlight(name || null);
            return;
        }

        if (event.target.closest(".navigation")) {
            highlight(null);
            return;
        }

        highlight(detectElement(event));
    });

    scene.addEventListener("pointerleave", () => {
        highlight(null);
    });


    /* ====================================
       Page navigation
       ==================================== */

    scene.addEventListener("click", event => {
        // Navigation links work normally.
        if (event.target.closest(".navigation")) {
            return;
        }

        const name = detectElement(event);

        if (name) {
            window.location.href = elements[name].url;
        }
    });


    /* ====================================
       Keyboard navigation
       ==================================== */

    for (const [name, item] of Object.entries(elements)) {
        item.link?.addEventListener("focus", () => {
            highlight(name);
        });

        item.link?.addEventListener("blur", () => {
            highlight(null);
        });
    }


    /* ====================================
       Initialize image masks
       ==================================== */

    Promise.all(
        Object.entries(elements).map(
            async ([name, item]) => {
                try {
                    await createMask(name, item);
                } catch (error) {
                    console.warn(
                        `BranBed: ${name} mask unavailable`,
                        error
                    );
                }
            }
        )
    );

})();

/* ========================================
   BranBed — Publication Index
   ======================================== */

(() => {
    "use strict";

    const list = document.getElementById(
        "publication-list"
    );

    const area = document.body.dataset.area;

    if (!list || !area) return;


    /* ====================================
       CSV parser
       ==================================== */

    function parseCSV(text) {

        text = text.replace(/^\uFEFF/, "");

        const rows = [];

        let row = [];
        let field = "";
        let quoted = false;

        for (let i = 0; i < text.length; i++) {

            const char = text[i];

            if (char === '"') {

                if (quoted && text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    quoted = !quoted;
                }

            } else if (char === "," && !quoted) {

                row.push(field);
                field = "";

            } else if (
                (char === "\n" || char === "\r") &&
                !quoted
            ) {

                row.push(field);
                rows.push(row);

                row = [];
                field = "";

                if (
                    char === "\r" &&
                    text[i + 1] === "\n"
                ) {
                    i++;
                }

            } else {

                field += char;

            }
        }

        if (field !== "" || row.length > 0) {
            row.push(field);
            rows.push(row);
        }

        return rows.filter(
            row => row.some(value => value.trim())
        );
    }


    /* ====================================
       Publication classification
       ==================================== */

    function classify(id) {

        // Drafts are excluded.

        if (id.startsWith("D")) {
            return null;
        }

        // Thought, Novel, Picture Book, Comic

        if (/^[TNPC]\d{3}(_\d{3})?$/.test(id)) {
            return "C";
        }

    // Essay, Guide, Short Story, Manga

    const match = id.match(
        /^[EGSM]([ARECH])\d{3}(_\d{3})?$/
    );

        return match ? match[1] : null;
    }


    /* ====================================
       Work identity
       ==================================== */

    function getWorkID(id) {
        return id.split("_")[0];
    }

    function isBook(publication) {
        return /^[TNPC]\d{3}$/.test(
            publication.workID
        );
    }


    /* ====================================
       Date sorting
       ==================================== */

    function compareDates(a, b) {

        return (
            b.date.localeCompare(a.date) ||
            b.order - a.order
        );
    }


    /* ====================================
       Keep latest publication per work
       ==================================== */

    function selectLatest(publications) {

        const latest = new Map();

        publications
            .sort(compareDates)
            .forEach(publication => {

                if (!latest.has(publication.workID)) {

                    latest.set(
                        publication.workID,
                        publication
                    );

                }
            });

        return Array.from(latest.values());
    }


    /* ====================================
       Publication row
       ==================================== */

    function createRow(publication) {

        const row = document.createElement("a");

        row.className = "publication-row";

        row.href = publication.url;
        row.target = "_blank";
        row.rel = "noopener noreferrer";

        const date = document.createElement("span");
        date.className = "publication-date";
        date.textContent =
            publication.date.replaceAll("-", ".");

        const id = document.createElement("span");
        id.className = "publication-id";
        id.textContent = publication.workID;

        const title = document.createElement("span");
        title.className = "publication-title";
        title.textContent = publication.title;

        row.append(date, id, title);

        return row;
    }


    /* ====================================
       Render publication index
       ==================================== */

    function render(publications) {

        list.replaceChildren();

        let previousWasBook = false;

        publications.forEach(publication => {

            const row = createRow(publication);

            const currentIsBook =
                isBook(publication);

            // Separate books from other works
            // without displaying a heading.

            if (
                area === "C" &&
                previousWasBook &&
                !currentIsBook
            ) {
                row.classList.add(
                    "publication-section-start"
                );
            }

            list.appendChild(row);

            previousWasBook = currentIsBook;
        });
    }


    /* ====================================
       Load publication.csv
       ==================================== */

    async function loadPublications() {

        try {

            const response = await fetch(
                "publication.csv",
                { cache: "no-cache" }
            );

            if (!response.ok) {
                throw new Error(
                    "Publication file unavailable"
                );
            }

            const text = await response.text();

            const rows = parseCSV(text);

            const publications = rows
                .slice(1)
                .map((row, order) => {

                    const id =
                        (row[1] || "").trim();

                    return {
                        date: (row[0] || "").trim(),
                        id: id,
                        title: (row[2] || "").trim(),
                        url: (row[3] || "").trim(),
                        area: classify(id),
                        workID: getWorkID(id),
                        order: order
                    };
                })
                .filter(publication =>
                    publication.area === area &&
                    /^\d{4}-\d{2}-\d{2}$/.test(
                        publication.date
                    ) &&
                    publication.title &&
                    /^https?:\/\//i.test(
                        publication.url
                    )
                );

            const latest =
                selectLatest(publications);

            latest.sort((a, b) => {

                if (area === "C") {

                    const priority =
                        Number(isBook(b)) -
                        Number(isBook(a));

                    if (priority !== 0) {
                        return priority;
                    }
                }

                return compareDates(a, b);
            });

            render(latest);

        } catch (error) {

            console.error(
                "BranBed: publication index",
                error
            );

            list.textContent =
                "Publication index unavailable.";

        }
    }

    loadPublications();

})();

/* ========================================
   BranBed — Continuous Publication Preview
   ======================================== */

(() => {
    "use strict";

    const list = document.getElementById("publication-list");
    const preview = document.getElementById("publication-preview");
    const content = document.getElementById("preview-content");
    const closeButton = document.getElementById("preview-close");

    if (!list || !preview || !content) return;

    const mobile = window.matchMedia("(max-width: 767px)");

    const cards = new Map();

    // Remove the obsolete close button
    closeButton?.remove();

    /* ====================================
       Note Embed URL
       ==================================== */

    function getNoteEmbedURL(url) {

        const parsed = new URL(url);

        if (parsed.hostname !== "note.com") return null;

        const match = parsed.pathname.match(
            /\/n\/(n[a-zA-Z0-9]+)\/?$/
        );

        if (!match) return null;

        return "https://note.com/embed/notes/" + match[1];
    }

    /* ====================================
       Create Preview Card
       ==================================== */

    function createCard(row) {

        const card = document.createElement("article");

        card.className = "preview-card";

        const title = document.createElement("h2");

        title.className = "preview-title";
        title.textContent =
            row.querySelector(".publication-title").textContent;

        const metadata = document.createElement("p");

        metadata.className = "preview-metadata";

        metadata.textContent =
            row.querySelector(".publication-date").textContent
            + "  |  "
            + row.querySelector(".publication-id").textContent;

        card.append(title, metadata);

        const embedURL = getNoteEmbedURL(row.href);

        // Note preview

        if (embedURL) {

            const frame = document.createElement("iframe");

            frame.className = "preview-frame";
            frame.src = embedURL;
            frame.title = title.textContent;
            frame.loading = "lazy";

            card.appendChild(frame);

        }

        // Image and manga preview

        else if (
            /\.(png|jpe?g|webp|gif)$/i.test(
                new URL(row.href).pathname
            )
        ) {

            const image = document.createElement("img");

            image.className = "preview-image";
            image.src = row.href;
            image.alt = title.textContent;
            image.loading = "lazy";

            card.appendChild(image);

        }

        // Read more

        const link = document.createElement("a");

        link.className = "preview-read-more";
        link.href = row.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read more ↗";

        card.appendChild(link);

        return card;
    }

    /* ====================================
       Bottom Scroll Space
       ==================================== */

    function updateScrollSpace() {

        const lastCard = content.lastElementChild;

        if (!lastCard || preview.hidden) return;

        const style = getComputedStyle(preview);

        const availableHeight =
            preview.clientHeight
            - parseFloat(style.paddingTop)
            - parseFloat(style.paddingBottom);

        const space = Math.max(
            0,
            availableHeight - lastCard.offsetHeight
        );

        content.style.setProperty(
            "--preview-tail",
            `${space}px`
        );
    }

    const resizeObserver = new ResizeObserver(
        updateScrollSpace
    );

    /* ====================================
       Render All Previews
       ==================================== */

    function renderPreviews() {

        resizeObserver.disconnect();

        content.replaceChildren();
        content.style.removeProperty("--preview-tail");

        cards.clear();

        const rows = list.querySelectorAll(
            ".publication-row"
        );

        if (mobile.matches || rows.length === 0) {

            preview.hidden = true;

            return;

        }

        preview.hidden = false;

        rows.forEach(row => {

            const card = createCard(row);

            content.appendChild(card);

            cards.set(row, card);

        });

        preview.scrollTop = 0;

        updateScrollSpace();

        resizeObserver.observe(preview);

        if (content.lastElementChild) {

            resizeObserver.observe(
                content.lastElementChild
            );

        }

    }

    /* ====================================
       Index Navigation
       ==================================== */

    list.addEventListener("click", event => {

        const row = event.target.closest(
            ".publication-row"
        );

        if (!row || mobile.matches) return;

        if (
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
        ) return;

        const card = cards.get(row);

        if (!card) return;

        event.preventDefault();

        const paddingTop = parseFloat(
            getComputedStyle(preview).paddingTop
        );

        const position =
            preview.scrollTop
            + card.getBoundingClientRect().top
            - preview.getBoundingClientRect().top
            - preview.clientTop
            - paddingTop;

        preview.scrollTo({
            top: position,
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "auto" : "smooth"
        });

        list.querySelectorAll(".publication-row")
            .forEach(item => {
                item.classList.remove("is-selected");
            });

        row.classList.add("is-selected");

    });

    /* ====================================
       Observe Publication Index
       ==================================== */

    const observer = new MutationObserver(
        renderPreviews
    );

    observer.observe(list, {
        childList: true
    });

    mobile.addEventListener(
        "change",
        renderPreviews
    );

    renderPreviews();

})();

    /* ====================================
       Generate note embed URL
       ==================================== */

    function getNoteEmbedURL(url) {

        const parsed = new URL(url);

        if (parsed.hostname !== "note.com") {
            return null;
        }

        const match = parsed.pathname.match(
            /\/n\/(n[a-zA-Z0-9]+)\/?$/
        );

        if (!match) return null;

        return (
            "https://note.com/embed/notes/" +
            match[1]
        );
    }


    /* ====================================
       Open publication preview
       ==================================== */

    function openPreview(row) {

        selectedRow?.classList.remove(
            "is-selected"
        );

        selectedRow = row;

        row.classList.add("is-selected");

        content.replaceChildren();

        const title = document.createElement("h2");
        title.className = "preview-title";

        title.textContent = row.querySelector(
            ".publication-title"
        ).textContent;

        const metadata = document.createElement("p");
        metadata.className = "preview-metadata";

        metadata.textContent =
            row.querySelector(".publication-date").textContent
            + "  |  " +
            row.querySelector(".publication-id").textContent;

        content.append(title, metadata);


        /* Official note preview */

        const embedURL = getNoteEmbedURL(row.href);

        if (embedURL) {

            const frame = document.createElement(
                "iframe"
            );

            frame.className = "preview-frame";
            frame.src = embedURL;
            frame.title = title.textContent;
            frame.loading = "lazy";

            content.appendChild(frame);
        }


        /* External publication link */

        const link = document.createElement("a");

        link.className = "preview-read-more";
        link.href = row.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read more ↗";

        content.appendChild(link);

        preview.hidden = false;
        preview.scrollTop = 0;
    }


    /* ====================================
       Close publication preview
       ==================================== */

    function closePreview() {

        preview.hidden = true;

        content.replaceChildren();

        selectedRow?.classList.remove(
            "is-selected"
        );

        selectedRow = null;
    }


    /* ====================================
       Publication click
       ==================================== */

    list.addEventListener("click", event => {

        const row = event.target.closest(
            ".publication-row"
        );

        if (!row) return;

        // Mobile: open external publication.

        if (mobile.matches) return;

        // Preserve normal browser shortcuts.

        if (
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();

        openPreview(row);
    });


    /* ====================================
       Close controls
       ==================================== */

    closeButton.addEventListener(
        "click", closePreview
    );

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closePreview();
        }
    });

    mobile.addEventListener("change", event => {

        if (event.matches) {
            closePreview();
        }
    });

})();
