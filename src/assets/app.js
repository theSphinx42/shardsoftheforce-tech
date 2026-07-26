(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.querySelector("[data-site-header]");
  const navToggle = document.querySelector(".nav-toggle");
  const primaryNavigation = document.getElementById("primary-navigation");

  function closeNavigation() {
    if (!header || !navToggle) return;
    header.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && header) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      header.classList.toggle("nav-open", !open);
      navToggle.setAttribute("aria-expanded", String(!open));
    });
  }

  if (primaryNavigation) {
    primaryNavigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeNavigation();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavigation();
  });

  function updateHeader() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const revealItems = [...document.querySelectorAll("[data-reveal]")];
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  const emberHost = document.querySelector(".hero__embers");
  if (emberHost && !reducedMotion.matches && window.matchMedia("(min-width: 681px) and (hover: hover)").matches) {
    for (let index = 0; index < 14; index += 1) {
      const ember = document.createElement("i");
      ember.className = "ember";
      ember.style.left = `${6 + ((index * 17) % 89)}%`;
      ember.style.setProperty("--duration", `${8 + (index % 6) * 1.4}s`);
      ember.style.setProperty("--delay", `${(index % 7) * -1.7}s`);
      ember.style.setProperty("--drift", `${-30 + (index % 5) * 17}px`);
      emberHost.append(ember);
    }
  }

  const rainHost = document.querySelector(".hero__rain");
  if (rainHost && !reducedMotion.matches && window.matchMedia("(min-width: 681px) and (hover: hover)").matches) {
    for (let index = 0; index < 26; index += 1) {
      const streak = document.createElement("i");
      streak.className = "rain-streak";
      streak.style.setProperty("--rain-left", `${2 + ((index * 37) % 97)}%`);
      streak.style.setProperty("--rain-length", `${34 + (index % 7) * 11}px`);
      streak.style.setProperty("--rain-duration", `${1.05 + (index % 6) * .17}s`);
      streak.style.setProperty("--rain-delay", `${-((index * .31) % 1.9)}s`);
      streak.style.setProperty("--rain-opacity", `${.1 + (index % 5) * .035}`);
      streak.style.setProperty("--rain-slant", `${2 + (index % 4)}deg`);
      rainHost.append(streak);
    }
  }

  const heroMedia = document.querySelector(".hero__media img");
  if (heroMedia && !reducedMotion.matches && window.matchMedia("(min-width: 900px)").matches) {
    let ticking = false;
    function parallaxHero() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const distance = Math.min(window.scrollY * 0.08, 46);
          heroMedia.style.translate = `0 ${distance}px`;
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener("scroll", parallaxHero, { passive: true });
  }

  const galleryItems = [...document.querySelectorAll("[data-gallery-item]")];
  const galleryFilters = [...document.querySelectorAll("[data-gallery-filter]")];
  const galleryCount = document.querySelector("[data-gallery-count]");

  if (galleryFilters.length && galleryItems.length) {
    galleryFilters.forEach((filterButton) => {
      filterButton.addEventListener("click", () => {
        const selected = filterButton.dataset.galleryFilter;
        galleryFilters.forEach((button) => {
          button.setAttribute("aria-pressed", String(button === filterButton));
        });
        let visible = 0;
        galleryItems.forEach((item) => {
          const show = selected === "all" || item.dataset.category === selected;
          item.hidden = !show;
          if (show) visible += 1;
        });
        if (galleryCount) galleryCount.textContent = String(visible);
      });
    });
  }

  const lightbox = document.getElementById("gallery-lightbox");
  const lightboxImage = lightbox?.querySelector("[data-lightbox-image]");
  const lightboxTitle = lightbox?.querySelector("#lightbox-title");
  const lightboxCaption = lightbox?.querySelector("[data-lightbox-caption]");
  const lightboxOpeners = [...document.querySelectorAll("[data-lightbox-open]")];
  const closeButton = lightbox?.querySelector("[data-lightbox-close]");
  const previousButton = lightbox?.querySelector("[data-lightbox-prev]");
  const nextButton = lightbox?.querySelector("[data-lightbox-next]");
  let currentLightboxIndex = 0;
  let returnFocus = null;
  let touchStartX = 0;

  function visibleOpeners() {
    return lightboxOpeners.filter((button) => !button.closest("[data-gallery-item]")?.hidden);
  }

  function renderLightbox(index) {
    const openers = visibleOpeners();
    if (!openers.length || !lightboxImage || !lightboxTitle || !lightboxCaption) return;
    currentLightboxIndex = (index + openers.length) % openers.length;
    const opener = openers[currentLightboxIndex];
    lightboxImage.src = opener.dataset.image || "";
    lightboxImage.alt = opener.dataset.alt || "";
    lightboxImage.width = Number(opener.dataset.width) || 1600;
    lightboxImage.height = Number(opener.dataset.height) || 900;
    lightboxTitle.textContent = opener.dataset.title || "Archive fragment";
    lightboxCaption.textContent = opener.dataset.alt || "";
  }

  function openLightbox(opener) {
    if (!lightbox || typeof lightbox.showModal !== "function") return;
    const openers = visibleOpeners();
    const index = Math.max(0, openers.indexOf(opener));
    returnFocus = opener;
    renderLightbox(index);
    lightbox.showModal();
  }

  lightboxOpeners.forEach((opener) => {
    opener.addEventListener("click", () => openLightbox(opener));
  });

  closeButton?.addEventListener("click", () => lightbox?.close());
  previousButton?.addEventListener("click", () => renderLightbox(currentLightboxIndex - 1));
  nextButton?.addEventListener("click", () => renderLightbox(currentLightboxIndex + 1));

  lightbox?.addEventListener("close", () => {
    if (lightboxImage) lightboxImage.src = "";
    returnFocus?.focus();
  });

  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderLightbox(currentLightboxIndex - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      renderLightbox(currentLightboxIndex + 1);
    }
  });

  lightbox?.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0]?.clientX || 0;
  }, { passive: true });

  lightbox?.addEventListener("touchend", (event) => {
    const touchEndX = event.changedTouches[0]?.clientX || 0;
    const delta = touchEndX - touchStartX;
    if (Math.abs(delta) < 48) return;
    renderLightbox(currentLightboxIndex + (delta < 0 ? 1 : -1));
  }, { passive: true });
})();
