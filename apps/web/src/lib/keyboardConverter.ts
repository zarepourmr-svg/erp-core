// نقشه تبدیل انگلیسی به فارسی
const englishToFarsiMap: Record<string, string> = {
  // ردیف بالا
  'q': 'ض', 'w': 'ص', 'e': 'ث', 'r': 'ق', 't': 'ف', 'y': 'غ', 'u': 'ع', 'i': 'ه', 'o': 'خ', 'p': 'ح',
  '[': 'ج', ']': 'چ',
  
  // ردیف وسط
  'a': 'ش', 's': 'س', 'd': 'ی', 'f': 'ب', 'g': 'ل', 'h': 'ا', 'j': 'ت', 'k': 'ن', 'l': 'م',
  ';': 'ک', "'": 'گ',
  
  // ردیف پایین
  'z': 'ظ', 'x': 'ط', 'c': 'ز', 'v': 'ر', 'b': 'ذ', 'n': 'د', 'm': 'پ',
  ',': 'و',
  
  // اعداد
  '1': '۱', '2': '۲', '3': '۳', '4': '۴', '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹', '0': '۰',
  
  // علائم
  '-': '-', '=': '=', '`': '‌', '\\': '\\', '.': '.', '/': '/',
};

// نقشه تبدیل فارسی به انگلیسی (معکوس)
const farsiToEnglishMap: Record<string, string> = Object.entries(englishToFarsiMap).reduce(
  (acc, [eng, farsi]) => {
    acc[farsi] = eng;
    return acc;
  },
  {} as Record<string, string>
);

// تبدیل انگلیسی به فارسی
export function convertEnglishToFarsi(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const lowerChar = char.toLowerCase();
    
    if (englishToFarsiMap[lowerChar]) {
      result += englishToFarsiMap[lowerChar];
    } else {
      result += char;
    }
  }
  return result;
}

// تبدیل فارسی به انگلیسی
export function convertFarsiToEnglish(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (farsiToEnglishMap[char]) {
      result += farsiToEnglishMap[char];
    } else {
      result += char;
    }
  }
  return result;
}