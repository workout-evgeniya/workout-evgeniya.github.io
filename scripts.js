const filters = document.querySelector(".filters");
const grid = document.querySelector(".service-grid");
const status = document.querySelector("[data-filter-status]");

if (filters && grid && status) {
  const buttons = [...filters.querySelectorAll("[data-filter]")];
  const cards = [...grid.querySelectorAll("[data-format]")];

  filters.hidden = false;
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (!button || button.getAttribute("aria-pressed") === "true") return;

    const filter = button.dataset.filter;
    grid.dataset.active = filter;
    grid.classList.toggle("is-filtered", filter !== "all");
    for (const option of buttons) {
      option.setAttribute("aria-pressed", String(option === button));
    }

    let visibleCount = 0;
    for (const card of cards) {
      card.hidden = filter !== "all" && card.dataset.format !== filter;
      if (!card.hidden) visibleCount += 1;
    }
    status.textContent = `Показано форматов: ${visibleCount} из ${cards.length}.`;
  });
}

const contactDialog = document.querySelector("#contact-dialog");
const contactSelection = contactDialog?.querySelector("[data-contact-selection]");

if (contactDialog && contactSelection && typeof contactDialog.showModal === "function") {
  let activeTrigger;

  for (const trigger of document.querySelectorAll("[data-contact]")) {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      const topic = trigger.dataset.contactTopic;
      contactSelection.textContent = topic || "";
      contactSelection.hidden = !topic;
      activeTrigger = trigger;
      contactDialog.showModal();
    });
  }

  contactDialog.addEventListener("click", (event) => {
    if (event.target === contactDialog) contactDialog.close();
  });

  contactDialog.addEventListener("close", () => {
    activeTrigger?.focus({ preventScroll: true });
  });
}

const workoutVideoSection = document.querySelector("[data-workout-videos]");

if (workoutVideoSection && "IntersectionObserver" in window) {
  const videos = [...workoutVideoSection.querySelectorAll("video")];
  const toggle = workoutVideoSection.querySelector("[data-video-toggle]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visibleVideos = new Set();
  let userPlayback;

  function playbackEnabled() {
    return userPlayback ?? !reducedMotion.matches;
  }

  function updateVideos() {
    const playback = playbackEnabled();
    toggle.textContent = playback ? "Пауза видео" : "Запустить видео";
    for (const video of videos) {
      if (playback && !document.hidden && visibleVideos.has(video)) {
        if (video.paused) video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.35) visibleVideos.add(entry.target);
      else visibleVideos.delete(entry.target);
    }
    updateVideos();
  }, { threshold: 0.35 });

  for (const video of videos) {
    video.muted = true;
    observer.observe(video);
  }
  toggle.addEventListener("click", () => {
    userPlayback = !playbackEnabled();
    updateVideos();
  });
  document.addEventListener("visibilitychange", updateVideos);
  reducedMotion.addEventListener("change", updateVideos);
  toggle.hidden = false;
  updateVideos();
}

const reviewsCarousel = document.querySelector("[data-review-carousel]");

if (reviewsCarousel) {
  const track = reviewsCarousel.querySelector("#reviews-track");
  const reviewDialog = document.querySelector("#review-dialog");
  const previous = reviewsCarousel.querySelector("[data-review-previous]");
  const next = reviewsCarousel.querySelector("[data-review-next]");
  const firstCard = track.children[0];
  const secondCard = track.children[1];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rotationDelay = 5000;
  let timer;
  let isVisible = false;

  function scrollReviews(direction) {
    const limit = track.scrollWidth - track.clientWidth;
    const position = track.scrollLeft;
    const atEdge = direction > 0 ? position >= limit - 1 : position <= 1;
    const step = secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
    const target = atEdge ? (direction > 0 ? 0 : limit) : position + direction * step;

    track.scrollTo({
      left: target,
      behavior: reducedMotion.matches || atEdge ? "instant" : "smooth",
    });
  }

  function scheduleRotation() {
    window.clearInterval(timer);
    if (!isVisible || document.hidden || reviewDialog?.open) return;

    timer = window.setInterval(() => {
      if (!track.matches(":focus-visible, :has(:focus-visible)")) scrollReviews(1);
    }, rotationDelay);
  }

  reviewsCarousel.classList.add("is-enhanced");
  track.tabIndex = 0;
  for (const control of [previous, next]) control.hidden = false;

  if (reviewDialog && typeof reviewDialog.showModal === "function") {
    const dialogAuthor = reviewDialog.querySelector("#review-dialog-author");
    const dialogRating = reviewDialog.querySelector(".review__rating");
    const dialogQuote = reviewDialog.querySelector("blockquote p");
    const dialogContent = reviewDialog.querySelector(".review-dialog__content");

    const previews = [...track.children].map((card) => {
      const author = card.querySelector("figcaption").textContent;
      const rating = card.querySelector(".review__rating");
      const quote = card.querySelector("blockquote p");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "review__read-more";
      button.textContent = "Читать полностью";
      button.setAttribute("aria-label", "Читать полностью — отзыв " + author);
      button.setAttribute("aria-haspopup", "dialog");
      button.hidden = true;
      button.addEventListener("click", () => {
        dialogAuthor.textContent = author;
        dialogRating.textContent = rating.textContent;
        dialogRating.setAttribute("aria-label", rating.getAttribute("aria-label"));
        dialogQuote.textContent = quote.textContent;
        button.focus({ preventScroll: true });
        reviewDialog.showModal();
        dialogContent.scrollTop = 0;
        scheduleRotation();
      });
      card.append(button);
      return { quote, button };
    });

    function refreshPreviews() {
      const needsButton = previews.map(({ quote }) => quote.scrollHeight > quote.clientHeight + 1);
      previews.forEach(({ button }, index) => { button.hidden = !needsButton[index]; });
    }

    reviewsCarousel.classList.add("has-previews");
    refreshPreviews();
    if ("ResizeObserver" in window) new ResizeObserver(refreshPreviews).observe(track);
    else window.addEventListener("resize", refreshPreviews);
    document.fonts?.ready.then(refreshPreviews);
    reviewDialog.addEventListener("click", (event) => {
      if (event.target === reviewDialog) reviewDialog.close();
    });
    reviewDialog.addEventListener("close", scheduleRotation);
  }

  previous.addEventListener("click", () => {
    scrollReviews(-1);
    scheduleRotation();
  });
  next.addEventListener("click", () => {
    scrollReviews(1);
    scheduleRotation();
  });
  track.addEventListener("pointerdown", scheduleRotation);
  track.addEventListener("focusout", scheduleRotation);
  document.addEventListener("visibilitychange", scheduleRotation);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      scheduleRotation();
    });
    observer.observe(track);
  } else {
    isVisible = true;
  }
  scheduleRotation();
}
