import React from 'react';
import styles from './Components.module.css';

export const Card = ({ children, className = '' }) => (
  <div className={`${styles.card} ${className}`}>
    {children}
  </div>
);

export const Button = ({ children, variant = 'primary', className = '', ...props }) => {
  const variantClass = variant === 'primary' ? styles.buttonPrimary 
    : variant === 'secondary' ? styles.buttonSecondary 
    : styles.buttonDanger;

  return (
    <button className={`${styles.button} ${variantClass} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const Input = ({ label, error, ...props }) => (
  <div className={styles.inputWrapper}>
    {label && <label className={styles.inputLabel}>{label}</label>}
    <input 
      className={`${styles.input} ${error ? styles.inputError : ''}`}
      {...props}
    />
    {error && <span className={styles.errorText}>{error}</span>}
  </div>
);

