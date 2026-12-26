import { useState, useEffect} from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Save, Loader2, FileText } from 'lucide-react';
import { api } from '../lib/api';

// --- تعریف Schema اعتبارسنجی ---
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
  lines: z.array(lineSchema).min(2, 'حداقل دو سطر (بدهکار و بستانکار) لازم است'),
}).refine(
  (data) => {
    const totalDebit = data.lines.reduce((sum, l) => sum + (l.debit || 0), 0);
    const totalCredit = data.lines.reduce((sum, l) => sum + (l.credit || 0), 0);
    return Math.abs(totalDebit - totalCredit) < 0.0001;
  },
  {
    message: 'جمع بدهکار و بستانکار باید دقیقاً برابر باشند',
    path: ['lines'],
  }
);

type FormData = z.infer<typeof formSchema>;

const formatNumber = (num: number) => new Intl.NumberFormat('fa-IR').format(num);

// ترجمه نوع تفصیلی
const detailTypeLabels: Record<string, string> = {
  PERSON_REAL: 'شخص حقیقی',
  PERSON_LEGAL: 'شخص حقوقی',
  PROJECT: 'پروژه',
  COST_CENTER: 'مرکز هزینه',
  OTHER: 'سایر',
};

export function JournalEntryForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [availableAccounts, setAvailableAccounts] = useState<any[]>([]);
  
  // نگهداری تفصیلی‌های هر معین: { accountId: [detailAccounts] }
  const [detailsByAccount, setDetailsByAccount] = useState<Record<string, any[]>>({});
  
  // نگهداری وضعیت لودینگ هر سطر
  const [loadingDetails, setLoadingDetails] = useState<Record<number, boolean>>({});

  // دریافت لیست حساب‌های معین از سرور
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await api.get('/accounts');
        // فقط حساب‌های سطح معین را نگه دار
        const subsidiaryAccounts = response.data.filter((acc: any) => acc.level === 'SUBSIDIARY');
        setAvailableAccounts(subsidiaryAccounts);
      } catch (error) {
        console.error('خطا در دریافت لیست حساب‌ها:', error);
      }
    };
    fetchAccounts();
  }, []);

  // دریافت تفصیلی‌های مرتبط با یک معین
    const fetchDetailsForAccount = async (accountId: string) => {
    if (!accountId) return;
    
    // اگر قبلاً لود شده، دوباره نگیر
    if (detailsByAccount[accountId]) return;

    try {
      const response = await api.get(`/detail-accounts/account/${accountId}`);
      setDetailsByAccount(prev => ({
        ...prev,
        [accountId]: response.data,
      }));
    } catch (error) {
      console.error('خطا در دریافت تفصیلی‌ها:', error);
    }
  };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reference: '',
      description: '',
      lines: [
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
        { accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });

  // محاسبه زنده جمع کل
  const lines = useWatch({ control, name: 'lines' });
  const totalDebit = lines.reduce((sum, line) => sum + (Number(line?.debit) || 0), 0);
  const totalCredit = lines.reduce((sum, line) => sum + (Number(line?.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.0001;

  // هندلر تغییر حساب در هر سطر
  const handleAccountChange = async (index: number, accountId: string) => {
    // پاک کردن تفصیلی قبلی
    setValue(`lines.${index}.detailAccountId`, '');
    
    if (accountId) {
      setLoadingDetails(prev => ({ ...prev, [index]: true }));
      await fetchDetailsForAccount(accountId);
      setLoadingDetails(prev => ({ ...prev, [index]: false }));
    }
  };

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    setSubmitResult(null);
    try {
      const response = await api.post('/journal-entries', {
        reference: data.reference,
        description: data.description,
        lines: data.lines.map(line => ({
          accountId: line.accountId,
          detailAccountId: line.detailAccountId || null,
          debit: line.debit,
          credit: line.credit,
          description: line.description,
        })),
      });
      setSubmitResult({
        type: 'success',
        message: `✅ سند با موفقیت ثبت شد! (شناسه: ${response.data.id?.slice(0, 8) || 'نامشخص'})`,
      });
    } catch (error: any) {
      const msg = error.response?.data?.message || 'خطا در ارتباط با سرور';
      setSubmitResult({ type: 'error', message: `❌ خطا: ${msg}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        {/* هدر فرم */}
        <div className="bg-gradient-to-l from-indigo-600 to-purple-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <FileText size={28} />
            <div>
              <h2 className="text-2xl font-bold">ثبت سند حسابداری جدید</h2>
              <p className="text-indigo-100 text-sm mt-1">سند حسابداری دوطرفه با پشتیبانی حساب‌های تفصیلی</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* اطلاعات کلی سند */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">شماره مرجع *</label>
              <input
                {...register('reference')}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                placeholder="مثلاً: SND-1402-001"
              />
              {errors.reference && <p className="text-rose-500 text-xs mt-1.5">{errors.reference.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">شرح کلی سند</label>
              <input
                {...register('description')}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                placeholder="بابت خرید نقدی ملزومات اداری..."
              />
            </div>
          </div>

          {/* سطرهای حسابداری */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-800">سطرهای حسابداری</h3>
              <button
                type="button"
                onClick={() => append({ accountId: '', detailAccountId: '', debit: 0, credit: 0, description: '' })}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors text-sm font-semibold"
              >
                <Plus size={18} /> افزودن سطر جدید
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600 font-semibold">
                  <tr>
                    <th className="p-4 text-right w-[22%]">حساب معین *</th>
                    <th className="p-4 text-right w-[22%]">حساب تفصیلی</th>
                    <th className="p-4 text-right w-[12%]">بدهکار (ریال)</th>
                    <th className="p-4 text-right w-[12%]">بستانکار (ریال)</th>
                    <th className="p-4 text-right w-[27%]">شرح سطر</th>
                    <th className="p-4 text-center w-16">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fields.map((field, index) => {
                    const selectedAccountId = lines?.[index]?.accountId || '';
                    const availableDetails = detailsByAccount[selectedAccountId] || [];
                    const isLoading = loadingDetails[index] || false;

                    return (
                      <tr key={field.id} className="hover:bg-slate-50/50 transition-colors">
                        {/* ستون حساب معین */}
                        <td className="p-3">
                          <select
                            {...register(`lines.${index}.accountId`)}
                            onChange={(e) => handleAccountChange(index, e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm"
                          >
                            <option value="">انتخاب معین...</option>
                            {availableAccounts.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} - {acc.name}
                              </option>
                            ))}
                          </select>
                          {errors.lines?.[index]?.accountId && (
                            <p className="text-rose-500 text-xs mt-1">{errors.lines[index].accountId?.message}</p>
                          )}
                        </td>

                        {/* ستون حساب تفصیلی */}
                        <td className="p-3">
                          {isLoading ? (
                            <div className="flex items-center gap-2 text-gray-400 text-xs">
                              <Loader2 size={14} className="animate-spin" />
                              در حال بارگذاری...
                            </div>
                          ) : selectedAccountId && availableDetails.length > 0 ? (
                            <select
                              {...register(`lines.${index}.detailAccountId`)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-md focus:ring-1 focus:ring-purple-500 focus:border-purple-500 outline-none text-sm"
                            >
                              <option value="">-- بدون تفصیلی --</option>
                              {availableDetails.map((detail) => (
                                <option key={detail.id} value={detail.id}>
                                  {detail.code} - {detail.name} ({detailTypeLabels[detail.type] || detail.type})
                                </option>
                              ))}
                            </select>
                          ) : selectedAccountId ? (
                            <span className="text-xs text-gray-400">تفصیلی برای این معین تعریف نشده</span>
                          ) : (
                            <span className="text-xs text-gray-400">ابتدا معین را انتخاب کنید</span>
                          )}
                        </td>

                        {/* ستون بدهکار */}
                        <td className="p-3">
                          <input
                            type="number"
                            step="0.01"
                            {...register(`lines.${index}.debit`)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-md focus:ring-1 focus:ring-rose-500 focus:border-rose-500 outline-none text-left dir-ltr"
                            placeholder="0"
                          />
                        </td>

                        {/* ستون بستانکار */}
                        <td className="p-3">
                          <input
                            type="number"
                            step="0.01"
                            {...register(`lines.${index}.credit`)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-md focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-left dir-ltr"
                            placeholder="0"
                          />
                        </td>

                        {/* ستون شرح */}
                        <td className="p-3">
                          <input
                            {...register(`lines.${index}.description`)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            placeholder="شرح ردیف..."
                          />
                        </td>

                        {/* ستون حذف */}
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                            title="حذف سطر"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* جمع کل و وضعیت تراز */}
            <div className="mt-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex gap-8 text-sm md:text-base font-bold">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600">جمع بدهکار:</span>
                    <span className="text-rose-600 font-mono text-lg">{formatNumber(totalDebit)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600">جمع بستانکار:</span>
                    <span className="text-emerald-600 font-mono text-lg">{formatNumber(totalCredit)}</span>
                  </div>
                </div>
                <div
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm ${
                    isBalanced ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {isBalanced ? '✅ سند تراز است' : '⚠️ سند نامتراز است'}
                </div>
              </div>
              {errors.lines?.root && (
                <p className="text-rose-500 text-sm mt-3 text-center font-medium">{errors.lines.root.message}</p>
              )}
            </div>
          </div>

          {/* پیام نتیجه و دکمه ثبت */}
          <div className="space-y-4">
            {submitResult && (
              <div
                className={`p-4 rounded-xl border text-sm font-medium flex items-center gap-3 ${
                  submitResult.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {submitResult.message}
              </div>
            )}
            <button
              type="submit"
              disabled={isSubmitting || !isBalanced}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-3.5 rounded-xl hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-bold text-lg transition-all shadow-lg shadow-indigo-500/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={22} /> در حال ثبت...
                </>
              ) : (
                <>
                  <Save size={22} /> ثبت نهایی سند
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}