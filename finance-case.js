const labels = [
  'Обложка издания', 'Содержание', 'Введение', 'Отношения с деньгами',
  'Ответственность за свои решения', 'Финансовые ошибки', 'Планы на будущее',
  'Постановка целей', 'Команда собирает пазл в форме лампочки',
  'Отношения с собой', 'Самооценка и капитал', 'Забота о себе',
  'Поддержка и общение', 'Как справляться со стрессом',
  'Финансовый профиль', 'Кредитный рейтинг', 'Улучшение кредитного рейтинга',
  'Планирование финансов', 'Доходы и расходы', 'Сбережения и инвестиции',
  'Способы экономить', 'Планирование наследства', 'Юридические документы',
  'Финансовые привычки', 'Формирование привычек', 'Двадцать пиктограмм с подписями',
  'Желания и потребности', 'Поддержка близких', 'Финансовые решения',
  'Установки', 'Сбережения и расходы', 'Три подруги обнимаются',
  'Образ мышления', 'Готовность к переменам', 'Обязательство',
  'Заключение', 'Устойчивость', 'Эмоции и отдых', 'Велосипедистка', 'Последняя страница'
];
const pages = labels.map((label, i) => [i + 1, label]);
const asset = n => './images/cases/finance/' + n + '.svg';
const title = 'The 5 Secrets of Financial Health and Wellness';
export const isFinance = project => project.title === title;

export function createFinanceCase(root) {
  function art(n, className, file = n) {
    const label = pages.find(([page]) => page === n)[1];
    return `<button type="button" class="${className}" data-fin-page="${n}" aria-label="Увеличить страницу ${n}. ${label}">
      <img src="${asset(file)}" alt="${label}" width="612" height="792" ${n === 1 ? '' : 'loading="lazy"'}>
    </button>`;
  }
  const cut = n => art(n, 'fin-cut fin-cut-' + n);
  const series = (numbers, style) => `<div class="fin-series ${style}">${numbers.map(n => art(n, 'fin-leaf')).join('')}</div>`;
  function strip(numbers) {
    return `<div class="fin-strip">
      <div class="fin-track">${numbers.map(n => art(n, 'fin-leaf')).join('')}</div>
      <div class="fin-controls"><button data-pan="-1" aria-label="Предыдущие страницы">←</button>
        <span>${numbers[0]} — ${numbers.at(-1)}</span><button data-pan="1" aria-label="Следующие страницы">→</button></div>
    </div>`;
  }
  // Coordinates use the original 612 × 792 pt artboard.
  function vignette(n, x, y, width, height) {
    const style = `aspect-ratio:${width}/${height};--size:${61200/width}%;--left:${-100*x/width}%;--top:${-100*y/height}%`;
    return `<div class="fin-vignette" style="${style}">${art(n, "fin-fragment", n === 39 ? "bike" : n)}</div>`;
  }
  let reader, index;
  function show(next) {
    index = (next + pages.length) % pages.length;
    const [page, label] = pages[index];
    const image = reader.querySelector('img');
    image.src = asset(page);
    image.alt = label;
    reader.querySelector('span').textContent = 'Стр. ' + page + ' / 40';
    const zoom = reader.querySelector('[data-zoom]');
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = '+';
    reader.scrollTo(0, 0);
  }
  function build() {
    root.innerHTML = `
      <section class="fin-intro">
        <h1 class="project-title" tabindex="-1" id="fin-title">${title}</h1>
        <div class="top-action"><button type="button" data-back>Назад</button></div>
        ${art(1,'fin-cover')}
        <a target="_blank" rel="noopener noreferrer">Открыть оригинал ↗</a>
      </section>
      ${art(1,'fin-cut fin-cut-1')}
      <section class="fin-chapter fin-1" aria-label="Глава 1">
        ${series([4,7,8], 'fin-asymmetric')}
        ${cut(9)}
      </section>
      <section class="fin-chapter fin-2" aria-label="Глава 2">
        ${series([10,11,12], 'fin-three')}
        ${series([13], 'fin-feature')}
        <div class="fin-portraits">
          ${vignette(13,49,294,149,160)}
          ${vignette(13,231,294,149,160)}
          ${vignette(13,415,294,149,160)}
        </div>
        ${series([14], 'fin-feature')}
      </section>
      <section class="fin-chapter fin-3" aria-label="Глава 3">
        <div class="fin-blue">${art(15,'fin-leaf')}${cut(16)}</div>
        ${series([17], 'fin-feature')}
      </section>
      <section class="fin-chapter fin-4" aria-label="Глава 4">
        ${strip([18,19,20,21,22,23])}
        ${cut(21)}
      </section>
      <section class="fin-chapter fin-5" aria-label="Глава 5">
        ${series([24,25,26], 'fin-asymmetric')}
      <button class="fin-icons" data-fin-page="26" aria-label="Пиктограммы с подписями на странице 26">
        <img loading="lazy" src="${asset('icons')}" width="300" height="240" alt="Двадцать пиктограмм о финансовых привычках">
      </button>
        ${strip([27,28,29,30,31,32,33,34])}
        ${cut(32)}
      </section>
      <section class="fin-chapter fin-end" aria-label="Заключение">
        ${series([37,38], 'fin-final-pair')}
        ${vignette(39,170,85,382,290)}
      </section>
      <button class="fin-all" data-fin-page="1">Все 40 страниц <span>↗</span></button>
      <footer><a target="_blank" rel="noopener noreferrer">Открыть оригинал ↗</a><button type="button" data-back>Назад</button></footer>
      <dialog class="fin-reader" aria-label="Все страницы издания">
        <div><button data-turn="-1" aria-label="Предыдущая страница">←</button><span aria-live="polite"></span><button data-turn="1" aria-label="Следующая страница">→</button><button data-zoom aria-label="Увеличение" aria-pressed="false">+</button><button data-dismiss>Закрыть</button></div>
        <img width="612" height="792" alt="">
      </dialog>`;
    reader = root.querySelector('dialog');
    reader.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    root.addEventListener('click', event => {
      const pan = event.target.closest('[data-pan]');
      if (pan) {
        const track = pan.closest('.fin-strip').querySelector('.fin-track');
        const end = track.scrollWidth - track.clientWidth;
        const direction = Number(pan.dataset.pan);
        const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
        const reset = direction > 0 ? track.scrollLeft >= end - 2 : track.scrollLeft <= 2;
        track.scrollTo({left: reset ? (direction > 0 ? 0 : end) : track.scrollLeft + step * direction});
        return;
      }
      const button = event.target.closest('[data-fin-page]');
      const turn = event.target.closest('[data-turn]');
      if (button) {
        show(pages.findIndex(([page]) => page === Number(button.dataset.finPage)));
        reader.showModal();
      } else if (turn) show(index + Number(turn.dataset.turn));
      else if (event.target.closest('[data-zoom]') || event.target.matches('.fin-reader img')) {
        const zoom = reader.querySelector('[data-zoom]');
        const image = reader.querySelector('img');
        const rect = image.getBoundingClientRect();
        const point = event.target === image;
        const x = point ? event.clientX - rect.left : reader.clientWidth / 2;
        const y = point ? event.clientY - rect.top : reader.scrollTop + reader.clientHeight / 2;
        const enlarge = zoom.getAttribute('aria-pressed') === 'false';
        zoom.setAttribute('aria-pressed', String(enlarge));
        zoom.textContent = enlarge ? '−' : '+';
        const scale = image.clientWidth / rect.width;
        reader.scrollBy(x * (scale - 1), y * (scale - 1));
      } else if (event.target === reader || event.target.closest('[data-dismiss]')) reader.close();
    });
  }
  return {
    open(project, focus) {
      if (!reader) build();
      root.querySelectorAll('a').forEach(a => { a.href = project.url; });
      root.hidden = false;
      root.scrollTop = 0;
      root.querySelectorAll('.fin-track').forEach(t => t.scrollTo({left:0, behavior:'instant'}));
      if (focus) root.querySelector('h1').focus({preventScroll:true});
    },
    close() {
      reader?.close();
      root.hidden = true;
    }
  };
}
