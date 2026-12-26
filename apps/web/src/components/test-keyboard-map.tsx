import { useState } from 'react';

export default function TestKeyboardMap() {
  const [englishText, setEnglishText] = useState('');
  const [farsiText, setFarsiText] = useState('');

  const handleConvert = () => {
    // اینجا مپ دلخواهت را وارد کن
    const map: Record<string, string> = {
      'q': 'ض', 'w': 'ص', 'e': 'ث', 'r': 'ق', 't': 'ف', 'y': 'غ', 'u': 'ع', 'i': 'ه', 'o': 'خ', 'p': 'ح',
      'a': 'ش', 's': 'س', 'd': 'ی', 'f': 'ب', 'g': 'ل', 'h': 'ا', 'j': 'ت', 'k': 'ن', 'l': 'م',
      'z': 'ظ', 'x': 'ط', 'c': 'ز', 'v': 'ر', 'b': 'ذ', 'n': 'د', 'm': 'پ',
    };

    let result = '';
    for (let i = 0; i < englishText.length; i++) {
      const char = englishText[i].toLowerCase();
      result += map[char] || englishText[i];
    }
    setFarsiText(result);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-200 mt-8" dir="rtl">
      <h2 className="text-xl font-bold text-gray-800 mb-4">تست مپ تبدیل کیبورد</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">متن انگلیسی (تایپ کن):</label>
          <input
            type="text"
            value={englishText}
            onChange={(e) => setEnglishText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="مثال: hds"
          />
        </div>

        <button
          onClick={handleConvert}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          تبدیل
        </button>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">متن فارسی (نتیجه):</label>
          <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 min-h-[40px]">
            {farsiText || '...'}
          </div>
        </div>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-gray-700">
            <strong>راهنما:</strong> مپ فعلی را در کد بالا ببین. اگر تبدیل اشتباه است، مپ را اصلاح کن و دوباره تست کن.
          </p>
        </div>
      </div>
    </div>
  );
}