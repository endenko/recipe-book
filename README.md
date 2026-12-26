# 🍳 RecipeBook

**Sổ công thức cá nhân** — Danh sách recipe, tìm kiếm/sắp xếp, cook-mode hướng dẫn từng bước.

## Tính năng

### 🍽️ Thư viện (Browse)
- Lưới 6+ công thức (Việt Nam/Ý/Nhật Bản/Á Âu)
- 🔍 Tìm theo tên/nguyên liệu/bước
- 📂 Lọc theo ẩm thực + sắp xếp (ưa thích / thời gian / tên / độ khó)
- ❤️ Toggle yêu thích

### 🔥 Cook mode
- Xem đầy đủ nguyên liệu + các bước nấu
- 🛒 Tick checklist nguyên liệu (lưu localStorage)
- ✅ Bấm "Bước tiếp theo" — tiến độ bar + step counter
- Reset cuối công thức

## Cấu trúc
```
recipe-book/
├── index.html        # SPA 2 views (Browse / Cook mode)
├── style.css         # Design system (warm kitchen)
├── app.js            # State, render, cook-mode
├── js/
│   ├── utils.js      # Pure helpers (validation, sorting, filtering)
│   └── data.js       # 6 seed recipes
├── tests/            # 16 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**16 tests pass** ✓

## Dữ liệu localStorage
Key `recipe-book:state:v1` — JSON: `{ version, recipes[], checklist{} }`.

## License
MIT — xem file [LICENSE](./LICENSE).
