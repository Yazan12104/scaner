import React, { useState, useEffect, useRef } from 'react';
import { Search, ShoppingCart, Trash2, Plus, Minus, ScanBarcode } from 'lucide-react';
import { Card, Button, Input } from '../components/ui/Components';
import styles from './PosPage.module.css';

const PosPage = () => {
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const searchInputRef = useRef(null);

  // Calculate Total
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Function to add product to cart
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  // Function to remove/decrease item
  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  // Simulate Scan / Search
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    setLoading(true);

    try {
      // Try fetching by barcode first
      let res = await fetch(`http://localhost:4000/api/products/${searchQuery}`);
      if (res.ok) {
        const product = await res.json();
        addToCart(product);
        setSearchQuery(''); // Clear after scan
      } else {
        alert("المنتج غير موجود!");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  // Checkout (Sale)
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!confirm(`إتمام البيع بمبلغ ${total.toLocaleString()}؟`)) return;
    
    setLoading(true);
    try {
      const payload = {
        type: 'SELL',
        items: cart.map(item => ({
          productId: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price
        }))
      };

      const res = await fetch('http://localhost:4000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        alert(`تمت العملية بنجاح! رقم الفاتورة: ${data.transactionId}`);
        setCart([]); // Clear cart
      } else {
        alert("حدث خطأ أثناء الدفع");
      }
    } catch (err) {
      alert("خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  // Auto-focus search on load
  useEffect(() => {
    if (searchInputRef.current) searchInputRef.current.focus();
  }, []);

  return (
    <div className={styles.posContainer}>
      
      {/* LEFT: Scanner & Search Area */}
      <div className={styles.scannerSection}>
        {/* Search Bar */}
        <Card className={styles.scanCard}>
          <ScanBarcode className={styles.scanIcon} size={32} />
          <form onSubmit={handleSearch} className={styles.scanForm}>
            <input 
              ref={searchInputRef}
              className={styles.scanInput}
              placeholder="امسح الباركود هنا..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              autoFocus
            />
          </form>
          <Button onClick={handleSearch} disabled={loading}>
            <Search size={20} />
            بحث
          </Button>
        </Card>

        {/* Quick Actions / Popular Items (Placeholder for now) */}
        <div className={styles.quickActions}>
          <Card className={styles.quickActionCard}>
            <span className={styles.quickActionText}>المنتجات الأكثر مبيعاً (قريباً)</span>
          </Card>
           {/* We can map mock items here later */}
        </div>
      </div>

      {/* RIGHT: Cart */}
      <div className={styles.cartSection}>
        <Card className={styles.cartCard}>
          {/* Cart Header */}
          <div className={styles.cartHeader}>
            <h2 className={styles.cartTitle}>
              <ShoppingCart size={20} />
              سلة المشتريات
            </h2>
            <span className={styles.cartBadge}>
              {cart.length} عناصر
            </span>
          </div>

          {/* Cart Items List */}
          <div className={styles.cartItems}>
            {cart.length === 0 ? (
              <div className={styles.emptyCart}>
                <ShoppingCart size={48} />
                <p>السلة فارغة</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className={styles.cartItem}>
                  <div className={styles.itemInfo}>
                    <h4 className={styles.itemName}>{item.name}</h4>
                    <p className={styles.itemPrice}>{item.price.toLocaleString()} x {item.quantity}</p>
                  </div>
                  
                  <div className={styles.itemControls}>
                    <button 
                      onClick={() => updateQuantity(item.id, -1)}
                      className={styles.quantityBtn}
                    >
                      <Minus size={14} />
                    </button>
                    <span className={styles.itemQuantity}>{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, 1)}
                      className={`${styles.quantityBtn} ${styles.quantityBtnPrimary}`}
                    >
                      <Plus size={14} />
                    </button>
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className={styles.deleteBtn}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Total */}
          <div className={styles.cartFooter}>
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>المجموع الكلي</span>
              <span className={styles.totalAmount}>{total.toLocaleString()}</span>
            </div>
            <Button 
              className={styles.checkoutBtn} 
              onClick={handleCheckout}
              disabled={cart.length === 0}
            >
              إتمام العملية (Checkout)
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default PosPage;
