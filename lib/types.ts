// Domain model cho toàn bộ app. Dữ liệu chỉ sống ở client (xem lib/store.ts),
// nên các type ở đây là "nguồn sự thật" duy nhất, không có bản tương ứng ở backend.

export type CourseStatus = 'draft' | 'open' | 'ongoing' | 'ended' | 'cancelled'

export const COURSE_STATUS_LABEL: Record<CourseStatus, string> = {
  draft: 'Nháp',
  open: 'Đang mở đăng ký',
  ongoing: 'Đang diễn ra',
  ended: 'Đã kết thúc',
  cancelled: 'Đã huỷ',
}

export const COURSE_STATUS_COLOR: Record<CourseStatus, string> = {
  draft: 'default',
  open: 'processing',
  ongoing: 'success',
  ended: 'default',
  cancelled: 'error',
}

export interface Instructor {
  id: string
  name: string
  email: string
  phone: string
  subjects: string[]
  maxHoursPerWeek: number
  status: 'active' | 'inactive'
}

export interface Room {
  id: string
  name: string
  capacity: number
  location: string
}

export interface Course {
  id: string
  code: string
  name: string
  subject: string
  instructorId: string | null
  roomId: string | null
  capacity: number
  startDate: string // ISO date (YYYY-MM-DD)
  endDate: string // ISO date (YYYY-MM-DD)
  status: CourseStatus
  description?: string
}

// Ngày trong tuần: 1 = Thứ 2 ... 7 = Chủ nhật (ISO weekday)
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  7: 'Chủ nhật',
}

export interface ClassSession {
  id: string
  courseId: string
  dayOfWeek: Weekday
  startTime: string // "HH:mm"
  endTime: string // "HH:mm"
}

export interface Student {
  id: string
  name: string
  email: string
  phone: string
  dob?: string
}

export type EnrollmentStatus = 'active' | 'cancelled'

export interface Enrollment {
  id: string
  courseId: string
  studentId: string
  enrolledAt: string // ISO datetime
  status: EnrollmentStatus
}
