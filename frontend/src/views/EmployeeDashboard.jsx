import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Search, 
  Calendar, 
  Truck, 
  GraduationCap, 
  HelpCircle, 
  AlertCircle, 
  LogOut, 
  Bell, 
  Clock, 
  ChevronRight,
  ShieldCheck,
  ShieldX,
  ShieldAlert,
  Send,
  MessageSquare,
  MapPin,
  Map as MapIcon,
  Navigation
} from 'lucide-react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';

const EmployeeDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [shipmentTypes, setShipmentTypes] = useState([]);
  const [selectedShipment, setSelectedShipment] = useState('');
  const [shipmentStatus, setShipmentStatus] = useState(null);
  const [offices, setOffices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [provinces, setProvinces] = useState([]);
  const [fromProv, setFromProv] = useState('');
  const [toProv, setToProv] = useState('');
  const [estimatedTime, setEstimatedTime] = useState(null);

  useEffect(() => {
    fetchShipmentTypes();
    fetchOffices();
    fetchNotifications();
    fetchProvinces();
  }, []);

  const fetchShipmentTypes = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/shipment-types');
      setShipmentTypes(res.data);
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

  const fetchProvinces = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/provinces');
      setProvinces(res.data);
    } catch (err) { console.error(err); }
  };

  const checkShipment = async (typeId) => {
    if (!typeId) return;
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      const res = await axios.post('http://localhost:5000/api/shipment-check', 
        { type_id: typeId }, 
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setShipmentStatus(res.data);
    } catch (err) { console.error(err); }
  };

  const calculateDuration = () => {
    if (!fromProv || !toProv) return;
    // Mock calculation: 120km average, 60km/h
    const randomDistance = Math.floor(Math.random() * 300) + 50;
    const speed = 60;
    const hours = Math.floor(randomDistance / speed);
    const minutes = Math.floor((randomDistance % speed) * 60 / speed);
    setEstimatedTime({ hours, minutes, distance: randomDistance });
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans rtl">
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 bg-white border-l border-slate-200 p-4 lg:p-6 flex flex-col gap-8 shadow-sm transition-all duration-300">
        <div className="flex items-center gap-3 mb-4 overflow-hidden">
          <div className="min-w-[40px] h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold">KB</div>
          <span className="text-xl font-bold text-slate-800 whitespace-nowrap hidden lg:inline">KB-CALL Staff</span>
        </div>

        <nav className="flex flex-col gap-2 flex-grow">
          <NavItem active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Home size={22}/>} label="الرئيسية" />
          <NavItem active={activeTab === 'booking'} onClick={() => setActiveTab('booking')} icon={<Calendar size={22}/>} label="الحجز" />
          <NavItem active={activeTab === 'shipments'} onClick={() => setActiveTab('shipments')} icon={<Truck size={22}/>} label="فحص الشحن" />
          <NavItem active={activeTab === 'training'} onClick={() => setActiveTab('training')} icon={<GraduationCap size={22}/>} label="التدريب" />
          <NavItem active={activeTab === 'trip'} onClick={() => setActiveTab('trip')} icon={<Navigation size={22}/>} label="حساب الرحلة" />
          <NavItem active={activeTab === 'help'} onClick={() => setActiveTab('help')} icon={<HelpCircle size={22}/>} label="المساعدة" />
        </nav>

        <button onClick={onLogout} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-red-600 transition-all mt-auto overflow-hidden">
          <LogOut size={22} />
          <span className="hidden lg:inline">تسجيل الخروج</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-4 lg:p-10 overflow-y-auto">
        {/* Header */}
        <header className="flex justify-between items-center mb-10">
          <div className="flex-grow max-w-xl hidden md:block">
            <div className="relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder="بحث سريع (كود المكتب، اسم العميل...)" 
                className="w-full bg-white border border-slate-200 rounded-2xl py-3 pr-12 pl-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="bg-white p-3 rounded-2xl border border-slate-200 relative shadow-sm hover:bg-slate-50 transition-all">
              <Bell size={22} className="text-slate-600" />
              <span className="absolute top-3 right-3 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center gap-3 bg-white p-2 pr-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-800 leading-tight">محمد أحمد</p>
                <p className="text-[10px] text-slate-500">موظف عمليات</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 font-bold">MA</div>
            </div>
          </div>
        </header>

        {activeTab === 'home' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Quick Actions */}
              <div className="lg:col-span-2 space-y-8">
                <section>
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Clock size={20} className="text-blue-600" />
                    المهام اليومية
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <QuickTaskCard title="الحجوزات المعلقة" count="12" color="bg-orange-500" />
                    <QuickTaskCard title="الشكاوي النشطة" count="3" color="bg-red-500" />
                    <QuickTaskCard title="الاستفسارات الجديدة" count="8" color="bg-blue-500" />
                    <QuickTaskCard title="تقييمات العملاء" count="4.8" color="bg-green-500" />
                  </div>
                </section>

                <section>
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <MapIcon size={20} className="text-blue-600" />
                    خريطة المكاتب القريبة
                  </h3>
                  <div className="h-80 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-2">
                    <MapContainer center={[30.0444, 31.2357]} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '1.5rem' }}>
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      {offices.map(office => (
                        <Marker key={office.id} position={[office.lat, office.lng]}>
                          <Popup>{office.name}</Popup>
                        </Marker>
                      ))}
                    </MapContainer>
                  </div>
                </section>
              </div>

              {/* Notifications Widget */}
              <div className="space-y-8">
                <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-bold mb-4">تنبيهات الإدارة</h3>
                  <div className="space-y-4">
                    {notifications.map(note => (
                      <div key={note.id} className="p-4 bg-slate-50 rounded-2xl border-r-4 border-r-blue-500 group hover:bg-white hover:shadow-md transition-all cursor-pointer">
                        <p className="font-bold text-sm text-slate-800">{note.title}</p>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-1">{note.content}</p>
                      </div>
                    ))}
                    <button className="w-full py-2 text-sm text-blue-600 font-medium hover:bg-blue-50 rounded-xl transition-all">مشاهدة الكل</button>
                  </div>
                </section>

                <section className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-3xl text-white shadow-lg shadow-blue-200">
                  <h3 className="text-lg font-bold mb-2">نظام التدريب</h3>
                  <p className="text-sm opacity-90 mb-4">هل تريد تجربة مهاراتك؟ ادخل الآن إلى وضع التدريب الآمن.</p>
                  <button onClick={() => setActiveTab('training')} className="w-full py-3 bg-white text-blue-600 font-bold rounded-2xl shadow-md hover:scale-105 transition-all">ابدأ التدريب</button>
                </section>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shipments' && (
          <div className="max-w-3xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800">فحص ذكي لنوع الشحنة</h2>
              <p className="text-slate-500 mt-2">اختر نوع المنتج للتأكد من إمكانية شحنه</p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl">
              <label className="block text-sm font-bold text-slate-700 mb-3">نوع الشحنة</label>
              <select 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-lg outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none cursor-pointer"
                value={selectedShipment}
                onChange={(e) => { setSelectedShipment(e.target.value); checkShipment(e.target.value); }}
              >
                <option value="">-- اختر النوع --</option>
                {shipmentTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>

              {shipmentStatus && (
                <div className={`mt-10 p-8 rounded-3xl border-2 transition-all animate-in zoom-in duration-300 ${
                  shipmentStatus.status === 'allowed' ? 'bg-green-50 border-green-200' : 
                  shipmentStatus.status === 'blocked' ? 'bg-red-50 border-red-200' : 
                  'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className="flex flex-col items-center text-center gap-4">
                    {shipmentStatus.status === 'allowed' && <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-200 animate-bounce"><ShieldCheck size={40} className="text-white" /></div>}
                    {shipmentStatus.status === 'blocked' && <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-lg shadow-red-200 animate-pulse"><ShieldX size={40} className="text-white" /></div>}
                    {shipmentStatus.status === 'pending_review' && <div className="w-20 h-20 bg-yellow-500 rounded-full flex items-center justify-center shadow-lg shadow-yellow-200"><ShieldAlert size={40} className="text-white" /></div>}
                    
                    <div>
                      <h4 className={`text-2xl font-black ${
                        shipmentStatus.status === 'allowed' ? 'text-green-700' : 
                        shipmentStatus.status === 'blocked' ? 'text-red-700' : 
                        'text-yellow-700'
                      }`}>
                        {shipmentStatus.status === 'allowed' ? 'مسموح بالشحن' : 
                         shipmentStatus.status === 'blocked' ? 'شحن ممنوع!' : 
                         'يحتاج مراجعة إدارية'}
                      </h4>
                      <p className="text-slate-600 mt-3 font-medium text-lg leading-relaxed">{shipmentStatus.message || 'يرجى اتباع الإجراءات المعتادة.'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'trip' && (
          <div className="max-w-3xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800">حساب مدة الرحلة</h2>
              <p className="text-slate-500 mt-2">احسب الوقت المقدر للوصول بين نقطتين</p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">من (نقطة الانطلاق)</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 outline-none focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => setFromProv(e.target.value)}
                  >
                    <option value="">اختر الموقع</option>
                    {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">إلى (نقطة الوصول)</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 outline-none focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => setToProv(e.target.value)}
                  >
                    <option value="">اختر الموقع</option>
                    {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>

              <button 
                onClick={calculateDuration}
                disabled={!fromProv || !toProv}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
              >
                <Navigation size={20} />
                حساب الوقت المقدر
              </button>

              {estimatedTime && (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 animate-in zoom-in duration-300">
                  <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 text-center">
                    <p className="text-xs text-blue-600 font-bold mb-1 uppercase tracking-wider">المسافة المقدرة</p>
                    <p className="text-2xl font-black text-blue-900">{estimatedTime.distance} كم</p>
                  </div>
                  <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 text-center">
                    <p className="text-xs text-indigo-600 font-bold mb-1 uppercase tracking-wider">المدة الزمنية</p>
                    <p className="text-2xl font-black text-indigo-900">{estimatedTime.hours} ساعة {estimatedTime.minutes > 0 && `و ${estimatedTime.minutes} دقيقة`}</p>
                  </div>
                  <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 text-center">
                    <p className="text-xs text-emerald-600 font-bold mb-1 uppercase tracking-wider">وقت الوصول المتوقع</p>
                    <p className="text-2xl font-black text-emerald-900">12:30 م</p>
                  </div>
                </div>
              )}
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
        ? 'bg-blue-50 text-blue-600 font-bold' 
        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
    }`}
  >
    <span className={`${active ? 'text-blue-600' : 'text-slate-400'}`}>{icon}</span>
    <span className="hidden lg:inline text-sm">{label}</span>
  </button>
);

const QuickTaskCard = ({ title, count, color }) => (
  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between group hover:shadow-md transition-all cursor-pointer">
    <div>
      <p className="text-xs text-slate-500 font-bold mb-1">{title}</p>
      <p className="text-2xl font-black text-slate-800">{count}</p>
    </div>
    <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-white shadow-lg`}>
      <ChevronRight size={20} />
    </div>
  </div>
);

export default EmployeeDashboard;
