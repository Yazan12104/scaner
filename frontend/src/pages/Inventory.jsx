import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Archive, AlertCircle, ScanBarcode, ArrowDownLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, Button, Input } from '../components/ui/Components';
import styles from './Inventory.module.css';

const Inventory = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const searchInputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals / Forms State
  const [showAddForm, setShowAddForm] = useState(false);
  const [showRestockForm, setShowRestockForm] = useState(false);
  
  // Data State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '', barcode: '', price: '', cost_price: '', quantity: '', category: ''
  });
  const [restockData, setRestockData] = useState({ quantity: '', cost_price: '' });

  const fetchProducts = async (page = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/products?page=${page}&limit=20`);
      const data = await res.json();
      
      if (data.pagination) {
        setProducts(data.data);
        setPagination(data.pagination);
      } else {
        setProducts(data); // Fallback
      }
    } catch (error) { console.error(error); }
    setLoading(false);
  };

  useEffect(() => { fetchProducts(1); }, []);

  // 🔍 Handle Scan / Search
  const handleScan = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    setLoading(true);

    try {
      // Check if product exists
      const res = await fetch(`http://localhost:4000/api/products/${searchQuery}`);
      if (res.ok) {
        // Product Found -> Open Restock Mode
        const product = await res.json();
        setSelectedProduct(product);
        setRestockData({ quantity: '', cost_price: product.cost_price || '' });
        setShowRestockForm(true);
        setShowAddForm(false);
      } else {
        // Not Found -> Open Add New Mode
        setFormData({ name: '', barcode: searchQuery, price: '', cost_price: '', quantity: '', category: '' });
        setShowAddForm(true);
        setShowRestockForm(false);
      }
      setSearchQuery(''); // Clear scan input
    } catch (err) {
      alert("Error checking product");
    } finally {
      setLoading(false);
    }
  };

  // 💾 Handle New Product Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('http://localhost:4000/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      alert("✅ تمت إضافة المنتج");
      setShowAddForm(false);
      fetchProducts(pagination.page);
    } catch (err) { alert("Error adding product"); }
    setLoading(false);
  };

  // 📦 Handle Restock Submit (Purchase Transaction)
  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        type: 'BUY', // Type 'BUY' increases stock in our backend logic
        items: [{
          productId: selectedProduct.id,
          name: selectedProduct.name,
          quantity: parseInt(restockData.quantity),
          price: parseFloat(restockData.cost_price) // Cost price for ledger
        }]
      };

      const res = await fetch('http://localhost:4000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert("✅ تمت إضافة الكمية وتسجيل التوريد");
        setShowRestockForm(false);
        fetchProducts(pagination.page);
      } else {
        alert("فشل التوريد");
      }
    } catch (err) { alert("Error restocking"); }
    setLoading(false);
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1>إدارة المخزون الذكية</h1>
        <p>امسح الباركود للكشف عن المنتج (إضافة جديد أو توريد)</p>
      </div>

      {/* 🔍 Scan Bar Main Action */}
      <Card className={styles.scanCard}>
        <form onSubmit={handleScan} className={styles.scanForm}>
          <ScanBarcode size={40} className={styles.scanIcon} />
          <div className={styles.scanInputWrapper}>
            <label className={styles.scanLabel}>ماسح الباركود</label>
            <input 
              ref={searchInputRef}
              className={styles.scanInput}
              placeholder="ضع المؤشر هنا وامسح المنتج..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>
          <Button type="submit" className={styles.scanButton}>
             فحص
          </Button>
        </form>
      </Card>

      {/* ➕ Add New Product Form */}
      {showAddForm && (
        <Card className={styles.formCard}>
          <h2 className={styles.formTitle}>
            <Plus className={styles.formIcon} size={24} />
            منتج جديد (غير معروف)
          </h2>
          <form onSubmit={handleAddSubmit} className={styles.formGrid}>
             <Input label="الباركود" value={formData.barcode} readOnly />
             <Input label="اسم المنتج" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required autoFocus />
             <Input label="التصنيف" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
             <Input label="سعر البيع" type="number" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
             <Input label="سعر التكلفة" type="number" step="0.01" value={formData.cost_price} onChange={e => setFormData({...formData, cost_price: e.target.value})} />
             <Input label="الكمية الأولية" type="number" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} />
            
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => setShowAddForm(false)}>إلغاء</Button>
              <Button type="submit">حفظ المنتج</Button>
            </div>
          </form>
        </Card>
      )}

      {/* 📦 Restock Form */}
      {showRestockForm && selectedProduct && (
        <Card className={`${styles.formCard} ${styles.formCardBlue}`}>
          <h2 className={`${styles.formTitle} ${styles.formTitleBlue}`}>
            <ArrowDownLeft className={`${styles.formIcon} ${styles.formIconBlue}`} size={24} />
            توريد مخزون (شراء): {selectedProduct.name}
          </h2>
          <div className={styles.metaInfo}>
            <span>الكمية الحالية: <b>{selectedProduct.quantity}</b></span>
            <span>سعر البيع: <b>{selectedProduct.price}</b></span>
          </div>
          <form onSubmit={handleRestockSubmit} className={styles.formGrid}>
             <Input label="الكمية الواردة (زيادة)" type="number" value={restockData.quantity} onChange={e => setRestockData({...restockData, quantity: e.target.value})} required autoFocus />
             <Input label="سعر التكلفة (للوحدة)" type="number" step="0.01" value={restockData.cost_price} onChange={e => setRestockData({...restockData, cost_price: e.target.value})} required />
             
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => setShowRestockForm(false)}>إلغاء</Button>
              <Button type="submit">
                تأكيد التوريد
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Products Table */}
      <Card className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h3 className={styles.tableTitle}>قائمة المواد الحالية</h3>
          <span className={styles.tableMeta}>
            العدد الكلي: {pagination.total}
          </span>
        </div>
        <table className={styles.table}>
          <thead className={styles.tableHead}>
            <tr>
              <th>المنتج</th>
              <th>الباركود</th>
              <th>الكمية</th>
              <th>سعر البيع</th>
              <th>سعر التكلفة</th>
            </tr>
          </thead>
          <tbody className={styles.tableBody}>
            {loading ? (
              <tr><td colSpan="5" className={styles.loadingRow}>جاري التحميل...</td></tr>
            ) : products.length === 0 ? (
               <tr><td colSpan="5" className={styles.emptyRow}>لا توجد منتجات</td></tr>
            ) : (
              products.map((prod) => (
                <tr key={prod.id}>
                  <td className={styles.productName}>{prod.name}</td>
                  <td className={styles.barcode}>{prod.barcode}</td>
                  <td className={prod.quantity < 5 ? styles.quantityLow : styles.quantityNormal}>{prod.quantity}</td>
                  <td className={styles.priceGreen}>{prod.price}</td>
                  <td className={styles.priceMuted}>{prod.cost_price || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Footer */}
        <div className={styles.paginationFooter}>
          <div className={styles.paginationControls}>
            <Button 
              variant="secondary" 
              disabled={pagination.page <= 1 || loading}
              onClick={() => fetchProducts(pagination.page - 1)}
            >
              <ChevronRight size={18} /> سابق
            </Button>
            <span className={styles.paginationInfo}>
              {pagination.page} / {pagination.totalPages || 1}
            </span>
            <Button 
              variant="secondary" 
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => fetchProducts(pagination.page + 1)}
            >
              التالي <ChevronLeft size={18} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Inventory;
