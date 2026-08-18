'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Alert, Card, Col, Empty, Progress, Row, Statistic, Table, Tag, Typography } from 'antd'
import {
  BookOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { useEntityList } from '@/lib/store'
import { atRiskCourses, countByStatus, fillRate, upcomingCourses } from '@/lib/selectors'
import { COURSE_STATUS_COLOR, COURSE_STATUS_LABEL } from '@/lib/types'

export default function DashboardPage() {
  const courses = useEntityList((s) => s.courses)
  const enrollments = useEntityList((s) => s.enrollments)
  const sessions = useEntityList((s) => s.sessions)
  const instructors = useEntityList((s) => s.instructors)
  const rooms = useEntityList((s) => s.rooms)
  const students = useEntityList((s) => s.students)

  const statusCounts = useMemo(() => countByStatus(courses), [courses])
  // `today` cố định trong 1 lần render trang, không cần đưa vào state hay tính lại mỗi tick.
  const today = useMemo(() => new Date(), [])
  const upcoming = useMemo(() => upcomingCourses(courses, today, 5), [courses, today])
  const risky = useMemo(
    () => atRiskCourses(courses, enrollments, sessions, instructors, rooms),
    [courses, enrollments, sessions, instructors, rooms]
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Tổng quan vận hành
      </Typography.Title>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic title="Tổng số khoá" value={courses.length} prefix={<BookOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic
              title="Đang mở đăng ký"
              value={statusCounts.open}
              style={{ color: '#1677ff' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic
              title="Đang diễn ra"
              value={statusCounts.ongoing}
              style={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic title="Đã kết thúc" value={statusCounts.ended} prefix={<CalendarOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic
              title="Đã huỷ"
              value={statusCounts.cancelled}
              style={{ color: '#ff4d4f' }}
              prefix={<StopOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card>
            <Statistic
              title="Có nguy cơ huỷ"
              value={risky.length}
              style={{ color: risky.length > 0 ? '#faad14' : undefined }}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Giảng viên" value={instructors.length} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Phòng học" value={rooms.length} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Học viên" value={students.length} />
          </Card>
        </Col>
      </Row>

      <Card title="Khoá sắp khai giảng / đang mở đăng ký">
        {upcoming.length === 0 ? (
          <Empty description="Không có khoá nào sắp khai giảng" />
        ) : (
          <Table
            rowKey={(row) => row.course.id}
            pagination={false}
            dataSource={upcoming}
            columns={[
              {
                title: 'Khoá học',
                render: (_, row) => <Link href={`/courses/${row.course.id}`}>{row.course.name}</Link>,
              },
              {
                title: 'Trạng thái',
                render: (_, row) => (
                  <Tag color={COURSE_STATUS_COLOR[row.course.status]}>
                    {COURSE_STATUS_LABEL[row.course.status]}
                  </Tag>
                ),
              },
              {
                title: 'Khai giảng',
                render: (_, row) =>
                  row.daysUntilStart >= 0
                    ? `${row.course.startDate} (còn ${row.daysUntilStart} ngày)`
                    : `${row.course.startDate} (đã qua ${Math.abs(row.daysUntilStart)} ngày)`,
              },
              {
                title: 'Tỉ lệ đăng ký',
                render: (_, row) => {
                  const rate = fillRate(row.course, enrollments)
                  return (
                    <Progress
                      percent={Math.round(rate * 100)}
                      size="small"
                      status={rate === 0 ? 'exception' : undefined}
                    />
                  )
                },
              },
            ]}
          />
        )}
      </Card>

      <Card title="Khoá có nguy cơ phải huỷ">
        {risky.length === 0 ? (
          <Alert type="success" showIcon message="Hiện không có khoá nào có nguy cơ phải huỷ" />
        ) : (
          <Table
            rowKey={(row) => row.course.id}
            pagination={false}
            dataSource={risky}
            columns={[
              {
                title: 'Khoá học',
                render: (_, row) => <Link href={`/courses/${row.course.id}`}>{row.course.name}</Link>,
              },
              {
                title: 'Trạng thái',
                render: (_, row) => (
                  <Tag color={COURSE_STATUS_COLOR[row.course.status]}>
                    {COURSE_STATUS_LABEL[row.course.status]}
                  </Tag>
                ),
              },
              {
                title: 'Lý do',
                render: (_, row) => (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {row.reasons.map((reason) => (
                      <Tag color="warning" key={reason}>
                        {reason}
                      </Tag>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>
    </div>
  )
}
