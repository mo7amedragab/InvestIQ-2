import React from 'react';
import { AlertTriangle, ArrowRight, Info } from 'lucide-react';
import type { ActivityId, CurrencyCode } from '../types';
import {
  EGYPT_JOINT_STOCK_REQUIREMENT,
  EGYPT_LLC_REQUIREMENT,
  JAFZA_REQUIREMENT,
  SCZONE_REQUIREMENT,
  SMALL_BUDGET_ADVICE,
  type CapitalGateResult,
} from '../data/capitalRequirements';
import { MotionButton } from './MotionPrimitives';

interface Props {
  lang: 'ar' | 'en';
  variant: 'empty' | 'capital';
  gate?: CapitalGateResult;
  activityId?: ActivityId;
  currency?: CurrencyCode;
  onStart?: () => void;
  onUseSaved?: () => void;
}

export const ResultGateCard: React.FC<Props> = ({
  lang,
  variant,
  gate,
  activityId,
  currency,
  onStart,
  onUseSaved,
}) => {
  if (variant === 'empty') {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-[#0B192C] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'لسه مفيش نتيجة' : 'No result yet'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {lang === 'ar'
                ? 'المنصة مش بتحسب نتيجة قبل ما تجاوب. اختر مجال مشروعك في الخطوة 1، وبعدها الميزانية في الخطوة 2، والنتيجة هتظهر هنا على طول.'
                : 'The platform does not score anything before you answer. Pick your business field in step 1, then your budget in step 2, and the result appears here.'}
            </p>
          </div>
        </div>
        {onUseSaved && (
          <MotionButton
            type="button"
            onClick={onUseSaved}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B192C] border border-slate-200 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>
              {lang === 'ar'
                ? 'احسب نتيجة المشروع المحفوظ عندي'
                : 'Score my saved project'}
            </span>
          </MotionButton>
        )}
      </div>
    );
  }

  const requirements = [
    SCZONE_REQUIREMENT,
    JAFZA_REQUIREMENT,
    EGYPT_JOINT_STOCK_REQUIREMENT,
    EGYPT_LLC_REQUIREMENT,
  ];

  return (
    <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-2">
          <h3 className="text-base font-bold text-amber-950">
            {lang === 'ar'
              ? `المبلغ اللي كتبته (${gate?.enteredText ?? ''}) أقل من الحد المنشور الوحيد المتاح (${gate?.thresholdText ?? ''})`
              : `Your amount (${gate?.enteredText ?? ''}) is below the only published requirement available (${gate?.thresholdText ?? ''})`}
          </h3>
          <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
            {lang === 'ar'
              ? 'المنطقتان مش بينشروا حد أدنى لرأس المال لكل نشاط، فمفيش رقم نقدر نستند له غير المذكور تحت. المنصة مش بتطلع درجة ولا تقرير تحت الرقم المنشور الوحيد ده.'
              : 'Neither zone publishes a capital minimum per activity, so the only citable number is the one below. The platform produces no score and no report under it.'}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {requirements.map((req) => (
          <div key={req.id} className="bg-white/70 border border-amber-200 rounded-xl p-3 space-y-1">
            <p className="text-[11px] sm:text-xs text-amber-950 leading-relaxed">{req.statement[lang]}</p>
            <p className="text-[10px] text-amber-800">
              {lang === 'ar' ? 'المصدر: ' : 'Source: '}
              <a
                href={req.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-amber-950"
              >
                {req.sourceName[lang]}
              </a>
              {' · '}
              {lang === 'ar' ? 'تاريخ المراجعة: ' : 'checked '}
              {req.checkedOn}
            </p>
          </div>
        ))}
      </div>

      <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">{SMALL_BUDGET_ADVICE[lang]}</p>

      {onStart && (
        <MotionButton
          type="button"
          onClick={onStart}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#0B192C] cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'عدّل الميزانية' : 'Change the budget'}</span>
        </MotionButton>
      )}
    </div>
  );
};
