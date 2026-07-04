import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export function StyledSelect({ ariaLabel, className = "", name, onChange, options, value }) {
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxId = useId();
  const normalizedOptions = useMemo(
    () =>
      options.map((option) =>
        typeof option === "string"
          ? { label: option, value: option }
          : {
              disabled: Boolean(option.disabled),
              label: option.label,
              value: option.value,
            },
      ),
    [options],
  );
  const selectedIndex = normalizedOptions.findIndex((option) => option.value === value);
  const selectedOption = normalizedOptions[selectedIndex] || normalizedOptions[0];
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(Math.max(selectedIndex, 0));
  const componentClassName = ["styled-select", isOpen ? "is-open" : "", className]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!isOpen) return undefined;

    function closeOnOutsidePointer(event) {
      if (!rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(Math.max(selectedIndex, 0));
    }
  }, [isOpen, selectedIndex]);

  function findNextEnabledIndex(startIndex, direction) {
    if (!normalizedOptions.length) return -1;

    for (let offset = 1; offset <= normalizedOptions.length; offset += 1) {
      const nextIndex =
        (startIndex + direction * offset + normalizedOptions.length) % normalizedOptions.length;

      if (!normalizedOptions[nextIndex]?.disabled) {
        return nextIndex;
      }
    }

    return startIndex;
  }

  function selectOption(option) {
    if (!option || option.disabled) return;

    onChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (!["ArrowDown", "ArrowUp", "Enter", " ", "Escape"].includes(event.key)) return;

    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }

    event.preventDefault();

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      setIsOpen(true);
      setHighlightedIndex((currentIndex) =>
        findNextEnabledIndex(currentIndex, event.key === "ArrowDown" ? 1 : -1),
      );
      return;
    }

    if (!isOpen) {
      setIsOpen(true);
      return;
    }

    selectOption(normalizedOptions[highlightedIndex]);
  }

  return (
    <div className={componentClassName} onKeyDown={handleKeyDown} ref={rootRef}>
      {name && <input name={name} type="hidden" value={selectedOption?.value || ""} />}
      <button
        aria-controls={isOpen ? listboxId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className="styled-select-trigger"
        onClick={() => setIsOpen((currentValue) => !currentValue)}
        ref={triggerRef}
        type="button"
      >
        <span>{selectedOption?.label}</span>
        <ChevronDown size={18} />
      </button>
      {isOpen && (
        <div aria-label={ariaLabel} className="styled-select-menu" id={listboxId} role="listbox">
          {normalizedOptions.map((option, index) => {
            const isSelected = option.value === selectedOption?.value;
            const optionClassName = [
              "styled-select-option",
              isSelected ? "is-selected" : "",
              highlightedIndex === index ? "is-highlighted" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                aria-selected={isSelected}
                className={optionClassName}
                disabled={option.disabled}
                key={option.value}
                onClick={() => selectOption(option)}
                onMouseEnter={() => setHighlightedIndex(index)}
                role="option"
                type="button"
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
