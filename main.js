/* ================================================
   FALZ PRESS — Main JavaScript
   ================================================ */

(function () {
  'use strict';

  /* ---- Footer Year ---- */
  const yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ================================================
     CUSTOM CURSOR
     Ring follows mouse with smooth lag; dot is instant
     ================================================ */
  const cursor    = document.getElementById('cursor');
  const cursorDot = cursor && cursor.querySelector('.cursor-dot');
  const cursorRing = cursor && cursor.querySelector('.cursor-ring');

  let mouseX = -100, mouseY = -100;
  let ringX  = -100, ringY  = -100;

  if (cursor && window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorDot.style.left = mouseX + 'px';
      cursorDot.style.top  = mouseY + 'px';
    });

    (function tickRing() {
      ringX += (mouseX - ringX) * 0.11;
      ringY += (mouseY - ringY) * 0.11;
      cursorRing.style.left = ringX + 'px';
      cursorRing.style.top  = ringY + 'px';
      requestAnimationFrame(tickRing);
    })();

    document.addEventListener('mousedown', () => cursor.classList.add('is-click'));
    document.addEventListener('mouseup',   () => cursor.classList.remove('is-click'));

    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('a, button, .service-card, .process-step, input, textarea, select, label');
      cursor.classList.toggle('is-hover', !!t);
    });
  } else if (cursor) {
    cursor.style.display = 'none';
  }

  /* ================================================
     READING PROGRESS BAR
     ================================================ */
  const progressBar = document.getElementById('progressBar');

  function updateProgress() {
    const scrolled = window.scrollY;
    const total    = document.documentElement.scrollHeight - window.innerHeight;
    const pct      = total > 0 ? (scrolled / total) * 100 : 0;
    if (progressBar) progressBar.style.width = Math.min(pct, 100) + '%';
  }

  window.addEventListener('scroll', updateProgress, { passive: true });

  /* ================================================
     NAVIGATION — scroll state + mobile menu
     ================================================ */
  const nav         = document.getElementById('nav');
  const navToggle   = document.getElementById('navToggle');
  const mobileOverlay = document.getElementById('mobileOverlay');

  /* Scrolled class */
  function updateNav() {
    nav.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  /* Toggle mobile menu */
  function openMenu() {
    mobileOverlay.classList.add('is-open');
    navToggle.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    mobileOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    mobileOverlay.classList.remove('is-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    mobileOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      mobileOverlay.classList.contains('is-open') ? closeMenu() : openMenu();
    });
  }

  document.querySelectorAll('[data-close]').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  /* Close on Escape */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  /* ================================================
     SMOOTH SCROLL — offset for fixed nav
     ================================================ */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const offset = (nav ? nav.offsetHeight : 76) + 16;
      const top    = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ================================================
     SCROLL-TRIGGERED REVEAL ANIMATIONS
     Stagger siblings inside grid containers
     ================================================ */
  const revealEls = document.querySelectorAll('.reveal-up');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el    = entry.target;
      const delay = parseFloat(el.dataset.revealDelay || 0);
      setTimeout(() => el.classList.add('is-visible'), delay);
      observer.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -48px 0px' });

  /* Assign stagger delays inside grid parents */
  const gridParents = [
    '.services__grid',
    '.process__steps',
    '.contact__left',
    '.contact__right',
    '.about__content',
  ];

  gridParents.forEach((sel) => {
    const parent = document.querySelector(sel);
    if (!parent) return;
    parent.querySelectorAll('.reveal-up').forEach((el, i) => {
      el.dataset.revealDelay = i * 90;
    });
  });

  revealEls.forEach((el) => observer.observe(el));

  /* ================================================
     MAGNETIC BUTTON EFFECT
     Subtle position nudge toward cursor
     ================================================ */
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width  / 2) * 0.3;
        const y = (e.clientY - rect.top  - rect.height / 2) * 0.4;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transition = 'transform .55s cubic-bezier(0.22,1,0.36,1)';
        btn.style.transform  = '';
        setTimeout(() => { btn.style.transition = ''; }, 560);
      });
    });
  }

  /* ================================================
     CONTACT FORM
     Real-time validation + FormSpree AJAX submission
     ================================================ */
  const form        = document.getElementById('contactForm');
  const submitBtn   = document.getElementById('submitBtn');
  const formSuccess = document.getElementById('formSuccess');
  const formErrGlobal = document.getElementById('formErrorGlobal');
  const textarea    = document.getElementById('fmessage');
  const charCountEl = document.getElementById('charCount');
  const MAX_CHARS   = 500;

  if (!form) return;

  /* Character counter */
  if (textarea && charCountEl) {
    textarea.addEventListener('input', () => {
      const n = textarea.value.length;
      charCountEl.textContent = n + ' / ' + MAX_CHARS;
      charCountEl.classList.toggle('is-warn', n > MAX_CHARS * 0.82 && n <= MAX_CHARS);
      charCountEl.classList.toggle('is-over', n > MAX_CHARS);
    });
  }

  /* Validation rules */
  const RULES = {
    fname: {
      errorId: 'nameError',
      validate: (v) => {
        if (!v) return 'Your name is required.';
        if (v.length < 2) return 'Please enter your full name.';
        return '';
      },
    },
    femail: {
      errorId: 'emailError',
      validate: (v) => {
        if (!v) return 'Email address is required.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email.';
        return '';
      },
    },
    fservice: {
      errorId: 'serviceError',
      validate: (v) => (!v ? 'Please select a service.' : ''),
    },
    fmessage: {
      errorId: 'messageError',
      validate: (v) => {
        if (!v) return 'Please tell us about your book.';
        if (v.length < 20) return 'Please add a bit more detail.';
        if (v.length > MAX_CHARS) return 'Please keep it under ' + MAX_CHARS + ' characters.';
        return '';
      },
    },
  };

  function validateField(id) {
    const input   = document.getElementById(id);
    const rule    = RULES[id];
    if (!input || !rule) return true;
    const msg     = rule.validate(input.value.trim());
    const errEl   = document.getElementById(rule.errorId);
    if (errEl) errEl.textContent = msg;
    input.classList.toggle('is-invalid', !!msg);
    return !msg;
  }

  function validateAll() {
    return Object.keys(RULES).map(validateField).every(Boolean);
  }

  /* Attach blur + input listeners */
  Object.keys(RULES).forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('blur', () => validateField(id));
    input.addEventListener('input', () => {
      if (input.classList.contains('is-invalid')) validateField(id);
    });
  });

  /* Submit */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateAll()) return;

    /* Check FormSpree endpoint has been configured */
    if (form.action.includes('YOUR_FORM_ID')) {
      if (formErrGlobal) {
        formErrGlobal.textContent =
          'Form not yet configured. Please email falzepicagency@gmail.com directly.';
        formErrGlobal.hidden = false;
      }
      return;
    }

    /* Swap button to loading state */
    const btnText    = submitBtn.querySelector('.btn-text');
    const btnSpinner = submitBtn.querySelector('.btn-spinner');
    btnText.hidden    = true;
    btnSpinner.hidden = false;
    submitBtn.disabled = true;
    if (formErrGlobal) formErrGlobal.hidden = true;

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        form.reset();
        if (charCountEl) charCountEl.textContent = '0 / ' + MAX_CHARS;

        /* Hide form fields, show success */
        Array.from(form.children).forEach((child) => {
          if (child.id !== 'formSuccess') child.hidden = true;
        });
        if (formSuccess) formSuccess.hidden = false;
      } else {
        throw new Error('non-ok response');
      }
    } catch {
      btnText.hidden    = false;
      btnSpinner.hidden = true;
      submitBtn.disabled = false;

      if (formErrGlobal) {
        formErrGlobal.textContent =
          'Something went wrong. Please email falzepicagency@gmail.com directly.';
        formErrGlobal.hidden = false;
      }
    }
  });

})();
