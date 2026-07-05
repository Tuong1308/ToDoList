# Listly — Ứng dụng Quản lý công việc (Todo List)

Bài test Intern Developer: xây dựng ứng dụng quản lý công việc với đầy đủ CRUD, đánh dấu
hoàn thành, tìm kiếm/lọc theo trạng thái, phân trang, sắp xếp và giao diện responsive theo
phong cách dark theme hiện đại (lấy cảm hứng từ Linear/Notion).

## Tech stack

| Phần        | Công nghệ |
|-------------|-----------|
| Frontend    | React 19 + TypeScript + Vite + Tailwind CSS v4 + lucide-react |
| Backend     | Node.js + Express 5 |
| Lưu trữ     | File JSON (`server/data/todos.json`) — xem lý do ở mục [Quyết định kỹ thuật](#quyết-định-kỹ-thuật--vì-sao) |
| Test        | Jest + Supertest (backend) |
| Container   | Docker + docker-compose |

## Cấu trúc thư mục

```
my-app/
├── src/                      # Frontend (React + TS)
│   ├── assets/                # Ảnh/icon tĩnh
│   ├── components/            # UI component (Sidebar, TaskRow, TaskModal...)
│   ├── context/               # TodosContext — state toàn cục (list, filter, CRUD)
│   ├── data/                  # Hằng số cấu hình (status/sort options)
│   ├── lib/                   # API client + helper functions
│   ├── types/                 # Type dùng chung (Todo, TodoQuery...)
│   ├── App.tsx                # Ghép layout: Sidebar + TopBar + danh sách + modal
│   └── main.tsx
├── server/                    # Backend (Node.js + Express)
│   ├── src/
│   │   ├── routes/             # Khai báo route
│   │   ├── controllers/        # Xử lý request/response
│   │   ├── models/              # Business logic + truy xuất dữ liệu
│   │   ├── middleware/          # Validate input, xử lý lỗi tập trung
│   │   ├── db/                  # Lớp đọc/ghi file JSON
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                  # Unit test (Jest + Supertest)
│   └── data/                    # File dữ liệu (tự tạo khi chạy, không commit)
├── docker-compose.yml
├── Dockerfile                  # Frontend (build bằng Vite, serve bằng nginx)
└── nginx.conf
```

## Yêu cầu môi trường

- Node.js ≥ 18 (khuyến nghị 20)
- npm ≥ 9
- (Tuỳ chọn) Docker + Docker Compose nếu muốn chạy bằng container

## Cách chạy dự án (development)

Cần mở **2 terminal** — một cho backend, một cho frontend.

### 1. Chạy backend

```bash
cd server
npm install
npm run dev        # chạy bằng nodemon, tự reload khi sửa code
# hoặc: npm start   # chạy thường, không auto-reload
```

Backend chạy tại `http://localhost:5000`. Kiểm tra nhanh: `curl http://localhost:5000/health`.

### 2. Chạy frontend

```bash
# ở thư mục gốc my-app/
npm install
npm run dev
```

Frontend chạy tại `http://localhost:5173`. Vite đã được cấu hình sẵn proxy để mọi request
`/api/...` từ frontend tự động được chuyển tới backend ở cổng 5000 (xem `vite.config.ts`) —
không cần chỉnh CORS hay hardcode domain khi phát triển local.

Mở `http://localhost:5173` để sử dụng ứng dụng.

## Cách chạy bằng Docker

```bash
# ở thư mục gốc my-app/
docker compose up --build
```

- Frontend: `http://localhost:8080`
- Backend: `http://localhost:5000`

Dữ liệu (`todos.json`) được lưu trong Docker volume `todo-data`, không bị mất khi
container restart. Dừng bằng `docker compose down` (thêm `-v` nếu muốn xoá luôn dữ liệu).

## Chạy unit test (backend)

```bash
cd server
npm test
```

19 test case bao phủ: tạo/sửa/xoá/toggle hợp lệ và không hợp lệ, lọc theo trạng thái,
tìm kiếm, phân trang, và các trường hợp lỗi (thiếu dữ liệu, id không tồn tại, body sai định
dạng, route không tồn tại...).

## API Documentation

Base URL: `/api/todos`

| Method | Endpoint             | Mô tả                                  |
|--------|-----------------------|-----------------------------------------|
| GET    | `/`                   | Lấy danh sách (hỗ trợ query bên dưới)  |
| GET    | `/stats`              | Số liệu tổng/đang làm/hoàn thành        |
| GET    | `/:id`                | Lấy chi tiết 1 công việc                |
| POST   | `/`                   | Tạo công việc mới                      |
| PUT    | `/:id`                | Sửa công việc                          |
| PATCH  | `/:id/toggle`         | Đánh dấu hoàn thành / chưa hoàn thành   |
| DELETE | `/:id`                | Xoá công việc                          |

**Query params cho `GET /api/todos`:**

| Param    | Giá trị                              | Mặc định    |
|----------|----------------------------------------|-------------|
| `search` | chuỗi tìm trong title/description      | `""`        |
| `status` | `all` \| `active` \| `completed`       | `all`       |
| `sortBy` | `createdAt` \| `updatedAt` \| `title`  | `createdAt` |
| `order`  | `asc` \| `desc`                        | `desc`      |
| `page`   | số nguyên ≥ 1                          | `1`         |
| `limit`  | số nguyên (tối đa 100)                 | `10`        |

**Response thành công:**
```json
{ "success": true, "data": [...], "meta": { "total": 12, "page": 1, "limit": 10, "totalPages": 2 } }
```

**Response lỗi:**
```json
{ "success": false, "message": "Dữ liệu không hợp lệ.", "errors": ["Tên công việc là bắt buộc..."] }
```

## Quyết định kỹ thuật & vì sao

- **Lưu trữ bằng file JSON thay vì SQLite/MySQL**: ban đầu định dùng `better-sqlite3`, nhưng
  việc build native module không ổn định trên một số môi trường không có sẵn toolchain
  (Python/`node-gyp`). Vì quy mô bài test không cần transaction phức tạp hay nhiều
  concurrent writes, một lớp lưu trữ file JSON (`server/src/db/index.js`) đơn giản, không có
  dependency native, chạy được ngay ở mọi máy chỉ với `npm install`. Toàn bộ phần đọc/ghi
  được cô lập trong 1 module — muốn đổi sang PostgreSQL/MongoDB cho production chỉ cần viết
  lại module này, không ảnh hưởng route/controller phía trên.
- **Kiến trúc backend theo lớp** (`routes → controller → model`) và middleware validate +
  xử lý lỗi tập trung, giúp dễ đọc, dễ test, dễ mở rộng.
- **Optimistic update** khi tick hoàn thành: UI phản hồi ngay lập tức, nếu API lỗi sẽ tự
  rollback lại trạng thái cũ và hiển thị thông báo lỗi.
- **Debounce ô tìm kiếm** (350ms) để tránh gọi API liên tục khi người dùng đang gõ.
- **Sidebar được thiết kế lại có chủ đích**: thay vì các mục "Projects/Teams" mang tính
  trang trí (không có trong yêu cầu đề bài), sidebar dùng đúng bố cục đó nhưng gắn chức năng
  thật — nhóm "Trạng thái" lọc theo `status`, nhóm "Sắp xếp" đổi `sortBy`/`order` — để không
  có phần UI nào "chỉ đẹp mà không hoạt động".

## Định hướng phát triển thêm

- Thay lớp lưu trữ file JSON bằng PostgreSQL/MongoDB khi cần chạy production thật với nhiều
  người dùng đồng thời.
- Thêm xác thực người dùng (mỗi người chỉ thấy công việc của mình).
- Deploy: frontend lên Vercel/Netlify, backend lên Render/Railway (nhớ set
  `VITE_API_BASE_URL` ở frontend nếu 2 domain khác nhau — xem `.env.example`).
