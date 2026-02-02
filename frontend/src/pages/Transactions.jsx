import React, { useState, useEffect } from 'react';
import { FileText, ArrowUpRight, ArrowDownLeft, Calendar, Filter, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Card, Button, Input } from '../components/ui/Components';
import styles from './Transactions.module.css';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Filters State
  const [filters, setFilters] = useState({
    type: '',
    startDate: '',
    endDate: ''
  });

  // Details Modal State
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchTransactions = async (page = 1) => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page,
        limit: 20,
        ...filters
      }).toString();

      const res = await fetch(`http://localhost:4000/api/transactions?${query}`);
      const data = await res.json();
      
      if (data.pagination) {
        setTransactions(data.data || []);
        setPagination(data.pagination);
      } else {
        setTransactions(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to fetch transactions");
    } finally {
      setLoading(false);
    }
  };

  const fetchDetails = async (id) => {
    setDetailsLoading(true);
    setSelectedTransaction({ id, loading: true }); // Show modal immediately with loading state
    try {
      const res = await fetch(`http://localhost:4000/api/transactions/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedTransaction(data);
      }
    } catch (err) {
      console.error("Failed to fetch details");
    } finally {
      setDetailsLoading(false);
    }
  };

  // Re-fetch when page or filters change
  useEffect(() => {
    fetchTransactions(pagination?.page || 1);
  }, [pagination?.page]); 

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 })); 
    fetchTransactions(1);
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <div>
          <h1 className={styles.headerTitle}>
            <FileText className={styles.headerIcon} />
            السجل المالي المتقدم
          </h1>
          <p className={styles.headerSubtitle}>تتبع كافة العمليات مع خيارات البحث والفلترة</p>
        </div>
      </div>

      {/* 🔍 Filter Bar */}
      <Card className={styles.filterCard}>
        <form onSubmit={handleFilterSubmit} className={styles.filterForm}>
          <div className={styles.filterSelect}>
             <label className={styles.filterLabel}>نوع العملية</label>
             <select 
              className={styles.filterSelectInput}
              value={filters.type}
              onChange={e => setFilters({...filters, type: e.target.value})}
             >
               <option value="">كافة العمليات</option>
               <option value="SELL">مبيعات (Sell)</option>
               <option value="BUY">توريدات (Buy)</option>
             </select>
          </div>
          
          <div className={styles.filterInput}>
            <Input 
              label="من تاريخ" 
              type="date" 
              value={filters.startDate}
              onChange={e => setFilters({...filters, startDate: e.target.value})}
            />
          </div>

          <div className={styles.filterInput}>
            <Input 
              label="إلى تاريخ" 
              type="date" 
              value={filters.endDate} 
              onChange={e => setFilters({...filters, endDate: e.target.value})}
            />
          </div>

          <Button type="submit" className={styles.filterButton}>
            <Filter size={18} /> تصفية
          </Button>
        </form>
      </Card>


      {/* Transactions Table */}
      <Card className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead className={styles.tableHead}>
              <tr>
                <th># ID</th>
                <th>النوع</th>
                <th>التاريخ / الوقت</th>
                <th>عدد العناصر</th>
                <th>الإجمالي</th>
                <th>التفاصيل</th>
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {loading ? (
                <tr><td colSpan="6" className={styles.loadingRow}>جاري التحميل...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan="6" className={styles.emptyRow}>لا توجد سجلات مطابقة</td></tr>
              ) : (
                transactions.map((trans) => (
                  <tr key={trans.id}>
                    <td className={styles.transactionId}>#{trans.id}</td>
                    <td>
                      {trans.type === 'SELL' ? (
                        <span className={`${styles.transactionType} ${styles.typeSell}`}>
                          <ArrowUpRight size={14} /> مبيعات
                        </span>
                      ) : (
                        <span className={`${styles.transactionType} ${styles.typeBuy}`}>
                          <ArrowDownLeft size={14} /> توريد
                        </span>
                      )}
                    </td>
                    <td className={styles.transactionDate}>
                      <Calendar size={14} className={styles.dateIcon} />
                      <span dir="ltr">{new Date(trans.timestamp).toLocaleString('en-GB')}</span>
                    </td>
                    <td className={styles.itemCount}>
                      <span className={styles.itemCountBold}>{trans.item_count}</span> منتجات
                    </td>
                    <td className={styles.totalAmount}>
                      {trans.total_amount.toLocaleString()}
                    </td>
                    <td>
                       <button 
                        onClick={() => fetchDetails(trans.id)}
                        className={styles.detailsButton}
                       >
                         عرض الفاتورة
                       </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className={styles.paginationFooter}>
          <p className={styles.paginationInfo}>
            عرض {transactions.length} من أصل {pagination.total} عملية
          </p>
          <div className={styles.paginationControls}>
            <Button 
              variant="secondary" 
              disabled={pagination.page <= 1}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            >
              <ChevronRight size={18} /> سابق
            </Button>
            <span className={styles.paginationPage}>
              {pagination.page} / {pagination.totalPages}
            </span>
            <Button 
              variant="secondary" 
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            >
              التالي <ChevronLeft size={18} />
            </Button>
          </div>
        </div>
      </Card>
      
      {/* 🧾 Invoice Details Modal */}
      {selectedTransaction && (
        <div className={styles.modal}>
          <Card className={styles.modalCard}>
            <button 
              onClick={() => setSelectedTransaction(null)}
              className={styles.closeButton}
            >
              <X size={20} />
            </button>
            
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                <FileText className={styles.modalTitleIcon} />
                تفاصيل الفاتورة #{selectedTransaction.id}
              </h2>
              <p className={styles.modalDate}>
                 {selectedTransaction.loading 
                   ? 'جاري التحميل...' 
                   : new Date(selectedTransaction.timestamp).toLocaleString('en-GB')
                 }
              </p>
            </div>
            
            <div className={styles.modalContent}>
              {selectedTransaction.loading ? (
                <div className={styles.modalLoading}>جاري جلب التفاصيل...</div>
              ) : (
                <div className={styles.modalInner}>
                  {/* Items Table */}
                   <table className={styles.invoiceTable}>
                    <thead className={styles.invoiceTableHead}>
                      <tr>
                        <th>المنتج</th>
                        <th>السعر</th>
                        <th>الكمية</th>
                        <th>الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody className={styles.invoiceTableBody}>
                      {selectedTransaction.items && selectedTransaction.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className={styles.invoiceProductName}>{item.product_name}</td>
                          <td className={styles.invoicePrice}>{item.unit_price.toLocaleString()}</td>
                          <td className={styles.invoiceQuantity}>x{item.quantity}</td>
                          <td className={styles.invoiceTotal}>{(item.unit_price * item.quantity).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {/* Totals */}
                  <div className={styles.totalSection}>
                    <span className={styles.totalLabel}>المبلغ الإجمالي</span>
                    <span className={styles.totalValue}>{selectedTransaction.total_amount.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Transactions;
