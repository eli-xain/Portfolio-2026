document.addEventListener('DOMContentLoaded', () => {
  // Helper: Safely parse JSON arrays (strips accidental trailing commas)
  function safeParseSlides(jsonStr) {
    if (!jsonStr) return [];
    try {
      const cleaned = jsonStr.replace(/,\s*\]/g, ']');
      return JSON.parse(cleaned);
    } catch (err) {
      console.error('Slide list syntax error:', err, jsonStr);
      return [];
    }
  }

  // Helper: Detect video file extensions
  function isVideoFile(src) {
    return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(src);
  }

  // 1. Standard Single-Preview Game Rows
  const gameRows = document.querySelectorAll('.game-row:not(.showcase-row)');

  gameRows.forEach((row) => {
    const slides = safeParseSlides(row.getAttribute('data-slides')).filter(
      (src) => !isVideoFile(src)
    );
    const previewImg = row.querySelector('.preview-box img');
    let currentIndex = 0;
    let intervalId = null;

    row.addEventListener('mouseenter', () => {
      if (slides.length <= 1 || !previewImg) return;

      intervalId = setInterval(() => {
        currentIndex = (currentIndex + 1) % slides.length;
        previewImg.src = encodeURI(slides[currentIndex]);
      }, 3000);
    });

    row.addEventListener('mouseleave', () => {
      clearInterval(intervalId);
      intervalId = null;
      currentIndex = 0;

      if (slides.length > 0 && previewImg) {
        previewImg.src = encodeURI(slides[0]);
      }
    });
  });

  // 2. Showcase Rows (Always-On Auto-Cycling BG + Dual Hover Previews)
  document.querySelectorAll('.showcase-row').forEach((row) => {
    // Auto-cycle background continuously without hover (images only)
    const bgSlides = safeParseSlides(row.getAttribute('data-bg-slides')).filter(
      (src) => !isVideoFile(src)
    );
    const bgImg = row.querySelector('.bg-cycle');
    let bgIndex = 0;

    if (bgSlides.length > 1 && bgImg) {
      setInterval(() => {
        bgIndex = (bgIndex + 1) % bgSlides.length;
        bgImg.classList.add('fading');
        setTimeout(() => {
          bgImg.src = encodeURI(bgSlides[bgIndex]);
          bgImg.classList.remove('fading');
        }, 250);
      }, 4000);
    }

    // Cycle both preview boxes independently on row hover (images only)
    const previewBoxes = row.querySelectorAll('.dual-previews .preview-box');
    const slideLists = [
      safeParseSlides(row.getAttribute('data-slides-1')).filter((src) => !isVideoFile(src)),
      safeParseSlides(row.getAttribute('data-slides-2')).filter((src) => !isVideoFile(src)),
    ];
    const indices = [0, 0];
    let dualIntervals = [];

    row.addEventListener('mouseenter', () => {
      previewBoxes.forEach((box, idx) => {
        const list = slideLists[idx];
        const img = box.querySelector('img');
        if (!list || list.length <= 1 || !img) return;

        const id = setInterval(() => {
          indices[idx] = (indices[idx] + 1) % list.length;
          img.src = encodeURI(list[indices[idx]]);
        }, 3000);
        dualIntervals.push(id);
      });
    });

    row.addEventListener('mouseleave', () => {
      dualIntervals.forEach((id) => clearInterval(id));
      dualIntervals = [];

      previewBoxes.forEach((box, idx) => {
        indices[idx] = 0;
        const list = slideLists[idx];
        const img = box.querySelector('img');
        if (list && list.length > 0 && img) {
          img.src = encodeURI(list[0]);
        }
      });
    });
  });

  // 3. Modal Logic
  const modal = document.getElementById('game-modal');
  const modalClose = document.getElementById('modal-close');
  const modalTitle = document.getElementById('modal-title');
  const modalRole = document.getElementById('modal-role');
  const modalDetails = document.getElementById('modal-details');
  const modalGallery = document.getElementById('modal-gallery');
  const modalLink = document.getElementById('modal-link');

  function openModal(row, clickedBox = null) {
    const isShowcase = row.classList.contains('showcase-row');
    let slides = [];

    if (isShowcase) {
      const boxNum = clickedBox ? clickedBox.getAttribute('data-box') : null;
      const list1 = safeParseSlides(row.getAttribute('data-slides-1'));
      const list2 = safeParseSlides(row.getAttribute('data-slides-2'));

      if (boxNum === '1') {
        slides = list1;
      } else if (boxNum === '2') {
        slides = list2;
      } else {
        slides = [...list1, ...list2];
      }
    } else {
      slides = safeParseSlides(row.getAttribute('data-slides'));
    }

    const boxLabel = isShowcase
      ? clickedBox?.querySelector('.see-more-overlay')?.textContent?.trim()
      : null;

    modalTitle.textContent =
      boxLabel ||
      row.getAttribute('data-title') ||
      row.querySelector('.game-name, .showcase-top-banner h2')?.textContent ||
      '';
    modalRole.textContent = row.getAttribute('data-role') || '';
    modalDetails.textContent =
      row.getAttribute('data-details') || row.querySelector('.game-desc')?.textContent || '';

    modalLink.href = row.getAttribute('data-link') || '#';
    modalLink.style.display = isShowcase ? 'none' : 'inline-block';

    modalGallery.classList.toggle('adaptive-gallery', isShowcase);

modalGallery.innerHTML = slides
      .map((src) => {
        const safeUrl = encodeURI(src);
        if (isVideoFile(src)) {
          return `<video src="${safeUrl}" controls controlsList="nodownload" disablePictureInPicture playsinline preload="metadata"></video>`;
        }
        return `<img src="${safeUrl}" alt="Showcase Artwork" onerror="console.error('Failed to load:', this.src);" />`;
      })
      .join('');

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
  }

  function closeModal() {
    // Pause any playing videos when closing the modal
    modalGallery.querySelectorAll('video').forEach((vid) => vid.pause());

    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
  }

  document.querySelectorAll('.preview-box').forEach((box) => {
    box.addEventListener('click', (e) => {
      e.preventDefault();
      const parentRow = box.closest('.game-row');
      openModal(parentRow, box);
    });
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });

  // 4. Image & Video Right-Click & Drag Protection
  document.addEventListener('contextmenu', (e) => {
    if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') e.preventDefault();
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') e.preventDefault();
  });
});