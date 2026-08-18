'use client'

import { useMemo, useState } from 'react'
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd'
import { EditOutlined, ExclamationCircleOutlined, PlusOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons'
import { useDataStore, useEntityList } from '@/lib/store'
import { coursesReferencingInstructor, instructorWeeklyMinutes } from '@/lib/selectors'
import { COURSE_STATUS_LABEL, type Instructor } from '@/lib/types'

type FormValues = Omit<Instructor, 'id'>

export default function InstructorsPage() {
  const [messageApi, messageContextHolder] = message.useMessage()
  const [modalApi, modalContextHolder] = Modal.useModal()
  const instructors = useEntityList((s) => s.instructors)
  const courses = useEntityList((s) => s.courses)
  const sessions = useEntityList((s) => s.sessions)
  const addInstructor = useDataStore((s) => s.addInstructor)
  const updateInstructor = useDataStore((s) => s.updateInstructor)
  const removeInstructor = useDataStore((s) => s.removeInstructor)

  const [form] = Form.useForm<FormValues>()
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const weeklyMinutesById = useMemo(() => {
    const map = new Map<string, number>()
    for (const ins of instructors) {
      map.set(ins.id, instructorWeeklyMinutes(ins.id, courses, sessions))
    }
    return map
  }, [instructors, courses, sessions])

  const filteredInstructors = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return instructors
    return instructors.filter((ins) =>
      [ins.name, ins.email, ins.phone, ...ins.subjects].some((field) => field.toLowerCase().includes(query))
    )
  }, [instructors, search])

  function openCreate() {
    setEditingId(null)
    form.resetFields()
    form.setFieldsValue({ status: 'active', subjects: [], maxHoursPerWeek: 10 })
    setOpen(true)
  }

  function openEdit(instructor: Instructor) {
    setEditingId(instructor.id)
    form.setFieldsValue(instructor)
    setOpen(true)
  }

  async function handleSubmit() {
    const values = await form.validateFields()
    if (editingId) {
      updateInstructor(editingId, values)
      messageApi.success('Đã cập nhật hồ sơ giảng viên')
    } else {
      addInstructor(values)
      messageApi.success('Đã thêm giảng viên mới')
    }
    setOpen(false)
  }

  function handleDeleteClick(instructor: Instructor) {
    const blocking = coursesReferencingInstructor(instructor.id, courses)
    if (blocking.length > 0) {
      modalApi.error({
        title: 'Không thể xoá giảng viên này',
        content: (
          <>
            <p>{instructor.name} đang phụ trách các khoá học chưa kết thúc:</p>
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
      title: 'Xoá giảng viên này?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: () => {
        removeInstructor(instructor.id)
        messageApi.success('Đã xoá giảng viên')
      },
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {messageContextHolder}
      {modalContextHolder}
      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Hồ sơ giảng viên
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Thêm giảng viên
        </Button>
      </Space>

      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Tìm theo tên, email, số điện thoại hoặc môn dạy"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 360 }}
      />

      <Table
        rowKey="id"
        dataSource={filteredInstructors}
        columns={[
          { title: 'Họ tên', dataIndex: 'name' },
          { title: 'Email', dataIndex: 'email' },
          { title: 'Số điện thoại', dataIndex: 'phone' },
          {
            title: 'Môn dạy',
            dataIndex: 'subjects',
            render: (subjects: string[]) => (
              <Space wrap size={4}>
                {subjects.map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </Space>
            ),
          },
          {
            title: 'Giờ dạy / tuần',
            render: (_, ins) => {
              const hours = (weeklyMinutesById.get(ins.id) ?? 0) / 60
              const overloaded = hours > ins.maxHoursPerWeek
              return (
                <Space size={4}>
                  <span style={{ color: overloaded ? '#ff4d4f' : undefined }}>
                    {hours.toFixed(1)}h / {ins.maxHoursPerWeek}h
                  </span>
                  {overloaded && (
                    <Tag icon={<ExclamationCircleOutlined />} color="error">
                      Quá tải
                    </Tag>
                  )}
                </Space>
              )
            },
          },
          {
            title: 'Trạng thái',
            dataIndex: 'status',
            render: (status: Instructor['status']) => (
              <Tag color={status === 'active' ? 'success' : 'default'}>
                {status === 'active' ? 'Đang công tác' : 'Ngừng công tác'}
              </Tag>
            ),
          },
          {
            title: 'Hành động',
            render: (_, ins) => (
              <Space>
                <Button icon={<EditOutlined />} onClick={() => openEdit(ins)}>
                  Sửa
                </Button>
                <Button danger icon={<DeleteOutlined />} onClick={() => handleDeleteClick(ins)}>
                  Xoá
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title={editingId ? 'Cập nhật giảng viên' : 'Thêm giảng viên'}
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
            <Input placeholder="ten@sasuco.edu.vn" />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Nhập số điện thoại' }]}>
            <Input placeholder="09xxxxxxxx" />
          </Form.Item>
          <Form.Item name="subjects" label="Môn dạy">
            <Select mode="tags" placeholder="Nhập môn dạy rồi Enter" />
          </Form.Item>
          <Form.Item
            name="maxHoursPerWeek"
            label="Giới hạn giờ dạy / tuần"
            rules={[{ required: true, message: 'Nhập giới hạn giờ dạy' }]}
          >
            <InputNumber min={1} max={60} style={{ width: '100%' }} addonAfter="giờ" />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'active', label: 'Đang công tác' },
                { value: 'inactive', label: 'Ngừng công tác' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
