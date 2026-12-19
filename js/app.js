(function () {
  'use strict';

  const STORAGE_KEYS = {
    media: 'ict_preview_media_v1',
    services: 'ict_preview_services_v1',
    config: 'ict_preview_config_v1'
  };

  const ICONS = {
    factory: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 27V13l7 4v-4l7 4v-4l10 4v10H4z"/><path d="M8 27v-4h3v4M15 27v-4h3v4M22 27v-4h3v4"/><path d="M7 13V6h4v7"/></svg>`,
    floor: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="21" r="7"/><circle cx="16" cy="21" r="2.5"/><path d="M16 14V5l6 2"/></svg>`,
    window: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="6" width="22" height="20" rx="1.5"/><path d="M16 6v20M5 16h22"/></svg>`,
    home: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15l11-9 11 9"/><path d="M8 13v13h16V13"/><path d="M13 26v-7h6v7"/></svg>`,
    bed: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V12a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v10"/><path d="M4 17h24M4 22v4M28 22v4M8 14h6"/></svg>`,
    broom: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5L14 15"/><path d="M10 15l7 7-7 5-5-5 5-7z"/><path d="M9 21l3 3M12 18l3 3"/></svg>`,
    helmet: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21a11 11 0 0 1 22 0"/><path d="M3 21h26v3H3z"/><path d="M16 10v6"/></svg>`,
    sofa: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15V10a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5"/><path d="M4 15h24v8H4z"/><path d="M7 23v3M25 23v3"/></svg>`,
    flame: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4c4 5 8 8.5 8 14a8 8 0 1 1-16 0c0-3.3 1.7-6.3 4-9 0 2 1.2 3.5 2.5 4 0-3.5 1.5-6.5 1.5-9z"/><path d="M16 26a3.5 3.5 0 0 0 3.5-3.5c0-2-1.5-3.5-3.5-5-2 1.5-3.5 3-3.5 5A3.5 3.5 0 0 0 16 26z"/></svg>`,
    shield: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4l10 4v8c0 6-4.2 10-10 12-5.8-2-10-6-10-12V8l10-4z"/><path d="M12 16l3 3 5-6"/></svg>`,
    cloud: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 24h13a5.5 5.5 0 0 0 .8-10.94A7 7 0 0 0 9.6 11.4 5 5 0 0 0 9.5 24z"/></svg>`
  };

  let galleryItems = [];
  let baseTelegramHref = 'https://t.me/Ict_pro_ru';
  let baseMaxHref = 'https://max.ru/u/f9LHodD0cOKkFRxpCbvNi0cW9Fi0ZMvILSW3mZE8y6Admxn-NowBaGc4N4Y';

  async function fetchJson(url) {
    const res = await fetch(`${url}?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load ${url}`);
    return res.json();
  }

  function loadLocalOverride(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function formatPrice(price, unit) {
    const cleanPrice = String(price || '').trim();
    const cleanUnit = String(unit || 'услуга').trim();
    if (!cleanPrice) return cleanUnit === 'договорная' ? 'Цена договорная' : 'по запросу';
    return `от ${cleanPrice} руб./${cleanUnit}`;
  }

  function applySiteConfig(cfg) {
    if (!cfg) return;

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== '') el.textContent = val;
    };
    const setSel = (sel, val) => {
      const el = document.querySelector(sel);
      if (el && val !== undefined && val !== '') el.textContent = val;
    };

    setSel('.brand-title', cfg.company?.shortName);
    setSel('.brand-subtitle', cfg.company?.fullName);
    setSel('.hero-title', cfg.company?.heroTitle);
    setText('heroCity', cfg.company?.city);
    setText('heroTagline', cfg.company?.tagline);
    setSel('.min-order-note', cfg.company?.priceNote);
    setSel('.footer-note', cfg.company?.footerNote);
    setText('worksNote', cfg.works?.note);
    setText('legalInfo', cfg.company?.legalInfo);

    // Care section
    if (cfg.care) {
      setSel('#care .section-title', cfg.care.title);
      const careCards = document.querySelectorAll('#careTrack .care-card');
      (cfg.care.cards || []).forEach((data, idx) => {
        const card = careCards[idx];
        if (!card) return;
        const pill = card.querySelector('.care-pill');
        const title = card.querySelector('.care-title');
        const text = card.querySelector('.care-text');
        const tags = card.querySelectorAll('.care-tag');
        const img = card.querySelector('.care-visual img');
        if (pill && data.pill) pill.textContent = data.pill;
        if (title && data.title) title.textContent = data.title;
        if (text && data.text) text.textContent = data.text;
        if (tags[0] && data.tag1) tags[0].textContent = data.tag1;
        if (tags[1] && data.tag2) tags[1].textContent = data.tag2;
        if (img && data.image) img.src = data.image;
      });
    }

    // How section
    if (cfg.how) {
      setSel('#how .section-title', cfg.how.title);
      setSel('#how .section-lead', cfg.how.lead);
      const stepRows = document.querySelectorAll('#how .step-row');
      (cfg.how.steps || []).forEach((data, idx) => {
        const row = stepRows[idx];
        if (!row) return;
        const h3 = row.querySelector('h3');
        const p = row.querySelector('p');
        if (h3 && data.title) h3.textContent = data.title;
        if (p && data.text) p.textContent = data.text;
      });
    }

    // Contract section
    if (cfg.contract) {
      setSel('#contract .section-title', cfg.contract.title);
      setSel('#contract .section-lead', cfg.contract.lead);
      setSel('#contract .contract-callout', cfg.contract.callout);
      const contractCards = document.querySelectorAll('#contract .contract-card');
      (cfg.contract.cards || []).forEach((data, idx) => {
        const card = contractCards[idx];
        if (!card) return;
        const lbl = card.querySelector('.contract-step-label');
        const h3 = card.querySelector('h3');
        const p = card.querySelector('p');
        if (lbl && data.label) lbl.textContent = data.label;
        if (h3 && data.title) h3.textContent = data.title;
        if (p && data.text) p.textContent = data.text;
      });
    }

    // Guarantees section
    if (cfg.guarantees) {
      setSel('#guarantees .section-title', cfg.guarantees.title);
      const gCards = document.querySelectorAll('#guaranteesTrack .guarantee-card');
      (cfg.guarantees.cards || []).forEach((data, idx) => {
        const card = gCards[idx];
        if (!card) return;
        const h3 = card.querySelector('h3');
        const p = card.querySelector('p');
        if (h3 && data.title) h3.textContent = data.title;
        if (p && data.text) p.textContent = data.text;
      });
    }

    const c = cfg.contacts || {};
    setText('contactPhone1Text', c.phonePrimaryDisplay);
    setText('contactPhone2Text', c.phoneSecondaryDisplay);
    setText('contactMaxText', c.maxDisplay);
    setText('contactTgText', c.telegramHandle);
    setText('contactEmailText', c.emailDisplay);

    if (c.phonePrimaryHref) {
      document.querySelectorAll('.js-phone-cta').forEach((el) => el.setAttribute('href', c.phonePrimaryHref));
    }
    const resolvedMaxHref = c.maxHref || c.phonePrimaryHref || 'https://max.ru/';
    baseMaxHref = resolvedMaxHref;
    document.querySelectorAll('.js-max-cta').forEach((el) => el.setAttribute('href', resolvedMaxHref));
    if (typeof window.__ictRecalc === 'function') window.__ictRecalc();
    if (c.phoneSecondaryHref) {
      document.getElementById('contactPhone2')?.setAttribute('href', c.phoneSecondaryHref);
    }
    if (c.telegramHref) {
      document.querySelectorAll('.js-tg-cta').forEach((el) => el.setAttribute('href', c.telegramHref));
      baseTelegramHref = c.telegramHref;
      if (typeof window.__ictRecalc === 'function') window.__ictRecalc();
    }
    if (c.emailHref) {
      document.querySelectorAll('.js-email-cta').forEach((el) => el.setAttribute('href', c.emailHref));
    }
    if (c.avitoHref) {
      document.getElementById('btnAvitoLink')?.setAttribute('href', c.avitoHref);
    }
    if (c.yandexMapsHref) {
      document.getElementById('btnYandexMapsLink')?.setAttribute('href', c.yandexMapsHref);
    }
    if (c.vkHref || c.yandexBusinessHref) {
      document.getElementById('btnVkLink')?.setAttribute('href', c.vkHref || c.yandexBusinessHref);
    }

    if (Array.isArray(cfg.faq)) renderFaq(cfg.faq);
  }

  function renderMedia(media) {
    if (!media) return;

    const logoImg = document.getElementById('brandLogoImg');
    if (logoImg && media.logo?.src) {
      logoImg.src = media.logo.src;
      if (media.logo.alt) logoImg.alt = media.logo.alt;
    }

    const heroImg = document.getElementById('heroImage');
    if (heroImg && media.hero?.src) {
      heroImg.src = media.hero.src;
      if (media.hero.alt) heroImg.alt = media.hero.alt;
    }

    galleryItems = Array.isArray(media.gallery) ? media.gallery : [];
    renderFeaturedWork(galleryItems);
  }

  // Show ONLY the first video on the main page; rest is inside the Works Modal
  function renderFeaturedWork(items) {
    const wrap = document.getElementById('worksFeaturedWrap');
    if (!wrap) return;

    wrap.innerHTML = '';
    const firstVideo = items.find((i) => i.type === 'video') || items[0];
    if (!firstVideo) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'work-featured-card';
    btn.setAttribute('aria-label', 'Открыть галерею фото и видео наших работ');

    if (firstVideo.type === 'video') {
      const vid = document.createElement('video');
      vid.src = `${firstVideo.src}#t=0.5`;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      btn.appendChild(vid);
    } else {
      const img = document.createElement('img');
      img.src = firstVideo.src;
      img.alt = firstVideo.title || 'Наши работы';
      btn.appendChild(img);
    }

    const overlay = document.createElement('div');
    overlay.className = 'work-tile-overlay';
    overlay.innerHTML = `<span class="work-tile-play" aria-hidden="true">▶</span>`;
    overlay.style.justifyContent = 'center';

    btn.appendChild(overlay);
    btn.addEventListener('click', openWorksModal);
    wrap.appendChild(btn);
  }

  function renderServices(payload) {
    const container = document.getElementById('servicesCategories');
    if (!container) return;

    const services = Array.isArray(payload.services) ? payload.services : [];
    const categories = Array.isArray(payload.categories) && payload.categories.length
      ? payload.categories
      : [
          { id: 'business', number: '01', title: 'Для бизнеса' },
          { id: 'home', number: '02', title: 'Для дома и квартир' },
          { id: 'special', number: '03', title: 'Специальные услуги' }
        ];

    container.innerHTML = '';

    categories.forEach((cat) => {
      const catServices = services.filter((s) => (s.category || 'business') === cat.id);
      if (catServices.length === 0) return;

      const block = document.createElement('div');
      block.className = 'service-category-block';
      block.dataset.category = cat.id;

      const head = document.createElement('div');
      head.className = 'service-category-head';
      head.innerHTML = `<span class="service-cat-num"></span><h3 class="service-cat-title"></h3>`;
      head.querySelector('.service-cat-num').textContent = cat.number;
      head.querySelector('.service-cat-title').textContent = cat.title;

      const grid = document.createElement('div');
      grid.className = 'services-cards-grid';

      catServices.forEach((srv, idx) => {
        const card = document.createElement('article');
        card.className = 'service-card';

        const iconHtml = ICONS[srv.icon] || ICONS.factory;
        const numLabel = srv.number || String(idx + 1).padStart(2, '0');

        card.innerHTML = `
          <div class="service-card-top">
            <div>
              <div class="service-card-num"></div>
              <h4 class="service-card-title"></h4>
              <div class="service-card-price"></div>
            </div>
            <span class="service-card-icon" aria-hidden="true">${iconHtml}</span>
          </div>
          <button type="button" class="service-card-btn">Подробнее</button>
        `;

        card.querySelector('.service-card-num').textContent = numLabel;
        card.querySelector('.service-card-title').textContent = srv.title;
        card.querySelector('.service-card-price').textContent = srv.priceLabel || 'Цена договорная';

        card.querySelector('.service-card-btn').addEventListener('click', () => openServiceModal(srv));
        grid.appendChild(card);
      });

      block.appendChild(head);
      block.appendChild(grid);
      container.appendChild(block);
    });
  }

  function renderFaq(items) {
    const container = document.getElementById('faqList');
    if (!container) return;

    container.innerHTML = '';
    items.forEach((item, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'faq-item';

      const panelId = `faq-panel-${idx}`;
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'faq-trigger';
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', panelId);

      const qSpan = document.createElement('span');
      qSpan.textContent = item.question;

      const chev = document.createElement('span');
      chev.className = 'faq-chevron';
      chev.setAttribute('aria-hidden', 'true');
      chev.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;

      trigger.appendChild(qSpan);
      trigger.appendChild(chev);

      const panel = document.createElement('div');
      panel.id = panelId;
      panel.className = 'faq-panel';
      panel.hidden = true;
      panel.textContent = item.answer;

      trigger.addEventListener('click', () => {
        const isOpen = wrap.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
        panel.hidden = !isOpen;
      });

      wrap.appendChild(trigger);
      wrap.appendChild(panel);
      container.appendChild(wrap);
    });
  }

  // MODAL 1: Service Details + Sova-style Tabbed Calculator
  const serviceModal = document.getElementById('serviceModal');
  const serviceModalTitle = document.getElementById('serviceModalTitle');
  const serviceModalPrice = document.getElementById('serviceModalPrice');
  const serviceModalIcon = document.getElementById('serviceModalIcon');
  const serviceModalIncluded = document.getElementById('serviceModalIncluded');
  const serviceModalExcluded = document.getElementById('serviceModalExcluded');
  const serviceModalTabs = document.getElementById('serviceModalTabs');
  const serviceModalTabThird = document.getElementById('serviceModalTabThird');
  const servicePaneIncluded = document.getElementById('servicePaneIncluded');
  const servicePaneExcluded = document.getElementById('servicePaneExcluded');
  const servicePaneCalc = document.getElementById('servicePaneCalc');
  const servicePaneExtrasPlain = document.getElementById('servicePaneExtrasPlain');
  const serviceModalSubtabs = document.getElementById('serviceModalSubtabs');
  const serviceModalSubtabExtras = document.getElementById('serviceModalSubtabExtras');
  const serviceSubpanePrice = document.getElementById('serviceSubpanePrice');
  const serviceSubpaneExtras = document.getElementById('serviceSubpaneExtras');
  const serviceModalCalcModes = document.getElementById('serviceModalCalcModes');
  const serviceModalCalcAreaBlock = document.getElementById('serviceModalCalcAreaBlock');
  const serviceModalAreaInput = document.getElementById('serviceModalAreaInput');
  const serviceModalAreaRange = document.getElementById('serviceModalAreaRange');
  const serviceModalCalcFixedBlock = document.getElementById('serviceModalCalcFixedBlock');
  const serviceModalBaseLine = document.getElementById('serviceModalBaseLine');
  const serviceModalBaseLabel = document.getElementById('serviceModalBaseLabel');
  const serviceModalBaseVal = document.getElementById('serviceModalBaseVal');
  const serviceModalExtrasVal = document.getElementById('serviceModalExtrasVal');
  const serviceModalGotoExtras = document.getElementById('serviceModalGotoExtras');
  const serviceModalCalcTotal = document.getElementById('serviceModalCalcTotal');
  const serviceModalCalcNote = document.getElementById('serviceModalCalcNote');
  const serviceModalCalcReset = document.getElementById('serviceModalCalcReset');
  const serviceModalTgBtn = document.getElementById('serviceModalTgBtn');
  const serviceModalMaxBtn = document.getElementById('serviceModalMaxBtn');
  const serviceModalMailBtn = document.getElementById('serviceModalMailBtn');
  const serviceModalCopyBtn = document.getElementById('serviceModalCopyBtn');
  const serviceModalExtras = document.getElementById('serviceModalExtras');

  function copyTextSync(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '1px';
      ta.style.height = '1px';
      ta.style.opacity = '0';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function showCopyFeedback(btnEl, ok) {
    if (!btnEl) return;
    const orig = btnEl.dataset.origLabel || btnEl.textContent;
    btnEl.dataset.origLabel = orig;
    btnEl.textContent = ok ? '✓ Скопировано!' : 'Не удалось скопировать';
    if (ok) btnEl.classList.add('is-copied');
    clearTimeout(btnEl._copyTimer);
    btnEl._copyTimer = setTimeout(() => {
      btnEl.textContent = orig;
      btnEl.classList.remove('is-copied');
    }, 2200);
  }

  async function copyEstimateToClipboard(text, btnEl) {
    if (!text) return false;
    let ok = copyTextSync(text);
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {
        ok = false;
      }
    }
    showCopyFeedback(btnEl, ok);
    return ok;
  }

  function openMaxWithEstimate(e, clipText, btnEl) {
    if (e) e.preventDefault();
    // Synchronous copy BEFORE navigation so iOS Safari never aborts clipboard write
    const copied = copyTextSync(clipText);
    if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(clipText).catch(() => {});
    }
    showCopyFeedback(btnEl, true);

    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    if (isMobile) {
      // Direct navigation triggers iOS Universal Link into MAX app reliably without popup blocking
      setTimeout(() => {
        window.location.href = baseMaxHref;
      }, 180);
    } else {
      window.open(baseMaxHref, '_blank', 'noopener');
    }
  }
  const serviceModalExtrasBarSum = document.getElementById('serviceModalExtrasBarSum');
  const serviceModalBackToPrice = document.getElementById('serviceModalBackToPrice');
  const serviceModalExtrasPlain = document.getElementById('serviceModalExtrasPlain');
  const serviceModalDefaultFooter = document.getElementById('serviceModalDefaultFooter');
  const serviceModalClose = document.getElementById('serviceModalClose');

  function parseNumericPrice(raw) {
    const cleaned = String(raw || '').replace(/[^\d]/g, '');
    return cleaned ? Number(cleaned) : 0;
  }

  function getServiceCalcConfig(service) {
    const id = service.id || '';
    const label = String(service.priceLabel || '');

    // Services where an automated calculator makes no sense (individual assessment / mostly negotiable)
    if (id === 'post-fire' || id === 'post-treatment' || id === 'ozonation') {
      return { enabled: false };
    }

    // Specialized calculator presets to prevent any double-counting with extras
    if (id === 'rotary-floor-parking') {
      return {
        enabled: true,
        mode: 'sqm',
        modes: [
          { label: 'Размывка бетонного пола — от 80 ₽/м²', short: 'Размывка бетонного пола', rate: 80, minPrice: 3000 },
          { label: 'Нанесение полимерного покрытия — от 220 ₽/м²', short: 'Полимерное покрытие', rate: 220, minPrice: 3000 }
        ],
        minArea: 1,
        maxArea: 1000,
        step: 1,
        defaultArea: 100,
        excludeExtraPatterns: ['размывка бетонного пола', 'нанесение защитного полимерного', 'роторная чистка пола']
      };
    }

    if (id === 'window-facade') {
      return {
        enabled: true,
        mode: 'sqm',
        rate: 40,
        minPrice: 3000,
        minArea: 1,
        maxArea: 1000,
        step: 1,
        defaultArea: 100,
        excludeExtraPatterns: ['очистка фасадов зданий']
      };
    }

    if (id === 'dry-cleaning') {
      const minMatch = label.match(/(\d[\d\s]*)\s*₽/);
      return {
        enabled: true,
        mode: 'items',
        minPrice: minMatch ? parseNumericPrice(minMatch[1]) : 5000,
        excludeExtraPatterns: []
      };
    }

    // Dynamic parsing for all m² services (picks up any price edits from Admin!)
    const sqmMatch = label.match(/(\d[\d\s]*)\s*₽\s*\/\s*м/i);
    if (sqmMatch) {
      const rate = parseNumericPrice(sqmMatch[1]);
      const rest = label.slice(sqmMatch.index + sqmMatch[0].length);
      const minMatch = rest.match(/(\d[\d\s]*)\s*₽/);
      const minPrice = minMatch ? parseNumericPrice(minMatch[1]) : 0;

      if (id === 'industrial-cleaning') {
        return {
          enabled: true,
          mode: 'sqm',
          rate,
          minPrice,
          minArea: 1,
          maxArea: 2000,
          step: 1,
          defaultArea: 100,
          excludeExtraPatterns: ['уборка склада', 'уборка офиса', 'уборка ресторана']
        };
      }
      if (id === 'apartments-cleaning') {
        return {
          enabled: true,
          mode: 'sqm',
          rate,
          minPrice,
          minArea: 1,
          maxArea: 300,
          step: 1,
          defaultArea: 60,
          excludeExtraPatterns: ['уборка 1–5-к', 'уборка 1-5-к']
        };
      }
      if (id === 'houses-cottages-cleaning') {
        return {
          enabled: true,
          mode: 'sqm',
          rate,
          minPrice,
          minArea: 1,
          maxArea: 600,
          step: 1,
          defaultArea: 120,
          excludeExtraPatterns: ['уборка загородного дома']
        };
      }
      if (id === 'room-cleaning') {
        return {
          enabled: true,
          mode: 'sqm',
          rate,
          minPrice,
          minArea: 1,
          maxArea: 60,
          step: 1,
          defaultArea: 18,
          excludeExtraPatterns: []
        };
      }
      return {
        enabled: true,
        mode: 'sqm',
        rate,
        minPrice,
        minArea: 1,
        maxArea: 500,
        step: 1,
        defaultArea: 60,
        excludeExtraPatterns: []
      };
    }

    // Any other service with "Цена договорная" -> no calculator
    return { enabled: false };
  }

  function createQtyStepper(initialVal, step, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'qty-stepper';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'qty-btn';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', 'Уменьшить количество');

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'qty-input';
    input.min = '0';
    input.max = '9999';
    input.value = String(initialVal);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'qty-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', 'Увеличить количество');

    function setVal(next) {
      const clamped = Math.max(0, Math.min(9999, Number(next) || 0));
      input.value = String(clamped);
      onChange(clamped);
    }

    minusBtn.addEventListener('click', () => setVal((Number(input.value) || 0) - step));
    plusBtn.addEventListener('click', () => setVal((Number(input.value) || 0) + step));
    input.addEventListener('input', () => onChange(Math.max(0, Math.min(9999, Number(input.value) || 0))));
    input.addEventListener('blur', () => setVal(input.value));

    wrap.appendChild(minusBtn);
    wrap.appendChild(input);
    wrap.appendChild(plusBtn);
    return { wrap, setVal };
  }

  function openServiceModal(service) {
    if (!serviceModal || !service) return;

    serviceModalTitle.textContent = service.title || '';
    serviceModalPrice.textContent = service.priceLabel || '';
    serviceModalIcon.innerHTML = ICONS[service.icon] || ICONS.factory;

    serviceModalIncluded.innerHTML = '';
    (service.included || []).forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      serviceModalIncluded.appendChild(li);
    });

    serviceModalExcluded.innerHTML = '';
    (service.excluded || []).forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      serviceModalExcluded.appendChild(li);
    });

    const calcCfg = getServiceCalcConfig(service);
    const allExtras = Array.isArray(service.extras) ? service.extras : [];

    // Configure 3rd top tab: "Калькулятор" if enabled, else "Доп. услуги"
    if (serviceModalTabThird) {
      serviceModalTabThird.textContent = calcCfg.enabled ? 'Калькулятор' : 'Доп. услуги';
      serviceModalTabThird.dataset.tab = calcCfg.enabled ? 'calc' : 'extras-plain';
      serviceModalTabThird.classList.toggle('modal-tab-calc', calcCfg.enabled);
    }

    function setMainTab(tabName) {
      serviceModalTabs?.querySelectorAll('.modal-tab-btn').forEach((btn) => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      if (servicePaneIncluded) servicePaneIncluded.hidden = tabName !== 'included';
      if (servicePaneExcluded) servicePaneExcluded.hidden = tabName !== 'excluded';
      if (servicePaneCalc) servicePaneCalc.hidden = tabName !== 'calc';
      if (servicePaneExtrasPlain) servicePaneExtrasPlain.hidden = tabName !== 'extras-plain';
      if (serviceModalDefaultFooter) serviceModalDefaultFooter.hidden = tabName === 'calc';
      const modalBody = serviceModal.querySelector('.modal-body');
      if (modalBody) modalBody.scrollTop = 0;
    }

    serviceModalTabs?.querySelectorAll('.modal-tab-btn').forEach((btn) => {
      btn.onclick = () => setMainTab(btn.dataset.tab);
    });

    if (!calcCfg.enabled) {
      // Render clean read-only extra services list (no calculator)
      if (serviceModalExtrasPlain) {
        serviceModalExtrasPlain.innerHTML = '';
        if (allExtras.length === 0) {
          serviceModalExtrasPlain.innerHTML = '<div class="extra-row"><span class="extra-name">Дополнительные работы согласовываются индивидуально</span><span class="extra-price">Цена договорная</span></div>';
        } else {
          allExtras.forEach((extra) => {
            const row = document.createElement('div');
            row.className = 'extra-row';
            const nameEl = document.createElement('span');
            nameEl.className = 'extra-name';
            nameEl.textContent = extra.name;
            const priceEl = document.createElement('span');
            priceEl.className = 'extra-price';
            priceEl.textContent = formatPrice(extra.price, extra.unit);
            row.appendChild(nameEl);
            row.appendChild(priceEl);
            serviceModalExtrasPlain.appendChild(row);
          });
        }
      }
      setMainTab('included');
    } else {
      // Filter out base-rate duplicate rows from calculator extras
      const excl = (calcCfg.excludeExtraPatterns || []).map((p) => p.toLowerCase());
      const calcExtras = allExtras.filter((ex) => {
        const lower = String(ex.name || '').toLowerCase();
        return !excl.some((p) => lower.includes(p));
      });

      let activeModeIdx = 0;
      let areaVal = calcCfg.defaultArea || 60;
      const extraStates = [];

      function setSubtab(name) {
        serviceModalSubtabs?.querySelectorAll('.modal-subtab-btn').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.subtab === name);
        });
        if (serviceSubpanePrice) serviceSubpanePrice.hidden = name !== 'price';
        if (serviceSubpaneExtras) serviceSubpaneExtras.hidden = name !== 'extras';
      }

      serviceModalSubtabs?.querySelectorAll('.modal-subtab-btn').forEach((b) => {
        b.onclick = () => setSubtab(b.dataset.subtab);
      });
      if (serviceModalGotoExtras) serviceModalGotoExtras.onclick = () => setSubtab('extras');
      if (serviceModalBackToPrice) serviceModalBackToPrice.onclick = () => setSubtab('price');

      function getCurrentRateAndMin() {
        if (Array.isArray(calcCfg.modes) && calcCfg.modes.length) {
          const m = calcCfg.modes[activeModeIdx] || calcCfg.modes[0];
          return { rate: m.rate, minPrice: m.minPrice || 0, modeLabel: m.short || m.label };
        }
        return { rate: calcCfg.rate || 0, minPrice: calcCfg.minPrice || 0, modeLabel: service.title };
      }

      function recalcModal() {
        const { rate, minPrice, modeLabel } = getCurrentRateAndMin();
        let baseRaw = 0;
        let extrasSum = 0;
        let selectedCount = 0;
        const selectedParts = [];

        extraStates.forEach((st) => {
          if (st.qty > 0 && st.unitPrice > 0) {
            const sub = st.qty * st.unitPrice;
            extrasSum += sub;
            selectedCount += 1;
            st.row.classList.add('is-selected');
            st.subtotalEl.textContent = `= ${sub.toLocaleString('ru-RU')} ₽`;
            selectedParts.push(`${st.name} × ${st.qty} ${st.unit}`);
          } else {
            st.row.classList.remove('is-selected');
            st.subtotalEl.textContent = '';
          }
        });

        let total = 0;
        let summaryDesc = '';

        if (calcCfg.mode === 'sqm') {
          baseRaw = areaVal * rate;
          total = Math.max(minPrice, baseRaw + extrasSum);
          if (serviceModalBaseLine) serviceModalBaseLine.hidden = false;
          if (serviceModalBaseLabel) serviceModalBaseLabel.textContent = `База (${areaVal} м² × ${rate.toLocaleString('ru-RU')} ₽):`;
          if (serviceModalBaseVal) serviceModalBaseVal.textContent = `${baseRaw.toLocaleString('ru-RU')} ₽`;
          summaryDesc = `${modeLabel} (${areaVal} м²)${selectedParts.length ? ' + ' + selectedParts.join(' + ') : ''}`;
        } else {
          // Itemized service (e.g. Dry cleaning with min callout)
          total = Math.max(minPrice, extrasSum);
          if (serviceModalBaseLine) serviceModalBaseLine.hidden = false;
          if (serviceModalBaseLabel) serviceModalBaseLabel.textContent = 'Минимальный выезд:';
          if (serviceModalBaseVal) serviceModalBaseVal.textContent = `${minPrice.toLocaleString('ru-RU')} ₽`;
          summaryDesc = `${service.title}${selectedParts.length ? ': ' + selectedParts.join(' + ') : ' (базовый выезд)'}`;
        }

        if (serviceModalExtrasVal) serviceModalExtrasVal.textContent = `${extrasSum.toLocaleString('ru-RU')} ₽`;
        if (serviceModalExtrasBarSum) serviceModalExtrasBarSum.textContent = `${extrasSum.toLocaleString('ru-RU')} ₽`;
        if (serviceModalSubtabExtras) {
          serviceModalSubtabExtras.textContent = selectedCount > 0
            ? `Доп. услуги (${calcExtras.length}) · +${selectedCount}`
            : `Доп. услуги (${calcExtras.length})`;
        }

        if (serviceModalCalcTotal) {
          serviceModalCalcTotal.textContent = `от ${total.toLocaleString('ru-RU')} ₽`;
        }

        if (serviceModalCalcNote) {
          serviceModalCalcNote.textContent = minPrice > 0
            ? `Минимальная стоимость заказа — ${minPrice.toLocaleString('ru-RU')} ₽. Окончательная цена фиксируется после осмотра объекта и согласования работ.`
            : 'Окончательная цена фиксируется после осмотра объекта и согласования работ.';
        }

        const msgText = `Здравствуйте! Расчёт с сайта ICT: ${summaryDesc} — ориентировочно от ${total.toLocaleString('ru-RU')} ₽.`;
        const clipText = `Расчёт уборки ICT:\n${summaryDesc}\nОриентировочно: от ${total.toLocaleString('ru-RU')} ₽`;
        if (serviceModalTgBtn) {
          const sep = baseTelegramHref.includes('?') ? '&' : '?';
          serviceModalTgBtn.setAttribute('href', `${baseTelegramHref}${sep}text=${encodeURIComponent(msgText)}`);
        }
        if (serviceModalMaxBtn) {
          serviceModalMaxBtn.setAttribute('href', baseMaxHref);
          serviceModalMaxBtn.onclick = (e) => openMaxWithEstimate(e, clipText, serviceModalMaxBtn);
        }
        if (serviceModalMailBtn) {
          const baseMail = document.getElementById('contactEmailText')?.textContent?.trim() || 'ict-pro.spb@yandex.ru';
          serviceModalMailBtn.setAttribute('href', `mailto:${baseMail}?subject=${encodeURIComponent('Расчёт уборки ICT')}&body=${encodeURIComponent(msgText)}`);
        }
        if (serviceModalCopyBtn) {
          serviceModalCopyBtn.onclick = () => copyEstimateToClipboard(clipText, serviceModalCopyBtn);
        }
      }

      // Render optional mode buttons (e.g. rotary floor modes)
      if (serviceModalCalcModes) {
        serviceModalCalcModes.innerHTML = '';
        if (Array.isArray(calcCfg.modes) && calcCfg.modes.length) {
          serviceModalCalcModes.hidden = false;
          calcCfg.modes.forEach((m, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `modal-calc-mode-btn${idx === 0 ? ' is-active' : ''}`;
            btn.textContent = m.label;
            btn.addEventListener('click', () => {
              activeModeIdx = idx;
              serviceModalCalcModes.querySelectorAll('.modal-calc-mode-btn').forEach((b, i) => b.classList.toggle('is-active', i === idx));
              recalcModal();
            });
            serviceModalCalcModes.appendChild(btn);
          });
        } else {
          serviceModalCalcModes.hidden = true;
        }
      }

      // Configure area slider & input OR itemized hint
      if (calcCfg.mode === 'sqm') {
        if (serviceModalCalcAreaBlock) serviceModalCalcAreaBlock.hidden = false;
        if (serviceModalCalcFixedBlock) serviceModalCalcFixedBlock.hidden = true;
        if (serviceModalAreaInput && serviceModalAreaRange) {
          serviceModalAreaInput.min = String(calcCfg.minArea);
          serviceModalAreaInput.max = String(calcCfg.maxArea);
          serviceModalAreaInput.step = String(calcCfg.step);
          serviceModalAreaInput.value = String(areaVal);

          serviceModalAreaRange.min = String(calcCfg.minArea);
          serviceModalAreaRange.max = String(calcCfg.maxArea);
          serviceModalAreaRange.step = String(calcCfg.step);
          serviceModalAreaRange.value = String(areaVal);

          serviceModalAreaRange.oninput = () => {
            areaVal = Number(serviceModalAreaRange.value) || calcCfg.minArea;
            serviceModalAreaInput.value = String(areaVal);
            recalcModal();
          };
          serviceModalAreaInput.oninput = () => {
            const v = Number(serviceModalAreaInput.value);
            if (!Number.isNaN(v) && v >= 0) {
              areaVal = Math.min(9999, v);
              serviceModalAreaRange.value = String(Math.min(calcCfg.maxArea, Math.max(calcCfg.minArea, areaVal)));
              recalcModal();
            }
          };
          serviceModalAreaInput.onblur = () => {
            areaVal = Math.max(1, Math.min(9999, Number(serviceModalAreaInput.value) || calcCfg.defaultArea));
            serviceModalAreaInput.value = String(areaVal);
            serviceModalAreaRange.value = String(Math.min(calcCfg.maxArea, Math.max(calcCfg.minArea, areaVal)));
            recalcModal();
          };
        }
      } else {
        if (serviceModalCalcAreaBlock) serviceModalCalcAreaBlock.hidden = true;
        if (serviceModalCalcFixedBlock) {
          serviceModalCalcFixedBlock.hidden = false;
          serviceModalCalcFixedBlock.innerHTML = `<div class="modal-calc-fixed-row"><span>Выберите нужные позиции и количество во вкладке <strong>«Доп. услуги»</strong></span></div>`;
        }
      }

      // Render extras sub-pane with quantity steppers
      if (serviceModalExtras) {
        serviceModalExtras.innerHTML = '';
        if (calcExtras.length === 0) {
          serviceModalExtras.innerHTML = '<div class="extra-row"><span class="extra-name">Дополнительные работы согласовываются индивидуально</span><span class="extra-price">Цена договорная</span></div>';
        } else {
          calcExtras.forEach((extra) => {
            const unitPrice = parseNumericPrice(extra.price);
            const row = document.createElement('div');
            row.className = unitPrice > 0 ? 'extra-row extra-row-calc' : 'extra-row';

            if (unitPrice > 0) {
              const main = document.createElement('div');
              main.className = 'extra-row-main';
              const nameEl = document.createElement('span');
              nameEl.className = 'extra-name';
              nameEl.textContent = extra.name;
              const priceEl = document.createElement('span');
              priceEl.className = 'extra-price';
              priceEl.textContent = formatPrice(extra.price, extra.unit);
              main.appendChild(nameEl);
              main.appendChild(priceEl);

              const controls = document.createElement('div');
              controls.className = 'extra-row-controls';
              const subtotalEl = document.createElement('span');
              subtotalEl.className = 'extra-row-subtotal';

              const step = 1;
              const st = {
                name: extra.name,
                unit: extra.unit || 'шт.',
                unitPrice,
                qty: 0,
                row,
                subtotalEl,
                stepper: null
              };
              st.stepper = createQtyStepper(0, step, (val) => {
                st.qty = val;
                recalcModal();
              });
              extraStates.push(st);

              controls.appendChild(subtotalEl);
              controls.appendChild(st.stepper.wrap);
              row.appendChild(main);
              row.appendChild(controls);
            } else {
              const nameEl = document.createElement('span');
              nameEl.className = 'extra-name';
              nameEl.textContent = extra.name;
              const priceEl = document.createElement('span');
              priceEl.className = 'extra-price';
              priceEl.textContent = formatPrice(extra.price, extra.unit);
              row.appendChild(nameEl);
              row.appendChild(priceEl);
            }
            serviceModalExtras.appendChild(row);
          });
        }
      }

      if (serviceModalCalcReset) {
        serviceModalCalcReset.onclick = () => {
          areaVal = calcCfg.defaultArea || 60;
          if (serviceModalAreaInput) serviceModalAreaInput.value = String(areaVal);
          if (serviceModalAreaRange) serviceModalAreaRange.value = String(areaVal);
          activeModeIdx = 0;
          serviceModalCalcModes?.querySelectorAll('.modal-calc-mode-btn').forEach((b, i) => b.classList.toggle('is-active', i === 0));
          extraStates.forEach((st) => st.stepper.setVal(0));
          recalcModal();
        };
      }

      recalcModal();
      setSubtab('price');
      setMainTab('included');
    }

    serviceModal.hidden = false;
    document.body.classList.add('no-scroll');
    serviceModalClose?.focus();
  }

  function closeServiceModal() {
    if (!serviceModal) return;
    serviceModal.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  serviceModalClose?.addEventListener('click', closeServiceModal);
  serviceModal?.addEventListener('click', (e) => {
    if (e.target === serviceModal) closeServiceModal();
  });

  // MODAL 2: Our Works Photo & Video Gallery
  const worksModal = document.getElementById('worksModal');
  const worksModalVideos = document.getElementById('worksModalVideos');
  const worksModalPhotos = document.getElementById('worksModalPhotos');
  const worksModalClose = document.getElementById('worksModalClose');
  const btnOpenWorksModal = document.getElementById('btnOpenWorksModal');

  function openWorksModal() {
    if (!worksModal) return;

    worksModalVideos.innerHTML = '';
    worksModalPhotos.innerHTML = '';

    const videos = galleryItems.filter((i) => i.type === 'video');
    const photos = galleryItems.filter((i) => i.type !== 'video');

    videos.forEach((v) => {
      const card = document.createElement('div');
      card.className = 'gallery-video-card';

      const videoEl = document.createElement('video');
      videoEl.src = v.src;
      if (v.poster) videoEl.poster = v.poster;
      videoEl.controls = true;
      videoEl.playsInline = true;
      videoEl.preload = 'metadata';

      const meta = document.createElement('div');
      meta.className = 'gallery-video-meta';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = v.title || 'Видео с объекта';
      const capSpan = document.createElement('span');
      capSpan.textContent = v.caption || '';
      meta.appendChild(titleSpan);
      meta.appendChild(capSpan);

      card.appendChild(videoEl);
      card.appendChild(meta);
      worksModalVideos.appendChild(card);
    });

    photos.forEach((p) => {
      const fig = document.createElement('figure');
      fig.className = 'gallery-photo-card';
      fig.tabIndex = 0;

      const img = document.createElement('img');
      img.src = p.src;
      img.alt = p.title || 'Фото выполненной работы';
      img.loading = 'lazy';

      const cap = document.createElement('figcaption');
      cap.textContent = p.caption ? `${p.title} — ${p.caption}` : (p.title || 'Выполненный объект');

      fig.appendChild(img);
      fig.appendChild(cap);

      const zoom = () => openLightbox(p.src, cap.textContent);
      fig.addEventListener('click', zoom);
      fig.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          zoom();
        }
      });

      worksModalPhotos.appendChild(fig);
    });

    worksModal.hidden = false;
    document.body.classList.add('no-scroll');
    worksModalClose?.focus();
  }

  function closeWorksModal() {
    if (!worksModal) return;
    worksModal.querySelectorAll('video').forEach((v) => v.pause());
    worksModal.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  btnOpenWorksModal?.addEventListener('click', openWorksModal);
  worksModalClose?.addEventListener('click', closeWorksModal);
  worksModal?.addEventListener('click', (e) => {
    if (e.target === worksModal) closeWorksModal();
  });

  // Lightbox Modal
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function openLightbox(src, caption) {
    if (!lightboxModal || !src) return;
    lightboxImage.src = src;
    lightboxImage.alt = caption || '';
    lightboxCaption.textContent = caption || '';
    lightboxModal.hidden = false;
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.hidden = true;
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxModal?.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightboxModal && !lightboxModal.hidden) closeLightbox();
      else if (worksModal && !worksModal.hidden) closeWorksModal();
      else if (serviceModal && !serviceModal.hidden) closeServiceModal();
    }
  });

  // Auto-hide header on scroll down + scroll-to-top button
  const siteHeader = document.getElementById('siteHeader');
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  let lastScrollY = window.scrollY || 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY || 0;
    const menuOpen = burgerBtn?.getAttribute('aria-expanded') === 'true';

    if (siteHeader) {
      if (y > 90 && y > lastScrollY + 4 && !menuOpen) {
        siteHeader.classList.add('is-hidden');
      } else if (y < lastScrollY - 4 || y <= 40) {
        siteHeader.classList.remove('is-hidden');
      }
    }

    if (scrollTopBtn) {
      scrollTopBtn.hidden = y < 420;
    }

    lastScrollY = y;
  }, { passive: true });

  scrollTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Mobile locked slide carousels (Care + Guarantees — cards never drag loosely)
  function bindLockedCarousel(trackId, dotsContainerId, itemSelector, showArrows = true) {
    const track = document.getElementById(trackId);
    const dotsWrap = document.getElementById(dotsContainerId);
    if (!track || !dotsWrap) return;

    const cards = Array.from(track.querySelectorAll(itemSelector));
    const dots = Array.from(dotsWrap.querySelectorAll('.care-dot'));
    if (!cards.length) return;

    let current = 0;

    function setActive(nextIdx) {
      current = (nextIdx + cards.length) % cards.length;
      cards.forEach((c, i) => c.classList.toggle('is-slide-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
    }

    if (showArrows) {
      // Add crisp Prev / Next arrow buttons around dots for mobile
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'carousel-arrow';
      prevBtn.setAttribute('aria-label', 'Предыдущая карточка');
      prevBtn.textContent = '←';
      prevBtn.addEventListener('click', () => setActive(current - 1));

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'carousel-arrow';
      nextBtn.setAttribute('aria-label', 'Следующая карточка');
      nextBtn.textContent = '→';
      nextBtn.addEventListener('click', () => setActive(current + 1));

      dotsWrap.prepend(prevBtn);
      dotsWrap.appendChild(nextBtn);
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => setActive(Number(dot.dataset.index || 0)));
    });

    // Deliberate swipe flips card without moving card under finger
    let startX = 0;
    let startY = 0;
    track.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        setActive(dx < 0 ? current + 1 : current - 1);
      }
    }, { passive: true });

    setActive(0);
  }

  bindLockedCarousel('careTrack', 'careDots', '.care-card', false);
  bindLockedCarousel('guaranteesTrack', 'guaranteesDots', '.guarantee-card', false);

  // Services Category Filter Bar
  (function bindServicesFilter() {
    const bar = document.getElementById('servicesFilterBar');
    if (!bar) return;
    bar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        bar.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const filter = btn.dataset.filter || 'all';
        document.querySelectorAll('#servicesCategories .service-category-block').forEach((block) => {
          block.hidden = filter !== 'all' && block.dataset.category !== filter;
        });
      });
    });
  })();

  // Interactive Full Cost Calculator on Main Page (with real per-type extras from data/services.json)
  (function bindCalculator() {
    const range = document.getElementById('calcAreaRange');
    const areaInput = document.getElementById('calcAreaInput');
    const totalEl = document.getElementById('calcTotalPrice');
    const sumEl = document.getElementById('calcSummary');
    const tgBtn = document.getElementById('calcTgBtn');
    const maxBtn = document.getElementById('calcMaxBtn');
    const copyBtn = document.getElementById('calcCopyBtn');
    const pillsWrap = document.getElementById('calcTypePills');
    const extrasGrid = document.getElementById('calcExtrasGrid');
    const extrasClear = document.getElementById('calcExtrasClear');
    if (!range || !areaInput || !totalEl || !sumEl || !pillsWrap) return;

    let servicesById = {};
    let activeServiceId = 'apartments-cleaning';
    let rate = 200;
    let minPrice = 15000;
    let label = 'Уборка квартиры';
    let currentArea = 60;
    let extraStates = [];

    function recalc() {
      const area = Math.max(1, Math.min(9999, Math.round(currentArea) || 1));
      let extrasSum = 0;
      const extrasNames = [];

      extraStates.forEach((st) => {
        if (st.qty > 0 && st.unitPrice > 0) {
          extrasSum += st.qty * st.unitPrice;
          st.card.classList.add('is-selected');
          extrasNames.push(`${st.name} × ${st.qty} ${st.unit}`);
        } else {
          st.card.classList.remove('is-selected');
        }
      });

      if (extrasClear) extrasClear.hidden = extrasNames.length === 0;

      const baseRaw = area * rate;
      const total = Math.max(minPrice, baseRaw + extrasSum);
      totalEl.textContent = `от ${total.toLocaleString('ru-RU')} ₽`;
      const summaryText = `${label} · ${area} м²${extrasNames.length ? ' + ' + extrasNames.join(', ') : ''}`;
      sumEl.textContent = summaryText;

      const clipText = `Расчёт уборки ICT:\n${summaryText}\nОриентировочно: от ${total.toLocaleString('ru-RU')} ₽`;
      if (tgBtn) {
        const msg = encodeURIComponent(`Здравствуйте! Предварительный расчёт с сайта ICT: ${summaryText} (ориентировочно от ${total.toLocaleString('ru-RU')} ₽).`);
        const sep = baseTelegramHref.includes('?') ? '&' : '?';
        tgBtn.setAttribute('href', `${baseTelegramHref}${sep}text=${msg}`);
      }
      if (maxBtn) {
        maxBtn.setAttribute('href', baseMaxHref);
        maxBtn.onclick = (e) => openMaxWithEstimate(e, clipText, maxBtn);
      }
      if (copyBtn) {
        copyBtn.onclick = () => copyEstimateToClipboard(clipText, copyBtn);
      }
    }

    function renderMainCalcExtras() {
      if (!extrasGrid) return;
      extrasGrid.innerHTML = '';
      extraStates = [];

      const srv = servicesById[activeServiceId];
      if (!srv) {
        recalc();
        return;
      }

      const cfg = getServiceCalcConfig(srv);
      if (cfg.enabled && cfg.rate) {
        rate = cfg.rate;
        minPrice = cfg.minPrice || 0;
      }

      const excl = (cfg.excludeExtraPatterns || []).map((p) => p.toLowerCase());
      const items = (srv.extras || []).filter((ex) => {
        const price = parseNumericPrice(ex.price);
        if (price <= 0) return false;
        const lower = String(ex.name || '').toLowerCase();
        return !excl.some((p) => lower.includes(p));
      });

      items.forEach((extra) => {
        const unitPrice = parseNumericPrice(extra.price);
        const card = document.createElement('div');
        card.className = 'calc-extra-mini';

        const info = document.createElement('div');
        info.className = 'calc-extra-mini-info';
        const nm = document.createElement('span');
        nm.className = 'calc-extra-mini-name';
        nm.textContent = extra.name;
        const pr = document.createElement('span');
        pr.className = 'calc-extra-mini-price';
        pr.textContent = `от ${extra.price} ₽/${extra.unit || 'шт.'}`;
        info.appendChild(nm);
        info.appendChild(pr);

        const step = 1;
        const st = {
          name: extra.name,
          unit: extra.unit || 'шт.',
          unitPrice,
          qty: 0,
          card,
          stepper: null
        };
        st.stepper = createQtyStepper(0, step, (val) => {
          st.qty = val;
          recalc();
        });
        extraStates.push(st);

        card.appendChild(info);
        card.appendChild(st.stepper.wrap);
        extrasGrid.appendChild(card);
      });

      recalc();
    }

    window.__ictRecalc = recalc;
    window.__ictSyncMainCalcExtras = (servicesList) => {
      servicesById = {};
      (servicesList || []).forEach((s) => {
        if (s && s.id) servicesById[s.id] = s;
      });
      renderMainCalcExtras();
    };

    if (extrasClear) {
      extrasClear.addEventListener('click', () => {
        extraStates.forEach((st) => st.stepper.setVal(0));
        recalc();
      });
    }

    pillsWrap.querySelectorAll('.calc-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        pillsWrap.querySelectorAll('.calc-type-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        activeServiceId = btn.dataset.serviceId || 'apartments-cleaning';
        rate = Number(btn.dataset.rate || 200);
        minPrice = Number(btn.dataset.min || 0);
        label = btn.dataset.label || btn.textContent.trim();
        renderMainCalcExtras();
      });
    });

    range.addEventListener('input', () => {
      currentArea = Number(range.value) || 1;
      areaInput.value = String(currentArea);
      recalc();
    });

    areaInput.addEventListener('input', () => {
      const v = Number(areaInput.value);
      if (!Number.isNaN(v) && v >= 1) {
        currentArea = Math.min(9999, Math.round(v));
        range.value = String(Math.min(Number(range.max) || 500, Math.max(1, currentArea)));
        recalc();
      }
    });

    areaInput.addEventListener('blur', () => {
      const v = Number(areaInput.value);
      currentArea = Math.max(1, Math.min(9999, Math.round(v) || 1));
      areaInput.value = String(currentArea);
      range.value = String(Math.min(Number(range.max) || 500, Math.max(1, currentArea)));
      recalc();
    });

    recalc();
  })();

  // Mobile Menu Burger
  burgerBtn?.addEventListener('click', () => {
    const expanded = burgerBtn.getAttribute('aria-expanded') === 'true';
    burgerBtn.setAttribute('aria-expanded', String(!expanded));
    if (mobileDrawer) mobileDrawer.hidden = expanded;
    siteHeader?.classList.remove('is-hidden');
  });

  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      burgerBtn?.setAttribute('aria-expanded', 'false');
      if (mobileDrawer) mobileDrawer.hidden = true;
    });
  });

  // Initialize data
  async function init() {
    try {
      const [config, media, services] = await Promise.all([
        fetchJson('data/site-config.json'),
        fetchJson('data/media.json'),
        fetchJson('data/services.json')
      ]);

      const localConfig = loadLocalOverride(STORAGE_KEYS.config);
      applySiteConfig(localConfig || config);

      const localMedia = loadLocalOverride(STORAGE_KEYS.media);
      renderMedia(localMedia || media);

      const localServices = loadLocalOverride(STORAGE_KEYS.services);
      const finalServices = localServices || services;
      renderServices(finalServices);
      if (typeof window.__ictSyncMainCalcExtras === 'function') {
        window.__ictSyncMainCalcExtras(finalServices.services || []);
      }
    } catch (err) {
      console.error('Error initializing ICT site data:', err);
    }
  }

  init();
})();
