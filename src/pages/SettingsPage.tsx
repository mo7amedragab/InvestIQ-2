import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Coins,
  Download,
  Globe,
  Moon,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { AnimatedIconBadge, MotionButton } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { useTheme } from '../context/ThemeContext';
import { UI_TEXT, t } from '../i18n/translations';
import { CurrencyCode, Language, PageId } from '../types';

interface SettingsPageProps {
  lang: Language;
  onToggleLang: () => void;
  onNavigate: (page: PageId) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  lang,
  onToggleLang,
  onNavigate,
}) => {
  const {
    user,
    profile,
    isAdmin,
    emailVerified,
    projects,
    comparisons,
    assessments,
    simulations,
    reports,
    updateProfileMetadata,
    resendVerification,
  } = useAuth();
  const {
    investorTier,
    setInvestorTier,
    profile: activeProject,
    setProfile: setActiveProject,
    resetProfile,
    resetMicroProfile,
  } = useInvestorProfile();
  const { theme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [companyName, setCompanyName] = useState(profile?.companyName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(
    profile?.defaultCurrency || activeProject.currency || 'USD'
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setCompanyName(profile?.companyName || '');
    setPhone(profile?.phone || '');
    setDefaultCurrency(profile?.defaultCurrency || activeProject.currency || 'USD');
  }, [profile, user, activeProject.currency]);

  const handleLanguageSwitch = async () => {
    const nextLang: Language = lang === 'ar' ? 'en' : 'ar';
    onToggleLang();
    if (user && emailVerified) {
      await updateProfileMetadata({ preferredLang: nextLang });
    }
  };

  const handleCurrencyChange = async (cur: CurrencyCode) => {
    setDefaultCurrency(cur);
    setActiveProject((prev) => ({ ...prev, currency: cur }));
    if (user && emailVerified) {
      const ok = await updateProfileMetadata({ defaultCurrency: cur });
      if (ok) {
        setNotice(
          lang === 'ar'
            ? `تم اعتماد ${cur} كعملة افتراضية لحسابك.`
            : `Updated default workspace currency to ${cur}.`
        );
      }
    }
  };

  const handleSaveAccountDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!user) {
      onNavigate('account');
      return;
    }
    setSaving(true);
    try {
      const ok = await updateProfileMetadata({
        displayName,
        companyName,
        phone,
        defaultCurrency,
        preferredLang: lang,
      });
      if (ok) {
        setNotice(
          lang === 'ar'
            ? 'تم حفظ بيانات الحساب والتفضيلات السحابية بنجاح.'
            : 'Saved investor profile details and cloud preferences.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportWorkspaceBackup = () => {
    const payload = {
      platform: UI_TEXT.brand.name,
      exportedAt: new Date().toISOString(),
      language: lang,
      activeInvestorProfile: activeProject,
      accountSummary: user
        ? {
            email: user.email,
            displayName: profile?.displayName,
            companyName: profile?.companyName,
            defaultCurrency: profile?.defaultCurrency,
          }
        : null,
      savedRecords: {
        assessments,
        projects,
        comparisons,
        simulations,
        reports,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_invest_workspace_backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <AnimatedIconBadge className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300">
            <Settings className="w-5 h-5" />
          </AnimatedIconBadge>
          <div>
            <h2 className="text-xl font-bold text-white">{t(UI_TEXT.navFull.settings, lang)}</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {lang === 'ar'
                ? 'إدارة اللغة (عربي RTL / إنجليزي LTR)، العملة الافتراضية، بيانات الشركة، والنسخ الاحتياطي.'
                : 'Configure bilingual interface (Arabic RTL / English LTR), default currency, entity info, and data backup.'}
            </p>
          </div>
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Language & Currency Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Globe className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'اللغة واتجاه الواجهة' : 'Language & Directionality'}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#0B192C]">
                {lang === 'ar' ? 'العربية (RTL — من اليمين لليسار)' : 'English (LTR — Left to Right)'}
              </p>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'يتم حفظ تفضيل اللغة تلقائيًا في المتصفح وفي ملفك السحابي.'
                  : 'Language preference is persisted locally and synced to your cloud profile.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => void handleLanguageSwitch()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              {t(UI_TEXT.common.switchLang, lang)}
            </MotionButton>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C]">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-amber-500" />
              ) : (
                <Sun className="w-4 h-4 text-amber-600" />
              )}
              <span>{lang === 'ar' ? 'مظهر المنصة (الوضع الليلي / النهاري)' : 'Display Theme (Light / Dark)'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الوضع النهاري (أبيض)' : 'Light Mode'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الوضع الليلي (داكن)' : 'Dark Mode'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C]">
              <Building2 className="w-4 h-4 text-emerald-700" />
              <span>{lang === 'ar' ? 'مسار المستثمر الافتراضي' : 'Active Investor Track'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setInvestorTier('micro_retail')}
                className={`min-h-[42px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  investorTier === 'micro_retail'
                    ? 'bg-amber-500 text-[#0B192C] border-amber-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang === 'ar' ? 'مستثمر مبتدئ / صغير (10,000+)' : 'Small / Beginner (10K+)'}
              </button>
              <button
                type="button"
                onClick={() => setInvestorTier('enterprise_zone')}
                className={`min-h-[42px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  investorTier === 'enterprise_zone'
                    ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang === 'ar' ? 'شركات ومصانع بالملايين' : 'Enterprise / Industrial'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C]">
              <Coins className="w-4 h-4 text-amber-600" />
              <span>{lang === 'ar' ? 'العملة الافتراضية للجدوى' : 'Default Financial Currency'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['USD', 'EGP', 'AED'] as const).map((cur) => {
                const active = defaultCurrency === cur;
                return (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => void handleCurrencyChange(cur)}
                    className={`min-h-[42px] rounded-xl border text-xs font-mono-num font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cur}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Investor Entity Profile Form */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCheck className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'بيانات الحساب والشركة' : 'Investor Account & Company Info'}
            </h3>
          </div>

          {!user ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'سجّل الدخول لإدارة بيانات اسمك التجاري، رقم التواصل، ومزامنة تفضيلاتك السحابية.'
                  : 'Sign in to edit your investor identity, company name, and cloud workspace preferences.'}
              </p>
              <MotionButton
                type="button"
                onClick={() => onNavigate('account')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B192C] text-white font-semibold cursor-pointer"
              >
                {t(UI_TEXT.common.signIn, lang)}
              </MotionButton>
            </div>
          ) : !emailVerified ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3 text-xs text-amber-950">
              <p className="font-bold">
                {lang === 'ar' ? 'يرجى تأكيد البريد الإلكتروني أولًا' : 'Email Verification Required'}
              </p>
              <p>
                {lang === 'ar'
                  ? 'اضغط على رابط التأكيد المرسل إلى بريدك لتعديل بيانات الحساب السحابية.'
                  : 'Click the verification link sent to your inbox to update cloud account settings.'}
              </p>
              <MotionButton
                type="button"
                onClick={() => void resendVerification()}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'إعادة إرسال رابط التفعيل' : 'Resend Verification'}
              </MotionButton>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSaveAccountDetails(e)} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'الاسم الكامل' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'الشركة / المؤسسة' : 'Company / Entity'}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اختياري' : 'Optional'}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+20 / +971"
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              </div>

              <MotionButton
                type="submit"
                disabled={saving}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : t(UI_TEXT.common.saveChanges, lang)}</span>
              </MotionButton>
            </form>
          )}
        </section>
      </div>

      {/* Backup, Local Reset & Security Status */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Download className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'النسخ الاحتياطي وإعادة ضبط المسودة' : 'Workspace Backup & Local Reset'}
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {lang === 'ar'
              ? 'صدّر نسخة JSON كاملة من ملف المشروع النشط وكافة المقارنات والمحاكاة والتقارير المحفوظة، أو أعد ضبط مسودة الملف الاستثماري المحلية.'
              : 'Download a full JSON archive of your active investor profile plus saved benchmarks, simulations, and reports, or reset local draft fields.'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <MotionButton
              type="button"
              onClick={handleExportWorkspaceBackup}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === 'ar' ? 'تصدير نسخة احتياطية JSON' : 'Export Workspace JSON'}</span>
            </MotionButton>

            {!confirmReset ? (
              <MotionButton
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                <span>{lang === 'ar' ? 'إعادة ضبط مسودة المشروع' : 'Reset Active Draft'}</span>
              </MotionButton>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetProfile();
                    resetMicroProfile();
                    setConfirmReset(false);
                    setNotice(lang === 'ar' ? 'تمت إعادة ضبط مسودة المشروع.' : 'Active project draft reset.');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                >
                  {lang === 'ar' ? 'تأكيد المسح' : 'Confirm Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs cursor-pointer"
                >
                  {t(UI_TEXT.common.cancel, lang)}
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'حالة الأمان والصلاحيات' : 'Security & Access Overview'}
            </h3>
          </div>
          <div className="space-y-2 text-xs text-slate-700">
            <p>
              <span className="font-semibold text-[#0B192C]">
                {lang === 'ar' ? 'حالة الجلسة: ' : 'Session Status: '}
              </span>
              {user
                ? emailVerified
                  ? lang === 'ar'
                    ? 'مسجّل وموثّق بالبريد الإلكتروني'
                    : 'Authenticated & Email Verified'
                  : lang === 'ar'
                    ? 'مسجّل (بانتظار تأكيد البريد)'
                    : 'Signed In (Email Pending Verification)'
                : lang === 'ar'
                  ? 'وضع الزائر المحلي'
                  : 'Local Guest Mode'}
            </p>
            <p>
              <span className="font-semibold text-[#0B192C]">
                {lang === 'ar' ? 'الدور الحالي: ' : 'Assigned Role: '}
              </span>
              {isAdmin
                ? lang === 'ar'
                  ? 'مدير النظام (صلاحيات الحوكمة الكاملة)'
                  : 'System Administrator (Full Data Governance)'
                : lang === 'ar'
                  ? 'مستثمر (عزل كامل للبيانات الخاصة)'
                  : 'Investor (Strict Private Data Isolation)'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <MotionButton
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
            >
              {lang === 'ar' ? 'إدارة الحساب والمحفظة' : 'Manage Account & Portfolio'}
            </MotionButton>
            {isAdmin && (
              <MotionButton
                type="button"
                onClick={() => onNavigate('admin')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-amber-400 text-[#0B192C] text-xs font-bold cursor-pointer"
              >
                {t(UI_TEXT.nav.admin, lang)}
              </MotionButton>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
