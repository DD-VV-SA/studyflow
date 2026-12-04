// Проверка контраста пар «текст / фон» из дизайн-токенов по WCAG AA (ЛР № 7, шаг 1.2).
// Запуск из корня проекта: node scripts/contrast-check.mjs
// Текст — минимум 4.5:1, рамки полей и другие нетекстовые элементы — минимум 3:1 (WCAG 1.4.11).
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../frontend/src/styles/tokens.css', import.meta.url), 'utf8')
const tokens = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))

// [передний план, фон, минимальный контраст, где используется]
const pairs = [
  ['color-text', 'color-surface', 4.5, 'основной текст'],
  ['color-text', 'color-background', 4.5, 'текст на фоне страницы'],
  ['color-text-muted', 'color-surface', 4.5, 'подсказки под полями'],
  ['color-text-muted', 'color-background', 4.5, 'подписи на фоне страницы'],
  ['color-on-primary', 'color-primary', 4.5, 'текст основной кнопки'],
  ['color-on-primary', 'color-primary-hover', 4.5, 'текст основной кнопки при наведении'],
  ['color-on-primary', 'color-danger', 4.5, 'текст кнопки «Удалить»'],
  ['color-primary', 'color-surface', 4.5, 'текст второстепенной кнопки'],
  ['color-danger', 'color-surface', 4.5, 'текст ошибки под полем'],
  ['color-success-text', 'color-success-bg', 4.5, 'бейдж «Выполнено»'],
  ['color-warning-text', 'color-warning-bg', 4.5, 'бейдж «В работе»'],
  ['color-danger-text', 'color-danger-bg', 4.5, 'бейдж «Просрочена»'],
  ['color-neutral', 'color-neutral-bg', 4.5, 'бейдж «К выполнению»'],
  ['color-border-strong', 'color-surface', 3, 'рамка поля ввода'],
  ['color-focus', 'color-surface', 3, 'кольцо фокуса'],
]

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

let failed = 0
for (const [fg, bg, min, usage] of pairs) {
  const value = ratio(tokens[fg], tokens[bg])
  const ok = value >= min
  if (!ok) failed += 1
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${value.toFixed(2).padStart(5)} (нужно ${min}) ${fg} ${tokens[fg]} на ${bg} ${tokens[bg]} — ${usage}`)
}
console.log(failed ? `Не прошли проверку: ${failed}` : 'Все пары проходят WCAG AA')
process.exit(failed ? 1 : 0)
