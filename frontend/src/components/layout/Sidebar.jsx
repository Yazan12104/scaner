import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, History, Package } from 'lucide-react';
import styles from './Sidebar.module.css';

const Sidebar = () => {
  const location = useLocation();
  
  const menuItems = [
    { path: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
    { path: '/pos', label: 'نقطة البيع', icon: ShoppingCart },
    { path: '/inventory', label: 'المخزون', icon: Package },
    { path: '/transactions', label: 'السجل المالي', icon: History },
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <div className={styles.logo}>
          S
        </div>
        <h1 className={styles.title}>
          Shop System
        </h1>
      </div>

      <nav className={styles.nav}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {isActive && <div className={styles.navIndicator} />}
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        v1.0.0 Alpha
      </div>
    </aside>
  );
};

export default Sidebar;
