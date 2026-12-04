// Экран «Сводка» (FR-014)
import { api } from '../api/client'
import { EmptyState } from '../components/states/EmptyState'
import { ErrorState } from '../components/states/ErrorState'
import { LoadingState } from '../components/states/LoadingState'
import { SummaryCards } from '../components/summary/SummaryCards'
import { UpcomingList } from '../components/summary/UpcomingList'
import { Card } from '../components/ui/Card'
import { useRemote } from '../hooks/useRemote'

const fetchSummary = () => api.getSummary()
const fetchCourses = () => api.listCourses()
const NO_PARAMS = null

export function SummaryPage() {
  const summary = useRemote(fetchSummary, NO_PARAMS)
  const courses = useRemote(fetchCourses, NO_PARAMS)

  let content
  if (summary.loading) content = <LoadingState text="Загрузка сводки…" />
  else if (summary.error || !summary.data) content = <ErrorState message={summary.error ?? 'Нет данных'} onRetry={summary.reload} />
  else if (summary.data.total === 0) content = <EmptyState title="Задач пока нет — сводка появится, когда вы добавите задачи" />
  else
    content = (
      <>
        <SummaryCards summary={summary.data} />
        <Card title="Ближайшие сроки">
          <UpcomingList tasks={summary.data.upcoming} courses={courses.data?.items ?? []} />
        </Card>
      </>
    )

  return (
    <section>
      <div className="page-header">
        <h1>Сводка</h1>
      </div>
      {content}
    </section>
  )
}
