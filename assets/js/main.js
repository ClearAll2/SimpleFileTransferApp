(function () {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const themeIconSun = document.getElementById("icon-sun");
  const themeIconMoon = document.getElementById("icon-moon");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeIconSun && themeIconMoon) {
      themeIconSun.style.display = theme === "dark" ? "block" : "none";
      themeIconMoon.style.display = theme === "light" ? "block" : "none";
    }
  }

  const savedTheme = localStorage.getItem("sft-theme");
  const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  applyTheme(savedTheme || (prefersLight ? "light" : "dark"));

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      localStorage.setItem("sft-theme", next);
    });
  }

  // Mobile navigation toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      const isOpen = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Load live versions from aver.txt and uver.txt
  async function loadVersions() {
    try {
      const [appRes, updaterRes] = await Promise.all([
        fetch("aver.txt", { cache: "no-cache" }),
        fetch("uver.txt", { cache: "no-cache" })
      ]);

      if (appRes.ok) {
        const appVer = (await appRes.text()).trim();
        if (appVer) {
          document.querySelectorAll("[data-app-version]").forEach(function (el) {
            el.textContent = "v" + appVer;
          });
        }
      }

      if (updaterRes.ok) {
        const updaterVer = (await updaterRes.text()).trim();
        if (updaterVer) {
          document.querySelectorAll("[data-updater-version]").forEach(function (el) {
            el.textContent = "v" + updaterVer;
          });
        }
      }
    } catch (_) {
      // Keep fallback version text embedded in HTML
    }
  }

  // Parse and render changelog.md dynamically
  function parseChangelog(markdown) {
    const lines = markdown.split(/\r?\n/);
    const entries = [];
    let current = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      const headingMatch = line.match(/^##\s+(.+)$/);
      if (headingMatch) {
        if (current) {
          entries.push(current);
        }
        current = { version: headingMatch[1].trim(), items: [] };
        continue;
      }

      const bulletMatch = line.match(/^[*+-]\s+(.+)$/);
      if (bulletMatch && current) {
        current.items.push(bulletMatch[1].trim());
      }
    }

    if (current) {
      entries.push(current);
    }

    return entries.filter(function (entry) {
      return entry.version && entry.version !== "??";
    });
  }

  function renderChangelogEntries(entries, showAll) {
    const container = document.getElementById("changelog-list");
    if (!container) return;

    const visibleEntries = showAll ? entries : entries.slice(0, 5);
    container.innerHTML = "";

    visibleEntries.forEach(function (entry, index) {
      const details = document.createElement("details");
      details.className = "changelog-item";
      if (index === 0) {
        details.open = true;
      }

      const summary = document.createElement("summary");
      const versionWrap = document.createElement("span");
      versionWrap.className = "version-tag";

      const verLabel = document.createElement("span");
      verLabel.textContent = entry.version.startsWith("v") ? entry.version : "v" + entry.version;
      versionWrap.appendChild(verLabel);

      if (index === 0) {
        const badge = document.createElement("span");
        badge.className = "latest-badge";
        badge.textContent = "Latest";
        versionWrap.appendChild(badge);
      }

      const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      chevron.setAttribute("class", "chevron");
      chevron.setAttribute("width", "18");
      chevron.setAttribute("height", "18");
      chevron.setAttribute("viewBox", "0 0 24 24");
      chevron.setAttribute("fill", "none");
      chevron.setAttribute("stroke", "currentColor");
      chevron.setAttribute("stroke-width", "2");
      chevron.setAttribute("stroke-linecap", "round");
      chevron.setAttribute("stroke-linejoin", "round");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      path.setAttribute("points", "6 9 12 15 18 9");
      chevron.appendChild(path);

      summary.appendChild(versionWrap);
      summary.appendChild(chevron);
      details.appendChild(summary);

      const body = document.createElement("div");
      body.className = "changelog-body";
      const ul = document.createElement("ul");

      entry.items.forEach(function (itemText) {
        const li = document.createElement("li");
        li.textContent = itemText;
        ul.appendChild(li);
      });

      body.appendChild(ul);
      details.appendChild(body);
      container.appendChild(details);
    });
  }

  async function loadChangelog() {
    const toggleBtn = document.getElementById("changelog-toggle-btn");
    try {
      const res = await fetch("changelog.md", { cache: "no-cache" });
      if (!res.ok) return;
      const md = await res.text();
      const entries = parseChangelog(md);
      if (!entries.length) return;

      let expandedAll = false;
      renderChangelogEntries(entries, expandedAll);

      if (toggleBtn) {
        if (entries.length <= 5) {
          toggleBtn.style.display = "none";
        } else {
          toggleBtn.style.display = "inline-flex";
          toggleBtn.addEventListener("click", function () {
            expandedAll = !expandedAll;
            renderChangelogEntries(entries, expandedAll);
            toggleBtn.textContent = expandedAll
              ? "Show fewer releases"
              : "Show all " + entries.length + " releases";
          });
        }
      }
    } catch (_) {
      // Keep fallback HTML content if fetch fails
    }
  }

  // Screenshot Lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || "Simple File Transfer screenshot";
    if (lightboxCaption) {
      lightboxCaption.textContent = caption || "";
    }
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-lightbox-src]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openLightbox(
        trigger.getAttribute("data-lightbox-src"),
        trigger.getAttribute("data-lightbox-caption")
      );
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && lightbox.classList.contains("open")) {
      closeLightbox();
    }
  });

  loadVersions();
  loadChangelog();
})();
