// src/components/layout/common/SearchBar.jsx
import React from 'react';
import { Search, X } from 'lucide-react';

/**
 * Unified SearchBar used across all pages.
 * Props:
 *   value        – controlled value
 *   onChange     – change handler (receives event or string depending on raw prop)
 *   onClear      – optional clear callback
 *   placeholder  – string
 *   disabled     – bool
 *   style        – extra inline styles on the wrapper
 *   className    – extra class on the wrapper
 */
export default function SearchBar({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search…',
  disabled = false,
  style = {},
  className = '',
}) {
  const handleClear = () => {
    if (onClear) {
      onClear();
    } else if (onChange) {
      // synthetic event shape so existing handleSearch handlers work
      onChange({ target: { value: '' } });
    }
  };

  return (
    <div
      className={`unified-search-bar ${className}`}
      style={style}
    >
      <Search className="usb-icon" size={15} />
      <input
        type="text"
        className="usb-input"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoComplete="off"
        spellCheck={false}
      />
      {value && !disabled && (
        <button
          type="button"
          className="usb-clear"
          onClick={handleClear}
          tabIndex={-1}
          aria-label="Clear search"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
