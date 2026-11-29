document.querySelectorAll('.player-trigger').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const frame = trigger.parentElement;
    const label = trigger.getAttribute('aria-label');
    const fallback = document.createElement('a');
    fallback.className = 'player-fallback';
    fallback.href = trigger.href;
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';

    if (trigger.dataset.player === 'local') {
      const video = document.createElement('video');
      video.setAttribute('aria-label', label);
      video.controls = true;
      video.playsInline = true;
      video.tabIndex = 0;
      video.poster = trigger.querySelector('img').src;
      video.addEventListener('error', () => {
        const hadFocus = document.activeElement === video;
        video.replaceWith(trigger);
        fallback.textContent = 'Открыть видео отдельной вкладкой';
        frame.after(fallback);
        if (hadFocus) trigger.focus({ preventScroll: true });
      }, { once: true });
      video.src = trigger.href;
      fallback.remove();
      trigger.replaceWith(video);
      video.focus({ preventScroll: true });
      video.play().catch(() => {
        // Native controls stay available if the browser blocks automatic playback.
      });
      return;
    }

    const original = new URL(trigger.href);
    const id = original.pathname.split('/').filter(Boolean).at(-1);
    const embed = new URL(`/play/embed/${id}/`, original.origin);
    embed.search = original.search;
    embed.searchParams.set('autoplay', '1');

    const iframe = document.createElement('iframe');
    iframe.title = label;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.src = embed.href;

    fallback.textContent = 'Смотреть на RUTUBE';
    trigger.hidden = true;
    frame.append(iframe);
    frame.after(fallback);
    fallback.focus({ preventScroll: true });
  });
});

const viewer = document.querySelector('.viewer');
const viewerImage = viewer.querySelector('.viewer-image');
const viewerStatus = viewer.querySelector('.viewer-status');
let selectedPhoto;

document.querySelectorAll('.photo').forEach((photo) => {
  photo.addEventListener('click', (event) => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectedPhoto = photo;
    viewerStatus.textContent = 'Загрузка изображения…';
    viewerImage.alt = photo.querySelector('img').alt;
    viewerImage.src = photo.href;
    viewer.showModal();
  });
});

viewerImage.addEventListener('load', () => {
  viewerStatus.textContent = '';
});

viewerImage.addEventListener('error', () => {
  viewerImage.removeAttribute('src');
  viewerStatus.textContent = 'Изображение не загрузилось. Закройте просмотр и попробуйте снова.';
});

viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});

viewer.addEventListener('close', () => {
  viewerImage.removeAttribute('src');
  selectedPhoto.focus({ preventScroll: true });
});

document.querySelectorAll('.process').forEach((process) => {
  process.addEventListener('toggle', () => {
    if (process.open) return;

    // Removing the embedded player stops its sound while the process is hidden.
    const iframe = process.querySelector('iframe');
    if (!iframe) return;

    const frame = iframe.parentElement;
    frame.querySelector('.player-trigger').hidden = false;
    frame.nextElementSibling.remove();
    iframe.remove();
  });
});
