'use client'

import { useMemo, useState } from 'react'
import { Card, Empty, Select, Space, Table, Tabs, Tag, Typography } from 'antd'
import { useEntityList } from '@/lib/store'
import { instructorScheduleConflicts, roomScheduleConflicts } from '@/lib/selectors'
import { COURSE_STATUS_COLOR, COURSE_STATUS_LABEL, WEEKDAY_LABEL, type Weekday } from '@/lib/types'

const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7]

export default function SchedulePage() {
  const sessions = useEntityList((s) => s.sessions)
  const courses = useEntityList((s) => s.courses)
  const instructors = useEntityList((s) => s.instructors)
  const rooms = useEntityList((s) => s.rooms)

  const [instructorId, setInstructorId] = useState<string | undefined>()
  const [roomId, setRoomId] = useState<string | undefined>()

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses])
  const instructorById = useMemo(() => new Map(instructors.map((i) => [i.id, i])), [instructors])
  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms])

  // Gom trước tập khoá học đang bị trùng lịch (giảng viên hoặc phòng), để tô cảnh báo trực tiếp trên thời khoá biểu.
  const instructorConflictCourseIds = useMemo(() => {
    const ids = new Set<string>()
    for (const ins of instructors) {
      for (const conflict of instructorScheduleConflicts(ins.id, courses, sessions)) {
        ids.add(conflict.courseId)
        ids.add(conflict.otherCourseId)
      }
    }
    return ids
  }, [instructors, courses, sessions])

  const roomConflictCourseIds = useMemo(() => {
    const ids = new Set<string>()
    for (const room of rooms) {
      for (const conflict of roomScheduleConflicts(room.id, courses, sessions)) {
        ids.add(conflict.courseId)
        ids.add(conflict.otherCourseId)
      }
    }
    return ids
  }, [rooms, courses, sessions])

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const course = courseById.get(s.courseId)
      if (!course) return false
      if (instructorId && course.instructorId !== instructorId) return false
      if (roomId && course.roomId !== roomId) return false
      return true
    })
  }, [sessions, courseById, instructorId, roomId])

  const tabs = WEEKDAYS.map((day) => {
    const daySessions = filteredSessions
      .filter((s) => s.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

    return {
      key: String(day),
      label: WEEKDAY_LABEL[day],
      children:
        daySessions.length === 0 ? (
          <Empty description="Không có buổi học nào" />
        ) : (
          <Table
            rowKey="id"
            pagination={false}
            dataSource={daySessions}
            columns={[
              { title: 'Giờ', render: (_, s) => `${s.startTime} - ${s.endTime}` },
              {
                title: 'Khoá học',
                render: (_, s) => courseById.get(s.courseId)?.name ?? '—',
              },
              {
                title: 'Giảng viên',
                render: (_, s) => {
                  const course = courseById.get(s.courseId)
                  const instructor = course?.instructorId ? instructorById.get(course.instructorId) : undefined
                  return instructor?.name ?? 'Chưa phân công'
                },
              },
              {
                title: 'Phòng',
                render: (_, s) => {
                  const course = courseById.get(s.courseId)
                  const room = course?.roomId ? roomById.get(course.roomId) : undefined
                  return room?.name ?? 'Chưa phân phòng'
                },
              },
              {
                title: 'Trạng thái',
                render: (_, s) => {
                  const course = courseById.get(s.courseId)
                  if (!course) return null
                  return (
                    <Space size={4} wrap>
                      <Tag color={COURSE_STATUS_COLOR[course.status]}>{COURSE_STATUS_LABEL[course.status]}</Tag>
                      {instructorConflictCourseIds.has(course.id) && <Tag color="error">Trùng lịch giảng viên</Tag>}
                      {roomConflictCourseIds.has(course.id) && <Tag color="volcano">Trùng phòng</Tag>}
                    </Space>
                  )
                },
              },
            ]}
          />
        ),
    }
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Lịch học & lịch dạy
      </Typography.Title>

      <Card>
        <Space wrap>
          <Select
            allowClear
            placeholder="Tất cả giảng viên"
            style={{ width: 220 }}
            value={instructorId}
            onChange={setInstructorId}
            options={instructors.map((i) => ({ value: i.id, label: i.name }))}
          />
          <Select
            allowClear
            placeholder="Tất cả phòng học"
            style={{ width: 200 }}
            value={roomId}
            onChange={setRoomId}
            options={rooms.map((r) => ({ value: r.id, label: r.name }))}
          />
        </Space>
      </Card>

      <Card>
        <Tabs items={tabs} />
      </Card>
    </div>
  )
}
