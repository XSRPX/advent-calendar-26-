# Advent Calendar 2026

Статичный сайт адвент-календаря (HTML, CSS, JS, без сборки), публикуется через GitHub Pages.

- `index.html`, `styles.css`, `script.js` — страница, стили и логика (заставка, снег, 3D-наклон карточек, музыка).
- `assets/img` — фон и логотип, `assets/fonts` — шрифт Marcellus (OFL) для чисел.

## Музыка

П. И. Чайковский, «Вальс цветов» из балета «Щелкунчик» (1892). Исполняет оркестр Армии США (The U.S. Army Band), запись декабря 2019 года, DAR Constitution Hall, Вашингтон.

- Лицензия: общественное достояние (произведение правительства США; сама музыка тоже давно в общественном достоянии).
- Источник: https://commons.wikimedia.org/wiki/File:P.I._Tchaikovsky%27s_Waltz_of_the_Flowers_Performed_by_The_U.S._Army_Band,_c._2019.mp3
- Файл не лежит в репозитории, плеер берёт его напрямую с Wikimedia Commons. Чтобы заменить музыку, поменяйте `src` у `<audio id="music">` в `index.html`.
