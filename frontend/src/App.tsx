// Прототип: пока один экран «Задачи». Сводка и дисциплины — в ЛР7
import { TasksPage } from './pages/TasksPage'

export default function App() {
  return (
    <>
      <header className="header">studyflow</header>
      <main className="main">
        <TasksPage />
      </main>
    </>
  )
}
