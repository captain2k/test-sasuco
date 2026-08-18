'use client'

import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  ClassSession,
  Course,
  Enrollment,
  Instructor,
  Room,
  Student,
} from './types'
import {
  seedCourses,
  seedEnrollments,
  seedInstructors,
  seedRooms,
  seedSessions,
  seedStudents,
} from './seed'

function byId<T extends { id: string }>(items: T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]))
}

function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key))
}

interface DataState {
  instructors: Record<string, Instructor>
  rooms: Record<string, Room>
  courses: Record<string, Course>
  sessions: Record<string, ClassSession>
  students: Record<string, Student>
  enrollments: Record<string, Enrollment>

  // Đánh dấu store đã đọc xong localStorage hay chưa (persist dùng skipHydration
  // để tránh lệch nội dung giữa render trên server và render đầu tiên trên client).
  hasHydrated: boolean
  setHasHydrated: (value: boolean) => void

  addInstructor: (data: Omit<Instructor, 'id'>) => void
  updateInstructor: (id: string, data: Partial<Omit<Instructor, 'id'>>) => void
  removeInstructor: (id: string) => void

  addRoom: (data: Omit<Room, 'id'>) => void
  updateRoom: (id: string, data: Partial<Omit<Room, 'id'>>) => void
  removeRoom: (id: string) => void

  addCourse: (data: Omit<Course, 'id'>) => string
  updateCourse: (id: string, data: Partial<Omit<Course, 'id'>>) => void
  removeCourse: (id: string) => void

  addSession: (courseId: string, data: Omit<ClassSession, 'id' | 'courseId'>) => void
  removeSession: (id: string) => void

  addStudent: (data: Omit<Student, 'id'>) => string
  updateStudent: (id: string, data: Partial<Omit<Student, 'id'>>) => void
  removeStudent: (id: string) => void

  enrollStudent: (courseId: string, studentId: string) => void
  cancelEnrollment: (id: string) => void
  removeEnrollment: (id: string) => void

  resetToSeed: () => void
  clearAll: () => void
}

const seedState = {
  instructors: byId(seedInstructors),
  rooms: byId(seedRooms),
  courses: byId(seedCourses),
  sessions: byId(seedSessions),
  students: byId(seedStudents),
  enrollments: byId(seedEnrollments),
}

const emptyState = {
  instructors: {},
  rooms: {},
  courses: {},
  sessions: {},
  students: {},
  enrollments: {},
}

export const useDataStore = create<DataState>()(
  persist(
    (set) => ({
      ...seedState,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),

      addInstructor: (data) =>
        set((state) => {
          const id = newId('ins')
          return {
            instructors: { ...state.instructors, [id]: { ...data, id } },
          }
        }),
      updateInstructor: (id, data) =>
        set((state) => {
          const current = state.instructors[id]
          if (!current) return state
          return {
            instructors: { ...state.instructors, [id]: { ...current, ...data } },
          }
        }),
      removeInstructor: (id) =>
        set((state) => {
          // Bỏ phân công giảng viên khỏi các khoá đang gán, không xoá khoá học.
          const courses = Object.fromEntries(
            Object.entries(state.courses).map(([cid, c]) =>
              c.instructorId === id ? [cid, { ...c, instructorId: null }] : [cid, c]
            )
          )
          return { instructors: omitKey(state.instructors, id), courses }
        }),

      addRoom: (data) =>
        set((state) => {
          const id = newId('room')
          return { rooms: { ...state.rooms, [id]: { ...data, id } } }
        }),
      updateRoom: (id, data) =>
        set((state) => {
          const current = state.rooms[id]
          if (!current) return state
          return { rooms: { ...state.rooms, [id]: { ...current, ...data } } }
        }),
      removeRoom: (id) =>
        set((state) => {
          const courses = Object.fromEntries(
            Object.entries(state.courses).map(([cid, c]) =>
              c.roomId === id ? [cid, { ...c, roomId: null }] : [cid, c]
            )
          )
          return { rooms: omitKey(state.rooms, id), courses }
        }),

      addCourse: (data) => {
        const id = newId('course')
        set((state) => ({
          courses: { ...state.courses, [id]: { ...data, id } },
        }))
        return id
      },
      updateCourse: (id, data) =>
        set((state) => {
          const current = state.courses[id]
          if (!current) return state
          return { courses: { ...state.courses, [id]: { ...current, ...data } } }
        }),
      removeCourse: (id) =>
        set((state) => {
          const sessions = Object.fromEntries(
            Object.entries(state.sessions).filter(([, s]) => s.courseId !== id)
          )
          const enrollments = Object.fromEntries(
            Object.entries(state.enrollments).filter((entry) => entry[1].courseId !== id)
          )
          return { courses: omitKey(state.courses, id), sessions, enrollments }
        }),

      addSession: (courseId, data) =>
        set((state) => {
          const id = newId('sess')
          const session: ClassSession = { ...data, id, courseId }
          return { sessions: { ...state.sessions, [id]: session } }
        }),
      removeSession: (id) =>
        set((state) => ({ sessions: omitKey(state.sessions, id) })),

      addStudent: (data) => {
        const id = newId('stu')
        set((state) => ({
          students: { ...state.students, [id]: { ...data, id } },
        }))
        return id
      },
      updateStudent: (id, data) =>
        set((state) => {
          const current = state.students[id]
          if (!current) return state
          return { students: { ...state.students, [id]: { ...current, ...data } } }
        }),
      removeStudent: (id) =>
        set((state) => {
          const enrollments = Object.fromEntries(
            Object.entries(state.enrollments).filter((entry) => entry[1].studentId !== id)
          )
          return { students: omitKey(state.students, id), enrollments }
        }),

      enrollStudent: (courseId, studentId) =>
        set((state) => {
          const alreadyActive = Object.values(state.enrollments).some(
            (e) => e.courseId === courseId && e.studentId === studentId && e.status === 'active'
          )
          if (alreadyActive) return state
          const id = newId('enr')
          const enrollment: Enrollment = {
            id,
            courseId,
            studentId,
            enrolledAt: new Date().toISOString(),
            status: 'active',
          }
          return { enrollments: { ...state.enrollments, [id]: enrollment } }
        }),
      cancelEnrollment: (id) =>
        set((state) => {
          const current = state.enrollments[id]
          if (!current) return state
          return {
            enrollments: {
              ...state.enrollments,
              [id]: { ...current, status: 'cancelled' },
            },
          }
        }),
      removeEnrollment: (id) =>
        set((state) => ({ enrollments: omitKey(state.enrollments, id) })),

      resetToSeed: () => set(seedState),
      clearAll: () => set(emptyState),
    }),
    {
      name: 'sasuco-storage',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        instructors: state.instructors,
        rooms: state.rooms,
        courses: state.courses,
        sessions: state.sessions,
        students: state.students,
        enrollments: state.enrollments,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)

// `Object.values(record)` tạo mảng mới ở mỗi lần gọi, nên không thể dùng trực tiếp
// làm selector của Zustand (snapshot khác nhau mỗi render -> cảnh báo/loop vô hạn
// từ useSyncExternalStore). Select thẳng Record (tham chiếu ổn định, chỉ đổi khi
// state thực sự thay đổi) rồi mới useMemo sang mảng.
export function useEntityList<T>(selector: (state: DataState) => Record<string, T>): T[] {
  const record = useDataStore(selector)
  return useMemo(() => Object.values(record), [record])
}
