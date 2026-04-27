import React, { useEffect, useState, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { Order, formatPrice, toDate } from '../../types';
import { Clock, Truck, CheckCircle, Search, Download, TrendingUp, ShoppingBag, DollarSign, AlertCircle, Copy, Printer, Package, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const STATUS_CONFIG = {
  new:       { label: 'جديد',     color: 'bg-blue-900/30 text-blue-400 border border-blue-800',    icon: <Clock size={12}/> },
  packing:   { label: 'قيد التجهيز',color: 'bg-purple-900/30 text-purple-400 border border-purple-800', icon: <Package size={12}/> },
  shipped:   { label: 'تم الشحن', color: 'bg-orange-900/30 text-orange-400 border border-orange-800', icon: <Truck size={12}/> },
  delivered: { label: 'مستلم',    color: 'bg-green-900/30 text-green-400 border border-green-800',  icon: <CheckCircle size={12}/> },
  cancelled: { label: 'ملغي',     color: 'bg-red-900/30 text-red-400 border border-red-800',        icon: <AlertCircle size={12}/> },
};

function StatCard({ label, value, icon, trend, color }: { label: string; value: string; icon: React.ReactNode; trend?: string; color: string }) {
  return (
    <div className={`rounded-2xl p-5 border ${color} flex flex-col gap-3`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-400">{label}</span>
        <div className="opacity-60">{icon}</div>
      </div>
      <div>
        <p className="text-2xl font-black text-white">{value}</p>
        {trend && <p className="text-xs text-green-400 font-bold mt-0.5 flex items-center gap-1"><TrendingUp size={11}/> {trend}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const initialLoad = React.useRef(true);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      if (!initialLoad.current) {
        snap.docChanges().forEach(change => {
          if (change.type === 'added' && !snap.metadata.hasPendingWrites) {
            const o = change.doc.data() as Order;
            toast.success(`طلب جديد من ${o.customerName}! 🛍️`, {
              description: `${formatPrice(o.totalPrice)} د.ع`,
              duration: 5000,
              icon: '🔔',
            });
          }
        });
      }
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Order[]);
      setLoading(false);
      initialLoad.current = false;
    }, err => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'orders');
    });
    return unsub;
  }, []);

  const updateStatus = async (orderId: string, status: Order['status'], currentOrder: Order) => {
    // Guard: prevent accidental call with no ID
    if (!orderId) { toast.error('معرّف الطلب غير صالح'); return; }
    try {
      // Only update the status field — createdAt is sent to satisfy the Firestore rule
      await updateDoc(doc(db, 'orders', orderId), { status, createdAt: currentOrder.createdAt });
      toast.success('تم تحديث حالة الطلب');
    } catch (err) {
      toast.error('فشل تحديث الحالة — تأكد من صلاحياتك');
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const filteredOrders = useMemo(() => {
    // FIX: Normalize search term to support Arabic substring matching
    const term = searchTerm.trim();
    return orders.filter(o => {
      const matchSearch = !term ||
        o.customerName.includes(term) ||
        o.phoneNumber.includes(term) ||
        o.governorate.includes(term) ||
        o.id.includes(term);
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const totalRevenue = useMemo(() =>
    orders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.totalPrice, 0),
    [orders]
  );

  const salesTrend = useMemo(() => {
    const map: Record<string, number> = {};
    orders.filter(o => o.status === 'delivered').forEach(o => {
      try {
        const d = toDate(o.createdAt).toLocaleDateString('ar-IQ');
        map[d] = (map[d] || 0) + o.totalPrice;
      } catch { /* skip */ }
    });
    return Object.entries(map).map(([date, total]) => ({ date, total })).reverse().slice(-7);
  }, [orders]);

  const topProducts = useMemo(() => {
    const map: Record<string, number> = {};
    orders.forEach(o => o.items.forEach(i => { map[i.name] = (map[i.name] || 0) + i.quantity; }));
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, qty]) => ({ name, qty }));
  }, [orders]);

  const statusData = useMemo(() => {
    const counts = { new: 0, packing: 0, shipped: 0, delivered: 0, cancelled: 0 };
    orders.forEach(o => { if (o.status in counts) counts[o.status as keyof typeof counts]++; });
    return [
      { name: 'جديد', value: counts.new, color: '#3b82f6' },
      { name: 'قيد التجهيز', value: counts.packing, color: '#a855f7' },
      { name: 'شحن', value: counts.shipped, color: '#f97316' },
      { name: 'مستلم', value: counts.delivered, color: '#22c55e' },
      { name: 'ملغي', value: counts.cancelled, color: '#ef4444' },
    ].filter(d => d.value > 0);
  }, [orders]);

  const csvEscape = (value: string | number | undefined) => {
    if (value == null) return '""';
    const str = String(value);
    // Prevent formula injection
    const safeStr = /^[=\-+@\t\r].*/.test(str) ? "'" + str : str;
    return `"${safeStr.replace(/"/g, '""')}"`;
  };

  const escapeHtml = (unsafe: string) => {
    return String(unsafe)
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
  };

  const exportCSV = () => {
    const headers = ['رقم الطلب', 'الزبون', 'الهاتف', 'المحافظة', 'المجموع', 'الحالة', 'التاريخ'].map(h => `"${h}"`);
    const rows = orders.map(o => [
      csvEscape(o.id),
      csvEscape(o.customerName),
      csvEscape(o.phoneNumber),
      csvEscape(o.governorate),
      csvEscape(o.totalPrice),
      csvEscape(o.status),
      csvEscape((() => { try { return toDate(o.createdAt).toLocaleDateString('ar-IQ'); } catch { return ''; } })())
    ]);
    const csv = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].map(r => r.join(',')).join('\n');
    const a = Object.assign(document.createElement('a'), { href: encodeURI(csv), download: 'melody_orders.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    toast.success('تم تصدير الطلبات بنجاح!');
  };

  const copyOrderDetails = (order: Order) => {
    const text = `طلب جديد (${order.id.slice(-8)})
الاسم: ${order.customerName}
رقم الهاتف: ${order.phoneNumber}
المحافظة: ${order.governorate}
${order.notes ? `ملاحظات: ${order.notes}` : ''}
المبلغ المطلوب: ${formatPrice(order.totalPrice)} د.ع`;
    navigator.clipboard.writeText(text);
    toast.success('تم نسخ معلومات الطلب بنجاح');
  };

  const contactViaWhatsApp = (order: Order) => {
    const text = `مرحباً ${order.customerName}، نشكرك لطلبك من متجر ميلودي 🌸.
استلمنا طلبك رقم #${order.id.slice(-8)} بقيمة ${formatPrice(order.totalPrice)} د.ع للتوصيل إلى ${order.governorate}.
${order.status === 'new' ? 'هل تود تأكيد الطلب قبل الشحن؟' : 'سيتم شحن طلبك قريباً!'}`;
    const encodedText = encodeURIComponent(text);
    let phone = order.phoneNumber.replace(/\D/g, '');
    if (phone.startsWith('0')) {
      phone = '964' + phone.slice(1);
    }
    window.open(`https://wa.me/${phone}?text=${encodedText}`, '_blank');
  };

  const printInvoice = (order: Order) => {
    const w = window.open('', '_blank');
    if (!w) return;
    const itemsHtml = order.items.map(i => `<tr><td>${escapeHtml(i.name)}</td><td>${i.quantity}</td><td>${formatPrice(i.price * i.quantity)} د.ع</td></tr>`).join('');
    w.document.write(`
      <html dir="rtl" lang="ar">
        <head>
          <title>فاتورة ${escapeHtml(order.id)}</title>
          <style>
            body { font-family: Tahoma, Arial, sans-serif; padding: 40px; color: #333; }
            h1 { color: #ec4899; border-bottom: 2px solid #ec4899; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: right; }
            th { background-color: #fce7f3; color: #db2777; }
            .total { font-size: 20px; font-weight: bold; margin-top: 20px; text-align: left; color: #ec4899; }
            .info { margin-bottom: 30px; line-height: 1.6; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <h1>متجر ميلودي - الفاتورة</h1>
          <div class="info">
            <strong>رقم الطلب:</strong> #${escapeHtml(order.id.slice(-8))}<br/>
            <strong>الزبون:</strong> ${escapeHtml(order.customerName)}<br/>
            <strong>رقم الهاتف:</strong> ${escapeHtml(order.phoneNumber)}<br/>
            <strong>المحافظة:</strong> ${escapeHtml(order.governorate)}<br/>
            <strong>التاريخ:</strong> ${escapeHtml((() => { try { return toDate(order.createdAt).toLocaleDateString('ar-IQ'); } catch { return ''; } })())}<br/>
            ${order.notes ? `<strong>ملاحظات:</strong> ${escapeHtml(order.notes)}` : ''}
          </div>
          <table>
            <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر الإجمالي</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div class="total">المبلغ النهائي المطلوب: ${formatPrice(order.totalPrice)} د.ع</div>
        </body>
      </html>
    `);
    w.document.close();
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 rounded-2xl bg-gray-800 animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-72 rounded-2xl bg-gray-800 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const tooltipStyle = { backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#f9fafb', fontSize: '12px' };

  return (
    <div className="space-y-6 text-white">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="إجمالي الطلبات" value={String(orders.length)} icon={<ShoppingBag size={20} className="text-blue-400"/>} color="bg-gray-800 border-gray-700" />
        <StatCard label="طلبات جديدة" value={String(orders.filter(o => o.status === 'new').length)} icon={<Clock size={20} className="text-pink-400"/>} color="bg-gray-800 border-gray-700" trend="بانتظار المعالجة" />
        <StatCard label="الإيرادات المنجزة" value={`${formatPrice(totalRevenue)} د.ع`} icon={<DollarSign size={20} className="text-green-400"/>} color="bg-gray-800 border-gray-700" />
        <button onClick={exportCSV} className="rounded-2xl p-5 border bg-pink-900/20 border-pink-800 flex flex-col gap-3 hover:bg-pink-900/30 transition-colors cursor-pointer text-right">
          <span className="text-xs font-bold text-gray-400">تصدير البيانات</span>
          <div className="flex items-center gap-2 text-pink-400 font-black">
            <Download size={20}/> <span className="text-base">CSV</span>
          </div>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales trend */}
        <div className="lg:col-span-2 bg-gray-800 rounded-2xl border border-gray-700 p-5">
          <h3 className="font-bold text-gray-200 mb-5 text-sm">📈 المبيعات المنجزة (آخر 7 أيام)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesTrend} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="total" stroke="#ec4899" strokeWidth={3} dot={{ r: 4, fill: '#ec4899', strokeWidth: 0 }} name="المبيعات (د.ع)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status pie */}
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
          <h3 className="font-bold text-gray-200 mb-5 text-sm">🥧 حالة الطلبات</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={40} outerRadius={62} paddingAngle={4} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
                  style={{ fontSize: 10 }}>
                  {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {statusData.map(s => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="text-gray-400">{s.name}</span>
                </div>
                <span className="font-bold text-gray-200">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top products */}
      {topProducts.length > 0 && (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
          <h3 className="font-bold text-gray-200 mb-5 text-sm">🏆 المنتجات الأكثر مبيعاً</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#374151" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fill: '#d1d5db' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar dataKey="qty" fill="#ec4899" radius={[0, 6, 6, 0]} name="الكمية" barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Orders table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute right-3 top-3 text-gray-500" />
            <input
              type="text" placeholder="بحث بالاسم أو الهاتف..." value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pr-9 pl-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl focus:border-pink-600 outline-none text-sm text-gray-200 placeholder-gray-500"
            />
          </div>
          <select
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl focus:border-pink-600 outline-none text-sm text-gray-200 font-bold"
          >
            <option value="all">كل الطلبات</option>
            <option value="new">جديد</option>
            <option value="packing">قيد التجهيز</option>
            <option value="shipped">تم الشحن</option>
            <option value="delivered">مستلم</option>
            <option value="cancelled">ملغي</option>
          </select>
        </div>

        {/* Kanban Board */}
        <div className="flex gap-4 overflow-x-auto pb-6 snap-x custom-scrollbar">
          {Object.entries(STATUS_CONFIG).filter(([key]) => statusFilter === 'all' || statusFilter === key).map(([statusKey, cfg]) => {
            const columnOrders = filteredOrders.filter(o => o.status === statusKey);
            return (
              <div 
                key={statusKey} 
                className="bg-gray-800/40 rounded-2xl border border-gray-700/50 flex flex-col min-w-[280px] w-full max-w-[350px] shrink-0 snap-start relative"
                onDragOver={e => {
                  e.preventDefault();
                  e.currentTarget.classList.add('border-pink-500/50', 'bg-gray-800/80');
                }}
                onDragLeave={e => {
                  e.currentTarget.classList.remove('border-pink-500/50', 'bg-gray-800/80');
                }}
                onDrop={e => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('border-pink-500/50', 'bg-gray-800/80');
                  const orderId = e.dataTransfer.getData('orderId');
                  if (orderId) {
                    const order = orders.find(o => o.id === orderId);
                    if (order && order.status !== statusKey) {
                      updateStatus(orderId, statusKey as Order['status'], order);
                    }
                  }
                }}
              >
                <div className="p-4 border-b border-gray-700 flex items-center justify-between sticky top-0 bg-gray-800/90 backdrop-blur rounded-t-2xl z-10">
                  <div className={`flex items-center gap-2 font-bold ${cfg.color.split(' ')[1]}`}>
                    {cfg.icon} {cfg.label}
                  </div>
                  <span className="bg-gray-900 border border-gray-700 text-gray-400 text-xs px-2.5 py-0.5 rounded-full font-bold shadow-inner">
                    {columnOrders.length}
                  </span>
                </div>
                
                <div className="p-3 flex flex-col gap-3 min-h-[200px] h-full">
                  <AnimatePresence mode="popLayout">
                    {columnOrders.map(order => (
                      <motion.div
                        layout key={order.id}
                        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        draggable
                        onDragStart={e => e.dataTransfer.setData('orderId', order.id)}
                        className="bg-gray-800 rounded-xl border border-gray-600 p-4 hover:border-pink-500/50 hover:shadow-lg hover:shadow-pink-500/10 transition-all cursor-grab active:cursor-grabbing group"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-[10px] text-gray-500 font-mono bg-gray-900 px-1.5 py-0.5 rounded">#{order.id.slice(-8)}</span>
                          <div className="flex gap-1">
                            <button onClick={(e) => { e.stopPropagation(); contactViaWhatsApp(order); }} className="p-1 hover:text-green-400 text-gray-500 transition-colors" title="مراسلة واتساب">
                              <MessageCircle size={14} />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); copyOrderDetails(order); }} className="p-1 hover:text-pink-400 text-gray-500 transition-colors" title="نسخ معلومات الزبون">
                              <Copy size={14} />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); printInvoice(order); }} className="p-1 hover:text-pink-400 text-gray-500 transition-colors" title="طباعة الفاتورة">
                              <Printer size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1 mb-3 text-sm">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 text-xs">الزبون</span>
                            <span className="font-bold text-gray-100 line-clamp-1">{order.customerName}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 text-xs">الهاتف</span>
                            <span className="font-bold text-gray-100 text-xs" dir="ltr">{order.phoneNumber}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 text-xs">المحافظة</span>
                            <span className="font-bold text-gray-300 text-xs">{order.governorate}</span>
                          </div>
                        </div>

                        <div className="bg-gray-900/60 rounded-lg p-2.5 mb-3 text-xs space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                          {order.items.map((item, i) => (
                            <div key={i} className="flex justify-between text-gray-400">
                              <span className="line-clamp-1 flex-1">{item.name}</span>
                              <span className="font-bold mr-2 text-gray-300 shrink-0">×{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                        
                        <div className="flex justify-between items-center pt-2 border-t border-gray-700/50">
                          <span className="text-gray-400 text-xs">الإجمالي</span>
                          <span className="font-black text-pink-400 text-sm">{formatPrice(order.totalPrice)} د.ع</span>
                        </div>
                        
                        {/* Mobile view dropdown (visible only on small screens or when hover on desktop) */}
                        <div className="mt-3 sm:opacity-0 sm:h-0 sm:overflow-hidden group-hover:opacity-100 group-hover:h-auto transition-all duration-300">
                           <select
                              value={order.status}
                              onChange={e => updateStatus(order.id, e.target.value as Order['status'], order)}
                              className="w-full bg-gray-900 border border-gray-700 text-gray-300 text-xs font-bold rounded-lg px-2 py-1.5 outline-none focus:border-pink-500 cursor-pointer"
                            >
                              <option value="new">جديد</option>
                              <option value="packing">قيد التجهيز</option>
                              <option value="shipped">تم الشحن</option>
                              <option value="delivered">مستلم</option>
                              <option value="cancelled">ملغي</option>
                            </select>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {columnOrders.length === 0 && (
                     <div className="m-auto text-center text-gray-600 text-xs font-medium py-8 border-2 border-dashed border-gray-700 rounded-xl w-full">
                       اسحب الطلبات هنا
                     </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {filteredOrders.length === 0 && (
            <div className="w-full py-16 text-center text-gray-500 bg-gray-800/40 rounded-2xl border border-dashed border-gray-700">
              <div className="text-4xl mb-3">🔍</div>
              <p className="font-bold">لا توجد طلبات مطابقة للبحث</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
