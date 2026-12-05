import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardList,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Settings2,
  Sliders,
  UserCog,
  Users,
  GraduationCap,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';

export function Layout() {
  const { profile, logout } = useAuth();
  const { schoolSettings, semesters, activeSemesterId, setActiveSemesterId } = useData();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = profile?.role === 'admin';

  const adminNav = [
    { to: '/', label: 'แดชบอร์ด', icon: LayoutDashboard },
    { to: '/timetable', label: 'จัดตารางสอน', icon: CalendarClock },
    { to: '/print', label: 'พิมพ์ตารางสอน', icon: Printer },
    { to: '/assignments', label: 'มอบหมายสอน', icon: ClipboardList },
    { to: '/teachers', label: 'ข้อมูลครูผู้สอน', icon: Users },
    { to: '/subjects', label: 'ข้อมูลรายวิชา', icon: BookOpen },
    { to: '/groups', label: 'ข้อมูลกลุ่มเรียน', icon: GraduationCap },
    { to: '/rooms', label: 'ข้อมูลห้องเรียน', icon: DoorOpen },
    { to: '/semesters', label: 'ข้อมูลภาคเรียน', icon: Calendar },
    { to: '/school', label: 'ข้อมูลสถานศึกษา', icon: Building2 },
    { to: '/rules', label: 'เงื่อนไขการจัดตาราง', icon: Sliders },
    { to: '/users', label: 'จัดการผู้ใช้งาน', icon: UserCog },
  ];

  const teacherNav = [
    { to: '/', label: 'ตารางสอนของฉัน', icon: CalendarClock },
    { to: '/print', label: 'พิมพ์ตารางสอน', icon: Printer },
  ];

  const navItems = isAdmin ? adminNav : teacherNav;

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-sky-400 tracking-wide">LEARN TABLE</div>
            <div className="text-xs text-slate-300 truncate max-w-[185px]">
              {schoolSettings.schoolName}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-sky-600 text-white font-medium'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-2 py-1.5 rounded bg-slate-800/70">
            <div className="text-xs font-medium text-white truncate">{profile?.displayName}</div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>{isAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'ครูผู้สอน (Teacher)'}</span>
              <Settings2 className="w-3 h-3" />
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-slate-800">
                ระบบจัดตารางสอน — แผนกวิชา{schoolSettings.departmentName}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">ภาคเรียน:</label>
            <select
              value={activeSemesterId}
              onChange={(e) => setActiveSemesterId(e.target.value)}
              className="text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {semesters.length === 0 && <option value="">ยังไม่มีภาคเรียน</option>}
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} {s.isActive ? '(ปัจจุบัน)' : ''}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
