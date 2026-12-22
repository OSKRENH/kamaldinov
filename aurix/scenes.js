/* One numbered entry per stop on the vertical route. Within a stop, the
   alternative views always refer to the same object or printed project. */
window.AURIX = (() => {
  const view = (label, file, note, extra = {}) => ({ label, file, note, ...extra });
  const image = (label, name, note, extra) => view(label, 'studio/' + name, note, {kind:'object',vertical:'studio/'+name+'-v',...extra});
  const clip = (label, name, note, tone = 'paper', loop = false) =>
    view(label, 'motion/' + name, note, {kind:'motion', movie:true, tone, loop, vertical:'motion/'+name+'-v'});
  const book = (id, title, pages, opener, notes, pictures) => ({
    id, title, pages, opener, notes, pictures
  });
  const city = (id,title,format,alternate,second) => ({
    id:id+'-city', title, pictures:[
      view('В городе','city/'+id,'Визуализация размещения', {kind:'street', movie:true, loop:true, vertical:'city/'+id+'v', tone:'street'}),
      view('Макет','city/'+id+'-art','Исходный ролик, '+format, {kind:'art',movie:true,loop:true}),
      view('Адаптация','city/'+alternate,'Другой формат, '+second, {kind:'art',movie:true,loop:true})
    ]
  });
  const ad = (key, w, h) => view(w+' × '+h,'city/web-'+key,'ЛДМ. Вид на Малую Невку', {kind:'ad',format:'gif',w,h});
  return [
    {id:'film',title:'Буклет ЛДМ',pictures:[
      view('AURIX','motion/ldm-air','Сити-виллы ЛДМ. Буклет, 300 × 300 мм', {kind:'folio',vertical:'motion/ldm-air-v',tone:'paper',movie:true})
    ]},
    {id:'journal',title:'Ежедневники',pictures:[
      image('Серия','desk','Буква A выходит за край обложки'),
      image('Серебро','diary','Серебристая буква на фиолетовой обложке'),
      image('Сирень','lilac','Тот же рисунок в сиреневой краске'),
      clip('Фольга','foil','Рельеф букв под скользящим светом','ink')
    ]},
    book('ldm','Сити-виллы ЛДМ',[4,5,8,10,12,13,16,20,21,24,28,31],5,
      ['Знак AURIX','Панорама Малой Невки','Фасад','Интервью с архитектором','План виллы','Столовая','Кабинет','Гостиная','Кухня','Ванная','Кухня и столовая','Детали интерьера'],[
      clip('Разворот','turn','Буклет, 300 × 300 мм'),
      image('Обложка','ldm','Обложка в кальке со знаком AURIX'),
      clip('Тиснение','cloth-ldm','Белая фольга на переплётной ткани')
    ]),
    city('ldm','Билборд ЛДМ','1440 × 720','ldm-square','1920 × 1920'),
    book('mar','Мариинка Deluxe',[2,3,4,7,9,10,13,15,19,20,22,25],19,
      ['Знак AURIX','О доме','Виды и окружение','История места','Архитектура','Фасад','Вид из окна','Люстра','Английский сад','Двор','Квартиры','Планировки'],[
      image('Разворот','spread-mar','Английский сад. Буклет, 210 × 297 мм'),
      image('Обложка','mar','Калька и круглая наклейка'),
      image('Тиснение','cloth-mar','Название дома на тканевом переплёте',{kind:'macro'}),
      image('Наклейка','seal','Серебристый знак у края кальки',{kind:'macro'})
    ]),
    city('mar','Ситиформат «Мариинка»','404 × 720','mar-wide','1440 × 720'),
    book('omega','Резиденция Омега',[2,3,5,6,7,8,10,12,14,19,36,71],14,
      ['Знак AURIX','О доме','Вход в резиденцию','Генеральный план','Гранд-лобби','Второй этаж','Четвёртый, шестой и восьмой этажи','Пентхаусы','План квартиры на втором этаже','Третий этаж','Восьмой этаж','Пентхаус'],[
      image('Разворот','spread-omega','Планировочный альбом, 300 × 300 мм'),
      image('Обложка','omega','Квадратный альбом в кальке'),
      image('Тиснение','cloth-omega','Знак и название на тканевом переплёте',{kind:'macro'}),
      view('Фасад','books/omega-05','Вход в резиденцию. Страницы 8–9',{kind:'art',spread:5})
    ]),
    city('omega','Медиафасад «Омега»','3264 × 864','omega-wide','1984 × 992'),
    {id:'digital',title:'Интернет-баннеры',pictures:[
      ad('wide',970,250),ad('high',300,600),ad('small',300,250),ad('thin',160,600),ad('medium',300,500),ad('block',240,400)
    ]},
    {id:'pens',title:'Ручки',pictures:[
      clip('Гравировка','chrome','Гравировка на полированном металле','ink'),
      image('Хром','pen','Металлическая ручка с зажимом'),
      image('Перьевая','fountain','Перьевая ручка со съёмным колпачком'),
      image('Перо','nib','Металлическое перо крупным планом',{kind:'macro',tone:'ink'}),
      image('Чёрная','ballpoint','Чёрный корпус и светлая гравировка'),
      image('Накатка','knurl','Ромбический рельеф на корпусе',{kind:'macro',tone:'ink'})
    ]},
    {id:'cards',title:'Кардхолдер',pictures:[
      clip('Кожа','case','Фрагмент буквы A у края кармана','leather'),
      image('Футляр','leather','Кардхолдер в коробке с узорной бумагой'),
    ]},
    {id:'gifts',title:'Подарочная серия',pictures:[
      image('Бокалы','pair','Парный набор в фирменной коробке'),
      image('Стаканы','glass','Переход от квадратного дна к круглой кромке'),
      image('Знак','heel','Матовая буква на дне стакана',{kind:'macro'}),
      image('Пакет','package','Ленточные ручки и контрастная подкладка'),
      image('Аккумулятор','power','Магнитное крепление на корпусе телефона')
    ]},
    {id:'umbrella',title:'Зонт-трость',pictures:[
      image('Купол','rain','Знак и логотип на противоположных клиньях'),
      image('В сложенном виде','umbrella','Рукоять и металлический наконечник'),
      image('Рукоять','crook','Изгиб ореховой рукояти и три кольца',{kind:'macro'})
    ]},
    {id:'flags',title:'Флаги',pictures:[
      image('Серия','flags','Логотип, слоган и название дома'),
      image('AURIX','flag','Логотип на сиреневом полотне'),
      image('Discover Stars','flag-discover','Фирменная фраза'),
      image('Мариинка','flag-mar','Знак жилого дома')
    ]},
    {id:'end',title:'AURIX',pictures:[
      clip('Ткань','silk','Издания, наружная реклама и предметы','ink',true)
    ]}
  ];
})();
