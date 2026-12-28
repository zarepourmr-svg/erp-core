import { useEffect, useState, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../lib/api';
import { SearchableItemSelect } from '../ui/SearchableItemSelect';
import { Package, Plus, Trash2, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useKeyboardConverter } from '../../hooks/useKeyboardConverter';

const formSchema = z.object({
  reference: z.string().min(1, 'شماره مرجع الزامی است'),
  date: z.string().min(1, 'تاریخ الزامی است'),
  warehouseId: z.string().min(1, 'انتخاب انبار الزامی است'),
  items: z.array(
    z.object({
      itemId: z.string().min(1, 'انتخاب کالا الزامی است'),
      unit: z.string().min(1, 'واحد الزامی است'),
      quantity: z.coerce.number().min(1, 'تعداد باید بزرگتر از صفر باشد'),
      description: z.string().optional(),
    })
  ).min(1, 'حداقل یک ردیف کالا باید اضافه شود'),
});

type FormInput = z.input<typeof formSchema>;
type FormValues = z.output<typeof formSchema>;

export default function StockMoveForm() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const itemSelectRefs = useRef<(any | null)[]>([]);
  const handleKeyboardConvert = useKeyboardConverter();
  const { control, register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<FormInput, any, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reference: `RCV-${Math.floor(Math.random() * 10000)}`,
      date: new Date().toLocaleDateString('fa-IR'),
      warehouseId: '',
      items: [{ itemId: '', unit: '', quantity: 1, description: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [whRes, itemRes] = await Promise.all([
          api.get('/warehouses'),
          api.get('/items?type=GOOD'),
        ]);
        setWarehouses(whRes.data);
        setItems(itemRes.data);
      } catch (error) {
        console.error('خطا در دریافت داده‌ها:', error);
        toast.error('خطا در دریافت اطلاعات از سرور');
      }
    };
    fetchData();
  }, []);

  const onSubmit = async (data: FormValues) => {
  setLoading(true);
  const createdMoveIds: string[] = [];

  try {
    // ابتدا همهٔ حرکت‌ها را به‌صورت پیش‌نویس بساز
    for (const item of data.items) {
      const response = await api.post('/stock-moves', {
        warehouseId: data.warehouseId,
        reference: data.reference,
        itemId: item.itemId,
        quantity: item.quantity,
        description: item.description || `رسید ${data.reference}`,
        moveType: 'IN',
      });

      const moveId = response.data?.id;
      if (!moveId) {
        throw new Error('سرور شناسهٔ حرکت انبار را برنگرداند.');
      }

      createdMoveIds.push(moveId);
    }

    // پس از ساخت موفق همهٔ ردیف‌ها، آن‌ها را ثبت نهایی کن
    for (const moveId of createdMoveIds) {
      await api.post(`/stock-moves/${moveId}/post`);
    }

    toast.success(`رسید ${data.reference} با موفقیت ثبت شد!`);

    reset({
      reference: `RCV-${Math.floor(Math.random() * 10000)}`,
      date: new Date().toLocaleDateString('fa-IR'),
      warehouseId: data.warehouseId,
      items: [{ itemId: '', unit: '', quantity: 1, description: '' }],
    });
  } catch (error: any) {
    // اگر بخشی از ثبت شکست خورد، تلاش کن حرکت‌های ساخته‌شده را لغو کنی
    await Promise.allSettled(
      createdMoveIds.map((moveId) => api.post(`/stock-moves/${moveId}/cancel`))
    );

    console.error('خطا در ثبت رسید:', error);
    toast.error(error.response?.data?.message || 'ثبت رسید ناموفق بود. لطفاً دوباره تلاش کن.');
  } finally {
    setLoading(false);
  }
};
  const totalQuantity = watchedItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  const handleEnterNavigation = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>, currentFieldName: string, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (currentFieldName === 'reference') {
        const nextField = document.querySelector(`[name="date"]`) as HTMLInputElement;
        if (nextField) {
          nextField.focus();
          nextField.select();
        }
      } 
      else if (currentFieldName === 'date') {
        const nextField = document.querySelector(`[name="warehouseId"]`) as HTMLSelectElement;
        if (nextField) {
          nextField.focus();
        }
      } 
      else if (currentFieldName === 'warehouseId') {
        itemSelectRefs.current[0]?.focus();
      }
      else {
        const rowFieldOrder = ['itemId', 'unit', 'quantity', 'description'];
        const currentIndex = rowFieldOrder.indexOf(currentFieldName);
        
        if (currentIndex < rowFieldOrder.length - 1) {
          const nextFieldName = rowFieldOrder[currentIndex + 1];
          
          if (nextFieldName === 'itemId') {
            itemSelectRefs.current[index]?.focus();
          } 
          else if (nextFieldName === 'unit') {
            const nextField = document.querySelector(`[name="items.${index}.unit"]`) as HTMLSelectElement;
            if (nextField) {
              nextField.focus();
              const currentValue = nextField.value;
              if (!currentValue) {
                const selectedItem = items.find(i => i.id === watchedItems[index]?.itemId);
                const defaultUnit = selectedItem?.units?.find((u: any) => u.isDefault);
                if (defaultUnit) {
                  setValue(`items.${index}.unit`, defaultUnit.name);
                }
              }
            }
          } 
          else if (nextFieldName === 'quantity') {
            const nextField = document.querySelector(`[name="items.${index}.quantity"]`) as HTMLInputElement;
            if (nextField) {
              nextField.focus();
              nextField.select();
            }
          } 
          else if (nextFieldName === 'description') {
            const nextField = document.querySelector(`[name="items.${index}.description"]`) as HTMLInputElement;
            if (nextField) {
              nextField.focus();
              nextField.select();
            }
          }
        } 
        else if (index === fields.length - 1) {
  append({ itemId: '', unit: '', quantity: 1, description: '' });
  setTimeout(() => {
    // صبر کن تا ref ها آپدیت شوند
    const nextIndex = index + 1;
    if (itemSelectRefs.current[nextIndex]) {
      itemSelectRefs.current[nextIndex].focus();
    } else {
      // اگر ref آماده نبود، دوباره تلاش کن
      setTimeout(() => {
        itemSelectRefs.current[nextIndex]?.focus();
      }, 50);
    }
  }, 150);
}
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-200 mt-8" dir="rtl">
      <div className="flex items-center gap-3 mb-6 border-b pb-4">
        <div className="p-2 bg-blue-50 rounded-lg">
          <Package className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">ثبت رسید ورود کالا</h2>
          <p className="text-sm text-gray-500 mt-0.5">اطلاعات رسید و اقلام آن را وارد کنید</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">شماره رسید</label>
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
    } else {
      handleEnterNavigation(e, 'reference', 0);
    }
  }}
  onFocus={(e) => e.target.select()}
  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
/>
            {errors.reference && <p className="text-red-500 text-xs mt-1">{errors.reference.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ رسید</label>
            <input
  {...register('date')}
  name="date"
  placeholder="مثال: 1403/10/05"
  onKeyDown={(e) => {
    if (e.key === 'F4') {
      e.preventDefault();
      const target = e.target as HTMLInputElement;
      const newValue = handleKeyboardConvert(target.value);
      target.value = newValue;
      setValue('date', newValue);
    } else {
      handleEnterNavigation(e, 'date', 0);
    }
  }}
  onFocus={(e) => e.target.select()}
  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
/>
            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">انبار مقصد</label>
            <select
              {...register('warehouseId')}
              name="warehouseId"
              onKeyDown={(e) => handleEnterNavigation(e, 'warehouseId', 0)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
              <option value="">انتخاب کنید...</option>
              {warehouses.map(wh => (
                <option key={wh.id} value={wh.id}>{wh.name} ({wh.code})</option>
              ))}
            </select>
            {errors.warehouseId && <p className="text-red-500 text-xs mt-1">{errors.warehouseId.message}</p>}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              اقلام رسید
              <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">{fields.length} ردیف</span>
            </h3>
            <button
              type="button"
              onClick={() => append({ itemId: '', unit: '', quantity: 1, description: '' })}
              className="text-sm flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-medium bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              افزودن ردیف
            </button>
          </div>

          <div className="grid grid-cols-12 gap-2 bg-gray-100 p-2 rounded-t-lg border border-gray-200 text-xs font-semibold text-gray-700">
            <div className="col-span-1 text-center">#</div>
            <div className="col-span-5">کالا (جستجو در نام، کد، بارکد)</div>
            <div className="col-span-2">واحد</div>
            <div className="col-span-1">تعداد</div>
            <div className="col-span-2">توضیحات</div>
            <div className="col-span-1 text-center">حذف</div>
          </div>

          <div className="border border-gray-200 rounded-b-lg divide-y divide-gray-100">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 p-2 hover:bg-gray-50 transition items-center">
                <div className="col-span-1 text-center text-sm font-medium text-gray-500">
                  {index + 1}
                </div>

                <div className="col-span-5">
                  <SearchableItemSelect
                    ref={(el) => (itemSelectRefs.current[index] = el)}
                    name={`items.${index}.itemId`}
                    items={items}
                    value={watchedItems[index]?.itemId || ''}
                    error={errors.items?.[index]?.itemId?.message}
                    onChange={(itemId, defaultUnit) => {
                      setValue(`items.${index}.itemId`, itemId);
                      setValue(`items.${index}.unit`, defaultUnit);
                    }}
                    onKeyDown={(e) => handleEnterNavigation(e, 'itemId', index)}
                  />
                </div>

                <div className="col-span-2">
                  <select
                    {...register(`items.${index}.unit`)}
                    onKeyDown={(e) => handleEnterNavigation(e, 'unit', index)}
                    onFocus={(e) => {
                      const currentValue = e.target.value;
                      if (!currentValue) {
                        const selectedItem = items.find(i => i.id === watchedItems[index]?.itemId);
                        const defaultUnit = selectedItem?.units?.find((u: any) => u.isDefault);
                        if (defaultUnit) {
                          setValue(`items.${index}.unit`, defaultUnit.name);
                        }
                      }
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                  >
                    <option value="">انتخاب...</option>
                    {items.find(i => i.id === watchedItems[index]?.itemId)?.units?.map((u: any) => (
                      <option key={u.name} value={u.name}>
                        {u.name}{u.isDefault ? ' (پیش‌فرض)' : ''}
                      </option>
                    ))}
                  </select>
                  {errors.items?.[index]?.unit && <p className="text-red-500 text-xs mt-0.5">{errors.items[index].unit.message}</p>}
                </div>

                <div className="col-span-1">
                  <input
                    type="number"
                    min="1"
                    {...register(`items.${index}.quantity`)}
                    onKeyDown={(e) => handleEnterNavigation(e, 'quantity', index)}
                    onFocus={(e) => e.target.select()}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-center"
                  />
                  {errors.items?.[index]?.quantity && <p className="text-red-500 text-xs mt-0.5">{errors.items[index].quantity.message}</p>}
                </div>

                <div className="col-span-2">
                  <input
  type="text"
  {...register(`items.${index}.description`)}
  onKeyDown={(e) => {
    if (e.key === 'F4') {
      e.preventDefault();
      const target = e.target as HTMLInputElement;
      const newValue = handleKeyboardConvert(target.value);
      target.value = newValue;
      setValue(`items.${index}.description`, newValue);
    } else {
      handleEnterNavigation(e, 'description', index);
    }
  }}
  onFocus={(e) => e.target.select()}
  className="w-full px-2 py-1.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
/>
</div>

                <div className="col-span-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 disabled:cursor-not-allowed transition"
                    title="حذف ردیف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-gray-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600 flex gap-4">
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-green-600" />
                مجموع ردیف‌ها: <strong className="text-gray-900">{fields.length}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Package className="w-4 h-4 text-blue-600" />
                مجموع تعداد: <strong className="text-gray-900">{totalQuantity}</strong>
              </span>
            </div>
            
            <div className="flex gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => reset()}
                className="px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                انصراف
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'در حال ثبت...' : 'ثبت نهایی رسید'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}