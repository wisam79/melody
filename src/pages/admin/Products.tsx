import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, updateDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { Product, formatPrice } from '../../types';
import { Plus, Trash2, Edit2, X, Sparkles, ImageOff, Search, Package, Eye, EyeOff, UploadCloud, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

const CATEGORIES = ['حقائب', 'إكسسوارات', 'قرطاسية', 'ألعاب', 'أخرى'];

function ImagePreview({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => { setOk(false); setErr(false); }, [url]);

  if (!url) return null;
  return (
    <div className="mt-2 h-28 w-full rounded-xl overflow-hidden border border-gray-700 bg-gray-900 flex items-center justify-center">
      {err ? (
        <div className="flex flex-col items-center gap-1 text-gray-600">
          <ImageOff size={20} /> <span className="text-xs">لا يمكن تحميل الصورة</span>
        </div>
      ) : (
        <>
          {!ok && <div className="w-full h-full bg-gray-800 animate-pulse absolute" />}
          <img src={url} alt="معاينة" onLoad={() => setOk(true)} onError={() => setErr(true)}
            className={`w-full h-full object-cover transition-opacity duration-300 ${ok ? 'opacity-100' : 'opacity-0'}`} />
        </>
      )}
    </div>
  );
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [formData, setFormData] = useState({ name: '', description: '', price: '', imageUrl: '', images: [] as string[], stock: '', category: 'حقائب', extraImageUrl: '' });
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isExtra: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('الرجاء اختيار ملف صورة صالح.');
      return;
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSizeBytes) {
      toast.error('حجم الصورة كبير جداً. أقصى حجم هو 5 ميجابايت.');
      return;
    }

    const uploadKey = isExtra ? 'extra' : 'main';
    setUploadProgress(prev => ({ ...prev, [uploadKey]: 50 })); // Simulate upload progress

    try {
      const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
      if (!apiKey) {
        throw new Error('ImgBB API key is missing. Please add VITE_IMGBB_API_KEY to .env file.');
      }

      const formDataData = new FormData();
      formDataData.append('image', file);

      const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: 'POST',
        body: formDataData,
      });

      const data = await response.json();
      
      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to upload image');
      }

      const downloadURL = data.data.url;

      if (isExtra) {
         setFormData(prev => {
           if (prev.images.length < 5) {
             return { ...prev, images: [...prev.images, downloadURL] };
           }
           return prev;
         });
      } else {
         setFormData(prev => ({ ...prev, imageUrl: downloadURL }));
      }
      
      setUploadProgress(prev => {
        const newProg = { ...prev };
        delete newProg[uploadKey];
        return newProg;
      });
      toast.success('تم رفع الصورة بنجاح');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : 'حدث خطأ أثناء رفع الصورة');
      setUploadProgress(prev => {
        const newProg = { ...prev };
        delete newProg[uploadKey];
        return newProg;
      });
    }
  };


  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Product[]);
      setLoading(false);
    }, err => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'products');
    });
    return unsub;
  }, []);

  const openAdd = () => {
    setFormData({ name: '', description: '', price: '', imageUrl: '', images: [], stock: '', category: 'حقائب', extraImageUrl: '' });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setFormData({ name: p.name, description: p.description, price: String(p.price), imageUrl: p.imageUrl, images: p.images || [], stock: String(p.stock), category: p.category || 'حقائب', extraImageUrl: '' });
    setEditingId(p.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = editingId ? doc(db, 'products', editingId) : doc(collection(db, 'products'));

      let createdAtValue: unknown;
      if (editingId) {
        // FIX: Guard against stale list — if existing is not found, abort and show error
        const existing = products.find(p => p.id === editingId);
        if (!existing) {
          toast.error('لم يتم العثور على المنتج. أغلق النافذة وحاول مرة أخرى.');
          return;
        }
        createdAtValue = existing.createdAt;
      } else {
        createdAtValue = serverTimestamp();
      }

      // Sanitize string fields
      const data: Record<string, unknown> = {
        name:        formData.name.trim(),
        description: formData.description.trim(),
        price:       Math.max(0, Number(formData.price)),
        imageUrl:    formData.imageUrl.trim(),
        images:      formData.images,
        stock:       Math.max(0, Math.floor(Number(formData.stock))),
        category:    formData.category,
        createdAt:   createdAtValue,
      };

      await setDoc(ref, data, { merge: true });
      setIsModalOpen(false);
      toast.success(editingId ? 'تم تحديث المنتج ✅' : 'تمت إضافة المنتج ✅');
    } catch (err) {
      toast.error('حدث خطأ أثناء الحفظ');
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, editingId ? `products/${editingId}` : 'products');
    }
  };

  const handleDelete = async (id: string) => {
    // FIX: Replace blocking browser confirm() with a toast-based confirmation
    toast.warning('سيتم حذف هذا المنتج بشكل نهائي. هل أنت متأكد؟', {
      action: {
        label: 'حذف',
        onClick: async () => {
          try {
            await deleteDoc(doc(db, 'products', id));
            toast.success('تم حذف المنتج');
          } catch (err) {
            toast.error('فشل حذف المنتج');
            handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
          }
        },
      },
      duration: 5000,
    });
  };

  const toggleHidden = async (id: string, currentHidden: boolean | undefined) => {
    try {
      await updateDoc(doc(db, 'products', id), { isHidden: !currentHidden });
      toast.success(currentHidden ? 'تم إظهار المنتج' : 'تم إخفاء المنتج');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'products');
    }
  };

  const updateStock = async (id: string, newStockStr: string) => {
    const newStock = Math.max(0, parseInt(newStockStr, 10));
    if (isNaN(newStock)) return;
    try {
      await updateDoc(doc(db, 'products', id), { stock: newStock });
      toast.success('تم تحديث المخزون');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'products');
    }
  };

  const seedDemos = async () => {
    setIsSeeding(true);
    try {
      const demos = [
        { name: 'حقيبة ظهر ميلودي الوردية', description: 'حقيبة عصرية لطيفة بتصميم شخصية ماي ميلودي.', price: 25000, imageUrl: 'https://images.unsplash.com/photo-1584916201218-f4242ceb4809?w=500&q=80', stock: 12, category: 'حقائب' },
        { name: 'كوب ميلودي السحري', description: 'كوب سيراميك بغطاء ميلودي، يحفظ الحرارة.', price: 12000, imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=500&q=80', stock: 25, category: 'إكسسوارات' },
        { name: 'مجموعة توك شعر لطيفة', description: '3 قطع من توك الشعر بألوان الباستيل الهادئة.', price: 8000, imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a8efdbfc1aa?w=500&q=80', stock: 40, category: 'إكسسوارات' },
        { name: 'قرطاسية ميلودي اللطيفة', description: 'مجموعة أقلام ودفاتر بتصاميم بناتية كيوت.', price: 15000, imageUrl: 'https://images.unsplash.com/photo-1513348128329-8730b2c1fcc1?w=500&q=80', stock: 30, category: 'قرطاسية' },
        { name: 'دمية ميلودي المحشوة', description: 'لعبة قطيفة ناعمة جداً بتصميم ماي ميلودي 30سم.', price: 18000, imageUrl: 'https://images.unsplash.com/photo-1534068590799-09895a709295?w=500&q=80', stock: 5, category: 'ألعاب' },
      ];
      const batch = writeBatch(db);
      demos.forEach(d => batch.set(doc(collection(db, 'products')), { ...d, createdAt: serverTimestamp() }));
      await batch.commit();
      toast.success('تمت إضافة المنتجات التجريبية! ✨');
    } catch (err) {
      toast.error('حدث خطأ أثناء إضافة المنتجات');
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setIsSeeding(false);
    }
  };

  const filtered = products.filter(p => {
    const matchSearch = p.name.includes(searchTerm) || (p.category || '').includes(searchTerm);
    const matchStock = 
      stockFilter === 'all' ? true :
      stockFilter === 'out_of_stock' ? p.stock <= 0 :
      stockFilter === 'low_stock' ? p.stock > 0 && p.stock <= 5 :
      stockFilter === 'in_stock' ? p.stock > 5 : true;
    return matchSearch && matchStock;
  });

  const inputCls = "w-full bg-gray-900 border border-gray-700 text-gray-100 rounded-xl px-4 py-2.5 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 outline-none text-sm placeholder-gray-600 transition-all";

  if (loading) return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-gray-800 animate-pulse" />)}
    </div>
  );

  return (
    <div className="space-y-5 text-white">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-gray-800 rounded-2xl p-4 border border-gray-700">
        <div className="flex items-center gap-2">
          <Package size={18} className="text-pink-400" />
          <span className="font-black text-gray-100">المنتجات ({products.length})</span>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button onClick={seedDemos} disabled={isSeeding}
            className="flex-1 sm:flex-none border border-pink-800 text-pink-400 bg-pink-900/20 px-4 py-2 rounded-xl flex items-center justify-center gap-2 text-sm font-bold hover:bg-pink-900/40 transition-colors disabled:opacity-50">
            <Sparkles size={14} /> {isSeeding ? 'جاري الإضافة...' : 'منتجات تجريبية'}
          </button>
          <button onClick={openAdd}
            className="flex-1 sm:flex-none bg-pink-600 text-white px-4 py-2 rounded-xl flex items-center justify-center gap-2 text-sm font-bold hover:bg-pink-500 transition-colors shadow-lg shadow-pink-900/40">
            <Plus size={14} /> إضافة منتج
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute right-3.5 top-3.5 text-gray-500" />
          <input type="text" placeholder="بحث باسم أو قسم المنتج..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl outline-none text-sm text-gray-200 placeholder-gray-500 focus:border-pink-600" />
        </div>
        <select 
          value={stockFilter} onChange={e => setStockFilter(e.target.value)}
          className="px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl focus:border-pink-600 outline-none text-sm text-gray-200"
        >
          <option value="all">كل المنتجات</option>
          <option value="in_stock">متوفرة</option>
          <option value="low_stock">قليلة المخزون</option>
          <option value="out_of_stock">نفدت</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-gray-700">
              <tr className="text-gray-400 text-xs">
                <th className="px-5 py-3.5 font-bold">المنتج</th>
                <th className="px-5 py-3.5 font-bold">السعر</th>
                <th className="px-5 py-3.5 font-bold">المخزون</th>
                <th className="px-5 py-3.5 font-bold text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filtered.map((p, i) => (
                  <motion.tr
                    key={p.id}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className={`hover:bg-gray-700/40 transition-colors ${i < filtered.length - 1 ? 'border-b border-gray-700/60' : ''}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden border border-gray-700 bg-gray-900 shrink-0">
                          {p.imageUrl
                            ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full bg-gray-700 flex items-center justify-center"><ImageOff size={14} className="text-gray-600"/></div>}
                        </div>
                        <div>
                          <p className={`font-bold text-sm flex items-center gap-2 ${p.isHidden ? 'text-gray-500' : 'text-gray-100'}`}>
                            {p.name} {p.isHidden && <span className="text-[10px] bg-gray-900 px-1.5 rounded border border-gray-700">مخفي</span>}
                          </p>
                          <p className="text-xs text-gray-500">{p.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-gray-100">{formatPrice(p.price)} <span className="text-gray-500 text-xs">د.ع</span></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 justify-end">
                        <input 
                          type="number"
                          defaultValue={p.stock}
                          onBlur={(e) => {
                            if (parseInt(e.target.value, 10) !== p.stock) {
                              updateStock(p.id, e.target.value);
                            }
                          }}
                          className={`w-16 px-2 py-1 rounded text-center text-xs font-bold border outline-none focus:border-pink-500
                            ${p.stock <= 0 ? 'bg-red-900/30 text-red-400 border-red-800' : p.stock <= 5 ? 'bg-orange-900/30 text-orange-400 border-orange-800' : 'bg-gray-900 text-gray-200 border-gray-700'}
                          `}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => toggleHidden(p.id, p.isHidden)} className="p-2 text-gray-500 hover:text-yellow-400 hover:bg-yellow-900/20 rounded-lg transition-colors" title={p.isHidden ? "إظهار المنتج" : "إخفاء المنتج"}>
                          {p.isHidden ? <EyeOff size={15}/> : <Eye size={15}/>}
                        </button>
                        <button onClick={() => openEdit(p)} className="p-2 text-gray-500 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors" title="تعديل"><Edit2 size={15}/></button>
                        <button onClick={() => handleDelete(p.id)} className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors" title="حذف"><Trash2 size={15}/></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-14 text-center text-gray-500">
              <div className="text-4xl mb-2">📦</div>
              <p className="font-bold">{searchTerm ? 'لا نتائج للبحث' : 'لا توجد منتجات بعد'}</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-gray-900 border border-gray-700 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center p-5 border-b border-gray-800">
                <h2 className="text-base font-black text-white">{editingId ? '✏️ تعديل منتج' : '➕ إضافة منتج جديد'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-200 transition-colors"><X size={20}/></button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1.5">اسم المنتج *</label>
                  <input required maxLength={100} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className={inputCls} placeholder="اسم المنتج..." />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1.5">الوصف *</label>
                  <textarea required maxLength={1000} rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className={`${inputCls} resize-none`} placeholder="وصف المنتج..." />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-gray-400 block mb-1.5">السعر (د.ع) *</label>
                    <input required type="number" min={0} value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} className={inputCls} placeholder="0" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 block mb-1.5">الكمية *</label>
                    <input required type="number" min={0} value={formData.stock} onChange={e => setFormData({ ...formData, stock: e.target.value })} className={inputCls} placeholder="0" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1.5">التصنيف *</label>
                  <select required value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className={inputCls}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1.5">الصورة الرئيسية *</label>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input required={!formData.imageUrl} type="url" maxLength={500} dir="ltr" value={formData.imageUrl} onChange={e => setFormData({ ...formData, imageUrl: e.target.value })} className={`${inputCls} flex-1`} placeholder="https://... أو ارفع صورة" />
                      <label className="bg-gray-800 text-pink-400 border border-gray-700 px-4 rounded-xl font-bold text-sm hover:bg-gray-700 cursor-pointer flex items-center justify-center gap-2 min-w-[100px]">
                        {uploadProgress['main'] !== undefined ? (
                           <><Loader2 size={16} className="animate-spin" /> {Math.round(uploadProgress['main'])}%</>
                        ) : (
                           <><UploadCloud size={16} /> رفع</>
                        )}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, false)} disabled={uploadProgress['main'] !== undefined} />
                      </label>
                    </div>
                    {uploadProgress['main'] !== undefined && (
                      <div className="w-full bg-gray-800 rounded-full h-1.5 mt-1 overflow-hidden">
                        <div className="bg-pink-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress['main']}%` }}></div>
                      </div>
                    )}
                  </div>
                  <ImagePreview url={formData.imageUrl} />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1.5">صور إضافية (أقصى حد 5)</label>
                  <div className="flex gap-2 mb-2 flex-wrap sm:flex-nowrap">
                    <input type="url" maxLength={500} dir="ltr" value={formData.extraImageUrl} onChange={e => setFormData({ ...formData, extraImageUrl: e.target.value })} className={`${inputCls} flex-1`} placeholder="https://..." />
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button type="button" onClick={() => {
                        if (formData.extraImageUrl && formData.images.length < 5) {
                          setFormData({ ...formData, images: [...formData.images, formData.extraImageUrl], extraImageUrl: '' });
                        }
                      }} disabled={formData.images.length >= 5} className="flex-1 sm:flex-none bg-gray-800 text-pink-400 border border-gray-700 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-700 disabled:opacity-50">إضافة رابط</button>
                      
                      <label className={`flex-1 sm:flex-none bg-pink-900/20 text-pink-400 border border-pink-900/50 px-4 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors min-w-[120px] ${formData.images.length >= 5 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-pink-900/40 cursor-pointer'}`}>
                        {uploadProgress['extra'] !== undefined ? (
                           <><Loader2 size={16} className="animate-spin" /> {Math.round(uploadProgress['extra'])}%</>
                        ) : (
                           <><UploadCloud size={16} /> رفع صورة</>
                        )}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, true)} disabled={formData.images.length >= 5 || uploadProgress['extra'] !== undefined} />
                      </label>
                    </div>
                  </div>
                  {uploadProgress['extra'] !== undefined && (
                      <div className="w-full bg-gray-800 rounded-full h-1.5 mt-1 overflow-hidden mb-3">
                        <div className="bg-pink-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress['extra']}%` }}></div>
                      </div>
                  )}
                  {formData.images.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 mt-2">
                      {formData.images.map((url, i) => (
                        <div key={i} className="relative group rounded-xl overflow-hidden border border-gray-700 aspect-square">
                          <img src={url} className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setFormData({ ...formData, images: formData.images.filter((_, idx) => idx !== i) })} className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-red-400">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="pt-2 flex gap-3">
                  <button type="submit" className="flex-1 bg-pink-600 hover:bg-pink-500 text-white py-3 rounded-xl font-bold text-sm transition-colors shadow-lg shadow-pink-900/30">
                    {editingId ? 'حفظ التعديلات' : 'إضافة المنتج'}
                  </button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 bg-gray-800 hover:bg-gray-700 text-gray-300 py-3 rounded-xl font-bold text-sm transition-colors">إلغاء</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
