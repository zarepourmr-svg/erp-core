import { useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Save, FileText } from 'lucide-react';
import { api } from '../lib/api';
import toast from 'react-hot-toast';
import { useKeyboardConverter } from '../hooks/useKeyboardConverter';
import { SearchableLedgerSelect } from './ui/SearchableLedgerSelect';
import type { LedgerOption, SearchableLedgerSelectHandle } from './ui/SearchableLedgerSelect';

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
    const totalDebit = data.lines.reduce((sum, line) => sum + (line.debit || 0), 0);
    const totalCredit = data.lines.reduce((sum, line) => sum + (line.credit || 0), 0);
    return Math.abs(totalDebit - totalCredit) < 0.0001;
  },
  { message: 'جمع بدهکار و بستانکار باید برابر باشند', path: ['lines'] },
);

type FormInput = z.input<typeof formSchema>;
type FormValues = z.output<typeof formSchema>;

interface AccountOption {
  id: string;
  code: string;
  name: string;
  level?: string;
}

interface DetailAccountOption {
  id: string;
  code: string;
  name: string;
  type?: string;
}

const detailTypeLabels: Record<string, string> = {
  PERSON_REAL: 'شخص حقیقی',
  PERSON_LEGAL: 'شخص حقوقی',
  PROJECT: 'پروژه',
  COST_CENTER: 'مرکز هزینه',
  OTHER: 'سایر',
};

const makeReference = () => `SND-${Math.floor(Math.random() * 10000)}`;
const makeEmptyLine = () => ({
  accountId: '',
  detailAccountId: '',
  debit: 0,
  credit: 0,
  description: '',
});
const formatNumber = (value: number) => new Intl.NumberFormat('fa-IR').format(value);

export function JournalEntryForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableAccounts, setAvailableAccounts] = useState<AccountOption[]>([]);
  const [detailsByAccount, setDetailsByAccount] = useState<Record<string, DetailAccountOption[]>>({});
  const accountSelectRefs = useRef<Array<SearchableLedgerSelectHandle | null>>([]);
  const detailSelectRefs = useRef<Array<SearchableLedgerSelectHandle | null>>([]);
  const convertKeyboard = useKeyboardConverter();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormInput, any, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reference: makeReference(),
      description: '',
      lines: [makeEmptyLine(), makeEmptyLine()],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' }) ?? [];
  const totalDebit = lines.reduce((sum, line) => sum + (Number(line?.debit) || 0), 0);
  const totalCredit = lines.reduce((sum, line) => sum + (Number(line?.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.0001;

  useEffect(() => {
    let active = true;
    const fetchAccounts = async () => {
      try {
        const response = await api.get('/accounts');
        if (!active) return;
        const accounts = Array.isArray(response.data) ? response.data : [];
        setAvailableAccounts(accounts.filter((account: AccountOption) => account.level === 'SUBSIDIARY'));
      } catch (error) {
        console.error('خطا در دریافت حساب‌ها:', error);
        toast.error('خطا در دریافت اطلاعات حساب‌ها');
      }
    };

    void fetchAccounts();
    return () => {
      active = false;
    };
  }, []);

  const fetchDetailsForAccount = async (accountId: string): Promise<DetailAccountOption[]> => {
    if (Object.prototype.hasOwnProperty.call(detailsByAccount, accountId)) {
      return detailsByAccount[accountId];
    }

    try {
      const response = await api.get(`/detail-accounts/account/${accountId}`);
      const details = Array.isArray(response.data) ? response.data : [];
      setDetailsByAccount((current) => ({ ...current, [accountId]: details }));
      return details;
    } catch (error) {
      console.error('خطا در دریافت تفصیلی‌ها:', error);
      toast.error('دریافت حساب‌های تفصیلی ناموفق بود');
      setDetailsByAccount((current) => ({ ...current, [accountId]: [] }));
      return [];
    }
  };

  const focusNextField = (selector: string, shouldSelect = false) => {
    window.setTimeout(() => {
      const field = document.querySelector(selector) as HTMLInputElement | HTMLSelectElement | null;
      if (!field || field.disabled) return;
      field.focus();
      if (shouldSelect && 'select' in field) field.select();
    }, 50);
  };

  const focusAccountSelect = (index: number) => {
    window.setTimeout(() => accountSelectRefs.current[index]?.focus(), 50);
  };

  const handleAccountChange = async (index: number, accountId: string) => {
    setValue(`lines.${index}.detailAccountId`, '', {
      shouldDirty: true,
      shouldValidate: true,
    });

    if (!accountId) return;

    const details = await fetchDetailsForAccount(accountId);
    window.setTimeout(() => {
      if (details.length > 0) {
        detailSelectRefs.current[index]?.focus();
      } else {
        focusNextField(`[name="lines.${index}.debit"]`, true);
      }
    }, 50);
  };

  const handleF4 = (
    event: React.KeyboardEvent<HTMLInputElement>,
    updateValue: (value: string) => void,
  ): boolean => {
    if (event.key !== 'F4') return false;
    event.preventDefault();
    const input = event.currentTarget;
    const cursor = input.selectionStart;
    const converted = convertKeyboard(input.value);
    input.value = converted;
    updateValue(converted);
    window.requestAnimationFrame(() => {
      if (cursor !== null) input.setSelectionRange(cursor, cursor);
    });
    return true;
  };

  const handleEnterNavigation = (
    event: React.KeyboardEvent<HTMLInputElement>,
    fieldName: 'reference' | 'headerDescription' | 'debit' | 'credit' | 'lineDescription',
    index: number,
  ) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();

    if (fieldName === 'reference') {
      focusNextField('[name="description"]', true);
      return;
    }

    if (fieldName === 'headerDescription') {
      focusAccountSelect(0);
      return;
    }

    if (fieldName === 'debit') {
      focusNextField(`[name="lines.${index}.credit"]`, true);
      return;
    }

    if (fieldName === 'credit') {
      focusNextField(`[name="lines.${index}.description"]`, true);
      return;
    }

    if (index < fields.length - 1) {
      focusAccountSelect(index + 1);
      return;
    }

    append(makeEmptyLine());
    window.setTimeout(() => accountSelectRefs.current[index + 1]?.focus(), 150);
  };

  const accountOptions: LedgerOption[] = availableAccounts.map((account) => ({
    id: account.id,
    code: String(account.code ?? ''),
    name: String(account.name ?? ''),
  }));

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      await api.post('/journal-entries', {
        reference: data.reference,
        description: data.description,
        lines: data.lines.map((line) => ({
          accountId: line.accountId,
          detailAccountId: line.detailAccountId || null,
          debit: line.debit,
          credit: line.credit,
          description: line.description,
        })),
      });

      toast.success('سند ثبت شد');
      reset({
        reference: makeReference(),
        description: '',
        lines: [makeEmptyLine(), makeEmptyLine()],
      });
      setDetailsByAccount({});
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'ثبت سند ناموفق بود');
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
              onKeyDown={(event) => {
                if (!handleF4(event, (value) => setValue('reference', value))) {
                  handleEnterNavigation(event, 'reference', 0);
                }
              }}
              onFocus={(event) => event.target.select()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {errors.reference && <p className="text-red-500 text-xs mt-1">{errors.reference.message}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">شرح کلی سند</label>
            <input
              {...register('description')}
              name="description"
              onKeyDown={(event) => {
                if (!handleF4(event, (value) => setValue('description', value))) {
                  handleEnterNavigation(event, 'headerDescription', 0);
                }
              }}
              onFocus={(event) => event.target.select()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="بابت خرید نقدی ملزومات اداری..."
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              سطرهای حسابداری
              <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                {fields.length} ردیف
              </span>
            </h3>
            <button
              type="button"
              onClick={() => append(makeEmptyLine())}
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
            {fields.map((row, index) => {
              const selectedAccountId = lines[index]?.accountId || '';
              const availableDetails = detailsByAccount[selectedAccountId] ?? [];
              const detailOptions: LedgerOption[] = availableDetails.map((detail) => ({
                id: detail.id,
                code: String(detail.code ?? ''),
                name: String(detail.name ?? ''),
                meta: detail.type ? detailTypeLabels[detail.type] || detail.type : undefined,
              }));
              if (availableDetails.length > 0) {
                detailOptions.push({ id: '', code: '', name: 'بدون تفصیلی' });
              }

              return (
                <div key={row.id} className="grid grid-cols-12 gap-2 p-2 hover:bg-gray-50 transition items-center">
                  <div className="col-span-1 text-center text-sm font-medium text-gray-500">{index + 1}</div>

                  <div className="col-span-3">
                    <Controller
                      control={control}
                      name={`lines.${index}.accountId`}
                      render={({ field }) => (
                        <SearchableLedgerSelect
                          ref={(element) => {
                            accountSelectRefs.current[index] = element;
                            field.ref(element);
                          }}
                          name={field.name}
                          options={accountOptions}
                          value={field.value || ''}
                          placeholder="جست‌وجوی معین با کد یا نام..."
                          error={errors.lines?.[index]?.accountId?.message}
                          onChange={(accountId) => {
                            field.onChange(accountId);
                            void handleAccountChange(index, accountId);
                          }}
                        />
                      )}
                    />
                  </div>

                  <div className="col-span-2">
                    <Controller
                      control={control}
                      name={`lines.${index}.detailAccountId`}
                      render={({ field }) => (
                        <SearchableLedgerSelect
                          ref={(element) => {
                            detailSelectRefs.current[index] = element;
                            field.ref(element);
                          }}
                          name={field.name}
                          options={detailOptions}
                          value={field.value || ''}
                          placeholder={
                            !selectedAccountId
                              ? 'ابتدا معین را انتخاب کنید'
                              : availableDetails.length === 0
                                ? 'تفصیلی تعریف نشده'
                                : 'جست‌وجوی تفصیلی...'
                          }
                          disabled={!selectedAccountId || availableDetails.length === 0}
                          error={errors.lines?.[index]?.detailAccountId?.message}
                          onChange={(detailAccountId) => {
                            field.onChange(detailAccountId);
                            focusNextField(`[name="lines.${index}.debit"]`, true);
                          }}
                        />
                      )}
                    />
                  </div>

                  <div className="col-span-2">
                    <input
                      type="number"
                      step="0.01"
                      {...register(`lines.${index}.debit`)}
                      name={`lines.${index}.debit`}
                      onKeyDown={(event) => handleEnterNavigation(event, 'debit', index)}
                      onFocus={(event) => event.target.select()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-rose-500 outline-none text-sm text-left"
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-2">
                    <input
                      type="number"
                      step="0.01"
                      {...register(`lines.${index}.credit`)}
                      name={`lines.${index}.credit`}
                      onKeyDown={(event) => handleEnterNavigation(event, 'credit', index)}
                      onFocus={(event) => event.target.select()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-left"
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-1">
                    <input
                      {...register(`lines.${index}.description`)}
                      name={`lines.${index}.description`}
                      onKeyDown={(event) => {
                        if (!handleF4(event, (value) => setValue(`lines.${index}.description`, value))) {
                          handleEnterNavigation(event, 'lineDescription', index);
                        }
                      }}
                      onFocus={(event) => event.target.select()}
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
              <span
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold text-sm ${
                  isBalanced ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                {isBalanced ? 'سند تراز است' : 'سند نامتراز است'}
              </span>
            </div>

            <div className="flex gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => reset({
                  reference: makeReference(),
                  description: '',
                  lines: [makeEmptyLine(), makeEmptyLine()],
                })}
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
          {errors.lines?.root && (
            <p className="text-red-500 text-sm mt-3 text-center font-medium">
              {errors.lines.root.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
