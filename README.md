# Sasuco Admin

UI quản lý khoá học, giảng viên, sinh viên cho admin trung tâm đào tạo. Đây là **dự án demo phía Frontend**: không có backend/API, toàn bộ dữ liệu sống ở trình duyệt (localStorage) và được seed sẵn ở lần chạy đầu tiên.

## Công nghệ sử dụng

- **Next.js 16 (App Router)** + **React 19** + **TypeScript**
- **antd** (Ant Design) — thư viện UI, locale tiếng Việt (`viVN`)
- **Zustand** (`persist` middleware) — state management, đồng bộ xuống `localStorage`
- **Tailwind CSS v4** — utility CSS cho layout ngoài phạm vi component antd
- **dayjs** — xử lý ngày giờ (đi kèm antd DatePicker/TimePicker)

## Kiến trúc dữ liệu & state management

Vì không có backend, `lib/store.ts` đóng vai trò như một "mini DB" phía client:

- Dữ liệu được **chuẩn hoá theo id** dạng `Record<id, Entity>` cho từng loại thực thể (`instructors`, `rooms`, `courses`, `sessions`, `students`, `enrollments`), giúp các thao tác thêm/sửa/xoá và tra cứu quan hệ (khoá ↔ giảng viên ↔ phòng ↔ học viên) đơn giản, hiệu quả.
- Dùng middleware `persist` của Zustand để tự động lưu xuống `localStorage` (`key: sasuco-storage`) — dữ liệu không mất khi tải lại trang.
- `persist` được cấu hình `skipHydration: true`, rồi `components/layout/hydration-gate.tsx` chủ động gọi `rehydrate()` sau khi mount trên client. Nhờ vậy nội dung render trên server (SSR) và lần render đầu tiên trên client luôn giống nhau (đều là dữ liệu seed mặc định), tránh lỗi *hydration mismatch* của React/Next.js.
- Nếu `localStorage` trống (lần chạy đầu), state mặc định là dữ liệu mẫu trong `lib/seed.ts`. Nếu đã có dữ liệu người dùng, `persist` sẽ nạp đè lên seed.
- Hook `useEntityList` (trong `lib/store.ts`) giúp lấy danh sách `Object.values(record)` một cách an toàn cho `useSyncExternalStore` (Zustand): select thẳng `Record` (tham chiếu ổn định) rồi mới `useMemo` sang mảng ở lớp component, tránh lỗi *"getSnapshot should be cached"*.
- `lib/selectors.ts` chứa toàn bộ logic nghiệp vụ "phái sinh" (derived), tách khỏi UI: tính tỉ lệ đăng ký, khoá sắp khai giảng, giờ dạy/tuần của giảng viên, phát hiện trùng lịch (giảng viên/phòng/học viên), khoá có nguy cơ phải huỷ, và các khoá đang ràng buộc một hồ sơ (dùng để chặn xoá).

## Cấu trúc thư mục

```
app/
  layout.tsx              # AntdRegistry + ConfigProvider (locale vi) + HydrationGate + AppShell
  page.tsx                 # Dashboard - tổng quan vận hành
  instructors/page.tsx     # Hồ sơ giảng viên (CRUD)
  rooms/page.tsx            # Phòng học (CRUD)
  students/page.tsx         # Hồ sơ học viên (CRUD)
  courses/page.tsx          # Danh sách khoá học (CRUD nhanh)
  courses/[id]/page.tsx     # Chi tiết khoá học: sửa thông tin, lịch dạy, đăng ký học viên
  schedule/page.tsx         # Thời khoá biểu theo tuần, lọc theo giảng viên/phòng

components/layout/
  app-shell.tsx             # Layout khung: Sider điều hướng + Header
  hydration-gate.tsx        # Chặn render cho tới khi store đọc xong localStorage

lib/
  types.ts                  # Domain model (Instructor, Room, Course, ClassSession, Student, Enrollment...)
  seed.ts                   # Dữ liệu mẫu khởi tạo (có sẵn tình huống rủi ro để demo cảnh báo)
  store.ts                  # Zustand store + persist + toàn bộ action CRUD
  selectors.ts               # Logic tính toán/derived: tỉ lệ đăng ký, phát hiện trùng lịch, nguy cơ huỷ...
```

## Các chức năng đã làm

**Dashboard (`/`)**
- Số lượng khoá học theo trạng thái (nháp / đang mở đăng ký / đang diễn ra / đã kết thúc / đã huỷ)
- Danh sách khoá sắp khai giảng kèm số ngày còn lại và tỉ lệ đăng ký
- Danh sách khoá **có nguy cơ phải huỷ** kèm lý do cụ thể (chưa có học viên, giảng viên quá tải, giảng viên/phòng trùng lịch)
- Số liệu tổng: giảng viên, phòng học, học viên

**Hồ sơ giảng viên (`/instructors`)**
- CRUD đầy đủ, tìm kiếm theo tên/email/SĐT/môn dạy
- Hiển thị số giờ dạy/tuần hiện tại so với giới hạn, cảnh báo "Quá tải"
- Xoá bị **chặn cứng** nếu giảng viên đang phụ trách khoá học chưa kết thúc — hiện danh sách khoá đang giữ

**Phòng học (`/rooms`)**
- CRUD đầy đủ, tìm kiếm theo tên/vị trí
- Hiển thị số khoá học đang dùng phòng
- Xoá bị chặn cứng nếu phòng đang được khoá học chưa kết thúc sử dụng

**Hồ sơ học viên (`/students`)**
- CRUD đầy đủ, tìm kiếm theo tên/email/SĐT
- Hiển thị số khoá đang đăng ký (active)
- Xoá bị chặn cứng nếu học viên đang đăng ký khoá học chưa kết thúc

**Khoá học (`/courses`, `/courses/[id]`)**
- Danh sách + tạo nhanh, tìm kiếm theo mã/tên/môn/giảng viên/phòng
- Trang chi tiết: sửa thông tin (giảng viên, phòng, sĩ số, thời gian, trạng thái), quản lý lịch dạy trong tuần, đăng ký/huỷ đăng ký học viên
- Banner cảnh báo nếu khoá đang có nguy cơ phải huỷ

**Lịch học & lịch dạy (`/schedule`)**
- Thời khoá biểu theo tuần (tab theo thứ), lọc theo giảng viên hoặc phòng học
- Gắn tag "Trùng lịch giảng viên" / "Trùng phòng" trực tiếp trên thời khoá biểu

**Phát hiện & chặn xung đột lịch**
- *Chặn cứng* (không cho thực hiện) khi: thêm buổi học mà phòng hoặc giảng viên của khoá đang bận ở khung giờ đó với khoá khác; đăng ký học viên vào khoá trùng giờ với khoá học viên đang học
- *Cảnh báo xuyên suốt* (Dashboard, trang Lịch, banner chi tiết khoá học) cho mọi xung đột phát sinh gián tiếp (ví dụ đổi giảng viên/phòng ở form thông tin khoá học)

## Bắt đầu

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Dữ liệu được lưu tự động vào `localStorage` của trình duyệt — xoá cache/localStorage sẽ reset về dữ liệu mẫu ban đầu.
