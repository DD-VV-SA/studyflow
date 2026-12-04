// 7 ручных сценариев ЛР7 (шаг 3.5) в настоящем браузере + скриншоты в docs/reviews/img/.
// Нужны: запущенные бэкенд (порт 8000) и фронтенд (порт 5173), данные из scripts/seed_demo.py,
// npm-пакет playwright. Запуск из корня проекта (Linux/macOS/WSL): node scripts/manual-scenarios.cjs
// Сценарий 6 останавливает и снова запускает бэкенд: PYTHON — путь к python из .venv.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs/reviews/img') + '/';
const PYTHON = process.env.PYTHON || '.venv/bin/python';
const results = [];
const ok = (n, name, passed, note) => { results.push({ n, name, passed, note }); console.log(`${passed ? 'OK  ' : 'FAIL'} ${n}. ${name} — ${note}`); };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  const rows = () => page.locator('tbody tr').count();
  const shot = (name) => page.screenshot({ path: OUT + name });

  // 1. Список открывается и показывает данные из БД
  await page.goto('http://localhost:5173/');
  await page.waitForSelector('tbody tr');
  ok(1, 'Список задач', (await rows()) === 20 && (await page.getByText('Показано 1–20 из 25').isVisible()), `строк ${await rows()}, «Показано 1–20 из 25»`);
  await shot('01-list.png');
  await page.getByRole('button', { name: 'Вперёд →' }).click();
  await page.waitForSelector('text=Показано 21–25 из 25');

  // 2. Фильтры по дисциплине и статусу
  await page.getByLabel('Дисциплина').selectOption({ label: 'Базы данных' });
  await page.waitForSelector('text=Показано 1–4 из 4');
  await page.getByLabel('Статус').selectOption('in_progress');
  await page.waitForSelector('text=Показано 1–1 из 1');
  const onlyOne = (await rows()) === 1 && (await page.getByText('Лабораторная 2: нормализация').isVisible());
  await shot('02-filters.png');
  await page.getByLabel('Статус').selectOption('done');
  await page.waitForSelector('text=Ничего не найдено');
  ok(2, 'Фильтры', onlyOne, 'дисциплина → 4 задачи, + статус «В работе» → 1; пустой результат → «Ничего не найдено»');
  await shot('02b-nothing-found.png');
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await page.waitForSelector('text=Показано 1–20 из 25');

  // 3. Создание: пустое название → ошибка; валидное → задача в списке
  await page.getByRole('button', { name: '+ Добавить задачу' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: 'Сохранить' }).click();
  const emptyError = await page.getByText('Введите название').isVisible();
  const focused = await page.evaluate(() => document.activeElement?.closest('.field')?.querySelector('label')?.textContent);
  await shot('03-create-validation.png');
  await dlg.getByLabel(/Название/).fill('Подготовка к экзамену');
  await dlg.getByLabel(/Дисциплина/).selectOption({ label: 'История' });
  await dlg.getByLabel('Срок').fill('2026-12-05T10:00');
  await dlg.getByRole('button', { name: 'Сохранить' }).click();
  await page.waitForSelector('text=Показано 1–20 из 26');
  const created = await page.getByText('Подготовка к экзамену').isVisible();
  ok(3, 'Создание', emptyError && created, `ошибка «Введите название», фокус на поле «${(focused || '').trim()}»; после сохранения задача в списке, всего 26`);
  await shot('03b-created.png');

  // 4. Редактирование сохраняется после перезагрузки
  await page.getByRole('button', { name: 'Изменить «Подготовка к экзамену»' }).click();
  await dlg.getByLabel(/Название/).fill('Подготовка к экзамену по истории');
  await dlg.getByLabel('Статус').selectOption('in_progress');
  await dlg.getByRole('button', { name: 'Сохранить' }).click();
  await page.waitForSelector('text=Подготовка к экзамену по истории');
  await page.reload();
  await page.waitForSelector('tbody tr');
  const row = page.locator('tr', { hasText: 'Подготовка к экзамену по истории' });
  const persisted = (await row.count()) === 1 && (await row.getByText('В работе').isVisible());
  ok(4, 'Редактирование', persisted, 'новое название и статус «В работе» видны после перезагрузки страницы');
  await shot('04-edited.png');

  // 5. Удаление с подтверждением
  await page.getByRole('button', { name: 'Удалить «Подготовка к экзамену по истории»' }).click();
  await shot('05-delete-confirm.png');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click();
  await page.waitForSelector('text=Показано 1–20 из 25');
  ok(5, 'Удаление', (await page.getByText('Подготовка к экзамену по истории').count()) === 0, 'после подтверждения задача исчезла, всего снова 25');

  // 6. Ошибка сети: бэкенд остановлен → ErrorState → «Повторить»
  execSync("pkill -f '[u]vicorn backend.main:app' || true");
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForSelector('text=Нет связи с сервером');
  await shot('06-network-error.png');
  execSync(`cd ${ROOT} && (nohup ${PYTHON} -m uvicorn backend.main:app --port 8000 > /tmp/api.log 2>&1 &)`);
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Повторить' }).first().click();
  await page.waitForSelector('tbody tr');
  ok(6, 'Ошибка сети', true, '«Нет связи с сервером» + «Повторить»; после запуска бэкенда «Повторить» загрузила список');

  // сводка и дисциплины — заодно
  await page.getByRole('button', { name: 'Сводка' }).click();
  await page.waitForSelector('text=Ближайшие сроки');
  await shot('08-summary.png');
  await page.getByRole('button', { name: 'Дисциплины' }).click();
  await page.waitForSelector('text=Машинное обучение');
  await page.getByRole('button', { name: 'Удалить «Базы данных»' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click();
  await page.waitForSelector('text=Нельзя удалить дисциплину, пока у неё есть задачи');
  await shot('09-course-has-tasks.png');
  await page.keyboard.press('Escape');

  // 7. Пустое состояние: удаляем все задачи
  execSync(`cd ${ROOT} && ${PYTHON} -c "
import httpx
c = httpx.Client(base_url='http://localhost:8000')
for t in c.get('/api/tasks', params={'limit': 100}).json(): c.delete('/api/tasks/' + t['id'])
"`);
  await page.getByRole('button', { name: 'Задачи' }).click();
  await page.waitForSelector('text=Задач пока нет');
  const emptyOk = await page.getByRole('button', { name: 'Добавить задачу', exact: true }).isVisible();
  ok(7, 'Пустое состояние', emptyOk, '«Задач пока нет» и кнопка «Добавить задачу»');
  await shot('07-empty.png');

  console.log('Ошибки в консоли браузера:', consoleErrors.filter((e) => !e.includes('Failed to fetch') && !e.includes('ERR_CONNECTION_REFUSED')));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
