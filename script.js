/* ============================================================
   Real-Time AI Gym Trainer — script.js
   Clean, dependency-free ES6+ interactions and accessibility
   ============================================================ */

(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );
  const isFinePointer = window.matchMedia("(pointer: fine)");

  const announcer = document.getElementById("sr-announcer");
  const announce = (message) => {
    if (!announcer) return;
    announcer.textContent = "";
    window.setTimeout(() => {
      announcer.textContent = message;
    }, 30);
  };

  /* ── 1. HEADER SCROLL STATE & ACTIVE NAV LINK ────────────── */
  const initNavigation = () => {
    const header = document.getElementById("site-header");
    const navLinks = Array.from(
      document.querySelectorAll(".nav-link, .mobile-nav-link")
    );
    const sections = Array.from(
      document.querySelectorAll("main section[id]")
    ).filter((section) =>
      navLinks.some((link) => link.getAttribute("href") === `#${section.id}`)
    );

    const setActiveLink = (id) => {
      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", isActive);
        if (link.classList.contains("nav-link")) {
          if (isActive) {
            link.setAttribute("aria-current", "true");
          } else {
            link.removeAttribute("aria-current");
          }
        }
      });
    };

    let ticking = false;
    const updateOnScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset;

      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 18);
      }

      if (sections.length) {
        const offset = (header ? header.offsetHeight : 72) + 120;
        const nearBottom =
          window.innerHeight + scrollY >=
          document.documentElement.scrollHeight - 60;

        if (nearBottom) {
          setActiveLink(sections[sections.length - 1].id);
        } else {
          let currentId = sections[0].id;
          for (const section of sections) {
            if (section.offsetTop - offset <= scrollY) {
              currentId = section.id;
            }
          }
          setActiveLink(currentId);
        }
      }

      ticking = false;
    };

    const requestUpdate = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    updateOnScroll();
  };

  /* ── 2. ACCESSIBLE MOBILE MENU ───────────────────────────── */
  const initMobileMenu = () => {
    const header = document.getElementById("site-header");
    const toggle = document.getElementById("menu-toggle");
    const menu = document.getElementById("mobile-menu");
    if (!toggle || !menu) return;

    const closeMenu = (restoreFocus = false) => {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      menu.setAttribute("inert", "");
      if (header) header.classList.remove("has-menu-open");
      document.body.classList.remove("no-scroll");
      if (restoreFocus) toggle.focus();
    };

    const openMenu = () => {
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close navigation menu");
      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      menu.removeAttribute("inert");
      if (header) header.classList.add("has-menu-open");
      document.body.classList.add("no-scroll");
    };

    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      if (expanded) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu());
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        toggle.getAttribute("aria-expanded") === "true"
      ) {
        closeMenu(true);
      }
    });

    document.addEventListener("click", (event) => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      if (!isOpen) return;
      if (!menu.contains(event.target) && !toggle.contains(event.target)) {
        closeMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (
        window.innerWidth >= 900 &&
        toggle.getAttribute("aria-expanded") === "true"
      ) {
        closeMenu();
      }
    });
  };

  /* ── 3. SMOOTH SCROLL FOR IN-PAGE LINKS ──────────────────── */
  const initSmoothScroll = () => {
    const header = document.getElementById("site-header");

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      anchor.addEventListener("click", (event) => {
        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        const headerOffset =
          href === "#hero" ? 0 : header ? header.offsetHeight : 72;
        const targetY =
          href === "#hero"
            ? 0
            : target.getBoundingClientRect().top +
              window.scrollY -
              headerOffset;

        window.scrollTo({
          top: Math.max(0, targetY),
          behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        });

        if (history.pushState) {
          history.pushState(null, "", href);
        }
      });
    });
  };

  /* ── 4. SCROLL REVEAL ANIMATIONS ─────────────────────────── */
  const initScrollReveal = () => {
    const elements = Array.from(document.querySelectorAll(".reveal"));
    if (!elements.length) return;

    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    // Add gentle stagger per sibling group
    elements.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((child) =>
        child.classList.contains("reveal")
      );
      if (siblings.length > 1) {
        const idx = siblings.indexOf(el);
        const delay = Math.min(idx * 65, 320);
        el.style.transitionDelay = `${delay}ms`;
      }
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );

    elements.forEach((el) => observer.observe(el));
  };

  /* ── 5. ANIMATED METRIC COUNTERS ─────────────────────────── */
  const initCounters = () => {
    const counters = Array.from(document.querySelectorAll("[data-counter]"));
    if (!counters.length) return;

    const formatVal = (val, decimals, suffix) => {
      const num =
        decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
      return `${num}${suffix}`;
    };

    const animateCounter = (el) => {
      const target = Number.parseFloat(el.dataset.target || "0");
      const suffix = el.dataset.suffix || "";
      const decimals = Number.parseInt(el.dataset.decimals || "0", 10);

      if (Number.isNaN(target)) return;

      if (prefersReducedMotion.matches) {
        el.textContent = formatVal(target, decimals, suffix);
        return;
      }

      const duration = 1200;
      const startTime = performance.now();

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatVal(target * eased, decimals, suffix);

        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = formatVal(target, decimals, suffix);
        }
      };

      el.textContent = formatVal(0, decimals, suffix);
      window.requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(animateCounter);
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach((counter) => observer.observe(counter));
  };

  /* ── 6. IMAGE FALLBACK HANDLING (replaces inline onerror) ── */
  const bindImageFallback = (img, container) => {
    if (!img || !container) return;

    const markMissing = () => container.classList.add("is-missing");
    const markLoaded = () => container.classList.remove("is-missing");

    img.addEventListener("error", markMissing);
    img.addEventListener("load", markLoaded);

    if (img.complete && img.getAttribute("src")) {
      if (img.naturalWidth === 0) {
        markMissing();
      } else {
        markLoaded();
      }
    }
  };

  const initImageFallbacks = () => {
    document.querySelectorAll(".gallery-media").forEach((media) => {
      bindImageFallback(media.querySelector("img"), media);
    });
  };

  /* ── 7. GALLERY LIGHTBOX MODAL ───────────────────────────── */
  const initLightbox = () => {
    const triggers = Array.from(
      document.querySelectorAll(".gallery-trigger[data-gallery-index]")
    );
    const lightbox = document.getElementById("lightbox");
    if (!triggers.length || !lightbox) return;

    const imgEl = document.getElementById("lightbox-img");
    const imgWrap = document.getElementById("lightbox-img-wrap");
    const titleEl = document.getElementById("lightbox-title");
    const captionEl = document.getElementById("lightbox-caption");
    const counterEl = document.getElementById("lightbox-counter");
    const pathEl = document.getElementById("lightbox-path");
    const fallbackPathEl = document.getElementById("lightbox-fallback-path");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const closeBtn = document.getElementById("lightbox-close");

    const items = triggers.map((trigger) => ({
      src: trigger.dataset.src || "",
      title: trigger.dataset.title || "Form analysis capture",
      caption: trigger.dataset.caption || "",
      alt:
        trigger.querySelector("img")?.getAttribute("alt") ||
        trigger.dataset.title ||
        "Form analysis capture",
    }));

    bindImageFallback(imgEl, imgWrap);

    let activeIndex = 0;
    let lastFocused = null;
    let touchStartX = null;

    const pad = (n) => String(n).padStart(2, "0");

    const renderItem = (index) => {
      activeIndex = (index + items.length) % items.length;
      const item = items[activeIndex];

      imgWrap.classList.remove("is-missing");
      imgEl.alt = item.alt;
      imgEl.src = item.src;

      titleEl.textContent = item.title;
      captionEl.textContent = item.caption;
      counterEl.textContent = `${pad(activeIndex + 1)} / ${pad(items.length)}`;
      pathEl.textContent = item.src;
      if (fallbackPathEl) fallbackPathEl.textContent = item.src;

      if (imgEl.complete && imgEl.naturalWidth === 0) {
        imgWrap.classList.add("is-missing");
      }
    };

    const getFocusable = () =>
      Array.from(
        lightbox.querySelectorAll(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

    const open = (index, opener) => {
      lastFocused = opener || document.activeElement;
      renderItem(index);
      lightbox.hidden = false;
      document.body.classList.add("no-scroll");
      window.requestAnimationFrame(() => {
        if (closeBtn) closeBtn.focus();
      });
    };

    const close = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove("no-scroll");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    const showPrev = () => renderItem(activeIndex - 1);
    const showNext = () => renderItem(activeIndex + 1);

    triggers.forEach((trigger, idx) => {
      trigger.addEventListener("click", () => open(idx, trigger));
    });

    if (prevBtn) prevBtn.addEventListener("click", showPrev);
    if (nextBtn) nextBtn.addEventListener("click", showNext);

    lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
      el.addEventListener("click", close);
    });

    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
      } else if (event.key === "Tab") {
        const focusable = getFocusable();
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
      }
    });

    // Touch swipe navigation on mobile
    const stage = document.getElementById("lightbox-stage");
    if (stage) {
      stage.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length === 1) {
            touchStartX = event.touches[0].clientX;
          }
        },
        { passive: true }
      );
      stage.addEventListener(
        "touchend",
        (event) => {
          if (touchStartX === null || !event.changedTouches.length) return;
          const deltaX = event.changedTouches[0].clientX - touchStartX;
          touchStartX = null;
          if (Math.abs(deltaX) > 48) {
            if (deltaX > 0) showPrev();
            else showNext();
          }
        },
        { passive: true }
      );
    }

    return { open };
  };

  /* ── 8. HERO PRODUCT SHOWCASE SWITCHER ───────────────────── */
  const initHeroShowcase = (lightbox) => {
    const tabs = Array.from(document.querySelectorAll(".showcase-tab"));
    const previewImg = document.getElementById("hero-preview-img");
    const previewStage = document.getElementById("hero-preview-stage");
    const previewBtn = document.getElementById("hero-media-trigger");
    const previewLabel = document.getElementById("hero-preview-label");
    const expandBtn = document.getElementById("hero-preview-expand");
    const fallbackPath = previewStage?.querySelector(".asset-fallback-path");

    if (!tabs.length || !previewImg || !previewBtn) return;

    bindImageFallback(previewImg, previewBtn);

    let currentGalleryIndex = 0;

    const activateTab = (tab) => {
      const src = tab.dataset.src || "./IMGs/i1.png";
      const alt = tab.dataset.alt || "Form analysis capture";
      const label = tab.dataset.label || src;
      currentGalleryIndex = Number.parseInt(
        tab.dataset.previewIndex || "0",
        10
      );

      tabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (previewLabel) previewLabel.textContent = label;
      if (fallbackPath) fallbackPath.textContent = src;
      previewBtn.setAttribute("aria-label", `Open ${alt} in lightbox`);

      previewBtn.classList.add("is-switching");
      window.setTimeout(() => {
        previewBtn.classList.remove("is-missing");
        previewImg.alt = alt;
        previewImg.src = src;

        if (previewImg.complete && previewImg.naturalWidth === 0) {
          previewBtn.classList.add("is-missing");
        }
        previewBtn.classList.remove("is-switching");
      }, prefersReducedMotion.matches ? 0 : 120);
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab));
    });

    const openActiveInLightbox = (opener) => {
      if (lightbox && typeof lightbox.open === "function") {
        lightbox.open(currentGalleryIndex, opener);
      }
    };

    previewBtn.addEventListener("click", () =>
      openActiveInLightbox(previewBtn)
    );
    if (expandBtn) {
      expandBtn.addEventListener("click", () =>
        openActiveInLightbox(expandBtn)
      );
    }
  };

  /* ── 9. SUBTLE CARD SPOTLIGHT & 3D GALLERY TILT ──────────── */
  const initPointerEffects = () => {
    if (!isFinePointer.matches || prefersReducedMotion.matches) return;

    // Radial cursor spotlight on capability cards
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      let frameId = null;
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = window.requestAnimationFrame(() => {
          card.style.setProperty("--mx", `${x}px`);
          card.style.setProperty("--my", `${y}px`);
        });
      });
    });

    // Subtle 3D perspective tilt on gallery cards
    document.querySelectorAll(".gallery-card").forEach((card) => {
      let frameId = null;
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        const rx = (-py * 5.5).toFixed(2);
        const ry = (px * 5.5).toFixed(2);
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = window.requestAnimationFrame(() => {
          card.style.setProperty("--rx", `${rx}deg`);
          card.style.setProperty("--ry", `${ry}deg`);
        });
      });

      card.addEventListener("pointerleave", () => {
        if (frameId) window.cancelAnimationFrame(frameId);
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  };

  /* ── 10. DEMO VIDEO ENHANCEMENT & GRACEFUL FALLBACK ──────── */
  const initDemoVideo = () => {
    const stage = document.getElementById("video-stage");
    const video = document.getElementById("demo-video-player");
    const overlay = document.getElementById("video-play-overlay");
    const fallback = document.getElementById("video-fallback");
    const muteBtn = document.getElementById("video-mute-btn");
    const fsBtn = document.getElementById("video-fs-btn");

    if (!stage || !video || !fallback) return;

    const showFallback = () => {
      stage.classList.add("is-video-error");
      fallback.hidden = false;
      if (overlay) overlay.classList.add("is-hidden");
      if (muteBtn) muteBtn.hidden = true;
      if (fsBtn) fsBtn.hidden = true;
    };

    const showVideoReady = () => {
      stage.classList.remove("is-video-error");
      fallback.hidden = true;
      if (muteBtn) muteBtn.hidden = false;
      if (fsBtn && typeof video.requestFullscreen === "function") {
        fsBtn.hidden = false;
      }
    };

    let hasStarted = false;

    video.addEventListener("error", showFallback);
    video.addEventListener("loadedmetadata", showVideoReady);

    video.addEventListener("play", () => {
      hasStarted = true;
      if (overlay) overlay.classList.add("is-hidden");
    });

    video.addEventListener("pause", () => {
      if (!hasStarted && !video.ended && !stage.classList.contains("is-video-error")) {
        if (overlay) overlay.classList.remove("is-hidden");
      }
    });

    video.addEventListener("ended", () => {
      if (!stage.classList.contains("is-video-error")) {
        if (overlay) overlay.classList.remove("is-hidden");
      }
    });

    video.addEventListener("volumechange", () => {
      if (muteBtn) {
        muteBtn.textContent = video.muted ? "Unmute" : "Mute";
      }
    });

    if (overlay) {
      overlay.addEventListener("click", () => {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            if (video.error) showFallback();
          });
        }
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (typeof video.requestFullscreen === "function") {
          video.requestFullscreen().catch(() => {});
        }
      });
    }

    // Catch videos that already errored before listeners attached
    if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
      showFallback();
    } else if (video.readyState >= 1) {
      showVideoReady();
    }
  };

  /* ── 11. COPY EMAIL HELPER ───────────────────────────────── */
  const initCopyEmail = () => {
    const copyBtn = document.getElementById("copy-email-btn");
    if (!copyBtn) return;

    const email = copyBtn.dataset.email || "";
    let resetTimer = null;

    const fallbackCopy = (text) => {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      let success = false;
      try {
        success = document.execCommand("copy");
      } catch {
        success = false;
      }
      document.body.removeChild(temp);
      return success;
    };

    const showCopiedState = (ok) => {
      if (resetTimer) window.clearTimeout(resetTimer);
      copyBtn.textContent = ok ? "Copied" : "Failed";
      copyBtn.classList.toggle("is-copied", ok);
      announce(ok ? `Copied ${email} to clipboard` : "Could not copy email");
      resetTimer = window.setTimeout(() => {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("is-copied");
      }, 2200);
    };

    copyBtn.addEventListener("click", async () => {
      if (!email) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          showCopiedState(true);
        } else {
          showCopiedState(fallbackCopy(email));
        }
      } catch {
        showCopiedState(fallbackCopy(email));
      }
    });
  };

  /* ── 12. BUTTON CLICK RIPPLE FEEDBACK ────────────────────── */
  const initButtonRipples = () => {
    if (prefersReducedMotion.matches) return;

    document.querySelectorAll(".btn").forEach((button) => {
      button.addEventListener("click", (event) => {
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement("span");
        ripple.className = "btn-ripple";
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
        button.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 560);
      });
    });
  };

  /* ── 13. BACK TO TOP BUTTON ──────────────────────────────── */
  const initBackToTop = () => {
    const btn = document.getElementById("back-to-top");
    if (!btn) return;

    const toggleVisibility = () => {
      const show = (window.scrollY || window.pageYOffset) > 480;
      btn.classList.toggle("is-visible", show);
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    toggleVisibility();

    btn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
  };

  /* ── BOOTSTRAP ───────────────────────────────────────────── */
  const init = () => {
    initNavigation();
    initMobileMenu();
    initSmoothScroll();
    initScrollReveal();
    initCounters();
    initImageFallbacks();
    const lightbox = initLightbox();
    initHeroShowcase(lightbox);
    initPointerEffects();
    initDemoVideo();
    initCopyEmail();
    initButtonRipples();
    initBackToTop();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
