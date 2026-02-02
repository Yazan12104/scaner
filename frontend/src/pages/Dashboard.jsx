import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Package, DollarSign } from 'lucide-react';
import { Card } from '../components/ui/Components';
import styles from './Dashboard.module.css';

const StatCard = ({ title, value, icon: Icon, bgColor }) => (
  <Card className={styles.statCard}>
    <div className={styles.statIcon} style={{ backgroundColor: bgColor }}>
      <Icon size={32} className={styles.statIconInner} style={{ color: bgColor, opacity: 1 }} />
    </div>
    <div className={styles.statContent}>
      <p className={styles.statLabel}>{title}</p>
      <h3 className={styles.statValue}>{value}</h3>
    </div>
  </Card>
);

const Dashboard = () => {
  const [stats, setStats] = useState({
    revenue: 0,
    expenses: 0,
    productsCount: 0,
    totalItems: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/dashboard/stats');
        if (res.ok) setStats(await res.json());
      } catch (err) { console.error(err); }
    };
    fetchStats();
  }, []);

  const profit = stats.revenue - stats.expenses;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>لوحة التحكم (Dashboard)</h1>
        <p className={styles.subtitle}>نظرة عامة على أداء المتجر</p>
      </div>

      {/* KPI Stats Grid */}
      <div className={styles.statsGrid}>
        <StatCard 
          title="إجمالي المبيعات" 
          value={stats.revenue.toLocaleString()} 
          icon={TrendingUp} 
          bgColor="var(--color-success)" 
        />
        <StatCard 
          title="إجمالي المصروفات (شراء)" 
          value={stats.expenses.toLocaleString()} 
          icon={TrendingDown} 
          bgColor="var(--color-danger)" 
        />
        <StatCard 
          title="صافي الربح" 
          value={profit.toLocaleString()} 
          icon={DollarSign} 
          bgColor={profit >= 0 ? "var(--color-primary)" : "var(--color-warning)"} 
        />
        <StatCard 
          title="عناصر في المخزون" 
          value={stats.totalItems.toLocaleString()} 
          icon={Package} 
          bgColor="var(--color-info)" 
        />
      </div>

      {/* Quick Links / Info Section */}
      <div className={styles.infoGrid}>
        <Card className={styles.welcomeCard}>
          <h2 className={styles.welcomeTitle}>مرحباً بك في نظام المتجر 👋</h2>
          <p className={styles.welcomeText}>
            النظام يعمل بكفاءة. يمكنك البدء بالبيع فوراً أو مراجعة النواقص في المخزون.
          </p>
        </Card>
        
        <Card>
          <h3 className={styles.alertsTitle}>تنبيهات المخزون</h3>
          <div className={styles.emptyState}>
            لا توجد تنبيهات حالياً (المخزون جيد)
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
