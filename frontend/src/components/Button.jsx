import React from 'react';

export default function Button({
  children,
  variant = 'primary', // 'primary', 'dark', 'secondary', 'danger'
  size = 'md',         // 'sm', 'md', 'lg'
  onClick,
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`btn btn-${variant} btn-${size} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
          <span>Processing...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
