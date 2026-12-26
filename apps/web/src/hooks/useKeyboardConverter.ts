import { useCallback } from 'react';
import { convertEnglishToFarsi, convertFarsiToEnglish } from '../lib/keyboardConverter';

export function useKeyboardConverter() {
  // این تابع جهت تبدیل را تشخیص می‌دهد و متن را تبدیل می‌کند
  const convertText = useCallback((text: string): string => {
    if (!text) return text;
    
    // تشخیص جهت: اگر حداقل یک حرف فارسی دارد، به انگلیسی تبدیل کن
    const hasFarsi = /[\u0600-\u06FF]/.test(text);
    
    if (hasFarsi) {
      return convertFarsiToEnglish(text);
    } else {
      return convertEnglishToFarsi(text);
    }
  }, []);

  return convertText;
}