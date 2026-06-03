(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const header = $('.site-header');
  const menuToggle = $('.menu-toggle');
  const siteNav = $('.site-nav');
  const navLinks = $$('.nav-link');
  const topBtn = $('#topBtn');
  const year = $('#year');
  const progressBar = $('.scroll-progress span');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  const setMenuState = (isOpen) => {
    if (!menuToggle || !siteNav) return;

    siteNav.classList.toggle('is-open', isOpen);
    header?.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('menu-open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');

    const icon = $('i', menuToggle);
    if (icon) {
      icon.classList.toggle('fa-bars', !isOpen);
      icon.classList.toggle('fa-xmark', isOpen);
    }
  };

  const closeMenu = () => setMenuState(false);

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      setMenuState(!siteNav.classList.contains('is-open'));
    });

    navLinks.forEach((link) => link.addEventListener('click', closeMenu));

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!siteNav.contains(target) && !menuToggle.contains(target)) closeMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860) closeMenu();
    });
  }

  const sections = $$('main section[id]');
  const navMap = navLinks
    .map((link) => {
      const href = link.getAttribute('href') || '';
      return { link, section: href.startsWith('#') ? $(href) : null };
    })
    .filter(({ section }) => section);

  let scrollTicking = false;

  const updateScrollState = () => {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const progress = Math.min((scrollY / maxScroll) * 100, 100);

    header?.classList.toggle('has-scrolled', scrollY > 12);
    topBtn?.classList.toggle('is-visible', scrollY > 480);

    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }

    const activeLine = scrollY + Math.max(130, window.innerHeight * 0.22);
    let activeId = sections[0]?.id || 'home';

    sections.forEach((section) => {
      if (activeLine >= section.offsetTop) activeId = section.id;
    });

    navMap.forEach(({ link, section }) => {
      const isActive = section.id === activeId;
      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    scrollTicking = false;
  };

  const requestScrollState = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollState);
  };

  updateScrollState();
  window.addEventListener('scroll', requestScrollState, { passive: true });
  window.addEventListener('resize', requestScrollState);

  topBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  const revealItems = $$('.reveal');

  if ('IntersectionObserver' in window && !reducedMotion) {
    revealItems.forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index % 6, 5) * 55}ms`;
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -70px 0px' }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const filterButtons = $$('.filter-chip');
  const departmentSearch = $('#departmentSearch');
  const departmentCards = $$('.department-card');
  const departmentCount = $('#departmentCount');
  const departmentEmpty = $('#departmentEmpty');
  let activeDepartmentFilter = 'all';

  const normalize = (value) => value.trim().toLowerCase();

  const updateDepartmentFilter = () => {
    if (!departmentCards.length) return;

    const query = normalize(departmentSearch?.value || '');
    let visibleCount = 0;

    departmentCards.forEach((card) => {
      const searchableText = normalize(`${card.textContent || ''} ${card.dataset.filterText || ''}`);
      const matchesText = !query || searchableText.includes(query);
      const matchesCategory = activeDepartmentFilter === 'all' || card.dataset.category === activeDepartmentFilter;
      const isVisible = matchesText && matchesCategory;

      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (departmentCount) {
      const label = visibleCount === 1 ? 'department' : 'departments';
      departmentCount.textContent = `${visibleCount} ${label} shown`;
    }

    if (departmentEmpty) {
      departmentEmpty.hidden = visibleCount > 0;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeDepartmentFilter = button.dataset.filter || 'all';

      filterButtons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-pressed', String(isActive));
      });

      updateDepartmentFilter();
    });
  });

  departmentSearch?.addEventListener('input', updateDepartmentFilter);
  updateDepartmentFilter();

  const counters = $$('[data-count]');

  const formatCount = (value) => {
    const rounded = Math.round(value);
    return rounded >= 1000 ? `${rounded.toLocaleString()}+` : String(rounded);
  };

  const animateCounter = (counter) => {
    const target = Number(counter.dataset.count || '0');
    if (!target || reducedMotion) {
      counter.textContent = formatCount(target);
      return;
    }

    const duration = 900;
    const start = performance.now();

    const step = (time) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = formatCount(target * eased);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  };

  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  } else {
    counters.forEach(animateCounter);
  }
})();
