'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Select,
  Space,
  Table,
  Tag,
  TimePicker,
  Typography,
  message,
} from 'antd'
import { ArrowLeftOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useDataStore, useEntityList } from '@/lib/store'
import {
  activeEnrollmentsOf,
  atRiskCourses,
  findConflictsForCandidateSession,
  studentConflictingCourses,
} from '@/lib/selectors'
import {
  COURSE_STATUS_COLOR,
  COURSE_STATUS_LABEL,
  WEEKDAY_LABEL,
  type CourseStatus,
  type Weekday,
} from '@/lib/types'

const STATUS_OPTIONS = (Object.keys(COURSE_STATUS_LABEL) as CourseStatus[]).map((value) => ({
  value,
  label: COURSE_STATUS_LABEL[value],
}))

const WEEKDAY_OPTIONS = ([1, 2, 3, 4, 5, 6, 7] as Weekday[]).map((value) => ({
  value,
  label: WEEKDAY_LABEL[value],
}))

interface InfoFormValues {
  code: string
  name: string
  subject: string
  instructorId: string | null
  roomId: string | null
  capacity: number
  status: CourseStatus
  dateRange: [dayjs.Dayjs, dayjs.Dayjs]
  description?: string
}

interface SessionFormValues {
  dayOfWeek: Weekday
  timeRange: [dayjs.Dayjs, dayjs.Dayjs]
}

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>()
  const courseId = params.id
  const router = useRouter()
  const [messageApi, messageContextHolder] = message.useMessage()
  const [modalApi, modalContextHolder] = Modal.useModal()

  const course = useDataStore((s) => s.courses[courseId])
  const instructors = useEntityList((s) => s.instructors)
  const rooms = useEntityList((s) => s.rooms)
  const students = useEntityList((s) => s.students)
  const allCourses = useEntityList((s) => s.courses)
  const allSessions = useEntityList((s) => s.sessions)
  const allEnrollments = useEntityList((s) => s.enrollments)

  const updateCourse = useDataStore((s) => s.updateCourse)
  const removeCourse = useDataStore((s) => s.removeCourse)
  const addSession = useDataStore((s) => s.addSession)
  const removeSession = useDataStore((s) => s.removeSession)
  const enrollStudent = useDataStore((s) => s.enrollStudent)
  const cancelEnrollment = useDataStore((s) => s.cancelEnrollment)

  const [infoForm] = Form.useForm<InfoFormValues>()
  const [sessionForm] = Form.useForm<SessionFormValues>()
  const [sessionModalOpen, setSessionModalOpen] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>()

  const courseSessions = useMemo(
    () =>
      allSessions
        .filter((s) => s.courseId === courseId)
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [allSessions, courseId]
  )
  const courseEnrollments = useMemo(
    () => activeEnrollmentsOf(courseId, allEnrollments),
    [allEnrollments, courseId]
  )
  const risk = useMemo(
    () =>
      atRiskCourses(allCourses, allEnrollments, allSessions, instructors, rooms).find(
        (r) => r.course.id === courseId
      ),
    [allCourses, allEnrollments, allSessions, instructors, rooms, courseId]
  )
  const availableStudents = useMemo(() => {
    const enrolledIds = new Set(courseEnrollments.map((e) => e.studentId))
    return students.filter((s) => !enrolledIds.has(s.id))
  }, [students, courseEnrollments])

  if (!course) {
    return (
      <Empty description="Không tìm thấy khoá học">
        <Link href="/courses">
          <Button type="primary">Về danh sách khoá học</Button>
        </Link>
      </Empty>
    )
  }

  async function handleSaveInfo() {
    const values = await infoForm.validateFields()
    const { dateRange, ...rest } = values
    updateCourse(courseId, {
      ...rest,
      startDate: dateRange[0].format('YYYY-MM-DD'),
      endDate: dateRange[1].format('YYYY-MM-DD'),
    })
    messageApi.success('Đã lưu thông tin khoá học')
  }

  function handleDeleteCourse() {
    removeCourse(courseId)
    messageApi.success('Đã xoá khoá học')
    router.push('/courses')
  }

  function openSessionModal() {
    sessionForm.resetFields()
    setSessionModalOpen(true)
  }

  async function handleAddSession() {
    const values = await sessionForm.validateFields()
    const [start, end] = values.timeRange
    if (!end.isAfter(start)) {
      messageApi.error('Giờ kết thúc phải sau giờ bắt đầu')
      return
    }

    const candidate = {
      dayOfWeek: values.dayOfWeek,
      startTime: start.format('HH:mm'),
      endTime: end.format('HH:mm'),
    }

    const { room: roomConflicts, instructor: instructorConflicts } = findConflictsForCandidateSession(
      candidate,
      { courseId, roomId: course!.roomId, instructorId: course!.instructorId },
      allCourses,
      allSessions
    )

    if (roomConflicts.length > 0 || instructorConflicts.length > 0) {
      const room = rooms.find((r) => r.id === course!.roomId)
      const instructor = instructors.find((i) => i.id === course!.instructorId)
      const reasons: string[] = []
      if (roomConflicts.length > 0) {
        reasons.push(`Phòng ${room?.name ?? ''} đã có lịch trùng với: ${roomConflicts.map((c) => c.name).join(', ')}`)
      }
      if (instructorConflicts.length > 0) {
        reasons.push(
          `Giảng viên ${instructor?.name ?? ''} đã có lịch trùng với: ${instructorConflicts.map((c) => c.name).join(', ')}`
        )
      }

      modalApi.error({
        title: 'Không thể thêm buổi học vì bị trùng lịch',
        content: (
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ),
        okText: 'Đã hiểu',
      })
      return
    }

    addSession(courseId, candidate)
    messageApi.success('Đã thêm buổi học')
    setSessionModalOpen(false)
  }

  function handleEnroll() {
    if (!selectedStudentId) return
    if (courseEnrollments.length >= course!.capacity) {
      messageApi.warning('Khoá học đã đủ sĩ số')
      return
    }

    const conflicts = studentConflictingCourses(selectedStudentId, courseId, allCourses, allSessions, allEnrollments)
    if (conflicts.length > 0) {
      const student = students.find((s) => s.id === selectedStudentId)
      modalApi.error({
        title: 'Không thể đăng ký vì trùng lịch học',
        content: (
          <>
            <p>
              {student?.name ?? 'Học viên'} đang học các khoá bị trùng giờ với <strong>{course!.name}</strong>:
            </p>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {conflicts.map((c) => (
                <li key={c.id}>{c.name}</li>
              ))}
            </ul>
          </>
        ),
        okText: 'Đã hiểu',
      })
      return
    }

    enrollStudent(courseId, selectedStudentId)
    setSelectedStudentId(undefined)
    messageApi.success('Đã đăng ký học viên vào khoá học')
  }

  const fillPercent = Math.round((courseEnrollments.length / Math.max(course.capacity, 1)) * 100)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {messageContextHolder}
      {modalContextHolder}
      <Space style={{ justifyContent: 'space-between', width: '100%' }} align="start">
        <Space direction="vertical" size={0}>
          <Link href="/courses">
            <Button type="link" icon={<ArrowLeftOutlined />} style={{ paddingLeft: 0 }}>
              Danh sách khoá học
            </Button>
          </Link>
          <Space align="center">
            <Typography.Title level={3} style={{ margin: 0 }}>
              {course.name}
            </Typography.Title>
            <Tag color={COURSE_STATUS_COLOR[course.status]}>{COURSE_STATUS_LABEL[course.status]}</Tag>
          </Space>
          <Typography.Text type="secondary">{course.code}</Typography.Text>
        </Space>
        <Popconfirm
          title="Xoá khoá học này?"
          description="Toàn bộ lịch dạy và đăng ký của khoá học sẽ bị xoá."
          okText="Xoá"
          cancelText="Huỷ"
          onConfirm={handleDeleteCourse}
        >
          <Button danger icon={<DeleteOutlined />}>
            Xoá khoá học
          </Button>
        </Popconfirm>
      </Space>

      {risk && (
        <Alert
          type="warning"
          showIcon
          message="Khoá học có nguy cơ phải huỷ"
          description={
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {risk.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          }
        />
      )}

      <Card title="Thông tin khoá học">
        <Form
          form={infoForm}
          layout="vertical"
          initialValues={{
            code: course.code,
            name: course.name,
            subject: course.subject,
            instructorId: course.instructorId,
            roomId: course.roomId,
            capacity: course.capacity,
            status: course.status,
            description: course.description,
            dateRange: [dayjs(course.startDate), dayjs(course.endDate)],
          }}
        >
          <Space size={16} wrap style={{ width: '100%' }} align="start">
            <Form.Item name="code" label="Mã khoá" rules={[{ required: true }]} style={{ width: 200 }}>
              <Input />
            </Form.Item>
            <Form.Item name="name" label="Tên khoá học" rules={[{ required: true }]} style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="subject" label="Môn học" rules={[{ required: true }]} style={{ width: 200 }}>
              <Input />
            </Form.Item>
          </Space>
          <Space size={16} wrap style={{ width: '100%' }} align="start">
            <Form.Item name="instructorId" label="Giảng viên phụ trách" style={{ width: 240 }}>
              <Select
                allowClear
                placeholder="Chưa phân công"
                options={instructors.map((i) => ({ value: i.id, label: i.name }))}
              />
            </Form.Item>
            <Form.Item name="roomId" label="Phòng học" style={{ width: 200 }}>
              <Select allowClear placeholder="Chưa phân phòng" options={rooms.map((r) => ({ value: r.id, label: r.name }))} />
            </Form.Item>
            <Form.Item name="capacity" label="Sĩ số tối đa" rules={[{ required: true }]} style={{ width: 160 }}>
              <InputNumber min={1} max={200} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]} style={{ width: 200 }}>
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Space>
          <Form.Item name="dateRange" label="Thời gian diễn ra" rules={[{ required: true }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item name="description" label="Ghi chú">
            <Input.TextArea rows={2} placeholder="Ghi chú thêm về khoá học (tuỳ chọn)" />
          </Form.Item>
          <Button type="primary" onClick={handleSaveInfo}>
            Lưu thay đổi
          </Button>
        </Form>
      </Card>

      <Card
        title="Lịch dạy trong tuần"
        extra={
          <Button icon={<PlusOutlined />} onClick={openSessionModal}>
            Thêm buổi học
          </Button>
        }
      >
        {courseSessions.length === 0 ? (
          <Empty description="Chưa có buổi học nào" />
        ) : (
          <Table
            rowKey="id"
            pagination={false}
            dataSource={courseSessions}
            columns={[
              { title: 'Thứ', render: (_, s) => WEEKDAY_LABEL[s.dayOfWeek] },
              { title: 'Giờ bắt đầu', dataIndex: 'startTime' },
              { title: 'Giờ kết thúc', dataIndex: 'endTime' },
              {
                title: 'Hành động',
                render: (_, s) => (
                  <Popconfirm title="Xoá buổi học này?" okText="Xoá" cancelText="Huỷ" onConfirm={() => removeSession(s.id)}>
                    <Button danger icon={<DeleteOutlined />} size="small" />
                  </Popconfirm>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Card title={`Danh sách học viên đã đăng ký (${courseEnrollments.length}/${course.capacity})`}>
        <Progress percent={fillPercent} status={fillPercent === 0 ? 'exception' : undefined} style={{ marginBottom: 16 }} />
        <Space style={{ marginBottom: 16 }}>
          <Select
            showSearch
            placeholder="Chọn học viên để đăng ký"
            style={{ width: 280 }}
            value={selectedStudentId}
            onChange={setSelectedStudentId}
            optionFilterProp="label"
            options={availableStudents.map((s) => ({ value: s.id, label: `${s.name} (${s.email})` }))}
            notFoundContent={<Empty description="Không còn học viên nào để đăng ký" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
          />
          <Button type="primary" icon={<PlusOutlined />} disabled={!selectedStudentId} onClick={handleEnroll}>
            Đăng ký
          </Button>
        </Space>
        {courseEnrollments.length === 0 ? (
          <Empty description="Chưa có học viên nào đăng ký" />
        ) : (
          <Table
            rowKey="id"
            pagination={false}
            dataSource={courseEnrollments}
            columns={[
              {
                title: 'Học viên',
                render: (_, e) => students.find((s) => s.id === e.studentId)?.name ?? '—',
              },
              {
                title: 'Email',
                render: (_, e) => students.find((s) => s.id === e.studentId)?.email ?? '—',
              },
              {
                title: 'Ngày đăng ký',
                render: (_, e) => dayjs(e.enrolledAt).format('DD/MM/YYYY'),
              },
              {
                title: 'Hành động',
                render: (_, e) => (
                  <Popconfirm
                    title="Huỷ đăng ký học viên này?"
                    okText="Huỷ đăng ký"
                    cancelText="Đóng"
                    onConfirm={() => cancelEnrollment(e.id)}
                  >
                    <Button danger size="small">
                      Huỷ đăng ký
                    </Button>
                  </Popconfirm>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal
        title="Thêm buổi học"
        open={sessionModalOpen}
        onOk={handleAddSession}
        onCancel={() => setSessionModalOpen(false)}
        okText="Thêm"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={sessionForm} layout="vertical">
          <Form.Item name="dayOfWeek" label="Thứ trong tuần" rules={[{ required: true, message: 'Chọn thứ' }]}>
            <Select options={WEEKDAY_OPTIONS} />
          </Form.Item>
          <Form.Item name="timeRange" label="Khung giờ" rules={[{ required: true, message: 'Chọn khung giờ' }]}>
            <TimePicker.RangePicker format="HH:mm" minuteStep={15} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
