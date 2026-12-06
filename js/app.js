const TAB_ORDER = ["home", "archive", "map", "heroes"];
let currentTab = "home";
let transitionTimer = null;
let activeLeavingView = null;

document.addEventListener("DOMContentLoaded", () => {
	const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https:" + SLASH + SLASH + "https://googleapis.com" + SLASH + "css2?family=PT+Serif:ital,wght@0,400;0,700;1,400;1,700&display=swap";

document.head.appendChild(fontLink);

  if (document.getElementById("timeline-container")) renderTimeline();
  if (document.getElementById("archive-grid")) {
    renderArchive("all");
    setupFilters();
  }
  if (document.getElementById("map-pins")) renderMap();
  if (document.getElementById("heroes-grid")) renderHeroes();
  if (document.getElementById("tech-grid")) renderTech();
  if (document.getElementById("sources-list")) renderSources();
  if (document.getElementById("item-modal")) setupModal();

  document.addEventListener("click", (e) => {
    const modalBtn = e.target.closest("[data-open-modal]");
    if (modalBtn) {
      e.preventDefault();
      openModal(modalBtn.dataset.openModal);
    }
  });

  setupSpaNavigation();
});

function setupSpaNavigation() {
  const initialHash = window.location.hash.replace("#", "");
  if (TAB_ORDER.includes(initialHash)) {
    activateTabImmediately(initialHash);
  } else {
    activateTabImmediately("home");
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-tab-target]");
    if (!trigger) return;

    e.preventDefault();
    const targetTab = trigger.dataset.tabTarget;
    switchTab(targetTab);
  });

  window.addEventListener("popstate", () => {
    const hashTab = window.location.hash.replace("#", "") || "home";
    if (TAB_ORDER.includes(hashTab) && hashTab !== currentTab) {
      switchTab(hashTab, false);
    }
  });
}

function activateTabImmediately(tabId) {
  currentTab = tabId;
  document.body.dataset.activeTab = tabId;

  document.querySelectorAll(".page-view").forEach((view) => {
    const isTarget = view.dataset.view === tabId;
    view.hidden = !isTarget;
    view.classList.toggle("active", isTarget);
  });

  updateNavLinks(tabId);
}

function updateNavLinks(tabId) {
  document.querySelectorAll(".main-nav .nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.tabTarget === tabId);
  });
}

function switchTab(targetTab, pushHistory = true) {
  if (!TAB_ORDER.includes(targetTab) || targetTab === currentTab) return;

  const audio = document.getElementById("song-audio");
  if (audio && !audio.paused) {
    audio.pause();
  }

  document.querySelectorAll(".video-embed iframe").forEach((frame) => {
    const src = frame.src;
    frame.src = src;
  });

  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
  }
  if (activeLeavingView && activeLeavingView.id !== "view-" + targetTab) {
    activeLeavingView.hidden = true;
    activeLeavingView.classList.remove("active", "is-leaving");
    activeLeavingView.getAnimations().forEach((a) => a.cancel());
    activeLeavingView
      .querySelectorAll(".hero > .container, .section > .container")
      .forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  }

  const fromIdx = TAB_ORDER.indexOf(currentTab);
  const toIdx = TAB_ORDER.indexOf(targetTab);
  const direction = toIdx > fromIdx ? 1 : -1;

  const oldView = document.getElementById("view-" + currentTab);
  const newView = document.getElementById("view-" + targetTab);
  if (!oldView || !newView) return;

  newView.getAnimations().forEach((a) => a.cancel());
  newView
    .querySelectorAll(".hero > .container, .section > .container")
    .forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

  currentTab = targetTab;
  activeLeavingView = oldView;

  updateNavLinks(targetTab);
  document.body.dataset.activeTab = targetTab;

  if (pushHistory) {
    history.pushState(null, "", "#" + targetTab);
  }

  newView.hidden = false;
  newView.classList.remove("is-leaving");
  newView.classList.add("active", "is-entering");
  oldView.classList.add("is-leaving");

  const oldContainers = oldView.querySelectorAll(".hero > .container, .section > .container");
  const newContainers = newView.querySelectorAll(".hero > .container, .section > .container");

  const slideDistance = 55;
  const duration = 360;
  const easing = "cubic-bezier(0.16, 1, 0.3, 1)";

  oldView.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: duration * 0.85, easing: "ease-out", fill: "forwards" }
  );

  oldContainers.forEach((el) => {
    el.animate(
      [
        { transform: "translate3d(0, 0, 0)" },
        { transform: "translate3d(" + (-direction * slideDistance) + "px, 0, 0)" }
      ],
      { duration, easing, fill: "forwards" }
    );
  });

  newView.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration, easing: "ease-out", fill: "none" }
  );

  newContainers.forEach((el) => {
    el.animate(
      [
        { transform: "translate3d(" + (direction * slideDistance) + "px, 0, 0)" },
        { transform: "translate3d(0, 0, 0)" }
      ],
      { duration, easing, fill: "none" }
    );
  });

  window.scrollTo({ top: 0, behavior: "instant" });

  transitionTimer = setTimeout(() => {
    oldView.hidden = true;
    oldView.classList.remove("active", "is-leaving");
    newView.classList.remove("is-entering");

    oldView.getAnimations().forEach((a) => a.cancel());
    oldContainers.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

    activeLeavingView = null;
    transitionTimer = null;
  }, duration + 20);
}

function renderTimeline() {
  const container = document.getElementById("timeline-container");
  container.innerHTML = CHRONOLOGY_DATA.map(
    (item) =>
      '<article class="timeline-item">' +
      '<span class="timeline-date">' + item.date + "</span>" +
      "<h3>" + item.title + "</h3>" +
      "<p>" + item.text + "</p>" +
      "</article>"
  ).join("");
}

function renderArchive(filter) {
  const grid = document.getElementById("archive-grid");
  const items =
    filter === "all"
      ? ARCHIVE_ITEMS
      : ARCHIVE_ITEMS.filter((item) => item.category === filter);

  grid.innerHTML = items
    .map(
      (item) =>
        '<article class="card archive-card" data-id="' + item.id + '" tabindex="0" role="button">' +
        "<div>" +
        '<span class="tag">' + item.categoryLabel + "</span>" +
        "<h3>" + item.title + "</h3>" +
        '<p class="meta">' + item.author + "</p>" +
        "<p>" + item.summary + "</p>" +
        "</div>" +
        "<div>" +
        '<span class="btn btn-outline">Открыть документ →</span>' +
        "</div>" +
        "</article>"
    )
    .join("");

  grid.querySelectorAll(".archive-card").forEach((card) => {
    card.addEventListener("click", () => openModal(card.dataset.id));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(card.dataset.id);
      }
    });
  });
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderArchive(btn.dataset.filter);
    });
  });
}

function renderMap() {
  const pinsContainer = document.getElementById("map-pins");
  const detailsBox = document.getElementById("map-details");

  pinsContainer.innerHTML = MAP_POINTS.map(
    (point, index) =>
      '<button type="button" class="map-pin" style="left: ' +
      point.x +
      "%; top: " +
      point.y +
      '%;" data-point="' +
      point.id +
      '" title="' +
      point.label +
      '">' +
      (index + 1) +
      "</button>"
  ).join("");

  const selectPoint = (id, animate = true) => {
    const point = MAP_POINTS.find((p) => p.id === id);
    if (!point) return;

    pinsContainer.querySelectorAll(".map-pin").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.point === id);
    });

    const html =
      '<span class="tag">Рубеж обороны</span>' +
      "<h3>" + point.label + "</h3>" +
      '<p style="font-weight: 600; margin: 8px 0;">' + point.work + "</p>" +
      "<p>" + point.description + "</p>";

    if (animate) {
      detailsBox.style.opacity = "0";
      setTimeout(() => {
        detailsBox.innerHTML = html;
        detailsBox.style.opacity = "1";
      }, 150);
    } else {
      detailsBox.innerHTML = html;
    }
  };

  pinsContainer.querySelectorAll(".map-pin").forEach((btn) => {
    btn.addEventListener("click", () => selectPoint(btn.dataset.point, true));
  });

  if (MAP_POINTS.length > 0) {
    selectPoint(MAP_POINTS[0].id, false);
  }
}

function renderHeroes() {
  const grid = document.getElementById("heroes-grid");
  grid.innerHTML = HEROES_DATA.map(
    (hero) =>
      '<article class="card">' +
      '<p class="role-kicker">' + hero.role + "</p>" +
      "<h3>" + hero.name + "</h3>" +
      "<p>" + hero.bio + "</p>" +
      "</article>"
  ).join("");
}

function renderTech() {
  const grid = document.getElementById("tech-grid");
  grid.innerHTML = TECH_DATA.map(
    (item) =>
      '<article class="card">' +
      '<p class="role-kicker">' + item.type + "</p>" +
      "<h3>" + item.name + "</h3>" +
      "<p>" + item.specs + "</p>" +
      "</article>"
  ).join("");
}

function renderSources() {
  const list = document.getElementById("sources-list");
  list.innerHTML = SOURCES_LIST.map((src) => {
    const fullUrl = src.url.startsWith("http") ? src.url : "https://" + src.url;
    return (
      "<li>" +
      src.text +
      " <br>" +
      '<a href="' + fullUrl + '" target="_blank" rel="noopener noreferrer">' +
      src.url +
      "</a>" +
      "</li>"
    );
  }).join("");
}

function setupModal() {
  const modal = document.getElementById("item-modal");
  modal.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => {
      modal.hidden = true;
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) {
modal.hidden = true;
}
});
}
function openModal(id) {
const item = ARCHIVE_ITEMS.find((entry) => entry.id === id);
if (!item) return;
document.getElementById("modal-category").textContent =
item.categoryLabel + " · " + item.archiveCode;
document.getElementById("modal-title").textContent = item.title;
document.getElementById("modal-meta").textContent = item.author;
const figure = document.getElementById("modal-figure");
const img = document.getElementById("modal-img");
const caption = document.getElementById("modal-caption");
if (figure && img && item.imageUrl) {
	figure.hidden = false;
	img.src = item.imageUrl;
	img.alt = item.title;
	caption.textContent = item.imageCaption || "";
	img.onerror = () => {
		figure.hidden = true;
	};
	} else if (figure) {
		figure.hidden = true;
	}
	const artBox = document.getElementById("modal-art");
	if (artBox) {
		if (item.artPreview) {
			artBox.hidden = false;
			artBox.textContent = item.artPreview;
		} else {
			artBox.hidden = true;
		}
	}
	document.getElementById("modal-desc").textContent = item.details;
	document.getElementById("modal-quote").innerHTML = item.quote + "<cite>— " + item.quoteAuthor + "</cite>";
	const link = document.getElementById("modal-link");
	link.textContent = item.sourceTitle;
	link.href = item.sourceUrl;
	document.getElementById("item-modal").hidden = false;
}