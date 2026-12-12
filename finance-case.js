const pages = [
  [1, 'Обложка издания'],
  [4, 'Отношения с деньгами'], [9, 'Команда собирает пазл в форме лампочки'],
  [10, 'Отношения с собой'], [13, 'Поддержка и общение'],
  [15, 'Финансовый профиль'], [16, 'Девушка с ноутбуком за рабочим столом'],
  [18, 'Планирование финансов'], [21, 'Иллюстрации к советам о сбережениях'],
  [24, 'Финансовые привычки'], [26, 'Двадцать пиктограмм с подписями'],
  [32, 'Три подруги обнимаются']
];
const asset = n => './images/cases/finance/' + n + '.svg';
const title = 'The 5 Secrets of Financial Health and Wellness';
export const isFinance = project => project.title === title;

export function createFinanceCase(root) {
  function art(n, className) {
    const label = pages.find(([page]) => page === n)[1];
    return `<button type="button" class="${className}" data-fin-page="${n}" aria-label="Увеличить страницу ${n}. ${label}">
      <img src="${asset(n)}" alt="${label}" width="612" height="792" ${n === 1 ? '' : 'loading="lazy"'}>
    </button>`;
  }
  function chapter(number, page, detail) {
    return `<section class="fin-chapter fin-${number}" aria-label="Глава ${number}">
      <div class="fin-stage">${art(page,'fin-page')}</div>
      ${art(detail,'fin-cut fin-cut-' + detail)}
    </section>`;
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
      ${chapter(1,4,9)}
      ${chapter(2,10,13)}
      ${chapter(3,15,16)}
      ${chapter(4,18,21)}
      ${chapter(5,24,26)}
      <button class="fin-icons" data-fin-page="26" aria-label="Пиктограммы с подписями на странице 26">
        <img loading="lazy" src="${asset('icons')}" width="300" height="240" alt="Двадцать пиктограмм о финансовых привычках">
      </button>
      ${art(32,'fin-cut fin-cut-32')}
      <footer><a target="_blank" rel="noopener noreferrer">Открыть оригинал ↗</a><button type="button" data-back>Назад</button></footer>
      <dialog class="fin-reader" aria-label="Выбранные страницы издания">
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
      if (focus) root.querySelector('h1').focus({preventScroll:true});
    },
    close() {
      reader?.close();
      root.hidden = true;
    }
  };
}
