/* ============================================================
   York Develops — Main JS
   yorkdevelops.com
   ============================================================ */

(function () {
  'use strict';

  /* --- Theme Toggle --- */
  const THEME_KEY = 'yd-theme';

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved;
    // The site standard is dark; a saved visitor preference still wins.
    return 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = theme === 'dark' ? '&#9788;' : '&#9790;';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* --- Mobile Nav --- */
  function initMobileNav() {
    const hamburger = document.getElementById('hamburger');
    const mobileNav = document.getElementById('mobileNav');

    if (!hamburger || !mobileNav) return;

    // Single gate for menu state: panel class, toggle state, and body scroll lock.
    function setMobileNav(open) {
      mobileNav.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      hamburger.innerHTML = open ? '&#10005;' : '&#9776;';
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        const first = mobileNav.querySelector('a');
        if (first) first.focus();
      }
    }

    hamburger.addEventListener('click', function () {
      setMobileNav(!mobileNav.classList.contains('open'));
    });

    // Close mobile nav when a link is clicked
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMobileNav(false);
      });
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!hamburger.contains(e.target) && !mobileNav.contains(e.target)) {
        setMobileNav(false);
      }
    });

    // Escape closes the menu and returns focus to the toggle
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        setMobileNav(false);
        hamburger.focus();
      }
    });
  }

  /* --- Nav Dropdowns (grouped navigation) --- */
  function closeAllDropdowns(except) {
    document.querySelectorAll('.nav__dropdown.open').forEach(function (item) {
      if (item === except) return;
      item.classList.remove('open');
      const toggle = item.querySelector('.nav__dropdown-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function initNavDropdowns() {
    const dropdowns = document.querySelectorAll('.nav__dropdown');
    if (!dropdowns.length) return;

    dropdowns.forEach(function (item) {
      const toggle = item.querySelector('.nav__dropdown-toggle');
      if (!toggle) return;

      // Click / tap / Enter / Space toggles the menu (no hover-only traps)
      toggle.addEventListener('click', function () {
        const isOpen = item.classList.contains('open');
        closeAllDropdowns(item);
        item.classList.toggle('open', !isOpen);
        toggle.setAttribute('aria-expanded', String(!isOpen));
      });

      // Escape closes the menu and returns focus to the toggle
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && item.classList.contains('open')) {
          item.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
    });

    // Close open menus when clicking outside the nav
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.nav__dropdown')) {
        closeAllDropdowns(null);
      }
    });

    // Close open menus when focus leaves the dropdown entirely
    document.addEventListener('focusin', function (e) {
      const open = document.querySelector('.nav__dropdown.open');
      if (open && e.target.closest && !e.target.closest('.nav__dropdown')) {
        closeAllDropdowns(null);
      }
    });
  }

  /* --- Active Nav Link --- */
  // Maps a page to its nav group so child pages highlight the parent dropdown.
  function navGroupForPath(path) {
    const normalized = path.replace(/\/$/, '') || '/';
    const parts = normalized.split('/').filter(Boolean);
    const segment = parts[0] || '';
    const two = parts.slice(0, 2).join('/');

    // Creations members that live under /projects/
    if (two === 'projects/neon-tiles' || two === 'projects/rhythm-rider') return 'creations';
    if (segment === 'creations' || segment === 'clankers' || segment === 'data-fun') return 'creations';
    if (two === 'projects/dossier' || two === 'projects/tornado-tracker') return 'projects';
    if (segment === 'projects' || segment === 'countdowns' || segment === 'butler-routes' ||
        segment === 'page' || segment === 'tos-ai-sim' || segment === 'wow-forever-tracker' || segment === 'salems-trials') return 'projects';
    if (segment === 'blog' || segment === 'prompt-kitchen') return 'blog';
    return '';
  }

  function setActiveNavLink() {
    // Leaf links match the full current path, not just the first segment, so
    // only the current page's own entry lights up. The feed link is never a
    // page and never goes active; dropdown group highlighting is separate.
    const normalize = function (p) {
      return (p || '').split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
    };
    const current = normalize(window.location.pathname);
    const group = navGroupForPath(window.location.pathname);

    document.querySelectorAll('.nav__links a, .nav__mobile-links a').forEach(function (link) {
      const href = link.getAttribute('href');
      if (!href) return;

      let isActive = false;
      const lower = href.toLowerCase();
      const isFeed = lower.endsWith('feed.xml') || lower.endsWith('feed');
      const isExternal = /^[a-z][a-z0-9+.-]*:/i.test(href);
      if (!isFeed && !isExternal) {
        let resolved;
        try {
          resolved = normalize(new URL(href, window.location.href).pathname);
        } catch (e) {
          resolved = null;
        }
        isActive = resolved !== null && resolved === current;
      }

      link.classList.toggle('active', isActive);
    });

    // Highlight the parent dropdown toggle for the current group
    if (group) {
      document.querySelectorAll('.nav__dropdown').forEach(function (item) {
        const toggle = item.querySelector('.nav__dropdown-toggle');
        if (!toggle) return;
        toggle.classList.toggle('active', item.getAttribute('data-group') === group);
      });
    }
  }

  /* --- Smooth Scroll for Anchor Links --- */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          e.preventDefault();
          const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 64;
          const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    });
  }

  /* --- Copy Code Buttons --- */
  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const text = btn.getAttribute('data-copy');
        if (!text) return;
        navigator.clipboard.writeText(text).then(function () {
          const original = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = original; }, 1500);
        }).catch(function () {
          // Fallback for older browsers
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        });
      });
    });
  }

  /* --- Scroll-triggered fade-in (no library needed) --- */
  function initScrollReveal() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      el.style.transition = 'opacity 400ms ease, transform 400ms ease';
      observer.observe(el);
    });
  }

  /* --- Init --- */
  document.addEventListener('DOMContentLoaded', function () {
    // Apply theme before render to avoid flash
    applyTheme(getPreferredTheme());

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }

    initMobileNav();
    initNavDropdowns();
    setActiveNavLink();
    initSmoothScroll();
    initCopyButtons();
    initScrollReveal();
  });

  // Apply theme immediately (before DOMContentLoaded) to avoid FOUC
  applyTheme(getPreferredTheme());
})();
