import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { convertEnglishToFarsi } from '../../lib/keyboardConverter';
import { useKeyboardConverter } from '../../hooks/useKeyboardConverter';

interface Item {
  id: string;
  name: string;
  code: string;
  barcode?: string | null;
  units: { name: string; isDefault: boolean }[];
}

interface SearchableItemSelectProps {
  items: Item[];
  value: string;
  onChange: (itemId: string, defaultUnit: string) => void;
  error?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  name?: string;
}

export const SearchableItemSelect = forwardRef<any, SearchableItemSelectProps>(
  ({ items, value, onChange, error, onKeyDown, name }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const handleKeyboardConvert = useKeyboardConverter();

    const selectedItem = items.find(i => i.id === value);

    useImperativeHandle(ref, () => ({
      focus: () => {
        setIsOpen(true);
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 50);
      },
    }));

    useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      }
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredItems = items.filter(item => {
      if (!search.trim()) return true;
      const searchTerms = search.trim().toLowerCase().split(/\s+/);
      const itemName = item.name.toLowerCase();
      const itemCode = item.code.toLowerCase();
      const itemBarcode = (item.barcode || "").toLowerCase();
      return searchTerms.every(term => 
        itemName.includes(term) || 
        itemCode.includes(term) || 
        itemBarcode.includes(term)
      );
    });

    useEffect(() => {
      setHighlightedIndex(0);
    }, [search]);

    useEffect(() => {
      if (isOpen && listRef.current) {
        const highlightedElement = listRef.current.children[highlightedIndex] as HTMLElement;
        if (highlightedElement) {
          highlightedElement.scrollIntoView({ block: 'nearest' });
        }
      }
    }, [highlightedIndex, isOpen]);

const handleSelect = (item: Item) => {
  const defaultUnit = item.units.find(u => u.isDefault)?.name || item.units[0]?.name || 'عدد';
  onChange(item.id, defaultUnit);
  setSearch('');
  setIsOpen(false);
  
  // صبر کن تا DOM آپدیت شود، سپس Enter را شبیه‌سازی کن
  setTimeout(() => {
    if (onKeyDown) {
      const fakeEvent = {
        key: 'Enter',
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLInputElement>;
      onKeyDown(fakeEvent);
    }
  }, 50);
};
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!isOpen) {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
          setIsOpen(true);
          e.preventDefault();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setHighlightedIndex(prev => prev < filteredItems.length - 1 ? prev + 1 : prev);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0);
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredItems.length > 0 && filteredItems[highlightedIndex]) {
            handleSelect(filteredItems[highlightedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          break;
        case 'F4':
          e.preventDefault();
          setSearch(convertEnglishToFarsi(search));
          break;
        default:
          if (onKeyDown) onKeyDown(e);
      }
    };

    return (
      <div className="relative" ref={wrapperRef}>
        <input type="hidden" name={name} value={value} />
        <div 
          className={`w-full px-3 py-2 border rounded-lg flex items-center justify-between cursor-pointer bg-white transition
            ${error ? 'border-red-500' : 'border-gray-300'}`}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className={`text-sm truncate ${selectedItem ? 'text-gray-900' : 'text-gray-400'}`}>
            {selectedItem ? `${selectedItem.name} (${selectedItem.code})` : 'جستجوی نام، کد یا بارکد کالا...'}
          </span>
          <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
        </div>
        
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-64 overflow-hidden flex flex-col">
            <div className="p-2 border-b border-gray-100 bg-gray-50">
              <div className="relative">
                <Search className="absolute right-2 top-2.5 w-4 h-4 text-gray-400" />
               <input
  ref={searchInputRef}
  type="text"
  className="w-full pr-8 pl-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
  placeholder="تایپ کنید... (F4 برای تبدیل کیبورد)"
  value={search}
  onChange={(e) => setSearch(e.target.value)}
  onClick={(e) => e.stopPropagation()}
  onKeyDown={(e) => {
  if (e.key === 'F4') {
    e.preventDefault();
    const target = e.target as HTMLInputElement;
    const newValue = handleKeyboardConvert(target.value);
    setSearch(newValue);
  } else {
    handleKeyDown(e);
  }
}}
  autoFocus
/>
              </div>
            </div>
            <div ref={listRef} className="overflow-y-auto flex-1">
              {filteredItems.length === 0 ? (
                <div className="p-4 text-sm text-gray-500 text-center">موردی یافت نشد</div>
              ) : (
                filteredItems.map((item, index) => (
                  <div
                    key={item.id}
                    className={`px-3 py-2.5 cursor-pointer border-b border-gray-50 last:border-0 transition
                      ${index === highlightedIndex ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    <div className="text-sm font-medium text-gray-800">{item.name}</div>
                    <div className="text-xs text-gray-500 flex gap-2 mt-1">
                      <span>کد: {item.code}</span>
                      {item.barcode && <span>بارکد: {item.barcode}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      </div>
    );
  }
);

SearchableItemSelect.displayName = 'SearchableItemSelect';