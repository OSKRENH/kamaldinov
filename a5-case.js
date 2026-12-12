import { logoPaths, construction, clearSpacePaths, clearSpaceGuides } from './a5-geometry.js?v=2';
const palette = [
  ['Основной', '#C3BCB4', '400 C', '26 22 27 4', '195 188 180', '#262321'],
  ['Вторичный', '#746661', '410 C', '47 47 47 35', '116 102 97', '#fff'],
  ['Акцентный', '#B68150', '729 C', '24 48 70 14', '182 129 80', '#211c17'],
  ['Нейтральный', '#E5E1E6', '663 C', '12 11 8 0', '229 225 230', '#262321'],
  ['Комплементарный', '#B0BFBC', '5517 C', '36 17 26 2', '176 191 188', '#262321'],
];
const pageLabels = [
  'Обложка', 'Содержание', 'Вступление', 'Построение знака', 'Охранное поле',
  'Цветовая палитра', 'Типографика', 'Визитная карточка', 'Сетка визитки', 'Официальный бланк',
  'Сетка бланка', 'Рекламный щит', 'Сетка щита', 'Режимная таблица', 'Сетка таблицы', 'Брошюра', 'Бейдж',
];
const pageNumber = (number) => String(number).padStart(2, '0');
const asset = (name) => new URL('./images/brandbooks/a5/' + name + '.webp', import.meta.url).href;
const paths = (items) => items.map((d) => `<path d="${d}"/>`).join('');
const logo = paths(logoPaths);

export function isA5(project) {
  return project?.category === 'identity' && project.subcategory === 'Брендбуки' &&
    /\/images\/brandbooks\/a5\/01\.webp$/.test(project.cover);
}

// Coordinates use a 550-unit-wide copy of the brandbook page.
function crop(n, x, y, w, h) {
  return `<span class="a5-crop" style="aspect-ratio:${w}/${h}">
    <img loading="lazy" alt="${pageLabels[n-1]}" src="${asset(pageNumber(n))}"
      style="width:${55000/w}%;left:${-100*x/w}%;top:${-100*y/h}%">
  </span>`;
}

function photo(n, ...box) {
  return `<button data-sheet="${n}">${crop(n, ...box)}</button>`;
}

function layout() {
  return `<div class="a5-hero">
    <svg viewBox="246 83 396 264" aria-label="Знак A5" role="img">
      <path class="a5-plane" fill="#746661" d="M-6000 10105L6800 -9895H15000V10105Z"/>
      <g fill="#fff">${logo}</g>
    </svg>
    <h1 class="project-title" tabindex="-1">A5</h1>
    <div class="top-action"><button type="button" data-back>Назад</button></div>
    <div class="a5-line"><span>Фирменный стиль</span><button data-sheet="1">Брендбук ↗</button></div>
  </div>
  <div class="a5-drawing" data-mode="lines">
    <svg viewBox="115 -22 660 480" role="img" aria-label="Геометрия знака A5">
      <g fill="#746661">${logo}</g>
      <path class="a5-lines" d="${construction}"/>
      <g class="a5-space" transform="translate(-981.7 -68.4) scale(2.111)" fill="#e5e1e6">
        ${paths(clearSpacePaths.slice(0,4))}<path d="${clearSpaceGuides}"/>
      </g>
    </svg>
    <div class="a5-line" role="group" aria-label="Геометрия знака">
      <button data-mode="lines" aria-pressed="true">Построение</button>
      <button data-mode="plain" aria-pressed="false">Знак</button>
      <button data-mode="space" aria-pressed="false">Охранное поле</button>
    </div>
  </div>
  <div class="a5-cards">
    ${crop(8,144,1,405,220)}${crop(9,144,1,405,220)}
    <div class="a5-line"><span>90 × 50 мм</span><button aria-pressed="false" data-grid>Показать сетку</button></div>
  </div>
  <div class="a5-palette" role="group" aria-label="Фирменные цвета">
    ${palette.map(([title,hex,pms,cmyk,rgb,ink],i)=>`
      <button style="background:${hex};color:${ink}" aria-pressed="${!i}">
        <span>${title}</span>
        <svg aria-hidden="true" viewBox="246 83 396 264" fill="white">${logo}</svg>
        <span class="a5-data">Pantone ${pms}<br>CMYK ${cmyk}<br>RGB ${rgb}</span>
        <span>${hex}</span>
      </button>`).join('')}
  </div>
  <div class="a5-type">
    <div class="a5-line"><span>Onest</span><div role="group" aria-label="Начертание">
      <button data-font="400" aria-pressed="false">Regular</button>
      <button data-font="500" aria-pressed="true">Medium</button>
    </div></div>
    <textarea id="a5-copy" rows="2" maxlength="70" spellcheck="false" aria-label="Введите свой текст" placeholder="Ваш текст">Управление комфортом</textarea>
    <div class="a5-line"><label for="a5-copy">Изменить текст ↗</label><span>0123456789</span></div>
  </div>
  <div class="a5-street">${photo(12,104,0,390,271)}</div>
  <div class="a5-pair">${photo(14,101,0,294,286)}${photo(17,57,0,294,286)}</div>
  <div class="a5-pair">${photo(10,101,0,294,286)}${photo(16,101,0,294,286)}</div>
  <footer>
    <div class="a5-line"><button data-sheet="1">Брендбук ↗</button><span>01 — 17</span></div>
    <div class="a5-index">${pageLabels.map((title,i)=>`<button data-sheet="${i+1}" aria-label="${i+1}. ${title}">
      <img width="1900" height="1344" loading="lazy" src="${asset(pageNumber(i+1))}" alt="">
    </button>`).join('')}</div>
    <div class="a5-line"><button data-up>Наверх ↑</button><button data-back>Назад</button></div>
  </footer>`;
}

export function createA5Case(root) {
  const dialog = document.querySelector('#a5-zoom');
  const img = dialog.querySelector('img');
  const size = dialog.querySelector('[data-a5-size]');
  let current = 1;
  function show(n) {
    current = Math.max(1, Math.min(n, pageLabels.length));
    img.src = asset(pageNumber(current));
    img.alt = pageLabels[current-1];
    dialog.querySelector('output').textContent = pageNumber(current) + ' / ' + pageLabels.length;
    for (const b of dialog.querySelectorAll('[data-a5-zoom]')) {
      const next = current + Number(b.dataset.a5Zoom);
      b.disabled = next < 1 || next > pageLabels.length;
    }
    dialog.scrollTo(0,0);
  }
  function zoom(full) {
    dialog.toggleAttribute('data-full-size', full);
    size.setAttribute('aria-pressed', String(full));
    size.textContent = full ? 'Вписать' : '100%';
    dialog.scrollTo(0,0);
  }
  dialog.addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key) && !dialog.hasAttribute('data-full-size')) {
      e.preventDefault();
      show(current + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('click', e => {
    if (e.target.dataset.a5Zoom) show(current + Number(e.target.dataset.a5Zoom));
    if (e.target === size || e.target === img) zoom(!dialog.hasAttribute('data-full-size'));
  });
  let touch;
  dialog.addEventListener('touchstart', e => { touch = e.touches.length === 1 && e.touches[0]; });
  dialog.addEventListener('touchend', e => {
    if (!touch || dialog.hasAttribute('data-full-size')) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy)*2)) show(current - Math.sign(dx));
    touch = null;
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sheet) {
      zoom(false);
      show(Number(b.dataset.sheet));
      dialog.showModal();
    }
    if (b.hasAttribute('data-up')) {
      root.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      root.querySelector('h1').focus({preventScroll:true});
    }
    if (b.hasAttribute('data-grid')) {
      const on = b.closest('.a5-cards').toggleAttribute('data-grid');
      b.setAttribute('aria-pressed',String(on));
      b.textContent = on ? 'Скрыть сетку' : 'Показать сетку';
    }
    if (b.parentElement.matches('[role="group"]')) {
      for (const item of b.parentElement.children) item.setAttribute('aria-pressed', String(item === b));
      if (b.dataset.mode) b.closest('.a5-drawing').dataset.mode = b.dataset.mode;
      if (b.dataset.font) root.querySelector('textarea').style.fontWeight = b.dataset.font;
    }
  });
  return {
    dialog,
    open(focus) {
      if (!root.hidden) return;
      if (!root.firstElementChild) root.innerHTML = layout();
      root.hidden = false;
      root.scrollTop = 0;
      if (focus) root.querySelector('h1').focus({preventScroll:true});
    },
    close() {
      if (dialog.open) dialog.close();
      root.hidden = true;
    },
  };
}
