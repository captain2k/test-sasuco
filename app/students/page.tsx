'use client'

import { useMemo, useState } from 'react'
import {
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Typography,
  message,
} from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useDataStore, useEntityList } from '@/lib/store'
import { coursesReferencingStudent } from '@/lib/selectors'
import { COURSE_STATUS_LABEL, type Student } from '@/lib/types'

type FormValues = Omit<Student, 'id'>

export default function StudentsPage() {
  const [messageApi, messageContextHolder] = message.useMessage()
  const [modalApi, modalContextHolder] = Modal.useModal()
  const students = useEntityList((s) => s.students)
  const enrollments = useEntityList((s) => s.enrollments)
  const courses = useEntityList((s) => s.courses)
  const addStudent = useDataStore((s) => s.addStudent)
  const updateStudent = useDataStore((s) => s.updateStudent)
  const removeStudent = useDataStore((s) => s.removeStudent)

  const [form] = Form.useForm<FormValues>()
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return students
    return students.filter((s) => [s.name, s.email, s.phone].some((field) => field.toLowerCase().includes(query)))
  }, [students, search])

  function openCreate() {
    setEditingId(null)
    form.resetFields()
    setOpen(true)
  }

  function openEdit(student: Student) {
    setEditingId(student.id)
    form.setFieldsValue(student)
    setOpen(true)
  }

  async function handleSubmit() {
    const values = await form.validateFields()
    if (editingId) {
      updateStudent(editingId, values)
      messageApi.success('Đã cập nhật hồ sơ học viên')
    } else {
      addStudent(values)
      messageApi.success('Đã thêm học viên mới')
    }
    setOpen(false)
  }

  function handleDeleteClick(student: Student) {
    const blocking = coursesReferencingStudent(student.id, courses, enrollments)
    if (blocking.length > 0) {
      modalApi.error({
        title: 'Không thể xoá học viên này',
        content: (
          <>
            <p>{student.name} đang đăng ký các khoá học chưa kết thúc:</p>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {blocking.map((c) => (
                <li key={c.id}>
                  {c.name} — {COURSE_STATUS_LABEL[c.status]}
                </li>
              ))}
            </ul>
          </>
        ),
        okText: 'Đã hiểu',
      })
      return
    }

    modalApi.confirm({
      title: 'Xoá học viên này?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: () => {
        removeStudent(student.id)
        messageApi.success('Đã xoá học viên')
      },
    })
  }

  function activeCourseCount(studentId: string) {
    return enrollments.filter((e) => e.studentId === studentId && e.status === 'active').length
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {messageContextHolder}
      {modalContextHolder}
      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Hồ sơ học viên
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Thêm học viên
        </Button>
      </Space>

      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Tìm theo tên, email hoặc số điện thoại"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 360 }}
      />

      <Table
        rowKey="id"
        dataSource={filteredStudents}
        columns={[
          { title: 'Họ tên', dataIndex: 'name' },
          { title: 'Email', dataIndex: 'email' },
          { title: 'Số điện thoại', dataIndex: 'phone' },
          { title: 'Ngày sinh', dataIndex: 'dob', render: (dob?: string) => dob ?? '—' },
          {
            title: 'Đang đăng ký',
            render: (_, student) => `${activeCourseCount(student.id)} khoá`,
          },
          {
            title: 'Hành động',
            render: (_, student) => (
              <Space>
                <Button icon={<EditOutlined />} onClick={() => openEdit(student)}>
                  Sửa
                </Button>
                <Button danger icon={<DeleteOutlined />} onClick={() => handleDeleteClick(student)}>
                  Xoá
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title={editingId ? 'Cập nhật học viên' : 'Thêm học viên'}
        open={open}
        onOk={handleSubmit}
        onCancel={() => setOpen(false)}
        okText={editingId ? 'Lưu thay đổi' : 'Thêm mới'}
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
            <Input placeholder="Nguyễn Văn A" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: 'email', message: 'Nhập email hợp lệ' }]}
          >
            <Input placeholder="ten@example.com" />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Nhập số điện thoại' }]}>
            <Input placeholder="09xxxxxxxx" />
          </Form.Item>
          <Form.Item
            name="dob"
            label="Ngày sinh"
            getValueProps={(value?: string) => ({ value: value ? dayjs(value) : undefined })}
            normalize={(value) => (value ? value.format('YYYY-MM-DD') : undefined)}
          >
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Chọn ngày sinh" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
