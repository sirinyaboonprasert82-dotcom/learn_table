import React, { useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Room } from '../types';

const emptyRoom = (): Room => ({
  id: '',
  code: '',
  name: '',
  roomType: 'lab',
  capacity: 40,
  allowMultipleClasses: false,
});

export function RoomsPage() {
  const { rooms, saveRoom, deleteRoom } = useData();
  const [editing, setEditing] = useState<Room | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = editing.id || `room-${editing.code.trim().toLowerCase()}-${Date.now()}`;
      await saveRoom({
        ...editing,
        id,
        code: editing.code.trim(),
        name: editing.name.trim(),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const typeLabel: Record<Room['roomType'], string> = {
    lab: 'ห้องปฏิบัติการคอมพิวเตอร์',
    theory: 'ห้องเรียนทฤษฎี',
    enterprise: 'สถานประกอบการ',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ข้อมูลห้องเรียนและสถานที่เรียน</h2>
          <p className="text-sm text-slate-500">
            จัดการห้องเรียน (เช่น IT4, IT5 และสถานประกอบการ) พร้อมกำหนดประเภทและความจุ
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyRoom())}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มห้องเรียน</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs">
            <tr>
              <th className="text-left px-4 py-3">รหัสห้อง</th>
              <th className="text-left px-4 py-3">ชื่อห้อง / สถานที่</th>
              <th className="text-center px-4 py-3">ประเภท</th>
              <th className="text-center px-4 py-3">ความจุ</th>
              <th className="text-center px-4 py-3">ใช้พร้อมกันหลายกลุ่ม</th>
              <th className="text-right px-4 py-3">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rooms.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-semibold text-slate-800">{r.code}</td>
                <td className="px-4 py-2.5 text-slate-700">{r.name}</td>
                <td className="px-4 py-2.5 text-center text-xs">{typeLabel[r.roomType]}</td>
                <td className="px-4 py-2.5 text-center">{r.capacity} คน</td>
                <td className="px-4 py-2.5 text-center text-xs">
                  {r.allowMultipleClasses ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">อนุญาต</span>
                  ) : (
                    <span className="text-slate-400">1 กลุ่ม/คาบ</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...r })}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`ลบห้อง "${r.code}" ใช่หรือไม่?`)) deleteRoom(r.id);
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขห้องเรียน' : 'เพิ่มห้องเรียน'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">รหัสห้อง</label>
                <input
                  type="text"
                  required
                  value={editing.code}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  placeholder="เช่น IT6 หรือ สถานประกอบการ"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อห้อง / สถานที่</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ประเภทห้อง</label>
                  <select
                    value={editing.roomType}
                    onChange={(e) =>
                      setEditing({ ...editing, roomType: e.target.value as Room['roomType'] })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="lab">ห้องปฏิบัติการคอมพิวเตอร์</option>
                    <option value="theory">ห้องเรียนทฤษฎี</option>
                    <option value="enterprise">สถานประกอบการ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ความจุ (คน)</label>
                  <input
                    type="number"
                    min={1}
                    value={editing.capacity}
                    onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.allowMultipleClasses)}
                  onChange={(e) =>
                    setEditing({ ...editing, allowMultipleClasses: e.target.checked })
                  }
                />
                <span>อนุญาตให้จัดหลายคลาสพร้อมกัน (เหมาะสำหรับ &ldquo;สถานประกอบการ&rdquo;)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
