(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ------------------------------ Header state ----------------------------- */
  const header = $("[data-header]");
  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  setHeaderState();
  window.addEventListener("scroll", setHeaderState, { passive: true });

  /* --------------------------- Desktop dropdowns -------------------------- */
  const dropdown = $("[data-dropdown]");
  const dropdownTrigger = $("[data-dropdown-trigger]");
  let dropdownPinned = false;
  let suppressHover = false;

  const openDropdown = () => {
    if (!dropdown || !dropdownTrigger) return;
    dropdown.classList.add("is-open");
    dropdownTrigger.setAttribute("aria-expanded", "true");
  };
  const closeDropdown = () => {
    if (!dropdown || !dropdownTrigger) return;
    dropdown.classList.remove("is-open");
    dropdownTrigger.setAttribute("aria-expanded", "false");
    dropdownPinned = false;
  };

  if (dropdown && dropdownTrigger) {
    // Hover opens the menu on pointer devices. Moving out closes it unless it was
    // pinned by a click or keyboard focus is still inside the dropdown.
    dropdown.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && !suppressHover) openDropdown();
    });

    dropdown.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse") return;
      suppressHover = false;
      if (!dropdownPinned && !dropdown.contains(document.activeElement)) closeDropdown();
    });

    dropdownTrigger.addEventListener("click", (event) => {
      event.preventDefault();
      if (dropdownPinned) {
        // Keep a closed menu closed while the pointer is still over the trigger.
        suppressHover = true;
        closeDropdown();
      } else {
        dropdownPinned = true;
        suppressHover = false;
        openDropdown();
      }
    });

    document.addEventListener("click", (event) => {
      if (!dropdown.contains(event.target) && dropdown.classList.contains("is-open")) closeDropdown();
    });

    // Close the menu when keyboard focus leaves the dropdown.
    dropdown.addEventListener("focusout", (event) => {
      if (dropdown.classList.contains("is-open") && !dropdown.contains(event.relatedTarget)) {
        closeDropdown();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dropdown.classList.contains("is-open")) {
        suppressHover = true;
        closeDropdown();
        dropdownTrigger.focus();
      }
    });
  }

  /* ------------------------------ Mobile menu ------------------------------ */
  const menuToggle = $("[data-menu-toggle]");
  const mobileMenu = $("[data-mobile-menu]");
  const menuClose = $("[data-menu-close]");
  const menuBackdrop = $("[data-menu-backdrop]");
  let lastFocused = null;

  const focusableInMenu = () =>
    $$('a[href], button:not([disabled]), summary, input, select, textarea, [tabindex]:not([tabindex="-1"])', mobileMenu).filter(
      (el) => el.offsetParent !== null
    );

  const openMenu = () => {
    if (!mobileMenu || !menuToggle) return;
    lastFocused = document.activeElement;
    mobileMenu.classList.add("is-open");
    mobileMenu.setAttribute("aria-hidden", "false");
    if (menuBackdrop) menuBackdrop.classList.add("is-open");
    menuToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    closeDropdown();
    window.setTimeout(() => {
      const first = focusableInMenu()[0];
      if (first) first.focus();
    }, 80);
  };

  const closeMenu = () => {
    if (!mobileMenu || !menuToggle) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    if (menuBackdrop) menuBackdrop.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", openMenu);
    if (menuClose) menuClose.addEventListener("click", closeMenu);
    if (menuBackdrop) menuBackdrop.addEventListener("click", closeMenu);
    $$("a", mobileMenu).forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
      if (!mobileMenu.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key === "Tab") {
        const items = focusableInMenu();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1060) {
      if (mobileMenu && mobileMenu.classList.contains("is-open")) closeMenu();
      closeDropdown();
    }
  });

  /* --------------------------- Scroll reveal ------------------------------ */
  const revealItems = $$(".reveal");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  } else {
    // Only hide reveal elements once the observer is ready, so content stays
    // visible if this script fails to load.
    document.documentElement.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );
    revealItems.forEach((el) => observer.observe(el));
  }

  /* ------------------------------- Work filters ---------------------------- */
  const workButtons = $$("[data-filter]");
  const workItems = $$("[data-work-item]");
  const workEmpty = $("[data-work-empty]");

  const applyWorkFilter = (filter) => {
    if (!workButtons.length) return;
    let visible = 0;
    workButtons.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    workItems.forEach((item) => {
      const show = filter === "all" || item.dataset.type === filter;
      item.hidden = !show;
      if (show) {
        visible += 1;
        item.classList.add("is-visible");
      }
    });
    if (workEmpty) {
      workEmpty.hidden = visible > 0;
    }
  };

  if (workButtons.length) {
    workButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter || "all";
        applyWorkFilter(filter);
        const url = new URL(window.location.href);
        if (filter === "all") url.searchParams.delete("filter");
        else url.searchParams.set("filter", filter);
        window.history.replaceState({}, "", url);
      });
    });
    const initial = new URLSearchParams(window.location.search).get("filter");
    if (initial && workButtons.some((b) => b.dataset.filter === initial)) {
      applyWorkFilter(initial);
    }
  }

  /* ----------------------------- Article filters --------------------------- */
  const articleButtons = $$("[data-article-filter]");
  const articleItems = $$("[data-article-item]");
  const articleEmpty = $("[data-article-empty]");

  if (articleButtons.length) {
    articleButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.articleFilter || "all";
        let visible = 0;
        articleButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        articleItems.forEach((item) => {
          const show = filter === "all" || item.dataset.category === filter;
          item.hidden = !show;
          if (show) {
            visible += 1;
            item.classList.add("is-visible");
          }
        });
        if (articleEmpty) articleEmpty.hidden = visible > 0;
      });
    });
  }

  /* ------------------------------ Contact form ----------------------------- */
  const contactForm = $("[data-contact-form]");
  if (contactForm) {
    const status = $("[data-form-status]", contactForm);
    const host = window.location.hostname;
    const isStaticPreview =
      window.location.protocol === "file:" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".loca.lt") ||
      host.endsWith(".trycloudflare.com") ||
      host.endsWith(".lhr.life");

    if (isStaticPreview) {
      contactForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!contactForm.reportValidity()) return;
        if (!status) return;
        status.className = "form-status is-visible is-info";
        status.textContent =
          "Local / preview mode: the form is wired for Netlify Forms, but this preview server cannot send email. Deploy the site to Netlify (or connect your form endpoint) and the same form will deliver submissions.";
        status.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }
})();
