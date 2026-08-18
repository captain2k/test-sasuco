import type {
  ClassSession,
  Course,
  CourseStatus,
  Enrollment,
  Instructor,
  Room,
  Weekday,
} from './types'

// Các hàm tính toán "phái sinh" dùng chung cho Dashboard và trang chi tiết khoá học.
// Tách riêng khỏi component để dễ đọc và có thể tái dùng ở nhiều màn hình.

export function countByStatus(courses: Course[]): Record<CourseStatus, number> {
  const base: Record<CourseStatus, number> = {
    draft: 0,
    open: 0,
    ongoing: 0,
    ended: 0,
    cancelled: 0,
  }
  for (const c of courses) base[c.status] += 1
  return base
}

export function activeEnrollmentsOf(courseId: string, enrollments: Enrollment[]) {
  return enrollments.filter((e) => e.courseId === courseId && e.status === 'active')
}

export function fillRate(course: Course, enrollments: Enrollment[]): number {
  if (course.capacity <= 0) return 0
  const enrolled = activeEnrollmentsOf(course.id, enrollments).length
  return Math.min(1, enrolled / course.capacity)
}

export function upcomingCourses(courses: Course[], today: Date, limit = 5) {
  return courses
    .filter((c) => c.status === 'open' || c.status === 'draft')
    .map((c) => ({
      course: c,
      daysUntilStart: daysBetween(today, new Date(c.startDate)),
    }))
    .sort((a, b) => a.daysUntilStart - b.daysUntilStart)
    .slice(0, limit)
}

function daysBetween(from: Date, to: Date) {
  const msPerDay = 1000 * 60 * 60 * 24
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b - a) / msPerDay)
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function timeRangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd)
}

// Trạng thái khoá học vẫn "đang hoạt động" theo nghĩa cần lên lớp (chiếm phòng/giảng viên/học viên)
const ACTIVE_STATUSES: CourseStatus[] = ['open', 'ongoing']

// Trạng thái coi là "chưa kết thúc": vẫn còn ràng buộc với giảng viên/phòng/học viên,
// nên không được phép xoá hồ sơ đang gắn với các khoá này.
const FINISHED_STATUSES: CourseStatus[] = ['ended', 'cancelled']

/** Các khoá học chưa kết thúc đang gán giảng viên này — chặn xoá giảng viên nếu còn khoá nào ở đây. */
export function coursesReferencingInstructor(instructorId: string, courses: Course[]): Course[] {
  return courses.filter((c) => c.instructorId === instructorId && !FINISHED_STATUSES.includes(c.status))
}

/** Các khoá học chưa kết thúc đang gán phòng này — chặn xoá phòng nếu còn khoá nào ở đây. */
export function coursesReferencingRoom(roomId: string, courses: Course[]): Course[] {
  return courses.filter((c) => c.roomId === roomId && !FINISHED_STATUSES.includes(c.status))
}

/** Các khoá học chưa kết thúc mà học viên này đang đăng ký active — chặn xoá học viên nếu còn khoá nào ở đây. */
export function coursesReferencingStudent(studentId: string, courses: Course[], enrollments: Enrollment[]): Course[] {
  const courseIds = new Set(
    enrollments.filter((e) => e.studentId === studentId && e.status === 'active').map((e) => e.courseId)
  )
  return courses.filter((c) => courseIds.has(c.id) && !FINISHED_STATUSES.includes(c.status))
}

export function instructorWeeklyMinutes(
  instructorId: string,
  courses: Course[],
  sessions: ClassSession[]
): number {
  const activeCourseIds = new Set(
    courses.filter((c) => c.instructorId === instructorId && ACTIVE_STATUSES.includes(c.status)).map((c) => c.id)
  )
  return sessions
    .filter((s) => activeCourseIds.has(s.courseId))
    .reduce((sum, s) => sum + (toMinutes(s.endTime) - toMinutes(s.startTime)), 0)
}

export interface ScheduleConflict {
  courseId: string
  otherCourseId: string
  dayOfWeek: number
  session: ClassSession
  otherSession: ClassSession
}

/** Tìm các cặp buổi học bị trùng giờ giữa các khoá khác nhau, trong 1 tập khoá đã chọn sẵn (theo giảng viên hoặc theo phòng). */
function scheduleConflictsWithin(courseIds: Set<string>, sessions: ClassSession[]): ScheduleConflict[] {
  const relevant = sessions.filter((s) => courseIds.has(s.courseId))
  const conflicts: ScheduleConflict[] = []
  for (let i = 0; i < relevant.length; i++) {
    for (let j = i + 1; j < relevant.length; j++) {
      const a = relevant[i]
      const b = relevant[j]
      if (a.courseId === b.courseId) continue
      if (a.dayOfWeek !== b.dayOfWeek) continue
      if (!timeRangesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue
      conflicts.push({
        courseId: a.courseId,
        otherCourseId: b.courseId,
        dayOfWeek: a.dayOfWeek,
        session: a,
        otherSession: b,
      })
    }
  }
  return conflicts
}

/** Các buổi học bị trùng giờ của cùng 1 giảng viên, giữa các khoá khác nhau. */
export function instructorScheduleConflicts(
  instructorId: string,
  courses: Course[],
  sessions: ClassSession[]
): ScheduleConflict[] {
  const courseIds = new Set(
    courses.filter((c) => c.instructorId === instructorId && ACTIVE_STATUSES.includes(c.status)).map((c) => c.id)
  )
  return scheduleConflictsWithin(courseIds, sessions)
}

/** Các buổi học bị trùng giờ của cùng 1 phòng, giữa các khoá khác nhau. */
export function roomScheduleConflicts(roomId: string, courses: Course[], sessions: ClassSession[]): ScheduleConflict[] {
  const courseIds = new Set(
    courses.filter((c) => c.roomId === roomId && ACTIVE_STATUSES.includes(c.status)).map((c) => c.id)
  )
  return scheduleConflictsWithin(courseIds, sessions)
}

export interface AtRiskCourse {
  course: Course
  reasons: string[]
}

export function atRiskCourses(
  courses: Course[],
  enrollments: Enrollment[],
  sessions: ClassSession[],
  instructors: Instructor[],
  rooms: Room[]
): AtRiskCourse[] {
  const instructorById = new Map(instructors.map((i) => [i.id, i]))
  const roomById = new Map(rooms.map((r) => [r.id, r]))
  const result = new Map<string, string[]>()

  const addReason = (courseId: string, reason: string) => {
    const reasons = result.get(courseId) ?? []
    if (!reasons.includes(reason)) reasons.push(reason)
    result.set(courseId, reasons)
  }

  for (const course of courses) {
    if (!ACTIVE_STATUSES.includes(course.status)) continue

    if (course.status === 'open' && activeEnrollmentsOf(course.id, enrollments).length === 0) {
      addReason(course.id, 'Chưa có học viên đăng ký')
    }

    if (course.instructorId) {
      const instructor = instructorById.get(course.instructorId)
      if (instructor) {
        const minutes = instructorWeeklyMinutes(instructor.id, courses, sessions)
        if (minutes > instructor.maxHoursPerWeek * 60) {
          const hours = (minutes / 60).toFixed(1)
          addReason(
            course.id,
            `Giảng viên ${instructor.name} quá tải lịch dạy (${hours}h/tuần, giới hạn ${instructor.maxHoursPerWeek}h)`
          )
        }

        const conflicts = instructorScheduleConflicts(instructor.id, courses, sessions).filter(
          (c) => c.courseId === course.id || c.otherCourseId === course.id
        )
        if (conflicts.length > 0) {
          addReason(course.id, `Giảng viên ${instructor.name} bị trùng lịch dạy với khoá khác`)
        }
      }
    }

    if (course.roomId) {
      const room = roomById.get(course.roomId)
      if (room) {
        const conflicts = roomScheduleConflicts(room.id, courses, sessions).filter(
          (c) => c.courseId === course.id || c.otherCourseId === course.id
        )
        if (conflicts.length > 0) {
          addReason(course.id, `Phòng ${room.name} bị 2 khoá đặt trùng lịch`)
        }
      }
    }
  }

  return courses
    .filter((c) => result.has(c.id))
    .map((course) => ({ course, reasons: result.get(course.id)! }))
}

export interface CandidateSession {
  dayOfWeek: Weekday
  startTime: string
  endTime: string
}

/**
 * Kiểm tra trước khi thêm 1 buổi học mới: buổi học này (chưa tồn tại trong store) có
 * trùng giờ với phòng hoặc giảng viên đang bận ở khoá học khác không. Dùng để cảnh báo
 * ngay tại form "Thêm buổi học", trước khi dữ liệu thực sự được lưu.
 */
export function findConflictsForCandidateSession(
  candidate: CandidateSession,
  options: { courseId: string; roomId: string | null; instructorId: string | null },
  courses: Course[],
  sessions: ClassSession[]
): { room: Course[]; instructor: Course[] } {
  const overlapsCandidate = (s: ClassSession) =>
    s.dayOfWeek === candidate.dayOfWeek && timeRangesOverlap(s.startTime, s.endTime, candidate.startTime, candidate.endTime)

  const room: Course[] = []
  if (options.roomId) {
    const roomCourseIds = new Set(
      courses
        .filter((c) => c.roomId === options.roomId && c.id !== options.courseId && ACTIVE_STATUSES.includes(c.status))
        .map((c) => c.id)
    )
    const conflictingCourseIds = new Set(
      sessions.filter((s) => roomCourseIds.has(s.courseId) && overlapsCandidate(s)).map((s) => s.courseId)
    )
    room.push(...courses.filter((c) => conflictingCourseIds.has(c.id)))
  }

  const instructor: Course[] = []
  if (options.instructorId) {
    const instructorCourseIds = new Set(
      courses
        .filter(
          (c) => c.instructorId === options.instructorId && c.id !== options.courseId && ACTIVE_STATUSES.includes(c.status)
        )
        .map((c) => c.id)
    )
    const conflictingCourseIds = new Set(
      sessions.filter((s) => instructorCourseIds.has(s.courseId) && overlapsCandidate(s)).map((s) => s.courseId)
    )
    instructor.push(...courses.filter((c) => conflictingCourseIds.has(c.id)))
  }

  return { room, instructor }
}

/**
 * Kiểm tra trước khi đăng ký 1 học viên vào 1 khoá: khoá này có trùng lịch học với
 * khoá nào mà học viên đang học (enrollment active) hay không.
 */
export function studentConflictingCourses(
  studentId: string,
  candidateCourseId: string,
  courses: Course[],
  sessions: ClassSession[],
  enrollments: Enrollment[]
): Course[] {
  const candidateSessions = sessions.filter((s) => s.courseId === candidateCourseId)
  if (candidateSessions.length === 0) return []

  const otherActiveCourseIds = new Set(
    enrollments
      .filter((e) => e.studentId === studentId && e.status === 'active' && e.courseId !== candidateCourseId)
      .map((e) => e.courseId)
  )

  const conflictingCourseIds = new Set<string>()
  for (const session of sessions) {
    if (!otherActiveCourseIds.has(session.courseId)) continue
    const overlaps = candidateSessions.some(
      (c) => c.dayOfWeek === session.dayOfWeek && timeRangesOverlap(c.startTime, c.endTime, session.startTime, session.endTime)
    )
    if (overlaps) conflictingCourseIds.add(session.courseId)
  }

  return courses.filter((c) => conflictingCourseIds.has(c.id))
}
