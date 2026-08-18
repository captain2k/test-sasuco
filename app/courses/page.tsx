'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Button,
  DatePicker,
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
  Typography,
  message,
} from 'antd'
import { DeleteOutlined, EyeOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useDataStore, useEntityList } from '@/lib/store'
import { activeEnrollmentsOf } from '@/lib/selectors'
import { COURSE_STATUS_COLOR, COURSE_STATUS_LABEL, type Course, type CourseStatus } from '@/lib/types'

const STATUS_OPTIONS: { value: CourseStatus; label: string }[] = (
  Object.keys(COURSE_STATUS_LABEL) as CourseStatus[]
).map((value) => ({ value, label: COURSE_STATUS_LABEL[value] }))

interface FormValues {
  code: string
  name: string
  subject: string
  instructorId: string | null
  roomId: string | null
  capacity: number
  status: CourseStatus
  dateRange: [dayjs.Dayjs, dayjs.Dayjs]
}

export default function CoursesPage() {
  const [messageApi, contextHolder] = message.useMessage()
  const router = useRouter()
  const courses = useEntityList((s) => s.courses)
  const instructors = useEntityList((s) => s.instructors)
  const rooms = useEntityList((s) => s.rooms)
  const enrollments = useEntityList((s) => s.enrollments)
  const addCourse = useDataStore((s) => s.addCourse)
  const removeCourse = useDataStore((s) => s.removeCourse)

  const [form] = Form.useForm<FormValues>()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const instructorName = (id: string | null) => instructors.find((i) => i.id === id)?.name ?? 'Chưa phân công'
  const roomName = (id: string | null) => rooms.find((r) => r.id === id)?.name ?? 'Chưa phân phòng'

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return courses
    return courses.filter((c) => {
      const instructor = instructors.find((i) => i.id === c.instructorId)?.name ?? ''
      const room = rooms.find((r) => r.id === c.roomId)?.name ?? ''
      return [c.code, c.name, c.subject, instructor, room].some((field) => field.toLowerCase().includes(query))
    })
  }, [courses, search, instructors, rooms])

  function openCreate() {
    form.resetFields()
    form.setFieldsValue({ status: 'draft', capacity: 20 })
    setOpen(true)
  }

  async function handleSubmit() {
    const values = await form.validateFields()
    const { dateRange, ...rest } = values
    const id = addCourse({
      ...rest,
      startDate: dateRange[0].format('YYYY-MM-DD'),
      endDate: dateRange[1].format('YYYY-MM-DD'),
    })
    messageApi.success('Đã tạo khoá học mới')
    setOpen(false)
    router.push(`/courses/${id}`)
  }

  function handleDelete(id: string) {
    removeCourse(id)
    messageApi.success('Đã xoá khoá học')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {contextHolder}
      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Khoá học
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Thêm khoá học
        </Button>
      </Space>

      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Tìm theo mã khoá, tên khoá, môn, giảng viên hoặc phòng"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 400 }}
      />

      <Table
        rowKey="id"
        dataSource={filteredCourses}
        columns={[
          { title: 'Mã khoá', dataIndex: 'code' },
          {
            title: 'Tên khoá học',
            render: (_, course: Course) => <Link href={`/courses/${course.id}`}>{course.name}</Link>,
          },
          { title: 'Môn', dataIndex: 'subject' },
          { title: 'Giảng viên', render: (_, c: Course) => instructorName(c.instructorId) },
          { title: 'Phòng', render: (_, c: Course) => roomName(c.roomId) },
          {
            title: 'Thời gian',
            render: (_, c: Course) => `${c.startDate} → ${c.endDate}`,
          },
          {
            title: 'Sĩ số',
            render: (_, c: Course) => {
              const enrolled = activeEnrollmentsOf(c.id, enrollments).length
              return (
                <Space direction="vertical" size={0} style={{ width: 120 }}>
                  <span>
                    {enrolled}/{c.capacity}
                  </span>
                  <Progress
                    percent={Math.round((enrolled / Math.max(c.capacity, 1)) * 100)}
                    size="small"
                    showInfo={false}
                  />
                </Space>
              )
            },
          },
          {
            title: 'Trạng thái',
            dataIndex: 'status',
            render: (status: CourseStatus) => <Tag color={COURSE_STATUS_COLOR[status]}>{COURSE_STATUS_LABEL[status]}</Tag>,
          },
          {
            title: 'Hành động',
            render: (_, c: Course) => (
              <Space>
                <Link href={`/courses/${c.id}`}>
                  <Button icon={<EyeOutlined />}>Chi tiết</Button>
                </Link>
                <Popconfirm
                  title="Xoá khoá học này?"
                  description="Toàn bộ lịch dạy và đăng ký của khoá học sẽ bị xoá."
                  okText="Xoá"
                  cancelText="Huỷ"
                  onConfirm={() => handleDelete(c.id)}
                >
                  <Button danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title="Thêm khoá học"
        open={open}
        onOk={handleSubmit}
        onCancel={() => setOpen(false)}
        okText="Tạo khoá học"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Mã khoá" rules={[{ required: true, message: 'Nhập mã khoá' }]}>
            <Input placeholder="MATH10-01" />
          </Form.Item>
          <Form.Item name="name" label="Tên khoá học" rules={[{ required: true, message: 'Nhập tên khoá học' }]}>
            <Input placeholder="Toán nâng cao lớp 10" />
          </Form.Item>
          <Form.Item name="subject" label="Môn học" rules={[{ required: true, message: 'Nhập môn học' }]}>
            <Input placeholder="Toán" />
          </Form.Item>
          <Form.Item name="instructorId" label="Giảng viên phụ trách">
            <Select
              allowClear
              placeholder="Chưa phân công"
              options={instructors.map((i) => ({ value: i.id, label: i.name }))}
            />
          </Form.Item>
          <Form.Item name="roomId" label="Phòng học">
            <Select allowClear placeholder="Chưa phân phòng" options={rooms.map((r) => ({ value: r.id, label: r.name }))} />
          </Form.Item>
          <Form.Item name="capacity" label="Sĩ số tối đa" rules={[{ required: true, message: 'Nhập sĩ số tối đa' }]}>
            <InputNumber min={1} max={200} style={{ width: '100%' }} addonAfter="học viên" />
          </Form.Item>
          <Form.Item
            name="dateRange"
            label="Thời gian diễn ra"
            rules={[{ required: true, message: 'Chọn thời gian diễn ra' }]}
          >
            <DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
