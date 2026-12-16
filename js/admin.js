(function () {
  'use strict';

  let mediaState = { version: 3, hero: { src: 'assets/images/hero-emblem.webp', alt: '' }, gallery: [] };
  let servicesState = { version: 2, categories: [], services: [] };
  let configState = null;
  let selectedServiceIdx = 0;
  let pendingHeroBlob = null;

  const toastEl = document.getElementById('adminToast');

  function showToast(message, type = 'info') {
    toastEl.textContent = message;
    toastEl.className = `adm-toast is-${type}`;
    toastEl.hidden = false;
  }

  function formatSize(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
    return `${Math.round(bytes / 1024)} КБ`;
  }

  function getQuality() {
    return Number(document.getElementById('webpQuality')?.value || 82) / 100;
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Browser-side Canvas WebP Converter
  async function convertImageToWebP(file, maxWidth = 1600, quality = 0.82) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Не удалось прочитать изображение'));
        el.src = imgUrl;
      });

      let width = img.naturalWidth;
      let height = img.naturalHeight;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (res) => (res ? resolve(res) : reject(new Error('Браузер не поддерживает конвертацию в WebP'))),
          'image/webp',
          quality
        );
      });

      const dataUrl = await blobToDataUrl(blob);
      return { blob, dataUrl, width, height, originalSize: file.size, webpSize: blob.size };
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  // Server API Helpers (uses HttpOnly session cookie from .env auth)
  async function serverUploadWebp(blob, targetFilename, includeMediaJson = true) {
    const fd = new FormData();
    fd.append('file', blob, targetFilename);
    fd.append('filename', targetFilename);
    if (includeMediaJson) {
      fd.append('mediaJson', JSON.stringify(mediaState));
    }

    const res = await fetch('admin/api/upload.php', {
      method: 'POST',
      credentials: 'same-origin',
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Ошибка сервера (${res.status})`);
    }
    return data;
  }

  function serverUploadVideo(file, targetFilename, onProgress) {
    return new Promise((resolve, reject) => {
      const fd = new FormData();
      fd.append('video', file, file.name);
      fd.append('filename', targetFilename);
      fd.append('mediaJson', JSON.stringify(mediaState));

      const xhr = new XMLHttpRequest();
      xhr.open('POST', 'admin/api/upload-video.php', true);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && data.ok) {
          resolve(data);
        } else {
          reject(new Error(data.error || `Ошибка загрузки видео (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error('Сетевая ошибка при загрузке видео'));
      xhr.send(fd);
    });
  }

  async function serverSaveMediaJson() {
    const fd = new FormData();
    fd.append('mediaJson', JSON.stringify(mediaState));
    const res = await fetch('admin/api/upload.php', {
      method: 'POST',
      credentials: 'same-origin',
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка сохранения галереи (${res.status})`);
    return data;
  }

  async function serverSaveServices(payload) {
    const res = await fetch('admin/api/save-services.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка сохранения услуг (${res.status})`);
    return data;
  }

  async function serverSaveConfig(payload) {
    const res = await fetch('admin/api/save-config.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка сохранения настроек (${res.status})`);
    return data;
  }

  function setupDropzone(el, onFile) {
    if (!el) return;
    ['dragenter', 'dragover'].forEach((ev) => {
      el.addEventListener(ev, (e) => {
        e.preventDefault();
        el.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      el.addEventListener(ev, (e) => {
        e.preventDefault();
        el.classList.remove('is-dragover');
      });
    });
    el.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) onFile(file);
    });
  }

  // =========================================================================
  // TAB 1: HERO PHOTO & OUR WORKS (PHOTOS WebP + DIRECT VIDEO UPLOAD)
  // =========================================================================
  const heroInput = document.getElementById('heroFileInput');
  const heroPreviewImg = document.getElementById('heroPreviewImg');
  const heroStats = document.getElementById('heroStats');
  const btnSaveHero = document.getElementById('btnSaveHero');
  const btnDownloadHero = document.getElementById('btnDownloadHero');
  if (btnDownloadHero) btnDownloadHero.hidden = true;

  async function handleHeroFile(file) {
    if (!file) return;
    try {
      const result = await convertImageToWebP(file, 1600, getQuality());
      pendingHeroBlob = result;
      heroPreviewImg.src = result.dataUrl;
      const savedPct = Math.max(0, Math.round((1 - result.webpSize / result.originalSize) * 100));
      heroStats.textContent = `Готово в WebP (${result.width}×${result.height}): ${formatSize(result.originalSize)} → ${formatSize(result.webpSize)} (-${savedPct}%)`;
      heroStats.hidden = false;
      btnSaveHero.disabled = false;
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  heroInput?.addEventListener('change', (e) => handleHeroFile(e.target.files[0]));
  setupDropzone(document.querySelector('label[for="heroFileInput"]'), handleHeroFile);

  btnSaveHero?.addEventListener('click', async () => {
    if (!pendingHeroBlob) return;
    btnSaveHero.disabled = true;
    try {
      showToast('Сохранение главного фото (WebP) на сервер...', 'info');
      mediaState.hero.src = 'assets/images/hero-emblem.webp';
      await serverUploadWebp(pendingHeroBlob.blob, 'hero-emblem.webp', true);
      showToast('Главное фото успешно обновлено на сайте!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btnSaveHero.disabled = false;
    }
  });

  const worksAdminList = document.getElementById('worksAdminList');

  function renderWorksAdmin() {
    worksAdminList.innerHTML = '';
    if (!Array.isArray(mediaState.gallery)) mediaState.gallery = [];

    mediaState.gallery.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'work-pair-card';

      const head = document.createElement('div');
      head.className = 'work-pair-head';

      const badge = document.createElement('span');
      badge.className = `work-slot-label ${item.type === 'video' ? 'after' : 'before'}`;
      badge.textContent = item.type === 'video' ? 'ВИДЕО' : 'ФОТО (WebP)';

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.value = item.title || '';
      titleInput.placeholder = 'Заголовок объекта';
      titleInput.addEventListener('input', () => { item.title = titleInput.value; });

      const capInput = document.createElement('input');
      capInput.type = 'text';
      capInput.value = item.caption || '';
      capInput.placeholder = 'Подпись / описание';
      capInput.addEventListener('input', () => { item.caption = capInput.value; });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'adm-btn adm-btn-sm adm-btn-danger';
      delBtn.textContent = 'Удалить';
      delBtn.addEventListener('click', () => {
        mediaState.gallery.splice(index, 1);
        renderWorksAdmin();
      });

      head.appendChild(badge);
      head.appendChild(titleInput);
      head.appendChild(capInput);
      head.appendChild(delBtn);
      card.appendChild(head);

      if (item.type === 'video') {
        card.appendChild(createGalleryVideoSlot(item));
      } else {
        card.appendChild(createGalleryPhotoSlot(item));
      }

      worksAdminList.appendChild(card);
    });
  }

  function createGalleryVideoSlot(item) {
    const slot = document.createElement('div');
    slot.className = 'photo-editor-grid';

    let pendingFile = null;
    const targetBase = (item.id || `video-${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, '');

    const previewBox = document.createElement('div');
    previewBox.className = 'photo-preview-box';
    const videoEl = document.createElement('video');
    videoEl.controls = true;
    videoEl.playsInline = true;
    videoEl.preload = 'metadata';
    if (item.src) videoEl.src = `${item.src}#t=0.5`;
    previewBox.appendChild(videoEl);

    const controls = document.createElement('div');
    controls.className = 'photo-controls-box';

    const inputId = `vid-${item.id}-${Math.random().toString(36).slice(2, 6)}`;
    const dropLabel = document.createElement('label');
    dropLabel.className = 'dropzone';
    dropLabel.htmlFor = inputId;
    dropLabel.innerHTML = `<input type="file" id="${inputId}" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden><span class="dropzone-title">Выбрать видео с компьютера или телефона</span><span class="dropzone-sub">Форматы MP4, WebM, MOV (рекомендуется до 50 МБ)</span>`;

    const statsEl = document.createElement('div');
    statsEl.className = 'conversion-stats';
    statsEl.hidden = true;

    const progressWrap = document.createElement('div');
    progressWrap.className = 'upload-progress';
    progressWrap.hidden = true;
    const progressFill = document.createElement('div');
    progressFill.className = 'upload-progress-fill';
    progressWrap.appendChild(progressFill);

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'adm-btn adm-btn-sm adm-btn-primary';
    saveBtn.textContent = 'Загрузить видео на сайт';
    saveBtn.disabled = true;

    function onVideoFile(file) {
      if (!file) return;
      if (file.size > 64 * 1024 * 1024) {
        showToast(`Файл слишком большой (${formatSize(file.size)}). Сожмите видео до 64 МБ.`, 'error');
        return;
      }
      pendingFile = file;
      videoEl.src = URL.createObjectURL(file);
      statsEl.textContent = `Выбрано видео: ${file.name} (${formatSize(file.size)})`;
      statsEl.hidden = false;
      saveBtn.disabled = false;
    }

    dropLabel.querySelector('input').addEventListener('change', (e) => onVideoFile(e.target.files[0]));
    setupDropzone(dropLabel, onVideoFile);

    saveBtn.addEventListener('click', async () => {
      if (!pendingFile) return;
      saveBtn.disabled = true;
      progressWrap.hidden = false;
      progressFill.style.width = '0%';
      try {
        const ext = (pendingFile.name.split('.').pop() || 'mp4').toLowerCase();
        const finalExt = ext === 'm4v' ? 'mp4' : ext;
        const filename = `${targetBase}.${finalExt}`;
        item.src = `assets/videos/${filename}`;
        showToast('Загрузка видео на сервер...', 'info');
        const res = await serverUploadVideo(pendingFile, filename, (pct) => {
          progressFill.style.width = `${pct}%`;
          statsEl.textContent = `Загрузка на сервер: ${pct}%`;
        });
        item.src = res.path || item.src;
        videoEl.src = `${item.src}?v=${Date.now()}#t=0.5`;
        statsEl.textContent = `Видео успешно загружено: ${item.src}`;
        showToast('Видео загружено и добавлено на сайт!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
      }
    });

    controls.appendChild(dropLabel);
    controls.appendChild(statsEl);
    controls.appendChild(progressWrap);
    controls.appendChild(saveBtn);

    slot.appendChild(previewBox);
    slot.appendChild(controls);
    return slot;
  }

  function createGalleryPhotoSlot(item) {
    const slot = document.createElement('div');
    slot.className = 'photo-editor-grid';

    const targetName = item.src && item.src.startsWith('assets/images/')
      ? item.src.split('/').pop().split('?')[0]
      : `${item.id}.webp`;
    const targetPath = `assets/images/${targetName}`;
    let pending = null;

    const previewBox = document.createElement('div');
    previewBox.className = 'photo-preview-box';
    const img = document.createElement('img');
    img.src = item.src || '';
    img.alt = item.title || 'Фото объекта';
    previewBox.appendChild(img);

    const controls = document.createElement('div');
    controls.className = 'photo-controls-box';

    const inputId = `file-${item.id}-${Math.random().toString(36).slice(2, 6)}`;
    const dropLabel = document.createElement('label');
    dropLabel.className = 'dropzone';
    dropLabel.htmlFor = inputId;
    dropLabel.innerHTML = `<input type="file" id="${inputId}" accept="image/*" hidden><span class="dropzone-title">Выбрать фото объекта</span><span class="dropzone-sub">Автоматическая конвертация в WebP (до 1400px)</span>`;

    const statsEl = document.createElement('div');
    statsEl.className = 'conversion-stats';
    statsEl.hidden = true;

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'adm-btn adm-btn-sm adm-btn-primary';
    saveBtn.textContent = 'Сохранить фото на сайт';
    saveBtn.disabled = true;

    async function onFile(file) {
      if (!file) return;
      try {
        const res = await convertImageToWebP(file, 1400, getQuality());
        pending = res;
        img.src = res.dataUrl;
        const pct = Math.max(0, Math.round((1 - res.webpSize / res.originalSize) * 100));
        statsEl.textContent = `WebP готов (${res.width}×${res.height}): ${formatSize(res.originalSize)} → ${formatSize(res.webpSize)} (-${pct}%)`;
        statsEl.hidden = false;
        saveBtn.disabled = false;
      } catch (err) {
        showToast(err.message, 'error');
      }
    }

    dropLabel.querySelector('input').addEventListener('change', (e) => onFile(e.target.files[0]));
    setupDropzone(dropLabel, onFile);

    saveBtn.addEventListener('click', async () => {
      if (!pending) return;
      saveBtn.disabled = true;
      try {
        item.src = targetPath;
        showToast('Сохранение фото (WebP) на сервер...', 'info');
        await serverUploadWebp(pending.blob, targetName, true);
        showToast('Фото сохранено и опубликовано на сайте!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
      }
    });

    controls.appendChild(dropLabel);
    controls.appendChild(statsEl);
    controls.appendChild(saveBtn);

    slot.appendChild(previewBox);
    slot.appendChild(controls);
    return slot;
  }

  document.getElementById('btnAddGalleryPhoto')?.addEventListener('click', () => {
    if (!Array.isArray(mediaState.gallery)) mediaState.gallery = [];
    const id = `work-photo-${Date.now().toString(36)}`;
    mediaState.gallery.push({
      id,
      type: 'photo',
      src: '',
      title: `Объект #${mediaState.gallery.length + 1}`,
      caption: 'Выполненная уборка'
    });
    renderWorksAdmin();
  });

  document.getElementById('btnAddGalleryVideo')?.addEventListener('click', () => {
    if (!Array.isArray(mediaState.gallery)) mediaState.gallery = [];
    const id = `work-video-${Date.now().toString(36)}`;
    mediaState.gallery.push({
      id,
      type: 'video',
      src: '',
      title: 'Новое видео с объекта',
      caption: 'Выполненная работа ICT'
    });
    renderWorksAdmin();
  });

  document.getElementById('btnSaveMediaJson')?.addEventListener('click', async () => {
    try {
      showToast('Сохранение галереи на сервер...', 'info');
      await serverSaveMediaJson();
      showToast('Галерея «Наши работы» успешно сохранена!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // =========================================================================
  // TAB 2: SERVICES & EXTRA WORKS
  // =========================================================================
  const servicesNavList = document.getElementById('servicesNavList');
  const servicesCount = document.getElementById('servicesCount');
  const srvTitleInput = document.getElementById('srvTitleInput');
  const srvPriceLabelInput = document.getElementById('srvPriceLabelInput');
  const srvCategorySelect = document.getElementById('srvCategorySelect');
  const srvIconSelect = document.getElementById('srvIconSelect');
  const includedEditorList = document.getElementById('includedEditorList');
  const excludedEditorList = document.getElementById('excludedEditorList');
  const extrasEditorList = document.getElementById('extrasEditorList');

  function renderServicesSidebar() {
    servicesCount.textContent = String(servicesState.services.length);
    servicesNavList.innerHTML = '';
    servicesState.services.forEach((srv, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `srv-nav-btn ${idx === selectedServiceIdx ? 'is-active' : ''}`;
      btn.textContent = srv.title || `Услуга #${idx + 1}`;
      btn.addEventListener('click', () => {
        selectedServiceIdx = idx;
        renderServicesSidebar();
        renderActiveServiceEditor();
      });
      servicesNavList.appendChild(btn);
    });
  }

  function renderActiveServiceEditor() {
    const srv = servicesState.services[selectedServiceIdx];
    if (!srv) return;

    document.getElementById('editorServiceHeading').textContent = `Услуга: ${srv.title}`;
    srvTitleInput.value = srv.title || '';
    if (srvPriceLabelInput) srvPriceLabelInput.value = srv.priceLabel || '';
    if (srvCategorySelect) srvCategorySelect.value = srv.category || 'business';
    if (srvIconSelect) srvIconSelect.value = srv.icon || 'factory';

    renderStringListEditor(includedEditorList, srv.included, 'Что входит в стоимость...');
    renderStringListEditor(excludedEditorList, srv.excluded, 'Что не входит в услугу...');
    renderExtrasEditor(srv.extras);
  }

  srvTitleInput?.addEventListener('input', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (!srv) return;
    srv.title = srvTitleInput.value;
    document.getElementById('editorServiceHeading').textContent = `Услуга: ${srv.title}`;
    renderServicesSidebar();
  });

  srvPriceLabelInput?.addEventListener('input', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) srv.priceLabel = srvPriceLabelInput.value;
  });

  srvCategorySelect?.addEventListener('change', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) srv.category = srvCategorySelect.value;
  });

  srvIconSelect?.addEventListener('change', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) srv.icon = srvIconSelect.value;
  });

  document.getElementById('btnAddService')?.addEventListener('click', () => {
    const num = String(servicesState.services.length + 1).padStart(2, '0');
    servicesState.services.push({
      id: `service-${Date.now().toString(36)}`,
      category: 'business',
      number: num,
      title: `Новая услуга ${num}`,
      priceLabel: 'Цена договорная',
      icon: 'factory',
      included: ['Базовый состав работ по услуге'],
      excluded: ['Работы, не входящие в базовый пакет'],
      extras: [{ name: 'Дополнительная опция', price: '1 000', unit: 'услуга' }]
    });
    selectedServiceIdx = servicesState.services.length - 1;
    renderServicesSidebar();
    renderActiveServiceEditor();
    showToast('Новая услуга добавлена. Заполните описание и нажмите «Сохранить услуги».', 'info');
  });

  document.getElementById('btnDeleteService')?.addEventListener('click', () => {
    if (servicesState.services.length <= 1) {
      showToast('Нельзя удалить последнюю услугу.', 'error');
      return;
    }
    const srv = servicesState.services[selectedServiceIdx];
    if (!confirm(`Удалить услугу «${srv?.title || ''}»?`)) return;
    servicesState.services.splice(selectedServiceIdx, 1);
    servicesState.services.forEach((s, i) => { s.number = String(i + 1).padStart(2, '0'); });
    selectedServiceIdx = Math.max(0, selectedServiceIdx - 1);
    renderServicesSidebar();
    renderActiveServiceEditor();
    showToast('Услуга удалена. Нажмите «Сохранить услуги» для применения.', 'info');
  });

  function renderStringListEditor(container, list, placeholder) {
    container.innerHTML = '';
    list.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'dynamic-row';
      const input = document.createElement('input');
      input.type = 'text';
      input.value = item;
      input.placeholder = placeholder;
      input.addEventListener('input', () => { list[idx] = input.value; });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'adm-btn adm-btn-sm adm-btn-danger';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        list.splice(idx, 1);
        renderStringListEditor(container, list, placeholder);
      });

      row.appendChild(input);
      row.appendChild(delBtn);
      container.appendChild(row);
    });
  }

  function renderExtrasEditor(extras) {
    extrasEditorList.innerHTML = '';
    extras.forEach((extra, idx) => {
      const row = document.createElement('div');
      row.className = 'extra-editor-row';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = extra.name || '';
      nameInput.placeholder = 'Название доп. работы (слева)';

      const priceInput = document.createElement('input');
      priceInput.type = 'text';
      priceInput.value = extra.price || '';
      priceInput.placeholder = 'Цена (напр. 1 500)';

      const unitSelect = document.createElement('select');
      ['услуга', 'час', 'м²', 'шт.', 'договорная'].forEach((u) => {
        const opt = document.createElement('option');
        opt.value = u;
        opt.textContent = u === 'договорная' ? 'договорная' : `руб./${u}`;
        if ((extra.unit || 'услуга') === u) opt.selected = true;
        unitSelect.appendChild(opt);
      });

      const preview = document.createElement('span');
      preview.className = 'extra-preview-pill';
      const updatePreview = () => {
        preview.textContent = (unitSelect.value === 'договорная' && !priceInput.value.trim())
          ? 'Цена договорная'
          : `от ${priceInput.value || '...'} руб./${unitSelect.value}`;
      };
      updatePreview();

      nameInput.addEventListener('input', () => { extra.name = nameInput.value; });
      priceInput.addEventListener('input', () => { extra.price = priceInput.value; updatePreview(); });
      unitSelect.addEventListener('change', () => { extra.unit = unitSelect.value; updatePreview(); });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'adm-btn adm-btn-sm adm-btn-danger';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        extras.splice(idx, 1);
        renderExtrasEditor(extras);
      });

      row.appendChild(nameInput);
      row.appendChild(priceInput);
      row.appendChild(unitSelect);
      row.appendChild(preview);
      row.appendChild(delBtn);
      extrasEditorList.appendChild(row);
    });
  }

  document.getElementById('btnAddIncluded')?.addEventListener('click', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) { srv.included.push(''); renderActiveServiceEditor(); }
  });
  document.getElementById('btnAddExcluded')?.addEventListener('click', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) { srv.excluded.push(''); renderActiveServiceEditor(); }
  });
  document.getElementById('btnAddExtra')?.addEventListener('click', () => {
    const srv = servicesState.services[selectedServiceIdx];
    if (srv) { srv.extras.push({ name: '', price: '1 000', unit: 'услуга' }); renderActiveServiceEditor(); }
  });

  document.getElementById('btnSaveServices')?.addEventListener('click', async () => {
    try {
      showToast('Сохранение услуг на сервер...', 'info');
      await serverSaveServices(servicesState);
      showToast('Услуги и цены успешно сохранены на сайте!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // =========================================================================
  // TAB 3 & TAB 4: FULL SITE TEXTS, CARE PHOTOS, CONTACTS & FAQ
  // =========================================================================
  function phoneToTelHref(raw) {
    const digits = String(raw || '').replace(/[^\d+]/g, '');
    if (!digits) return '';
    if (digits.startsWith('8') && digits.length === 11) return `tel:+7${digits.slice(1)}`;
    if (digits.startsWith('7') && digits.length === 11) return `tel:+${digits}`;
    return `tel:${digits}`;
  }

  function makeField(label, value, onInput, multiline = false) {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const span = document.createElement('span');
    span.textContent = label;
    const el = document.createElement(multiline ? 'textarea' : 'input');
    if (!multiline) el.type = 'text';
    else el.rows = 2;
    el.value = value || '';
    el.addEventListener('input', () => onInput(el.value));
    wrap.appendChild(span);
    wrap.appendChild(el);
    return wrap;
  }

  function bindConfigInput(id, getter, setter) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = getter() || '';
    el.oninput = () => setter(el.value);
  }

  function createCarePhotoUploader(card, idx) {
    const row = document.createElement('div');
    row.className = 'care-photo-row';

    const defaultNames = ['care-family.webp', 'care-home.webp', 'care-business.webp'];
    const targetName = defaultNames[idx] || `care-${idx + 1}.webp`;

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'care-photo-thumb';
    const img = document.createElement('img');
    img.src = card.image || `assets/images/${targetName}`;
    img.alt = card.title || 'Иллюстрация карточки';
    thumbWrap.appendChild(img);

    const right = document.createElement('div');
    const inputId = `care-img-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = inputId;
    fileInput.accept = 'image/*';
    fileInput.hidden = true;

    const btn = document.createElement('label');
    btn.className = 'adm-btn adm-btn-sm adm-btn-outline-dark';
    btn.htmlFor = inputId;
    btn.textContent = 'Заменить картинку (авто WebP)';

    const note = document.createElement('p');
    note.className = 'adm-muted';
    note.style.marginTop = '6px';
    note.textContent = 'Выберите фото — оно сразу сожмётся в WebP и сохранится на сайт.';

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const res = await convertImageToWebP(file, 720, getQuality());
        img.src = res.dataUrl;
        showToast('Сохранение картинки карточки (WebP)...', 'info');
        await serverUploadWebp(res.blob, targetName, false);
        card.image = `assets/images/${targetName}?v=${Date.now()}`;
        await serverSaveConfig(configState);
        showToast('Картинка карточки успешно обновлена на сайте!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    right.appendChild(fileInput);
    right.appendChild(btn);
    right.appendChild(note);

    row.appendChild(thumbWrap);
    row.appendChild(right);
    return row;
  }

  function renderSiteConfigEditors() {
    if (!configState) return;
    configState.company = configState.company || {};
    configState.contacts = configState.contacts || {};
    configState.works = configState.works || {};
    configState.care = configState.care || { title: '', cards: [] };
    configState.how = configState.how || { title: '', lead: '', steps: [] };
    configState.contract = configState.contract || { title: '', lead: '', cards: [], callout: '' };
    configState.guarantees = configState.guarantees || { title: '', cards: [] };
    configState.faq = Array.isArray(configState.faq) ? configState.faq : [];

    bindConfigInput('cfgShortName', () => configState.company.shortName, (v) => { configState.company.shortName = v; });
    bindConfigInput('cfgFullName', () => configState.company.fullName, (v) => { configState.company.fullName = v; });
    bindConfigInput('cfgHeroTitle', () => configState.company.heroTitle, (v) => { configState.company.heroTitle = v; });
    bindConfigInput('cfgCity', () => configState.company.city, (v) => { configState.company.city = v; });
    bindConfigInput('cfgTagline', () => configState.company.tagline, (v) => { configState.company.tagline = v; });
    bindConfigInput('cfgPriceNote', () => configState.company.priceNote, (v) => { configState.company.priceNote = v; });
    bindConfigInput('cfgWorksNote', () => configState.works.note, (v) => { configState.works.note = v; });

    bindConfigInput('cfgCareTitle', () => configState.care.title, (v) => { configState.care.title = v; });
    const careList = document.getElementById('careEditorList');
    careList.innerHTML = '';
    (configState.care.cards || []).forEach((card, i) => {
      const box = document.createElement('div');
      box.className = 'config-subcard';
      box.innerHTML = `<div class="config-subcard-head"><span>Карточка #${i + 1}</span></div>`;
      const row1 = document.createElement('div');
      row1.className = 'form-grid-2';
      row1.appendChild(makeField('Верхний бейдж', card.pill, (v) => { card.pill = v; }));
      row1.appendChild(makeField('Заголовок', card.title, (v) => { card.title = v; }));
      box.appendChild(row1);
      box.appendChild(makeField('Описание', card.text, (v) => { card.text = v; }, true));
      const row2 = document.createElement('div');
      row2.className = 'form-grid-2';
      row2.appendChild(makeField('Тег 1 (тёмный)', card.tag1, (v) => { card.tag1 = v; }));
      row2.appendChild(makeField('Тег 2 (оранжевый)', card.tag2, (v) => { card.tag2 = v; }));
      box.appendChild(row2);
      box.appendChild(createCarePhotoUploader(card, i));
      careList.appendChild(box);
    });

    bindConfigInput('cfgHowTitle', () => configState.how.title, (v) => { configState.how.title = v; });
    bindConfigInput('cfgHowLead', () => configState.how.lead, (v) => { configState.how.lead = v; });
    const howList = document.getElementById('howEditorList');
    howList.innerHTML = '';
    (configState.how.steps || []).forEach((step, i) => {
      const box = document.createElement('div');
      box.className = 'config-subcard';
      box.innerHTML = `<div class="config-subcard-head"><span>Шаг 0${i + 1}</span></div>`;
      box.appendChild(makeField('Заголовок шага', step.title, (v) => { step.title = v; }));
      box.appendChild(makeField('Описание шага', step.text, (v) => { step.text = v; }, true));
      howList.appendChild(box);
    });

    bindConfigInput('cfgContractTitle', () => configState.contract.title, (v) => { configState.contract.title = v; });
    bindConfigInput('cfgContractLead', () => configState.contract.lead, (v) => { configState.contract.lead = v; });
    bindConfigInput('cfgContractCallout', () => configState.contract.callout, (v) => { configState.contract.callout = v; });
    const contractList = document.getElementById('contractEditorList');
    contractList.innerHTML = '';
    (configState.contract.cards || []).forEach((card, i) => {
      const box = document.createElement('div');
      box.className = 'config-subcard';
      box.innerHTML = `<div class="config-subcard-head"><span>Этап договора #${i + 1}</span></div>`;
      const row = document.createElement('div');
      row.className = 'form-grid-2';
      row.appendChild(makeField('Метка этапа', card.label, (v) => { card.label = v; }));
      row.appendChild(makeField('Заголовок', card.title, (v) => { card.title = v; }));
      box.appendChild(row);
      box.appendChild(makeField('Текст', card.text, (v) => { card.text = v; }, true));
      contractList.appendChild(box);
    });

    bindConfigInput('cfgGuaranteesTitle', () => configState.guarantees.title, (v) => { configState.guarantees.title = v; });
    const gList = document.getElementById('guaranteesEditorList');
    gList.innerHTML = '';
    (configState.guarantees.cards || []).forEach((card, i) => {
      const box = document.createElement('div');
      box.className = 'config-subcard';
      box.innerHTML = `<div class="config-subcard-head"><span>Гарантия 0${i + 1}</span></div>`;
      box.appendChild(makeField('Заголовок гарантии', card.title, (v) => { card.title = v; }));
      box.appendChild(makeField('Описание гарантии', card.text, (v) => { card.text = v; }, true));
      gList.appendChild(box);
    });

    bindConfigInput('cfgPhone1', () => configState.contacts.phonePrimaryDisplay, (v) => {
      configState.contacts.phonePrimaryDisplay = v;
      configState.contacts.phonePrimaryHref = phoneToTelHref(v);
    });
    bindConfigInput('cfgPhone2', () => configState.contacts.phoneSecondaryDisplay, (v) => {
      configState.contacts.phoneSecondaryDisplay = v;
      configState.contacts.phoneSecondaryHref = phoneToTelHref(v);
    });
    bindConfigInput('cfgMax', () => configState.contacts.maxDisplay, (v) => { configState.contacts.maxDisplay = v; });
    bindConfigInput('cfgMaxHref', () => configState.contacts.maxHref, (v) => { configState.contacts.maxHref = v.trim(); });
    bindConfigInput('cfgTgHandle', () => configState.contacts.telegramHandle, (v) => { configState.contacts.telegramHandle = v; });
    bindConfigInput('cfgTgHref', () => configState.contacts.telegramHref, (v) => { configState.contacts.telegramHref = v; });
    bindConfigInput('cfgEmail', () => configState.contacts.emailDisplay, (v) => {
      configState.contacts.emailDisplay = v;
      const clean = v.trim();
      configState.contacts.emailHref = clean ? `mailto:${clean}?subject=%D0%97%D0%B0%D1%8F%D0%B2%D0%BA%D0%B0%20%D0%BD%D0%B0%20%D0%BA%D0%BB%D0%B8%D0%BD%D0%B8%D0%BD%D0%B3%20ICT` : '';
    });
    bindConfigInput('cfgSchedule', () => configState.company.schedule, (v) => { configState.company.schedule = v; });
    bindConfigInput('cfgAvitoHref', () => configState.contacts.avitoHref, (v) => { configState.contacts.avitoHref = v.trim(); });
    bindConfigInput('cfgYandexMapsHref', () => configState.contacts.yandexMapsHref, (v) => { configState.contacts.yandexMapsHref = v.trim(); });
    bindConfigInput('cfgVkHref', () => configState.contacts.vkHref || configState.contacts.yandexBusinessHref, (v) => { configState.contacts.vkHref = v.trim(); });
    bindConfigInput('cfgFooterNote', () => configState.company.footerNote, (v) => { configState.company.footerNote = v; });
    bindConfigInput('cfgLegalInfo', () => configState.company.legalInfo, (v) => { configState.company.legalInfo = v; });

    renderFaqEditor();
  }

  function renderFaqEditor() {
    const faqList = document.getElementById('faqEditorList');
    if (!faqList || !configState) return;
    faqList.innerHTML = '';
    (configState.faq || []).forEach((item, idx) => {
      const box = document.createElement('div');
      box.className = 'config-subcard';
      const head = document.createElement('div');
      head.className = 'config-subcard-head';
      head.innerHTML = `<span>Вопрос #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'adm-btn adm-btn-sm adm-btn-danger';
      del.textContent = 'Удалить';
      del.addEventListener('click', () => {
        configState.faq.splice(idx, 1);
        renderFaqEditor();
      });
      head.appendChild(del);
      box.appendChild(head);
      box.appendChild(makeField('Вопрос', item.question, (v) => { item.question = v; }));
      box.appendChild(makeField('Ответ', item.answer, (v) => { item.answer = v; }, true));
      faqList.appendChild(box);
    });
  }

  document.getElementById('btnAddFaq')?.addEventListener('click', () => {
    if (!configState) return;
    if (!Array.isArray(configState.faq)) configState.faq = [];
    configState.faq.push({ question: 'Новый вопрос?', answer: 'Подробный ответ на вопрос.' });
    renderFaqEditor();
  });

  document.querySelectorAll('.js-save-config').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!configState) return;
      try {
        showToast('Сохранение изменений на сервер...', 'info');
        await serverSaveConfig(configState);
        showToast('Все тексты, контакты и FAQ успешно сохранены на сайте!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Tabs & WebP Quality Slider
  document.querySelectorAll('.section-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.section-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.getElementById('tabPhotos').hidden = tab !== 'photos';
      document.getElementById('tabServices').hidden = tab !== 'services';
      document.getElementById('tabSections').hidden = tab !== 'sections';
      document.getElementById('tabContacts').hidden = tab !== 'contacts';
    });
  });

  document.getElementById('webpQuality')?.addEventListener('input', (e) => {
    document.getElementById('webpQualityVal').textContent = `${e.target.value}%`;
  });

  // =========================================================================
  // Secure Authentication (.env + PBKDF2-SHA256 + HMAC-SHA256 Challenge)
  // =========================================================================
  const authOverlay = document.getElementById('authOverlay');
  const adminApp = document.getElementById('adminApp');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const currentUserPill = document.getElementById('currentUserPill');
  const credsModal = document.getElementById('credsModal');
  const credsForm = document.getElementById('credsForm');
  const credsError = document.getElementById('credsError');

  let currentAdminLogin = '';
  let dataLoaded = false;

  function bufToHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function randomHex(byteLen) {
    const arr = new Uint8Array(byteLen);
    crypto.getRandomValues(arr);
    return bufToHex(arr.buffer);
  }

  async function derivePbkdf2Hex(password, salt, iterations) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: Number(iterations), hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return bufToHex(bits);
  }

  async function computeHmacHex(secretHexKey, message) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(secretHexKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
    return bufToHex(sig);
  }

  async function fetchChallenge() {
    const res = await fetch(`admin/api/auth.php?action=challenge&t=${Date.now()}`, { credentials: 'same-origin', cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Сервер авторизации недоступен.');
    return data;
  }

  function showAuthenticatedUI(login) {
    currentAdminLogin = login;
    currentUserPill.textContent = `Вход: ${login}`;
    authOverlay.hidden = true;
    adminApp.hidden = false;
    if (!dataLoaded) {
      dataLoaded = true;
      loadAdminData();
    }
  }

  function showLoginUI() {
    currentAdminLogin = '';
    adminApp.hidden = true;
    credsModal.hidden = true;
    authOverlay.hidden = false;
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginUsername').focus();
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const submitBtn = document.getElementById('btnLoginSubmit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Проверка...';

    try {
      const login = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;
      const ch = await fetchChallenge();
      const derivedHash = await derivePbkdf2Hex(password, ch.salt, ch.iterations);
      const proof = await computeHmacHex(derivedHash, `${ch.nonce}:${login}`);

      const res = await fetch('admin/api/auth.php?action=login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, nonce: ch.nonce, proof })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Неверный логин или пароль');
      document.getElementById('loginPassword').value = '';
      showAuthenticatedUI(data.login);
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Войти';
    }
  });

  document.getElementById('btnLogout').addEventListener('click', async () => {
    await fetch('admin/api/auth.php?action=logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    showLoginUI();
  });

  document.getElementById('btnOpenCreds').addEventListener('click', () => {
    credsError.hidden = true;
    credsForm.reset();
    document.getElementById('credNewLogin').value = currentAdminLogin;
    credsModal.hidden = false;
    document.getElementById('credCurrentPassword').focus();
  });

  document.getElementById('btnCredsCancel').addEventListener('click', () => { credsModal.hidden = true; });
  credsModal.addEventListener('click', (e) => { if (e.target === credsModal) credsModal.hidden = true; });

  credsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    credsError.hidden = true;
    const btn = document.getElementById('btnCredsSubmit');
    btn.disabled = true;

    try {
      const curPwd = document.getElementById('credCurrentPassword').value;
      const newLogin = document.getElementById('credNewLogin').value.trim();
      const newPwd = document.getElementById('credNewPassword').value;
      const confirmPwd = document.getElementById('credConfirmPassword').value;

      if (newLogin.length < 3) throw new Error('Логин должен содержать минимум 3 символа');
      if (newPwd.length < 6) throw new Error('Новый пароль должен содержать минимум 6 символов');
      if (newPwd !== confirmPwd) throw new Error('Новые пароли не совпадают');

      const ch = await fetchChallenge();
      const curDerived = await derivePbkdf2Hex(curPwd, ch.salt, ch.iterations);
      const currentProof = await computeHmacHex(curDerived, `${ch.nonce}:${currentAdminLogin}`);

      const newSalt = randomHex(16);
      const iterations = 120000;
      const newHash = await derivePbkdf2Hex(newPwd, newSalt, iterations);

      const res = await fetch('admin/api/auth.php?action=change-credentials', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nonce: ch.nonce, currentProof, newLogin, newSalt, newHash, iterations })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось обновить учётные данные');

      currentAdminLogin = data.login;
      currentUserPill.textContent = `Вход: ${data.login}`;
      credsModal.hidden = true;
      credsForm.reset();
      showToast('Логин и пароль успешно обновлены и сохранены в .env!', 'success');
    } catch (err) {
      credsError.textContent = err.message;
      credsError.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  async function loadAdminData() {
    try {
      const [mediaRes, srvRes, cfgRes] = await Promise.all([
        fetch(`data/media.json?v=${Date.now()}`, { cache: 'no-store' }),
        fetch(`data/services.json?v=${Date.now()}`, { cache: 'no-store' }),
        fetch(`data/site-config.json?v=${Date.now()}`, { cache: 'no-store' })
      ]);
      mediaState = await mediaRes.json();
      servicesState = await srvRes.json();
      configState = await cfgRes.json();

      if (mediaState.hero?.src) heroPreviewImg.src = mediaState.hero.src;
      renderWorksAdmin();
      renderServicesSidebar();
      renderActiveServiceEditor();
      renderSiteConfigEditors();
    } catch (err) {
      showToast(`Не удалось загрузить данные: ${err.message}`, 'error');
    }
  }

  async function checkSession() {
    try {
      const res = await fetch(`admin/api/auth.php?action=session&t=${Date.now()}`, { credentials: 'same-origin', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && data.authenticated) {
        showAuthenticatedUI(data.login);
        return;
      }
    } catch (_) {}
    showLoginUI();
  }

  checkSession();
})();
