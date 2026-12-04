import React, { useState, useRef, useEffect, useId } from "react";

/**
 * Modern, accessible, searchable select component for SmartSplit.
 *
 * Supports:
 * - Options via `options` prop [{ value, label, subtext? }] or string array
 * - Options via child `<option>` elements
 * - Controlled (`value` + `onChange`) and uncontrolled (`defaultValue`)
 * - Native event-compatible `onChange` ({ target: { value, id, name } })
 * - Search filter with live keyboard navigation & auto-focus
 * - Smooth animations, custom styling, ARIA compliance & click-outside dismiss
 */
export default function SearchableSelect({
  id,
  name,
  value,
  defaultValue,
  options = [],
  children,
  placeholder = "Select an option...",
  searchPlaceholder = "Search options...",
  disabled = false,
  required = false,
  style = {},
  triggerStyle = {},
  menuStyle = {},
  className = "",
  onChange,
  onBlur,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  // Normalize options from props or children
  const normalizedOptions = React.useMemo(() => {
    const list = [];

    // Parse children if provided
    if (children) {
      React.Children.forEach(children, (child) => {
        if (React.isValidElement(child) && (child.type === "option" || child.props)) {
          const val = child.props.value !== undefined ? child.props.value : String(child.props.children || "");
          const lbl = child.props.children ? String(child.props.children) : String(val);
          list.push({
            value: val,
            label: lbl,
            disabled: child.props.disabled,
          });
        }
      });
    }

    // Merge options prop if provided
    if (Array.isArray(options) && options.length > 0) {
      options.forEach((opt) => {
        if (typeof opt === "string" || typeof opt === "number") {
          list.push({ value: String(opt), label: String(opt) });
        } else if (opt && typeof opt === "object") {
          list.push({
            value: opt.value !== undefined ? String(opt.value) : String(opt.label || ""),
            label: opt.label !== undefined ? String(opt.label) : String(opt.value || ""),
            subtext: opt.subtext,
            disabled: opt.disabled,
          });
        }
      });
    }

    return list;
  }, [options, children]);

  // Determine initial value
  const isControlled = value !== undefined;
  const initialVal = isControlled
    ? value
    : defaultValue !== undefined
    ? defaultValue
    : normalizedOptions[0]?.value || "";

  const [selectedValue, setSelectedValue] = useState(initialVal);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // Sync internal state if controlled value updates
  useEffect(() => {
    if (isControlled) {
      setSelectedValue(value);
    }
  }, [isControlled, value]);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  // Active selected option object
  const currentOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(selectedValue)
  );

  // Filter options based on search query
  const filteredOptions = React.useMemo(() => {
    if (!searchQuery.trim()) {
      return normalizedOptions;
    }
    const q = searchQuery.toLowerCase().trim();
    return normalizedOptions.filter((opt) => {
      const matchLabel = opt.label.toLowerCase().includes(q);
      const matchVal = String(opt.value).toLowerCase().includes(q);
      const matchSub = opt.subtext ? opt.subtext.toLowerCase().includes(q) : false;
      return matchLabel || matchVal || matchSub;
    });
  }, [normalizedOptions, searchQuery]);

  // Reset highlight index when filtered list changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }, 30);
    } else {
      setSearchQuery("");
    }
  }, [isOpen]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && listRef.current && listRef.current.children[highlightedIndex]) {
      const itemEl = listRef.current.children[highlightedIndex];
      itemEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  // Handle selection
  const handleSelect = (opt) => {
    if (opt.disabled) return;

    if (!isControlled) {
      setSelectedValue(opt.value);
    }

    if (onChange) {
      const syntheticEvent = {
        target: {
          id: selectId,
          name: name || selectId,
          value: opt.value,
        },
        currentTarget: {
          id: selectId,
          name: name || selectId,
          value: opt.value,
        },
        stopPropagation: () => {},
        preventDefault: () => {},
      };
      onChange(syntheticEvent, opt.value);
    }

    setIsOpen(false);
    setSearchQuery("");

    // Return focus to trigger
    if (triggerRef.current) {
      triggerRef.current.focus();
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setSearchQuery("");
        if (triggerRef.current) {
          triggerRef.current.focus();
        }
        break;
      case "Tab":
        setIsOpen(false);
        setSearchQuery("");
        break;
      default:
        break;
    }
  };

  // Extract dimensions and border styles from trigger style props
  const {
    width,
    minWidth,
    maxWidth,
    flex,
    margin,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    ...restTriggerStyle
  } = style;

  const containerStyle = {
    position: "relative",
    display: "inline-block",
    width: width || "100%",
    minWidth,
    maxWidth,
    flex,
    margin,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    boxSizing: "border-box",
  };

  const defaultTrigger = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    minHeight: "44px",
    boxSizing: "border-box",
    padding: "0 14px",
    borderRadius: "10px",
    border: isOpen ? "1.5px solid #047857" : "1px solid #CBD2DC",
    background: disabled ? "#F9FAFB" : "#FFFFFF",
    color: currentOption ? "#111827" : "#6B7280",
    fontSize: "14px",
    fontFamily: "Manrope, system-ui, sans-serif",
    textAlign: "left",
    cursor: disabled ? "not-allowed" : "pointer",
    outline: "none",
    boxShadow: isOpen
      ? "0 0 0 3px rgba(4, 120, 87, 0.15)"
      : "0 1px 2px rgba(0, 0, 0, 0.04)",
    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
    ...restTriggerStyle,
    ...triggerStyle,
  };

  return (
    <div
      ref={containerRef}
      className={`ss-searchable-select-wrap ${className}`}
      style={containerStyle}
      onKeyDown={handleKeyDown}
    >
      {/* Hidden input for form submits */}
      <input
        type="hidden"
        name={name || selectId}
        value={selectedValue !== undefined ? selectedValue : ""}
        required={required}
      />

      {/* Main Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id={selectId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        onClick={() => {
          if (!disabled) {
            setIsOpen(!isOpen);
          }
        }}
        onBlur={onBlur}
        style={defaultTrigger}
      >
        <span
          style={{
            flex: "1 1 auto",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginRight: "8px",
            fontWeight: currentOption ? "500" : "400",
          }}
        >
          {currentOption ? currentOption.label : placeholder}
        </span>

        {/* Modern Chevron Icon */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            flex: "0 0 16px",
            color: isOpen ? "#047857" : "#6B7280",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), color 0.15s ease",
          }}
          aria-hidden="true"
        >
          <polyline points="6 8 10 12 14 8" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex="-1"
          style={{
            position: "absolute",
            top: "calc(100% + 5px)",
            left: 0,
            right: 0,
            zIndex: 9999,
            background: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E3E6EC",
            boxShadow:
              "0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.06)",
            overflow: "hidden",
            animation: "ss-dropdown-in 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
            ...menuStyle,
          }}
        >
          {/* Search Box Header */}
          <div
            style={{
              padding: "8px 10px",
              borderBottom: "1px solid #F3F4F6",
              background: "#FAFAFA",
            }}
          >
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
              }}
            >
              {/* Search Glass Icon */}
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  position: "absolute",
                  left: "10px",
                  pointerEvents: "none",
                }}
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>

              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                placeholder={searchPlaceholder}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  minHeight: "34px",
                  padding: "6px 28px 6px 30px",
                  borderRadius: "7px",
                  border: "1px solid #D1D5DB",
                  background: "#FFFFFF",
                  fontSize: "13px",
                  fontFamily: "Manrope, system-ui, sans-serif",
                  color: "#111827",
                  outline: "none",
                  transition: "border-color 0.15s ease",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#047857")}
                onBlur={(e) => (e.target.style.borderColor = "#D1D5DB")}
              />

              {/* Clear Search Button */}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    if (searchInputRef.current) searchInputRef.current.focus();
                  }}
                  style={{
                    position: "absolute",
                    right: "8px",
                    border: "none",
                    background: "transparent",
                    color: "#9CA3AF",
                    cursor: "pointer",
                    padding: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  aria-label="Clear search"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" fill="none">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div
            ref={listRef}
            style={{
              maxHeight: "220px",
              overflowY: "auto",
              padding: "4px",
              display: "flex",
              flexDirection: "column",
              gap: "2px",
              boxSizing: "border-box",
            }}
          >
            {filteredOptions.length === 0 ? (
              <div
                style={{
                  padding: "16px 12px",
                  textAlign: "center",
                  color: "#9CA3AF",
                  fontSize: "13px",
                }}
              >
                {"No matching options"}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(selectedValue);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <div
                    key={`${opt.value}-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      fontSize: "13.5px",
                      fontFamily: "Manrope, system-ui, sans-serif",
                      cursor: opt.disabled ? "not-allowed" : "pointer",
                      opacity: opt.disabled ? 0.5 : 1,
                      background: isSelected
                        ? "#E7F6EE"
                        : isHighlighted
                        ? "#F3F4F6"
                        : "transparent",
                      color: isSelected ? "#047857" : "#1F2937",
                      fontWeight: isSelected ? "600" : "500",
                      transition: "background 0.12s ease, color 0.12s ease",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {opt.label}
                      </span>
                      {opt.subtext && (
                        <span
                          style={{
                            fontSize: "11.5px",
                            color: isSelected ? "#065F46" : "#6B7280",
                            marginTop: "1px",
                          }}
                        >
                          {opt.subtext}
                        </span>
                      )}
                    </div>

                    {/* Checkmark for Selected Option */}
                    {isSelected && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="#047857"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ flex: "0 0 16px", marginLeft: "8px" }}
                        aria-hidden="true"
                      >
                        <polyline points="4 11 8 15 16 6" />
                      </svg>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
