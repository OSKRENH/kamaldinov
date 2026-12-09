// AI infographic case laid out on the homepage grid: case information in the
// left column, chapters where the homepage menu sits, and one large image
// window in the same place as the homepage gallery.
export function createInfographicCase(root, template, motion) {
  let built = false;
  let slides = [];
  let chapterLinks = [];
  let index = -1;
  let animations = [];
  let text;
  let chapterName;
  let counterWindow;
  let windowEl;
  let cursor;

  function build() {
    if (built) return;
    built = true;
    root.append(template.content.cloneNode(true));
    text = root.querySelector('.ig-text');
    chapterName = root.querySelector('.ig-chapter-name');
    counterWindow = root.querySelector('.ig-counter-window');
    windowEl = root.querySelector('.ig-window');
    cursor = root.querySelector('.ig-cursor');
    slides = [...root.querySelectorAll('.ig-slide')];
    root.querySelector('.ig-counter-total').textContent = String(slides.length).padStart(2, '0');

    const nav = root.querySelector('.ig-chapters');
    chapterLinks = slides.map((slide, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = slide.dataset.title;
      button.addEventListener('click', () => show(i, i < index ? -1 : 1));
      return button;
    });
    nav.replaceChildren(...chapterLinks);

    windowEl.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      const box = windowEl.getBoundingClientRect();
      step(event.clientX < box.left + box.width * .35 ? -1 : 1);
    });
    windowEl.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const box = windowEl.getBoundingClientRect();
      const overButton = Boolean(event.target.closest('button'));
      windowEl.toggleAttribute('data-hover', !overButton);
      cursor.style.left = (event.clientX - box.left) + 'px';
      cursor.style.top = (event.clientY - box.top) + 'px';
      cursor.textContent = event.clientX < box.left + box.width * .35 ? '←' : '→';
    });
    windowEl.addEventListener('pointerleave', () => windowEl.removeAttribute('data-hover'));

    let touch = null;
    windowEl.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') touch = { x: event.clientX, y: event.clientY };
    });
    windowEl.addEventListener('pointerup', (event) => {
      if (!touch) return;
      const dx = event.clientX - touch.x;
      const dy = event.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        windowEl.dataset.swiped = '';
        step(dx < 0 ? 1 : -1);
      }
    });
    windowEl.addEventListener('click', (event) => {
      if (windowEl.hasAttribute('data-swiped')) {
        event.stopImmediatePropagation();
        windowEl.removeAttribute('data-swiped');
      }
    }, true);

    const concepts = root.querySelector('.ig-concepts');
    const conceptText = (button) => {
      for (const item of concepts.querySelectorAll('button')) {
        item.setAttribute('aria-pressed', String(item === button));
      }
      setText(button
        ? button.querySelector('span').textContent + ' — ' + button.dataset.description
        : slides[index].dataset.text);
    };
    concepts.addEventListener('pointerover', (event) => {
      const button = event.target.closest('button');
      if (button) conceptText(button);
    });
    concepts.addEventListener('pointerleave', () => conceptText(null));
    concepts.addEventListener('focusin', (event) => conceptText(event.target.closest('button')));
    concepts.addEventListener('focusout', () => queueMicrotask(() => {
      if (!concepts.contains(document.activeElement)) conceptText(null);
    }));
    concepts.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button) conceptText(button);
    });
  }

  function load(slide) {
    for (const image of slide.querySelectorAll('img[data-src]')) {
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
    }
    if (!slide.style.getPropertyValue('--preview')) {
      const source = slide.querySelector('img')?.getAttribute('src');
      if (source) slide.style.setProperty('--preview', 'url(' + JSON.stringify(source) + ')');
    }
  }

  function setText(copy) {
    text.replaceChildren(...copy.split('\n').map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    }));
  }

  function cancel() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    for (const slide of slides) slide.classList.remove('is-outgoing');
  }

  function rollCounter(value, direction, animate) {
    const next = document.createElement('span');
    next.textContent = String(value + 1).padStart(2, '0');
    const previous = counterWindow.lastElementChild;
    if (!animate || !previous) {
      counterWindow.replaceChildren(next);
      return;
    }
    counterWindow.replaceChildren(previous, next);
    const timing = { duration: 450, easing: 'cubic-bezier(.2, .85, .22, 1)', fill: 'both' };
    previous.animate([
      { transform: 'translateY(0)', opacity: 1 },
      { transform: `translateY(${-100 * direction}%)`, opacity: .12 },
    ], timing);
    next.animate([
      { transform: `translateY(${100 * direction}%)`, opacity: .12 },
      { transform: 'translateY(0)', opacity: 1 },
    ], timing).finished.then(() => {
      if (next.isConnected) counterWindow.replaceChildren(next);
    }).catch(() => {});
  }

  function show(next, direction = 1, immediate = false) {
    if (next === index) return;
    cancel();
    const previous = slides[index];
    const slide = slides[next];
    index = next;
    load(slide);
    load(slides[(next + 1) % slides.length]);

    chapterLinks.forEach((button, i) => {
      if (i === next) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    chapterName.textContent = slide.dataset.title;
    setText(slide.dataset.text);
    for (const button of root.querySelectorAll('.ig-concepts button')) button.setAttribute('aria-pressed', 'false');

    const animate = !immediate && previous && !motion.matches;
    rollCounter(next, direction, animate);
    for (const item of slides) {
      item.classList.toggle('is-current', item === slide);
      item.setAttribute('aria-hidden', String(item !== slide));
      item.inert = item !== slide;
    }
    if (!animate) return;

    previous.classList.add('is-outgoing');
    const duration = 820;
    const easing = 'cubic-bezier(.2, .82, .2, 1)';
    const curtain = slide.animate([
      { clipPath: direction < 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' },
      { clipPath: 'inset(0 0 0 0)' },
    ], { duration, easing, fill: 'both' });
    animations.push(curtain);
    const arriving = slide.querySelector(':scope > img, :scope > div');
    if (arriving) animations.push(arriving.animate([
      { transform: 'scale(1.055)', opacity: .72 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: duration + 70, easing, fill: 'both' }));
    const departing = previous.querySelector(':scope > img, :scope > div');
    if (departing) animations.push(departing.animate([
      { transform: 'translateX(0) scale(1)', opacity: 1 },
      { transform: `translateX(${direction < 0 ? '2%' : '-2%'}) scale(.975)`, opacity: .78 },
    ], { duration, easing, fill: 'both' }));
    curtain.finished.then(() => {
      if (slides[index] === slide) cancel();
    }).catch(() => {});
  }

  function step(direction) {
    if (!slides.length) return;
    show((index + direction + slides.length) % slides.length, direction);
  }

  return {
    open(project, moveFocus) {
      build();
      root.hidden = false;
      const cover = project.cover || './images/drive/ai-and-big-data-clean.webp';
      const coverSlide = slides[0];
      const coverImage = coverSlide.querySelector('img');
      if (coverImage.getAttribute('src') !== cover) {
        coverImage.src = cover;
        coverSlide.style.setProperty('--preview', 'url(' + JSON.stringify(cover) + ')');
      }
      const source = root.querySelector('.ig-source');
      if (project.url) source.href = project.url;
      source.hidden = !project.url;
      index = -1;
      show(0, 1, true);
      root.removeAttribute('data-entered');
      void root.offsetWidth;
      root.setAttribute('data-entered', '');
      if (moveFocus) root.querySelector('h1').focus({ preventScroll: true });
    },
    close() {
      root.hidden = true;
      if (built) cancel();
    },
    step,
  };
}
