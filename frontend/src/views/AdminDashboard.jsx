import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  MapPin, 
  Truck, 
  Users, 
  Bell, 
  Settings, 
  LogOut, 
  Plus, 
  Map as MapIcon,
  Search,
  BookOpen,
  MessageSquare,
  AlertTriangle,
  History,
  Train
} from 'lucide-react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [offices, setOffices] = useState([]);
  const [users, setUsers] = useState([]);
  const [markerPos, setMarkerPos] = useState([30.0444, 31.2357]); // Cairo
  const [officeForm, setOfficeForm] = useState({ name: '', code: '', address: '' });
  const [userForm, setUserForm] = useState({ 
    username: '', password: '', full_name: '', phone: '', role: 'employee', 
    permissions: { booking: false, inquiries: false, complaints: false, notifications: false, training: false } 
  });
  const [editingUser, setEditingUser] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchProvinces();
    fetchOffices();
    fetchNotifications();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const res = await axios.get('http://localhost:5000/api/users', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setUsers(res.data);
    } catch (err) { console.error(err); }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (editingUser) {
        await axios.put(`http://localhost:5000/api/users/${editingUser.id}`, userForm, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        alert('تم تحديث بيانات الموظف');
      } else {
        await axios.post('http://localhost:5000/api/users', userForm, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        alert('تم إضافة الموظف بنجاح');
      }
      fetchUsers();
      resetUserForm();
    } catch (err) { alert('خطأ في العملية'); }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) return;
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.delete(`http://localhost:5000/api/users/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      fetchUsers();
    } catch (err) { alert('خطأ في الحذف'); }
  };

  const editUser = (user) => {
    setEditingUser(user);
    setUserForm({
      ...user,
      password: '', // Don't show password
      permissions: typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions
    });
    setActiveTab('users');
  };

  const resetUserForm = () => {
    setEditingUser(null);
    setUserForm({ 
      username: '', password: '', full_name: '', phone: '', role: 'employee', 
      permissions: { booking: false, inquiries: false, complaints: false, notifications: false, training: false } 
    });
  };

  const fetchProvinces = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/provinces');
      setProvinces(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchDistricts = async (provinceId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/districts/${provinceId}`);
      setDistricts(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchOffices = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/offices');
      setOffices(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchNotifications = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const res = await axios.get('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setNotifications(res.data);
    } catch (err) { console.error(err); }
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setMarkerPos([e.latlng.lat, e.latlng.lng]);
      },
    });
    return markerPos ? <Marker position={markerPos}><Popup>موقع المكتب</Popup></Marker> : null;
  };

  const handleAddOffice = async (e) => {
    e.preventDefault();
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.post('http://localhost:5000/api/offices', {
        ...officeForm,
        district_id: selectedDistrict,
        lat: markerPos[0],
        lng: markerPos[1]
      }, { headers: { Authorization: `Bearer ${user.token}` } });
      alert('تم إضافة المكتب بنجاح');
      fetchOffices();
    } catch (err) { alert('خطأ في الإضافة'); }
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans rtl">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-l border-slate-800 p-6 flex flex-col gap-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center">
            <ShieldAlert className="text-white" size={24} />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">KB-CALL Admin</span>
        </div>

        <nav className="flex flex-col gap-2 flex-grow">
          <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={20}/>} label="لوحة التحكم" />
          <NavItem active={activeTab === 'offices'} onClick={() => setActiveTab('offices')} icon={<MapPin size={20}/>} label="إدارة المكاتب" />
          <NavItem active={activeTab === 'shipments'} onClick={() => setActiveTab('shipments')} icon={<Truck size={20}/>} label="أنواع الشحن" />
          <NavItem active={activeTab === 'training'} onClick={() => setActiveTab('training')} icon={<BookOpen size={20}/>} label="التدريب" />
          <NavItem active={activeTab === 'notifications'} onClick={() => setActiveTab('notifications')} icon={<Bell size={20}/>} label="التنبيهات" />
          <NavItem active={activeTab === 'users'} onClick={() => setActiveTab('users')} icon={<Users size={20}/>} label="المستخدمين" />
          <NavItem active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} icon={<History size={20}/>} label="التقارير" />
        </nav>

        <button onClick={onLogout} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 transition-all mt-auto border border-transparent hover:border-red-500/20">
          <LogOut size={20} />
          <span>تسجيل الخروج</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-8 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <header className="flex justify-between items-center">
              <div>
                <h2 className="text-3xl font-bold">لوحة التحكم</h2>
                <p className="text-slate-400 mt-1">مرحباً بك، المشرف العام</p>
              </div>
              <div className="flex gap-4">
                <button className="bg-slate-800 p-3 rounded-xl border border-slate-700 relative">
                  <Bell size={24} />
                  <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-800"></span>
                </button>
                <div className="flex items-center gap-3 bg-slate-800 p-2 pr-4 rounded-xl border border-slate-700">
                  <span className="font-medium">أدمن النظام</span>
                  <div className="w-10 h-10 bg-gradient-to-tr from-purple-500 to-blue-500 rounded-lg"></div>
                </div>
              </div>
            </header>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard title="إجمالي المكاتب" value={offices.length} icon={<MapPin className="text-blue-400" />} />
              <StatCard title="الشحنات النشطة" value="1,284" icon={<Truck className="text-green-400" />} />
              <StatCard title="الموظفين" value="56" icon={<Users className="text-purple-400" />} />
              <StatCard title="تنبيهات عاجلة" value={notifications.length} icon={<AlertTriangle className="text-yellow-400" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <MapIcon size={20} />
                    خريطة المكاتب
                  </h3>
                  <button className="text-sm text-purple-400 hover:underline">عرض الكل</button>
                </div>
                <div className="h-96 bg-slate-800 rounded-xl overflow-hidden border border-slate-700">
                  <MapContainer center={[30.0444, 31.2357]} zoom={10} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    {offices.map(office => (
                      <Marker key={office.id} position={[office.lat, office.lng]}>
                        <Popup>
                          <div className="text-slate-900 font-sans">
                            <p className="font-bold">{office.name}</p>
                            <p className="text-xs">{office.address}</p>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                  </MapContainer>
                </div>
              </div>

              <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Bell size={20} />
                  آخر التنبيهات
                </h3>
                <div className="space-y-4">
                  {notifications.slice(0, 5).map(note => (
                    <div key={note.id} className="p-4 bg-slate-800/50 rounded-xl border-r-4 border-r-purple-500 border border-slate-700">
                      <p className="font-bold text-sm">{note.title}</p>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{note.content}</p>
                      <span className="text-[10px] text-slate-500 mt-2 block">{new Date(note.created_at).toLocaleString('ar-EG')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'offices' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-bold">إدارة المكاتب والمواقع</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-slate-900/50 p-8 rounded-2xl border border-slate-800">
                <h3 className="text-xl font-bold mb-6">إضافة مكتب جديد</h3>
                <form onSubmit={handleAddOffice} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-2">المحافظة</label>
                      <select 
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                        onChange={(e) => { setSelectedProvince(e.target.value); fetchDistricts(e.target.value); }}
                      >
                        <option value="">اختر المحافظة</option>
                        {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-2">المركز / القسم</label>
                      <select 
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                        onChange={(e) => setSelectedDistrict(e.target.value)}
                        disabled={!selectedProvince}
                      >
                        <option value="">اختر المركز</option>
                        {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-2">اسم المكتب</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                      value={officeForm.name}
                      onChange={(e) => setOfficeForm({...officeForm, name: e.target.value})}
                      placeholder="مثلاً: مكتب بريد رمسيس"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-2">كود المكتب (Unique)</label>
                      <input 
                        type="text" 
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                        value={officeForm.code}
                        onChange={(e) => setOfficeForm({...officeForm, code: e.target.value})}
                        placeholder="OFF-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-2">العنوان</label>
                      <input 
                        type="text" 
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                        value={officeForm.address}
                        onChange={(e) => setOfficeForm({...officeForm, address: e.target.value})}
                        placeholder="الشارع، رقم المبنى..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-2">تحديد الموقع من الخريطة</label>
                    <div className="h-64 rounded-xl overflow-hidden border border-slate-700">
                      <MapContainer center={[30.0444, 31.2357]} zoom={6} style={{ height: '100%', width: '100%' }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <LocationMarker />
                      </MapContainer>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">إحداثيات: {markerPos[0].toFixed(5)}, {markerPos[1].toFixed(5)}</p>
                  </div>
                  <button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl transition-all">
                    حفظ المكتب
                  </button>
                </form>
              </div>

              <div className="bg-slate-900/50 p-8 rounded-2xl border border-slate-800">
                <h3 className="text-xl font-bold mb-6">المكاتب المسجلة</h3>
                <div className="space-y-4">
                  {offices.map(office => (
                    <div key={office.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700 group hover:border-purple-500 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center">
                          <MapPin size={24} className="text-purple-400" />
                        </div>
                        <div>
                          <p className="font-bold">{office.name}</p>
                          <p className="text-xs text-slate-500">{office.province_name} - {office.district_name}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        <button className="p-2 hover:bg-slate-700 rounded-lg"><Settings size={18} /></button>
                        <button className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg"><Plus size={18} className="rotate-45" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'users' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-bold">إدارة الموظفين</h2>
              <button 
                onClick={resetUserForm}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-all"
              >
                <Plus size={20} />
                <span>إضافة موظف جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Add/Edit Form */}
              <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 h-fit">
                <h3 className="text-xl font-bold mb-6">{editingUser ? 'تعديل بيانات الموظف' : 'بيانات الموظف الجديد'}</h3>
                <form onSubmit={handleAddUser} className="space-y-4">
                  <input 
                    type="text" placeholder="الاسم الكامل" required
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                    value={userForm.full_name} onChange={(e) => setUserForm({...userForm, full_name: e.target.value})}
                  />
                  <input 
                    type="text" placeholder="رقم الهاتف" required
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                    value={userForm.phone} onChange={(e) => setUserForm({...userForm, phone: e.target.value})}
                  />
                  <input 
                    type="text" placeholder="اسم المستخدم" required
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                    value={userForm.username} onChange={(e) => setUserForm({...userForm, username: e.target.value})}
                    disabled={editingUser}
                  />
                  <input 
                    type="password" placeholder={editingUser ? "اتركه فارغاً للحفاظ على كلمة المرور" : "كلمة المرور"} 
                    required={!editingUser}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                    value={userForm.password} onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                  />
                  <select 
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 outline-none"
                    value={userForm.role} onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                  >
                    <option value="employee">موظف خدمة</option>
                    <option value="booking">موظف حجز</option>
                    <option value="support">دعم فني</option>
                    <option value="admin">أدمن نظام</option>
                  </select>

                  <div className="space-y-2">
                    <p className="text-sm text-slate-400">الصلاحيات:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(userForm.permissions).map(perm => (
                        <label key={perm} className="flex items-center gap-2 cursor-pointer p-2 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-purple-500">
                          <input 
                            type="checkbox" 
                            checked={userForm.permissions[perm]}
                            onChange={(e) => setUserForm({
                              ...userForm, 
                              permissions: { ...userForm.permissions, [perm]: e.target.checked }
                            })}
                          />
                          <span className="text-xs">{perm === 'booking' ? 'الحجز' : perm === 'inquiries' ? 'الاستفسارات' : perm === 'complaints' ? 'الشكاوي' : perm === 'notifications' ? 'التنبيهات' : 'التدريب'}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <button type="submit" className="flex-grow bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl transition-all">
                      {editingUser ? 'تحديث البيانات' : 'حفظ الموظف'}
                    </button>
                    {editingUser && (
                      <button type="button" onClick={resetUserForm} className="bg-slate-800 px-4 rounded-xl">إلغاء</button>
                    )}
                  </div>
                </form>
              </div>

              {/* Users List */}
              <div className="lg:col-span-2 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800">
                        <th className="p-4">الاسم</th>
                        <th className="p-4">الدور</th>
                        <th className="p-4">الحالة</th>
                        <th className="p-4">تاريخ الانضمام</th>
                        <th className="p-4">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                          <td className="p-4">
                            <p className="font-bold">{user.full_name || user.username}</p>
                            <p className="text-xs text-slate-500">{user.phone || 'بدون هاتف'}</p>
                          </td>
                          <td className="p-4">
                            <span className="bg-slate-800 px-2 py-1 rounded text-xs">{user.role}</span>
                          </td>
                          <td className="p-4">
                            <span className={`w-2 h-2 inline-block rounded-full ml-2 ${user.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                            <span className="text-sm">{user.status === 'active' ? 'نشط' : 'معطل'}</span>
                          </td>
                          <td className="p-4 text-sm text-slate-400">
                            {new Date(user.created_at).toLocaleDateString('ar-EG')}
                          </td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              <button onClick={() => editUser(user)} className="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg"><Settings size={18} /></button>
                              <button onClick={() => deleteUser(user.id)} className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg"><Plus size={18} className="rotate-45" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
      active 
        ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
    }`}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ title, value, icon }) => (
  <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 flex items-center gap-4">
    <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center">
      {icon}
    </div>
    <div>
      <p className="text-sm text-slate-400">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  </div>
);

export default AdminDashboard;
