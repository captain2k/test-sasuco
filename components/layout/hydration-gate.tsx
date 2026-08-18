'use client'

import { useEffect, useRef } from 'react'
import { Spin } from 'antd'
import { useDataStore } from '@/lib/store'

// Store dùng persist({ skipHydration: true }) để state ban đầu trên server và
// lần render đầu tiên trên client giống hệt nhau (đều là dữ liệu seed mặc định),
// tránh lỗi lệch hydration. Component này chủ động gọi rehydrate() sau khi mount
// (chỉ chạy trên client) và chỉ render nội dung thật khi đã đọc xong localStorage.
export function HydrationGate({ children }: { children: React.ReactNode }) {
  const hasHydrated = useDataStore((state) => state.hasHydrated)
  const triggered = useRef(false)

  useEffect(() => {
    if (triggered.current) return
    triggered.current = true
    useDataStore.persist.rehydrate()
  }, [])

  if (!hasHydrated) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
        }}
      >
        <Spin size="large" />
        <span style={{ color: 'rgba(0,0,0,0.45)' }}>Đang tải dữ liệu...</span>
      </div>
    )
  }

  return <>{children}</>
}
