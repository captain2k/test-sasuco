import type {
  ClassSession,
  Course,
  Enrollment,
  Instructor,
  Room,
  Student,
} from './types'

// Dữ liệu khởi tạo cho lần chạy đầu tiên (chưa có gì trong localStorage).
// Cố tình dựng vài tình huống "có vấn đề" để Dashboard có gì để cảnh báo:
// - course-7 sắp khai giảng nhưng chưa có học viên nào đăng ký
// - instructor Cường bị chồng lịch dạy (course-3 và course-4 trùng giờ thứ 2)
//   và tổng giờ dạy/tuần vượt giới hạn cho phép

export const seedInstructors: Instructor[] = [
  {
    id: 'ins-1',
    name: 'Nguyễn Văn An',
    email: 'an.nguyen@sasuco.edu.vn',
    phone: '0901111111',
    subjects: ['Toán'],
    maxHoursPerWeek: 20,
    status: 'active',
  },
  {
    id: 'ins-2',
    name: 'Trần Thị Bình',
    email: 'binh.tran@sasuco.edu.vn',
    phone: '0902222222',
    subjects: ['Tiếng Anh'],
    maxHoursPerWeek: 16,
    status: 'active',
  },
  {
    id: 'ins-3',
    name: 'Lê Hoàng Cường',
    email: 'cuong.le@sasuco.edu.vn',
    phone: '0903333333',
    subjects: ['Tin học', 'Lập trình'],
    maxHoursPerWeek: 6,
    status: 'active',
  },
  {
    id: 'ins-4',
    name: 'Phạm Thu Dung',
    email: 'dung.pham@sasuco.edu.vn',
    phone: '0904444444',
    subjects: ['Hoá học'],
    maxHoursPerWeek: 18,
    status: 'active',
  },
  {
    id: 'ins-5',
    name: 'Hoàng Minh Đức',
    email: 'duc.hoang@sasuco.edu.vn',
    phone: '0905555555',
    subjects: ['Ngữ văn'],
    maxHoursPerWeek: 15,
    status: 'inactive',
  },
]

export const seedRooms: Room[] = [
  { id: 'room-1', name: 'P101', capacity: 30, location: 'Tầng 1 - Cơ sở A' },
  { id: 'room-2', name: 'P102', capacity: 25, location: 'Tầng 1 - Cơ sở A' },
  { id: 'room-3', name: 'P201', capacity: 20, location: 'Tầng 2 - Cơ sở A' },
  {
    id: 'room-4',
    name: 'Lab Tin học',
    capacity: 18,
    location: 'Tầng 3 - Cơ sở B',
  },
]

export const seedCourses: Course[] = [
  {
    id: 'course-1',
    code: 'MATH10-01',
    name: 'Toán nâng cao lớp 10',
    subject: 'Toán',
    instructorId: 'ins-1',
    roomId: 'room-1',
    capacity: 25,
    startDate: '2026-07-01',
    endDate: '2026-09-30',
    status: 'ongoing',
  },
  {
    id: 'course-2',
    code: 'ENG-B1',
    name: 'Tiếng Anh giao tiếp B1',
    subject: 'Tiếng Anh',
    instructorId: 'ins-2',
    roomId: 'room-2',
    capacity: 20,
    startDate: '2026-08-25',
    endDate: '2026-11-25',
    status: 'open',
  },
  {
    id: 'course-3',
    code: 'IT-PY01',
    name: 'Lập trình Python cơ bản',
    subject: 'Lập trình',
    instructorId: 'ins-3',
    roomId: 'room-4',
    capacity: 18,
    startDate: '2026-08-20',
    endDate: '2026-10-20',
    status: 'open',
  },
  {
    id: 'course-4',
    code: 'IT-WEB02',
    name: 'Lập trình Web nâng cao',
    subject: 'Lập trình',
    instructorId: 'ins-3',
    roomId: 'room-4',
    capacity: 15,
    startDate: '2026-08-22',
    endDate: '2026-11-22',
    status: 'open',
  },
  {
    id: 'course-5',
    code: 'CHEM-01',
    name: 'Hoá học phổ thông',
    subject: 'Hoá học',
    instructorId: 'ins-4',
    roomId: 'room-3',
    capacity: 20,
    startDate: '2026-05-01',
    endDate: '2026-08-10',
    status: 'ended',
  },
  {
    id: 'course-6',
    code: 'LIT-01',
    name: 'Ngữ văn ôn thi',
    subject: 'Ngữ văn',
    instructorId: null,
    roomId: 'room-3',
    capacity: 20,
    startDate: '2026-09-01',
    endDate: '2026-12-01',
    status: 'draft',
  },
  {
    id: 'course-7',
    code: 'MATH06-01',
    name: 'Toán cơ bản lớp 6',
    subject: 'Toán',
    instructorId: 'ins-1',
    roomId: 'room-1',
    capacity: 20,
    startDate: '2026-09-05',
    endDate: '2026-12-05',
    status: 'open',
  },
]

export const seedSessions: ClassSession[] = [
  { id: 'sess-1', courseId: 'course-1', dayOfWeek: 1, startTime: '18:00', endTime: '20:00' },
  { id: 'sess-2', courseId: 'course-1', dayOfWeek: 4, startTime: '18:00', endTime: '20:00' },

  { id: 'sess-3', courseId: 'course-2', dayOfWeek: 2, startTime: '18:00', endTime: '19:30' },
  { id: 'sess-4', courseId: 'course-2', dayOfWeek: 5, startTime: '18:00', endTime: '19:30' },

  // Cường: course-3 và course-4 cùng thứ 2, trùng khung giờ 20:00-21:00 -> xung đột lịch dạy
  { id: 'sess-5', courseId: 'course-3', dayOfWeek: 1, startTime: '19:00', endTime: '21:00' },
  { id: 'sess-6', courseId: 'course-3', dayOfWeek: 3, startTime: '19:00', endTime: '21:00' },
  { id: 'sess-7', courseId: 'course-4', dayOfWeek: 1, startTime: '20:00', endTime: '22:00' },
  { id: 'sess-8', courseId: 'course-4', dayOfWeek: 4, startTime: '19:00', endTime: '21:00' },

  { id: 'sess-9', courseId: 'course-5', dayOfWeek: 2, startTime: '17:00', endTime: '19:00' },
  { id: 'sess-10', courseId: 'course-5', dayOfWeek: 5, startTime: '17:00', endTime: '19:00' },

  { id: 'sess-11', courseId: 'course-7', dayOfWeek: 3, startTime: '17:00', endTime: '18:30' },
  { id: 'sess-12', courseId: 'course-7', dayOfWeek: 6, startTime: '09:00', endTime: '10:30' },
]

export const seedStudents: Student[] = [
  { id: 'stu-1', name: 'Nguyễn Thị Hoa', email: 'hoa.nt@example.com', phone: '0911111111' },
  { id: 'stu-2', name: 'Trần Văn Nam', email: 'nam.tv@example.com', phone: '0911111112' },
  { id: 'stu-3', name: 'Lê Thị Lan', email: 'lan.lt@example.com', phone: '0911111113' },
  { id: 'stu-4', name: 'Phạm Văn Long', email: 'long.pv@example.com', phone: '0911111114' },
  { id: 'stu-5', name: 'Hoàng Thị Mai', email: 'mai.ht@example.com', phone: '0911111115' },
  { id: 'stu-6', name: 'Vũ Văn Sơn', email: 'son.vv@example.com', phone: '0911111116' },
  { id: 'stu-7', name: 'Đặng Thị Thu', email: 'thu.dt@example.com', phone: '0911111117' },
  { id: 'stu-8', name: 'Bùi Văn Tùng', email: 'tung.bv@example.com', phone: '0911111118' },
  { id: 'stu-9', name: 'Ngô Thị Hương', email: 'huong.nt@example.com', phone: '0911111119' },
  { id: 'stu-10', name: 'Đỗ Văn Khánh', email: 'khanh.dv@example.com', phone: '0911111120' },
  { id: 'stu-11', name: 'Lý Thị Ngọc', email: 'ngoc.lt@example.com', phone: '0911111121' },
  { id: 'stu-12', name: 'Trịnh Văn Phúc', email: 'phuc.tv@example.com', phone: '0911111122' },
]

function makeEnrollments(
  prefix: string,
  courseId: string,
  studentIds: string[],
  enrolledAt: string
): Enrollment[] {
  return studentIds.map((studentId, i) => ({
    id: `${prefix}-${i + 1}`,
    courseId,
    studentId,
    enrolledAt,
    status: 'active',
  }))
}

export const seedEnrollments: Enrollment[] = [
  // course-1 (đang diễn ra): lấp gần đầy chỗ
  ...makeEnrollments(
    'enr-c1',
    'course-1',
    ['stu-1', 'stu-2', 'stu-3', 'stu-4', 'stu-5', 'stu-6', 'stu-7', 'stu-8', 'stu-9'],
    '2026-06-20T09:00:00.000Z'
  ),
  // course-2 (sắp khai giảng): mới đăng ký ít
  ...makeEnrollments('enr-c2', 'course-2', ['stu-1', 'stu-4', 'stu-6', 'stu-10'], '2026-08-10T09:00:00.000Z'),
  // course-3
  ...makeEnrollments(
    'enr-c3',
    'course-3',
    ['stu-2', 'stu-3', 'stu-5', 'stu-7', 'stu-8', 'stu-9', 'stu-11'],
    '2026-08-05T09:00:00.000Z'
  ),
  // course-4: đăng ký thấp
  ...makeEnrollments('enr-c4', 'course-4', ['stu-11', 'stu-12'], '2026-08-12T09:00:00.000Z'),
  // course-5 (đã kết thúc): dữ liệu lịch sử
  ...makeEnrollments(
    'enr-c5',
    'course-5',
    ['stu-1', 'stu-2', 'stu-3', 'stu-4', 'stu-5', 'stu-6', 'stu-7', 'stu-8', 'stu-9', 'stu-10', 'stu-12'],
    '2026-04-15T09:00:00.000Z'
  ),
  // course-6 (nháp): chưa mở đăng ký -> không có học viên
  // course-7 (đang mở, sắp khai giảng): CHƯA có học viên nào -> nguy cơ huỷ
]
