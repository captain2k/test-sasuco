'use client'

import { useMemo, useState } from 'react'
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
  Typography,
  message,
} from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { useDataStore, useEntityList } from '@/lib/store'
import { coursesReferencingRoom } from '@/lib/selectors'
import { COURSE_STATUS_LABEL, type Room } from '@/lib/types'

type FormValues = Omit<Room, 'id'>

export default function RoomsPage() {
  const [messageApi, messageContextHolder] = message.useMessage()
  const [modalApi, modalContextHolder] = Modal.useModal()
  const rooms = useEntityList((s) => s.rooms)
  const courses = useEntityList((s) => s.courses)
  const addRoom = useDataStore((s) => s.addRoom)
  const updateRoom = useDataStore((s) => s.updateRoom)
  const removeRoom = useDataStore((s) => s.removeRoom)

  const [form] = Form.useForm<FormValues>()
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return rooms
    return rooms.filter((r) => [r.name, r.location].some((field) => field.toLowerCase().includes(query)))
  }, [rooms, search])

  function openCreate() {
    setEditingId(null)
    form.resetFields()
    setOpen(true)
  }

  function openEdit(room: Room) {
    setEditingId(room.id)
    form.setFieldsValue(room)
    setOpen(true)
  }

  async function handleSubmit() {
    const values = await form.validateFields()
    if (editingId) {
      updateRoom(editingId, values)
      messageApi.success('Đã cập nhật phòng học')
    } else {
      addRoom(values)
      messageApi.success('Đã thêm phòng học')
    }
    setOpen(false)
  }

  function handleDeleteClick(room: Room) {
    const blocking = coursesReferencingRoom(room.id, courses)
    if (blocking.length > 0) {
      modalApi.error({
        title: 'Không thể xoá phòng học này',
        content: (
          <>
            <p>Phòng {room.name} đang được dùng bởi các khoá học chưa kết thúc:</p>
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
      title: 'Xoá phòng học này?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: () => {
        removeRoom(room.id)
        messageApi.success('Đã xoá phòng học')
      },
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {messageContextHolder}
      {modalContextHolder}
      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Phòng học
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Thêm phòng học
        </Button>
      </Space>

      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Tìm theo tên phòng hoặc vị trí"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 360 }}
      />

      <Table
        rowKey="id"
        dataSource={filteredRooms}
        columns={[
          { title: 'Tên phòng', dataIndex: 'name' },
          { title: 'Vị trí', dataIndex: 'location' },
          { title: 'Sức chứa', dataIndex: 'capacity', render: (c: number) => `${c} chỗ` },
          {
            title: 'Đang được dùng bởi',
            render: (_, room) => `${coursesReferencingRoom(room.id, courses).length} khoá học`,
          },
          {
            title: 'Hành động',
            render: (_, room) => (
              <Space>
                <Button icon={<EditOutlined />} onClick={() => openEdit(room)}>
                  Sửa
                </Button>
                <Button danger icon={<DeleteOutlined />} onClick={() => handleDeleteClick(room)}>
                  Xoá
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title={editingId ? 'Cập nhật phòng học' : 'Thêm phòng học'}
        open={open}
        onOk={handleSubmit}
        onCancel={() => setOpen(false)}
        okText={editingId ? 'Lưu thay đổi' : 'Thêm mới'}
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Tên phòng" rules={[{ required: true, message: 'Nhập tên phòng' }]}>
            <Input placeholder="P101" />
          </Form.Item>
          <Form.Item name="location" label="Vị trí" rules={[{ required: true, message: 'Nhập vị trí' }]}>
            <Input placeholder="Tầng 1 - Cơ sở A" />
          </Form.Item>
          <Form.Item name="capacity" label="Sức chứa" rules={[{ required: true, message: 'Nhập sức chứa' }]}>
            <InputNumber min={1} max={200} style={{ width: '100%' }} addonAfter="chỗ" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
