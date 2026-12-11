import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  MonitorSmartphone,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types';
import { EASE_EXPO } from './MotionPrimitives';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'compact' | 'sidebar' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<'android' | 'desktop' | 'ios'>(() =>
    isIOS ? 'ios' : isAndroid ? 'android' : 'desktop'
  );

  const handleTrigger = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'desktop');
    setShowGuide(true);
  };

  if (isInstalled && variant !== 'card') {
    return null;
  }

  return (
    <>
      {variant === 'compact' && (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">
            {lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}
          </span>
          <span className="sm:hidden">{lang === 'ar' ? 'تثبيت' : 'App'}</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          className="w-full min-h-[42px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/35 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <MonitorSmartphone className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {lang === 'ar' ? 'تثبيت على الجهاز' : 'Install Desktop / Android'}
            </span>
          </span>
          <Download className="w-3.5 h-3.5 shrink-0" />
        </button>
      )}

      {variant === 'card' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#0B192C] text-emerald-400 flex items-center justify-center shrink-0">
              <MonitorSmartphone className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'تطبيق الأندرويد ومنصة سطح المكتب'
                  : 'Android App & Desktop Platform'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isInstalled
                  ? lang === 'ar'
                    ? 'التطبيق مثبّت حاليًا ويعمل كمنصة مستقلة مع دعم التشغيل دون اتصال.'
                    : 'ZERRONM Invest is currently installed and running in standalone app mode with offline support.'
                  : lang === 'ar'
                    ? 'ثبّت ZERRONM Invest كتطبيق مستقل على هاتف أندرويد أو جهاز الكمبيوتر للوصول السريع دون شريط المتصفح وتشغيل الحاسبة دون إنترنت.'
                    : 'Install ZERRONM Invest directly on Android or Desktop for a standalone window, launcher shortcuts, and offline feasibility modeling.'}
              </p>
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              <span>{lang === 'ar' ? 'مثبّت على الجهاز' : 'Installed'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleTrigger()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>
                {isInstallable
                  ? lang === 'ar'
                    ? 'تثبيت الآن'
                    : 'Install Now'
                  : lang === 'ar'
                    ? 'خطوات التثبيت'
                    : 'Install Guide'}
              </span>
            </button>
          )}
        </div>
      )}

      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGuide(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={lang === 'ar' ? 'تثبيت تطبيق ZERRONM Invest' : 'Install ZERRONM Invest App'}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
              className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5 pb-safe"
            >
              <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="ZERRONM Invest Icon"
                    className="w-11 h-11 rounded-xl border border-slate-200 shrink-0"
                  />
                  <div>
                    <h3 className="text-base font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'تثبيت ZERRONM Invest كتطبيق مستقل'
                        : 'Install ZERRONM Invest App'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {lang === 'ar'
                        ? 'متوافق مع أجهزة أندرويد والكمبيوتر'
                        : 'Supports Android & Desktop Platforms'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('android')}
                  className={`min-h-[38px] flex items-center justify-center gap-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'android'
                      ? 'bg-white text-[#0B192C] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'أندرويد' : 'Android'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('desktop')}
                  className={`min-h-[38px] flex items-center justify-center gap-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'desktop'
                      ? 'bg-white text-[#0B192C] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'الكمبيوتر' : 'Desktop'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ios')}
                  className={`min-h-[38px] flex items-center justify-center gap-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'ios'
                      ? 'bg-white text-[#0B192C] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  <Share className="w-3.5 h-3.5" />
                  <span>iOS</span>
                </button>
              </div>

              {activeTab === 'android' && (
                <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-decimal list-inside bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <li>
                    {lang === 'ar'
                      ? 'افتح المنصة في متصفح Chrome على جهاز الأندرويد.'
                      : 'Open ZERRONM Invest in Google Chrome on your Android device.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'اضغط على قائمة المتصفح (⋮) في أعلى الشاشة.'
                      : 'Tap the browser menu icon (⋮) in the top corner.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'اختر «تثبيت التطبيق» (Install app) أو «الإضافة إلى الشاشة الرئيسية».'
                      : 'Tap "Install app" or "Add to Home screen" to install as an Android app.'}
                  </li>
                </ol>
              )}

              {activeTab === 'desktop' && (
                <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-decimal list-inside bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <li>
                    {lang === 'ar'
                      ? 'افتح المنصة في Chrome أو Microsoft Edge على Windows أو macOS.'
                      : 'Open ZERRONM Invest in Chrome or Edge on Windows, macOS, or Linux.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'اضغط على أيقونة التثبيت (+) في شريط العنوان أو قائمة المتصفح.'
                      : 'Click the Install icon (+) in the address bar or open browser settings.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'اختر «تثبيت ZERRONM Invest» لتشغيلها كمنصة سطح مكتب مستقلة مع اختصارات سريعة.'
                      : 'Confirm "Install ZERRONM Invest" to launch in a dedicated desktop window with taskbar shortcuts.'}
                  </li>
                </ol>
              )}

              {activeTab === 'ios' && (
                <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-decimal list-inside bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <li>
                    {lang === 'ar'
                      ? 'افتح المنصة في متصفح Safari على iPhone أو iPad.'
                      : 'Open ZERRONM Invest in Safari on your iPhone or iPad.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'اضغط على زر المشاركة (Share) في شريط أدوات Safari.'
                      : 'Tap the Share button in the Safari toolbar.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'مرّر لأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                      : 'Scroll down and tap "Add to Home Screen".'}
                  </li>
                </ol>
              )}

              {isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تثبيت التطبيق مباشرة' : 'Install Directly Now'}</span>
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
