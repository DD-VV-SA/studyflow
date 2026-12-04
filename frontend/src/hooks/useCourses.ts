// Список дисциплин для любого экрана (до 100 — больше в семестре не бывает, PRD раздел 2)
import { api } from '../api/client'
import type { Course, Page } from '../api/types'
import { useRemote, type Remote } from './useRemote'

const fetchCourses = () => api.listCourses()
const NO_PARAMS = null

export function useCourses(): Remote<Page<Course>> {
  return useRemote(fetchCourses, NO_PARAMS)
}
