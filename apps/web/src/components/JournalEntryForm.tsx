import { useState, useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Save, FileText } from 'lucide-react';
import { api } from '../lib/api';
import toast from 'react-hot-toast';
import { useKeyboardConverter } from '../hooks/useKeyboardConverter';

const lineSchema = z.object({
  accountId: z.string().min(1, 'انتخاب حساب الزامی است'),
  detailAccountId: z.string().optional(),
  debit: z.coerce.number().min(0, 'بدهکار نمی‌تواند منفی باشد').default(0),
  credit: z.coerce.number().min(0, 'بستانکار نمی‌تواند منفی باشد').default(0),
  description: z.string().optional(),
});

const formSchema = z.object({
  reference: z.string().min(1, 'شماره مرجع الزامی است'),
  description: z.string().optional(),
  lines: z.array(lineSchema).min(2, 'حداقل دو سطر لازم است'),
}).refine(
  (data) => {
    const totalDebit = data.lines.reduce((sum, l) => sum + (l.debit || 0), 0);
    const totalCredit = data.lines.reduce((sum, l) => sum + (l.credit || 0), 0);
    return Math.abs(totalDebit - totalCredit) < 0.0001;
  },
  { message: 'جمع بدهکار و بستانکار باید برابر باشند', path: ['lines'] }
);

type FormData = z.infer<typeof formSchema>;
const formatNumber = (num: number) => new Intl.NumberFormat('fa-IR').format(num);
const detailTypeLabels: Record<string, string> = {
  PERSON_REAL: 'شخص حقیقی', PERSON_LEGAL: 'شخص حقوقی',
  PROJECT: 'پروژه', COST_CENTER: 'مرکز هزینه', OTHER: 'سایر',
};

export function JournalEntryForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableAccounts, setAvailableAccounts] = useState<any[]>([]);
  const [detailsByAccount, setDetailsByAccount] = useState<Record<string, any[]>>({});
  const [rowAccountIds, setRowAccountIds] = useState<Record<string, string>>({});

  const handleKeyboardConvert = useKeyboardConverter();

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await api.get('/accounts');
        setAvailableAccounts(response.data.filter((acc: any) => acc.level === 'SUBSIDIARY'));
      } catch (error) {
        console.error('خطا در دریافت حساب‌ها:', error);
        toast.error('خطا در دریافت اطلاعات');
      }
    };
    fetchAccounts();
  }, []);

  const fetchDetailsForAccount = async (accountId: string) => {
    if (!accountId || detailsByAccount[accountId]) return;
    try {
      const response = await api.get(`/detail-accounts/account/${accountId}`);
      setDetailsByAccount(prev => ({ ...prev, [accountId]: response.data }));
    } catch (error) {
      console.error('خطا در دریافت تفصیلی‌ها:', error);
    }
  };

  const { register, control, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reference: `SND-${Math.floor(Math.random() * 10000)}`,
      description: '',
      lines: [
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' });
  const totalDebit = lines.reduce((sum, l) => sum + (Number(l?.debit) || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + (Number(l?.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.0001;

  const focusNextField = (selector: string, shouldSelect = false) => {
    setTimeout(() => {
      const field = document.querySelector(selector) as HTMLInputElement | HTMLSelectElement;
      if (field && !field.disabled) {
        field.focus();
        if (shouldSelect) field.select();
      }
    }, 50);
  };

  const handleAccountChange = async (index: number, fieldId: string, accountId: string) => {
    setRowAccountIds(prev => ({ ...prev, [fieldId]: accountId }));
    setValue(`lines.${index}.detailAccountId`, '');
    if (accountId) {
      await fetchDetailsForAccount(accountId);
      // بعد از fetch، به تفصیلی فوکوس کن
      focusNextField(`[name="lines.${index}.detailAccountId"]`);
    }
  };

  const handleEnterNavigation = (e: React.KeyboardEvent, currentFieldName: string, index: number) => {
    if (e.key !== 'Enter') return;
    
    // برای select معین و تفصیلی، Enter را به خود select بسپار
    if (currentFieldName === 'accountId' || currentFieldName === 'detailAccountId') {
      return;
    }

    e.preventDefault();

    if (currentFieldName === 'reference') {
      focusNextField('[name="description"]', true);
    }
    else if (currentFieldName === 'headerDescription') {
      focusNextField('[name="lines.0.accountId"]');
    }
    else {
      const rowFieldOrder = ['accountId', 'detailAccountId', 'debit', 'credit', 'lineDescription'];
      const currentIndex = rowFieldOrder.indexOf(currentFieldName);

      if (currentIndex < rowFieldOrder.length - 1) {
        const nextFieldName = rowFieldOrder[currentIndex + 1];
        if (nextFieldName === 'debit') {
          focusNextField(`[name="lines.${index}.debit"]`, true);
        } else if (nextFieldName === 'credit') {
          focusNextField(`[name="lines.${index}.credit"]`, true);
        } else if (nextFieldName === 'lineDescription') {
          focusNextField(`[name="lines.${index}.description"]`, true);
        }
      } else {
        if (index < fields.length - 1) {
          focusNextField(`[name="lines.${index + 1}.accountId"]`);
        } else {
          append({ accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' });
          setTimeout(() => {
            focusNextField(`[name="lines.${index + 1}.accountId"]`);
          }, 100);
        }
      }
    }
  };

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await api.post('/journal-entries', {
        reference: data.reference,
        description: data.description,
        lines: data.lines.map(l => ({
          accountId: l.accountId,
          detailAccountId: l.detailAccountId || null,
          debit: l.debit, credit: l.credit, description: l.description,
        })),
      });
      toast.success('✅ سند ثبت شد!');
      setValue('reference', `SND-${Math.floor(Math.random() * 10000)}`);
      setValue('description', '');
      setValue('lines', [
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
      ]);
      setRowAccountIds({});
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'خطا در ثبت');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-200 mt-8" dir="rtl">
      <div className="flex items-center gap-3 mb-6 border-b pb-4">
        <div className="p-2 bg-indigo-50 rounded-lg">
          <FileText className="w-6 h-6 text-indigo-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">ثبت سند حسابداری جدید</h2>
          <p className="text-sm text-gray-500 mt-0.5">سند حسابداری دوطرفه با پشتیبانی حساب‌های تفصیلی</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">شماره مرجع *</label>
            <input
              {...register('reference')}
              name="reference"
              onKeyDown={(e) => {
                if (e.key === 'F4') {
                  e.preventDefault();
                  const target = e.target as HTMLInputElement;
                  const newValue = handleKeyboardConvert(target.value);
                  target.value = newValue;
                  setValue('reference', newValue);
                } else handleEnterNavigation(e, 'reference', 0);
              }}
              onFocus={(e) => e.target.select()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {errors.reference && <p className="text-red-500 text-xs mt-1">{errors.reference.message}</p>}
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">شرح کلی سند</label>
            <input
              {...register('description')}
              name="description"
              onKeyDown={(e) => {
                if (e.key === 'F4') {
                  e.preventDefault();
                  const target = e.target as HTMLInputElement;
                  const newValue = handleKeyboardConvert(target.value);
                  target.value = newValue;
                  setValue('description', newValue);
                } else handleEnterNavigation(e, 'headerDescription', 0);
              }}
              onFocus={(e) => e.target.select()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="بابت خرید نقدی ملزومات اداری..."
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              سطرهای حسابداری
              <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full">{fields.length} ردیف</span>
            </h3>
            <button
              type="button"
              onClick={() => append({ accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' })}
              className="text-sm flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition"
            >
              <Plus className="w-4 h-4" /> افزودن ردیف
            </button>
          </div>

          <div className="grid grid-cols-12 gap-2 bg-gray-100 p-2 rounded-t-lg border border-gray-200 text-xs font-semibold text-gray-700">
            <div className="col-span-1 text-center">#</div>
            <div className="col-span-3">حساب معین *</div>
            <div className="col-span-2">حساب تفصیلی</div>
            <div className="col-span-2">بدهکار (ریال)</div>
            <div className="col-span-2">بستانکار (ریال)</div>
            <div className="col-span-1">شرح</div>
            <div className="col-span-1 text-center">حذف</div>
          </div>

          <div className="border border-gray-200 rounded-b-lg divide-y divide-gray-100">
            {fields.map((field, index) => {
              const selectedAccountId = rowAccountIds[field.id] ?? lines?.[index]?.accountId ?? '';
              const availableDetails = detailsByAccount[selectedAccountId] || [];

              return (
                <div key={field.id} className="grid grid-cols-12 gap-2 p-2 hover:bg-gray-50 transition items-center">
                  <div className="col-span-1 text-center text-sm font-medium text-gray-500">{index + 1}</div>

                  <div className="col-span-3">
                    <select
                      {...register(`lines.${index}.accountId`)}
                      name={`lines.${index}.accountId`}
                      onChange={(e) => handleAccountChange(index, field.id, e.target.value)}
                      onKeyDown={(e) => handleEnterNavigation(e, 'accountId', index)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    >
                      <option value="">انتخاب معین...</option>
                      {availableAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>{acc.code} - {acc.name}</option>
                      ))}
                    </select>
                    {errors.lines?.[index]?.accountId && (
                      <p className="text-red-500 text-xs mt-0.5">{errors.lines[index].accountId?.message}</p>
                    )}
                  </div>

                  <div className="col-span-2">
                    <select
                      {...register(`lines.${index}.detailAccountId`)}
                      name={`lines.${index}.detailAccountId`}
                      onKeyDown={(e) => handleEnterNavigation(e, 'detailAccountId', index)}
                      disabled={!selectedAccountId}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!selectedAccountId ? 'ابتدا معین را انتخاب کنید' : availableDetails.length === 0 ? 'تفصیلی تعریف نشده' : '-- بدون تفصیلی --'}
                      </option>
                      {availableDetails.map((detail) => (
                        <option key={detail.id} value={detail.id}>
                          {detail.code} - {detail.name} ({detailTypeLabels[detail.type] || detail.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <input
                      type="number" step="0.01"
                      {...register(`lines.${index}.debit`)}
                      name={`lines.${index}.debit`}
                      onKeyDown={(e) => handleEnterNavigation(e, 'debit', index)}
                      onFocus={(e) => e.target.select()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-rose-500 outline-none text-sm text-left"
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-2">
                    <input
                      type="number" step="0.01"
                      {...register(`lines.${index}.credit`)}
                      name={`lines.${index}.credit`}
                      onKeyDown={(e) => handleEnterNavigation(e, 'credit', index)}
                      onFocus={(e) => e.target.select()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-left"
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-1">
                    <input
                      {...register(`lines.${index}.description`)}
                      name={`lines.${index}.description`}
                      onKeyDown={(e) => {
                        if (e.key === 'F4') {
                          e.preventDefault();
                          const target = e.target as HTMLInputElement;
                          const newValue = handleKeyboardConvert(target.value);
                          target.value = newValue;
                          setValue(`lines.${index}.description`, newValue);
                        } else handleEnterNavigation(e, 'lineDescription', index);
                      }}
                      onFocus={(e) => e.target.select()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                      placeholder="شرح ردیف..."
                    />
                  </div>

                  <div className="col-span-1 flex justify-center">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 2}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 disabled:cursor-not-allowed transition"
                      title="حذف ردیف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-gray-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600 flex gap-6">
              <span className="flex items-center gap-1.5">
                <span className="text-gray-600">جمع بدهکار:</span>
                <strong className="text-rose-600 font-mono">{formatNumber(totalDebit)}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-gray-600">جمع بستانکار:</span>
                <strong className="text-emerald-600 font-mono">{formatNumber(totalCredit)}</strong>
              </span>
              <span className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold text-sm ${
                isBalanced ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {isBalanced ? '✅ سند تراز است' : '⚠️ سند نامتراز است'}
              </span>
            </div>

            <div className="flex gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => {
                  setValue('reference', `SND-${Math.floor(Math.random() * 10000)}`);
                  setValue('description', '');
                  setValue('lines', [
                    { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
                    { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
                  ]);
                  setRowAccountIds({});
                }}
                className="px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isBalanced}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'در حال ثبت...' : <><Save size={18} /> ثبت نهایی سند</>}
              </button>
            </div>
          </div>
          {errors.lines?.root && <p className="text-red-500 text-sm mt-3 text-center font-medium">{errors.lines.root.message}</p>}
        </div>
      </form>
    </div>
  );
}