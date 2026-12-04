// Шапка с вкладками и выбор экрана. Роутер не нужен: три экрана без ссылок (ADR-0002)
import { useState } from 'react'
import { CoursesPage } from './pages/CoursesPage'
import { SummaryPage } from './pages/SummaryPage'
import { TasksPage } from './pages/TasksPage'

type Screen = 'tasks' | 'summary' | 'courses'

const TABS: Array<{ id: Screen; label: string }> = [
  { id: 'tasks', label: 'Задачи' },
  { id: 'summary', label: 'Сводка' },
  { id: 'courses', label: 'Дисциплины' },
]

export default function App() {
  const [screen, setScreen] = useState<Screen>('tasks')
  return (
    <>
      <header className="header">
        <span className="header__logo">studyflow</span>
        <nav className="tabs" aria-label="Разделы">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="tabs__item"
              aria-current={screen === tab.id ? 'page' : undefined}
              onClick={() => setScreen(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="main">
        {screen === 'tasks' && <TasksPage onOpenCourses={() => setScreen('courses')} />}
        {screen === 'summary' && <SummaryPage />}
        {screen === 'courses' && <CoursesPage />}
      </main>
    </>
  )
}
