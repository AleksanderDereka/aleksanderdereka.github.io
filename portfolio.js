document.querySelectorAll('[data-player="local"]').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const frame = trigger.parentElement;
    const video = document.createElement('video');
    video.setAttribute('aria-label', trigger.getAttribute('aria-label'));
    video.controls = true;
    video.playsInline = true;
    video.tabIndex = 0;
    video.poster = trigger.querySelector('img').src;
    video.addEventListener('error', () => {
      const hadFocus = document.activeElement === video;
      const fallback = document.createElement('a');
      fallback.className = 'player-fallback';
      fallback.href = trigger.href;
      fallback.target = '_blank';
      fallback.rel = 'noopener noreferrer';
      fallback.textContent = 'Открыть видео в отдельной вкладке';
      video.replaceWith(trigger);
      frame.after(fallback);
      if (hadFocus) trigger.focus({ preventScroll: true });
    }, { once: true });

    video.src = trigger.href;
    const previousFallback = frame.nextElementSibling;
    if (previousFallback?.matches('.player-fallback')) previousFallback.remove();
    trigger.replaceWith(video);
    video.focus({ preventScroll: true });
    video.play().catch(() => {
      // Native controls stay available if the browser blocks automatic playback.
    });
  });
});

document.querySelectorAll('[data-rutube]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const frame = trigger.parentElement;
    const original = new URL(trigger.dataset.rutube);
    const id = original.pathname.split('/').filter(Boolean).at(-1);
    const embed = new URL(`/play/embed/${id}/`, original.origin);
    embed.search = original.search;
    embed.searchParams.set('autoplay', 'true');
    embed.searchParams.set('skinColor', 'e31f26');

    const iframe = document.createElement('iframe');
    iframe.title = trigger.getAttribute('aria-label');
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');

    const status = document.createElement('div');
    const message = document.createElement('p');
    status.className = 'player-status';
    message.setAttribute('role', 'status');
    status.append(message);
    message.textContent = 'Загрузка видео…';

    const listeners = new AbortController();
    const timer = window.setTimeout(showFallback, 12000);

    function showFallback() {
      window.clearTimeout(timer);
      status.hidden = false;
      message.textContent = 'Встроенное видео не загрузилось.';
      if (status.querySelector('a')) return;

      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'player-fallback';
      retry.textContent = 'Повторить загрузку';
      retry.addEventListener('click', () => {
        resetPlayer();
        trigger.click();
      });

      const fallback = document.createElement('a');
      fallback.className = 'player-fallback';
      fallback.href = original.href;
      fallback.target = '_blank';
      fallback.rel = 'noopener noreferrer';
      fallback.textContent = 'Открыть оригинал на RUTUBE';
      status.append(retry, fallback);
    }

    function resetPlayer() {
      window.clearTimeout(timer);
      listeners.abort();
      iframe.remove();
      status.remove();
      trigger.hidden = false;
    }

    window.addEventListener('message', (event) => {
      if (event.origin !== embed.origin || event.source !== iframe.contentWindow) return;

      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }

      if (data?.type === 'player:ready') {
        window.clearTimeout(timer);
        status.hidden = true;
        iframe.contentWindow.postMessage(JSON.stringify({ type: 'player:play', data: {} }), embed.origin);
      } else if (data?.type === 'player:error') {
        showFallback();
      }
    }, { signal: listeners.signal });

    const process = trigger.closest('details');
    process?.addEventListener('toggle', () => {
      if (!process.open) resetPlayer();
    }, { signal: listeners.signal });

    iframe.src = embed.href;
    frame.append(iframe, status);
    trigger.hidden = true;
    iframe.focus({ preventScroll: true });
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
