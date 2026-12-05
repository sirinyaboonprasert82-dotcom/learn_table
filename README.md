# ระบบจัดตารางสอนออนไลน์ (`learn_table`)

เว็บแอปพลิเคชันจัดตารางสอนสำหรับแผนกวิชาเทคโนโลยีสารสนเทศและการสื่อสาร พัฒนาด้วย **React + Vite + Tailwind CSS + TypeScript + Firebase**

## ความสามารถหลัก
- **Authentication & Role-based Access:** เข้าสู่ระบบด้วย Firebase Auth แยกสิทธิ์ **Admin** (จัดการข้อมูลทั้งหมดและจัดตารางสอน) และ **ครูผู้สอน** (ดูและพิมพ์ตารางสอนของตนเอง)
- **CRUD ข้อมูลพื้นฐานครบ 6 ส่วน + มอบหมายสอน:**
  - ข้อมูลชื่อสถานศึกษา, แผนกวิชา, และรายชื่อผู้ลงนามท้ายตาราง
  - ข้อมูลภาคเรียน
  - ข้อมูลครูผู้สอน (พร้อมตารางเลือกช่วงเวลาที่ไม่สะดวกสอน 5×11 และตั้งค่าคาบ Homeroom)
  - ข้อมูลรายวิชา (กำหนดรูปแบบการแบ่งคาบต่อสัปดาห์ เช่น `2+3`, `1+4`, `2+2` ได้อิสระ)
  - ข้อมูลกลุ่มเรียน (รองรับ ปวช./ปวส. และกลุ่มเรียนรวม/เรียนแยก)
  - ข้อมูลห้องเรียน (รองรับห้องปฏิบัติการ, ห้องทฤษฎี, และ `สถานประกอบการ`)
  - หน้ามอบหมายสอน (จับคู่ วิชา + ครู + กลุ่มเรียนเดี่ยวหรือเรียนรวม) พร้อมปุ่ม **นำเข้าข้อมูลตั้งต้นจากไฟล์ Excel**
- **ตั้งค่าเงื่อนไขการจัดตารางแบบยืดหยุ่น (Dynamic Rules):**
  - แก้ไขวันเรียน, เวลาคาบเรียน (11 คาบ `08:30–19:30`), คาบพักกลางวัน (`4` หรือ `5`), คาบกิจกรรมที่สงวนไว้ (วันพุธ คาบ `8–9`), เกณฑ์ชั่วโมงสอนครู (`เงื่อนไขพิเศษ`), และน้ำหนัก Soft Constraints ผ่านหน้า Admin โดยไม่ต้องแก้โค้ด
- **จัดตารางสอนอัตโนมัติ + แก้ไขแบบ Drag & Drop + พิมพ์แบบฟอร์มราชการ**

## การรันในเครื่อง (Local Development)
```bash
npm install
npm run dev
```

## การทดสอบและ Build
```bash
npm test
npm run build
```

## การ Deploy ขึ้น Firebase Hosting และ GitHub
1. เปิดใช้งาน **Authentication (Email/Password)** และ **Cloud Firestore** ในโปรเจกต์ Firebase (`learn-table-cb088`)
2. Deploy Firestore Rules และเว็บแอปขึ้น Firebase Hosting:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,hosting
   ```
3. สำหรับ CI/CD อัตโนมัติผ่าน GitHub Actions (`.github/workflows/firebase-hosting.yml`):
   - เพิ่ม Secret ชื่อ `FIREBASE_SERVICE_ACCOUNT_LEARN_TABLE_CB088` ใน GitHub Repository Settings → Secrets and variables → Actions
   - เมื่อ Push โค้ดขึ้น Branch `main` ระบบจะรัน Test, Build และ Deploy ขึ้น Firebase Hosting ให้อัตโนมัติ
