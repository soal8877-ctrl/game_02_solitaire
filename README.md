# game_02_solitaire

Браузерная **Косынка** (Klondike): перетаскивание карт, сброс по тройке, двойной клик — на базу, счётчик ходов и таймер.

## Локальный запуск

Модули ES требуют HTTP-сервера (не открывайте `index.html` напрямую через `file://`):

```powershell
cd e:\Cursor\game_02_solitaire
npm run dev
```

Откройте в браузере: http://localhost:3000

Альтернатива — Vercel CLI:

```powershell
npx --yes vercel dev
```

## Деплой на Vercel

1. Залейте репозиторий на GitHub (или подключите папку через [Vercel](https://vercel.com)).
2. **Import Project** → выберите репозиторий.
3. Настройки сборки (подхватываются из `vercel.json`):
   - **Framework Preset:** Other
   - **Build Command:** пусто
   - **Output Directory:** корень проекта (`.`)
4. **Deploy**.

Статический сайт: `index.html`, `styles.css`, `js/` — без сборки.

Через CLI из папки проекта:

```powershell
cd e:\Cursor\game_02_solitaire
npx --yes vercel
```

Продакшен:

```powershell
npx --yes vercel --prod
```

## Правила

- На столбцы: чередование цветов, по убыванию ранга; пустой столбец — только король.
- На базу: одна масть, от туза до короля.
- Колода: по 3 карты; когда колода пуста — клик возвращает сброс в колоду.
- Победа: все 52 карты на базах.