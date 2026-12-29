import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useKeyboardConverter } from '../../hooks/useKeyboardConverter';

export interface LedgerOption {
  id: string;
  code: string;
  name: string;
  meta?: string;
}

export interface SearchableLedgerSelectHandle {
  /** Opens the search list and focuses its search field. */
  focus: () => void;
}

interface SearchableLedgerSelectProps {
  name: string;
  options: LedgerOption[];
  value: string;
  placeholder: string;
  disabled?: boolean;
  error?: string;
  onChange: (id: string) => void;
}

export const SearchableLedgerSelect = forwardRef<
  SearchableLedgerSelectHandle,
  SearchableLedgerSelectProps
>(function SearchableLedgerSelect(
  { name, options, value, placeholder, disabled = false, error, onChange },
  ref,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const convertKeyboard = useKeyboardConverter();

  const selectedOption = options.find((option) => option.id !== '' && option.id === value);
  const terms = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filteredOptions = options.filter((option) => {
    if (terms.length === 0) return true;
    const text = `${option.code} ${option.name} ${option.meta ?? ''}`.toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });

 const openAndFocus = () => {
  if (disabled) return;
  setIsOpen(true);
};

useLayoutEffect(() => {
  if (isOpen) searchInputRef.current?.focus();
}, [isOpen]);

  useImperativeHandle(ref, () => ({ focus: openAndFocus }), [disabled]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    setHighlightedIndex(0);
    optionRefs.current = [];
  }, [search, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

  const chooseOption = (option: LedgerOption) => {
    onChange(option.id);
    setSearch('');
    setIsOpen(false);
    setHighlightedIndex(0);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'F4') {
      event.preventDefault();
      const input = event.currentTarget;
      const cursor = input.selectionStart;
      setSearch(convertKeyboard(input.value));
      window.requestAnimationFrame(() => {
        if (cursor !== null) input.setSelectionRange(cursor, cursor);
      });
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((current) => Math.min(current + 1, filteredOptions.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const option = filteredOptions[highlightedIndex];
      if (option) chooseOption(option);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      setSearch('');
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        name={name}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? setIsOpen(false) : openAndFocus())}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'ArrowDown') {
            event.preventDefault();
            openAndFocus();
          }
        }}
        className={`w-full px-3 py-2 border rounded-lg flex items-center justify-between gap-2 bg-white text-right transition outline-none focus:ring-2 focus:ring-indigo-500 ${
          error ? 'border-red-500' : 'border-gray-300'
        } disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`}
      >
        <span className={`text-sm truncate ${selectedOption ? 'text-gray-900' : 'text-gray-400'}`}>
          {selectedOption
            ? `${selectedOption.name} (${selectedOption.code})`
            : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-64 overflow-hidden flex flex-col">
          <div className="p-2 border-b border-gray-100 bg-gray-50">
            <div className="relative">
              <Search className="absolute right-2 top-2.5 w-4 h-4 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                onClick={(event) => event.stopPropagation()}
                placeholder="جست‌وجو با کد یا نام (F4 برای تبدیل صفحه‌کلید)"
                className="w-full pr-8 pl-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="overflow-y-auto flex-1" role="listbox" aria-label={placeholder}>
            {filteredOptions.length === 0 ? (
              <div className="p-4 text-sm text-gray-500 text-center">موردی پیدا نشد</div>
            ) : (
              filteredOptions.map((option, index) => (
                <button
                  key={`${option.id || 'empty'}-${option.code}-${index}`}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  aria-selected={option.id === value}
                  className={`w-full px-3 py-2.5 text-right border-b border-gray-50 last:border-0 transition ${
                    index === highlightedIndex ? 'bg-indigo-100' : 'hover:bg-indigo-50'
                  }`}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => chooseOption(option)}
                >
                  <div className="text-sm font-medium text-gray-800">{option.name}</div>
                  <div className="text-xs text-gray-500 flex gap-2 mt-1">
                    {option.code && <span>کد: {option.code}</span>}
                    {option.meta && <span>{option.meta}</span>}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
});

SearchableLedgerSelect.displayName = 'SearchableLedgerSelect';
