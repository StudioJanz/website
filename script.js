(() => {
  'use strict';

  const query = new URLSearchParams(window.location.search);
  const requestedLanguage = query.get('lang');
  const browserLanguage = (navigator.language || 'de').toLowerCase();
  const language = requestedLanguage === 'en' || requestedLanguage === 'de'
    ? requestedLanguage
    : (browserLanguage.startsWith('en') ? 'en' : 'de');

  document.documentElement.lang = language;
  document.querySelectorAll('[data-de][data-en]').forEach((element) => {
    element.textContent = element.dataset[language];
  });
  document.querySelectorAll('[data-aria-de][data-aria-en]').forEach((element) => {
    element.setAttribute('aria-label', element.dataset[language === 'de' ? 'ariaDe' : 'ariaEn']);
  });
  document.querySelectorAll('[data-label-de][data-label-en]').forEach((element) => {
    element.setAttribute('aria-label', element.dataset[language === 'de' ? 'labelDe' : 'labelEn']);
  });
  document.querySelectorAll('[data-placeholder-de][data-placeholder-en]').forEach((element) => {
    element.placeholder = element.dataset[language === 'de' ? 'placeholderDe' : 'placeholderEn'];
  });
  document.querySelectorAll('[data-language]').forEach((link) => {
    if (link.dataset.language === language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });

  const currentFile = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const pageByNav = {
      projects: 'projekte.html',
      works: 'arbeiten.html',
      press: 'presse.html',
      cv: 'cv.pdf',
      contact: 'kontakt.html'
    };
    const target = pageByNav[link.dataset.nav];
    if (target) link.href = `${target}?lang=${language}`;
    const isCurrent = (link.dataset.nav === 'projects' && currentFile === 'projekte.html')
      || (link.dataset.nav === 'works' && currentFile === 'arbeiten.html')
      || (link.dataset.nav === 'press' && currentFile === 'presse.html')
      || (link.dataset.nav === 'contact' && currentFile === 'kontakt.html');
    if (isCurrent) link.setAttribute('aria-current', 'page');
  });

  const languageLinks = document.querySelectorAll('[data-language]');
  languageLinks.forEach((link) => {
    link.href = `${currentFile === 'index.html' ? '' : currentFile}?lang=${link.dataset.language}`;
  });

  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.primary-navigation');
  if (toggle && navigation) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      navigation.classList.toggle('is-open', !isOpen);
    });
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        navigation.classList.remove('is-open');
      }
    });
  }

  const lightbox = document.querySelector('#image-lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const triggers = Array.from(document.querySelectorAll('[data-lightbox-item]'));
    const image = lightbox.querySelector('.lightbox__image');
    const caption = lightbox.querySelector('.lightbox__caption');
    let activeIndex = 0;
    const showItem = (index) => {
      activeIndex = (index + triggers.length) % triggers.length;
      const trigger = triggers[activeIndex];
      image.classList.toggle('lightbox__image--portrait', trigger.dataset.orientation === 'portrait');
      caption.textContent = language === 'de' ? trigger.dataset.titleDe : trigger.dataset.titleEn;
      lightbox.querySelector('.lightbox__control--previous').disabled = triggers.length < 2;
      lightbox.querySelector('.lightbox__control--next').disabled = triggers.length < 2;
    };
    triggers.forEach((trigger, index) => {
      trigger.addEventListener('click', () => {
        showItem(index);
        lightbox.showModal();
        lightbox.querySelector('.lightbox__close').focus();
      });
    });
    lightbox.querySelector('.lightbox__control--previous').addEventListener('click', () => showItem(activeIndex - 1));
    lightbox.querySelector('.lightbox__control--next').addEventListener('click', () => showItem(activeIndex + 1));
    lightbox.querySelector('.lightbox__close').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('close', () => {
      if (triggers[activeIndex]) triggers[activeIndex].focus();
    });
    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); showItem(activeIndex - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); showItem(activeIndex + 1); }
    });
    let touchStartX = null;
    image.addEventListener('touchstart', (event) => {
      if (event.changedTouches && event.changedTouches.length === 1) {
        touchStartX = event.changedTouches[0].clientX;
      }
    }, { passive: true });
    image.addEventListener('touchend', (event) => {
      if (touchStartX === null || !event.changedTouches || !event.changedTouches.length) return;
      const deltaX = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(deltaX) > 45) showItem(activeIndex + (deltaX < 0 ? 1 : -1));
    }, { passive: true });
  }

  const contactForm = document.querySelector('#contact-form');
  if (contactForm) {
    const status = document.querySelector('#status-msg');
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const workerUrl = 'https://studiojanz-kontaktformular.katharinajanz.workers.dev';

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      status.hidden = false;
      status.className = 'form-status';
      status.textContent = language === 'de' ? 'Nachricht wird gesendet …' : 'Sending your message …';
      submitButton.disabled = true;

      const payload = Object.fromEntries(new FormData(contactForm).entries());
      try {
        const response = await fetch(workerUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Request failed');
        status.classList.add('form-status--success');
        status.textContent = language === 'de'
          ? 'Vielen Dank! Deine Nachricht wurde gesendet.'
          : 'Thank you! Your message has been sent.';
        contactForm.reset();
      } catch (error) {
        status.classList.add('form-status--error');
        status.textContent = language === 'de'
          ? 'Das Senden ist fehlgeschlagen. Bitte versuche es später erneut.'
          : 'Your message could not be sent. Please try again later.';
      } finally {
        submitButton.disabled = false;
      }
    });
  }
})();
