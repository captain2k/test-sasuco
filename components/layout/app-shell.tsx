'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Layout, Menu, Typography } from 'antd'
import type { MenuProps } from 'antd'
import {
  BookOutlined,
  CalendarOutlined,
  HomeOutlined,
  PieChartOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'

const { Sider, Header, Content } = Layout

const NAV_ITEMS: Required<MenuProps>['items'] = [
  { key: '/', icon: <PieChartOutlined />, label: <Link href="/">Tổng quan</Link> },
  { key: '/courses', icon: <BookOutlined />, label: <Link href="/courses">Khoá học</Link> },
  {
    key: '/schedule',
    icon: <CalendarOutlined />,
    label: <Link href="/schedule">Lịch học & lịch dạy</Link>,
  },
  { key: '/instructors', icon: <TeamOutlined />, label: <Link href="/instructors">Giảng viên</Link> },
  { key: '/rooms', icon: <HomeOutlined />, label: <Link href="/rooms">Phòng học</Link> },
  { key: '/students', icon: <UserOutlined />, label: <Link href="/students">Học viên</Link> },
]

const NAV_KEYS = NAV_ITEMS.map((item) => item!.key as string)

function selectedKeyFor(pathname: string) {
  if (pathname === '/') return '/'
  const match = NAV_KEYS.filter((key) => key !== '/' && pathname.startsWith(key))
  return match[0] ?? '/'
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth={0} width={240}>
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
            Sasuco Admin
          </Typography.Title>
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[selectedKeyFor(pathname)]} items={NAV_ITEMS} />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            paddingInline: 24,
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Typography.Title level={5} style={{ margin: 0 }}>
            Hệ thống quản lý đào tạo 
          </Typography.Title>
        </Header>
        <Content style={{ margin: 24 }}>{children}</Content>
      </Layout>
    </Layout>
  )
}
