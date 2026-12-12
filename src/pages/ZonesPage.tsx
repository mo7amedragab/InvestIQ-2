import React, { useState } from 'react';
import {
  Anchor,
  BadgePercent,
  Building2,
  ExternalLink,
  Factory,
  FileText,
  Globe2,
  Info,
  Layers,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCatalog } from '../context/CatalogContext';
import { useExplainSnapshot } from '../context/ExplainContext';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId, ZoneId } from '../types';
import {
  EASE_EXPO,
  MotionButton,
  SlidingTabPill,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';

import sczoneAerialImg from '../assets/images/sczone_hub_aerial_1796594369360.jpg';
import jafzaAerialImg from '../assets/images/jafza_hub_aerial_1796594369877.jpg';

interface ZonesPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
}

const ZONE_IMAGES: Record<ZoneId, string> = {
  sczone: sczoneAerialImg,
  jafza: jafzaAerialImg,
};

export const ZonesPage: React.FC<ZonesPageProps> = ({ lang, onNavigate }) => {
  const { zones, incentives, sources, regulations } = useCatalog();

  useExplainSnapshot('zones', {
    screen: 'Zone comparison profiles (SCZone vs JAFZA)',
    sczone: {
      name: zones.sczone.name.en,
      country: zones.sczone.country.en,
      areaSqKm: zones.sczone.areaSqKm,
      governingAuthority: zones.sczone.governingAuthority.en,
      verificationStatus: zones.sczone.verificationStatus ?? 'Verified',
      incentivesCount: incentives.filter((i) => i.zoneId === 'sczone').length,
      sourcesCount: zones.sczone.sourceIds.length,
      dataAvailabilityNote: zones.sczone.dataAvailabilityNote.en,
    },
    jafza: {
      name: zones.jafza.name.en,
      country: zones.jafza.country.en,
      areaSqKm: zones.jafza.areaSqKm,
      governingAuthority: zones.jafza.governingAuthority.en,
      verificationStatus: zones.jafza.verificationStatus ?? 'Verified',
      incentivesCount: incentives.filter((i) => i.zoneId === 'jafza').length,
      sourcesCount: zones.jafza.sourceIds.length,
      dataAvailabilityNote: zones.jafza.dataAvailabilityNote.en,
    },
    regulationsCount: regulations.length,
    sourcesCount: Object.keys(sources).length,
  });
  const [selectedZone, setSelectedZone] = useState<ZoneId>('sczone');
  const [imgError, setImgError] = useState<Record<ZoneId, boolean>>({
    sczone: false,
    jafza: false,
  });
  const zone = zones[selectedZone];
  const zoneIncentives = incentives.filter((item) => item.zoneId === selectedZone);
  const zoneRegulations = regulations.filter(
    (r) => r.zoneId === selectedZone || r.zoneId === 'both'
  );

  return (
    <div className="space-y-6">
      {/* Zone Switcher Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-ink">
            {lang === 'ar'
              ? 'دليل المناطق الاقتصادية الاستثمارية'
              : 'Investment Zones Directory'}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            {lang === 'ar'
              ? 'ملفات تعريفية متكاملة للبنية التحتية والموانئ والقطاعات والأطر التنظيمية المستمدة من المصادر الرسمية.'
              : 'Comprehensive profiles covering infrastructure, seaports, sectors, and regulatory frameworks from official sources.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-surface-3 rounded-xl self-start md:self-auto w-full sm:w-auto">
          {(['sczone', 'jafza'] as ZoneId[]).map((zid) => {
            const active = selectedZone === zid;
            return (
              <button
                key={zid}
                type="button"
                onClick={() => setSelectedZone(zid)}
                className={`relative flex-1 sm:flex-initial min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && <SlidingTabPill layoutId="zoneSelectorPill" className="bg-brand shadow-xs" />}
                <span className="relative z-10">
                  {t(zid === 'sczone' ? UI_TEXT.common.sczoneShort : UI_TEXT.common.jafzaShort, lang)}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Zone Identity Banner with Aerial Visual */}
      <motion.section
        key={selectedZone}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE_EXPO }}
        className="bg-brand text-white rounded-2xl overflow-hidden border border-slate-800"
      >
        <div className="relative h-44 sm:h-56 w-full bg-brand-2 overflow-hidden">
          {!imgError[selectedZone] ? (
            <motion.img
              src={ZONE_IMAGES[selectedZone]}
              alt={t(zone.name, lang)}
              referrerPolicy="no-referrer"
              onError={() => setImgError((prev) => ({ ...prev, [selectedZone]: true }))}
              initial={{ scale: 1.06, opacity: 0.85 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.9, ease: EASE_EXPO }}
              className="w-full h-full object-cover will-change-transform"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#13294B] to-[#0B192C] flex items-center justify-center">
              <Building2 className="w-12 h-12 text-emerald-400/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B192C] via-[#0B192C]/45 to-transparent" />
        </div>

        <div className="p-6 sm:p-8 -mt-12 relative z-10 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-medium">
                <span>{t(zone.country, lang)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {lang === 'ar' ? `تأسست ${zone.establishedYear}` : `Est. ${zone.establishedYear}`}
                </span>
                {zone.areaSqKm && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {zone.areaSqKm} {lang === 'ar' ? 'كم²' : 'sq km'}
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white flex flex-wrap items-center gap-3">
                <span>{t(zone.name, lang)}</span>
                {zone.verificationStatus && (
                  <span className="px-2.5 py-0.5 rounded-md bg-success-soft0/20 border border-emerald-400/35 text-emerald-200 text-xs font-semibold">
                    {t(UI_TEXT.verificationBadges[zone.verificationStatus], lang)}
                  </span>
                )}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                {t(zone.governingAuthority, lang)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <MotionButton
                type="button"
                onClick={() => onNavigate('advisor')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-success-soft0 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'اختبر ملاءمة مشروعك' : 'Test Project Fit'}
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'استكشاف حوافز المنطقة' : 'Explore Zone Incentives'}
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('compare')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t(UI_TEXT.common.compareZones, lang)}
              </MotionButton>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-4xl">
            {t(zone.summary, lang)}
          </p>

        {/* Headline Stats Strip */}
        <StaggerSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {zone.headlineStats.map((stat, idx) => {
            const src = sources[stat.sourceId];
            return (
              <StaggerCard
                key={idx}
                className="bg-brand-2 border border-slate-700/80 rounded-lg p-4 space-y-1.5"
              >
                <p className="text-xs text-ink-subtle">{t(stat.label, lang)}</p>
                <p className="text-lg font-bold text-white font-mono-num">
                  {t(stat.value, lang)}
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {t(stat.definitionNote, lang)}
                </p>
                <p className="text-[11px] text-emerald-300/90 pt-1">
                  {stat.period} · {src ? t(src.name, lang) : ''}
                </p>
              </StaggerCard>
            );
          })}
        </StaggerSection>
        </div>
      </motion.section>

      {/* Transparency / Methodology Note */}
      <div className="bg-warn-soft/70 border border-warn-line rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-warn-ink">
        <Info className="w-4 h-4 text-warn shrink-0 mt-0.5" />
        <p className="leading-relaxed">{t(zone.dataAvailabilityNote, lang)}</p>
      </div>

      {/* Geography & Strategic Targets */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-line rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-ink">
            <Globe2 className="w-5 h-5 text-success" />
            <h4 className="text-base font-bold">
              {lang === 'ar' ? 'الموقع الجغرافي والنفاذ للأسواق' : 'Geography & Market Access'}
            </h4>
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">
            {t(zone.geography, lang)}
          </p>
          <div className="pt-2 border-t border-line-soft">
            <p className="text-xs font-semibold text-ink-muted mb-1">
              {lang === 'ar' ? 'الأهداف الاستراتيجية المعلنة' : 'Declared Strategic Targets'}
            </p>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t(zone.strategicGoals, lang)}
            </p>
          </div>
        </div>

        {/* Target Sectors */}
        <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-ink">
            <Layers className="w-5 h-5 text-success" />
            <h4 className="text-base font-bold">
              {lang === 'ar' ? 'القطاعات والأنشطة الاستثمارية' : 'Economic Sectors & Activities'}
            </h4>
          </div>
          <ul className="space-y-2.5 text-sm text-ink-muted">
            {zone.sectors.map((sec, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 pb-2.5 border-b border-line-soft last:border-b-0 last:pb-0"
              >
                <span className="font-mono-num text-xs font-semibold text-success mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{t(sec, lang)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Infrastructure, Ports & Logistics */}
      <div className="bg-surface border border-line rounded-xl p-6 space-y-5">
        <h4 className="text-base font-bold text-ink border-b border-line-soft pb-3">
          {lang === 'ar'
            ? 'البنية التحتية والموانئ والخدمات اللوجستية'
            : 'Infrastructure, Ports & Logistics Integration'}
        </h4>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Anchor className="w-4 h-4 text-success" />
              <span>{lang === 'ar' ? 'الموانئ البحرية' : 'Maritime Ports'}</span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-ink-muted">
              {zone.infrastructure.ports.map((p, i) => (
                <li key={i}>• {t(p, lang)}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Factory className="w-4 h-4 text-success" />
              <span>{lang === 'ar' ? 'المناطق الصناعية والنطاق' : 'Industrial Zones & Perimeter'}</span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-ink-muted">
              {zone.infrastructure.industrialAreas.map((area, i) => (
                <li key={i}>• {t(area, lang)}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Truck className="w-4 h-4 text-success" />
                <span>{lang === 'ar' ? 'النقل والربط اللوجستي' : 'Transport & Logistics'}</span>
              </div>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                {t(zone.infrastructure.airportsAndTransport, lang)}
              </p>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed pt-1">
                {t(zone.infrastructure.logisticsIntegration, lang)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Zone Incentives Quick Summary */}
      <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-line-soft pb-3">
          <div className="flex items-center gap-2">
            <BadgePercent className="w-5 h-5 text-success" />
            <h4 className="text-base font-bold text-ink">
              {lang === 'ar'
                ? `ملخص الحوافز الموثقة في ${zone.code}`
                : `Documented Incentives in ${zone.code}`}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('incentives')}
            className="text-xs font-semibold text-success hover:text-success-ink cursor-pointer"
          >
            {lang === 'ar' ? 'عرض التفاصيل في مستكشف الحوافز' : 'Inspect in Incentives Explorer'}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {zoneIncentives.map((inc) => (
            <div
              key={inc.id}
              className="border border-line rounded-lg p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                <span>{t(UI_TEXT.categories[inc.category], lang)}</span>
                <span
                  className={
                    inc.status === 'historical'
                      ? 'text-ink-muted font-semibold'
                      : inc.status === 'verified_active'
                        ? 'text-success font-semibold'
                        : 'text-warn font-semibold'
                  }
                >
                  {t(UI_TEXT.statuses[inc.status], lang)}
                </span>
              </div>
              <p className="text-sm font-bold text-ink">{t(inc.name, lang)}</p>
              <p className="text-xs text-ink-muted leading-relaxed">
                {t(inc.description, lang)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Admin-Added Regulatory Updates (when present) */}
      {zoneRegulations.length > 0 && (
        <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-ink border-b border-line-soft pb-3">
            <FileText className="w-5 h-5 text-success" />
            <h4 className="text-base font-bold">
              {lang === 'ar' ? 'التشريعات واللوائح المضافة' : 'Published Regulatory Bulletins'}
            </h4>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {zoneRegulations.map((reg) => (
              <div key={reg.id} className="border border-line rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num font-semibold text-success-ink">{reg.lawReference}</span>
                  <span className="text-ink-subtle">
                    {t(UI_TEXT.verificationBadges[reg.verificationBadge], lang)}
                  </span>
                </div>
                <p className="text-sm font-bold text-ink">
                  {lang === 'ar' ? reg.titleAr : reg.titleEn}
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {lang === 'ar' ? reg.summaryAr : reg.summaryEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Official Sources */}
      <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-ink border-b border-line-soft pb-3">
          <FileText className="w-5 h-5 text-ink-muted" />
          <h4 className="text-base font-bold">
            {lang === 'ar' ? 'المصادر والتشريعات المعتمدة' : 'Official & Legislative Sources'}
          </h4>
        </div>
        <div className="divide-y divide-line-soft">
          {zone.sourceIds.map((id) => {
            const src = sources[id];
            if (!src) return null;
            return (
              <div
                key={src.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-ink">
                    {t(src.name, lang)}
                  </p>
                  <p className="text-xs text-ink-muted">{t(src.supports, lang)}</p>
                  {src.quote && (
                    <p
                      className="text-[11px] text-ink-subtle leading-relaxed border-s-2 border-line ps-2 mt-1"
                      dir={src.quote.lang === 'en' ? 'ltr' : 'rtl'}
                    >
                      {src.quote.text}
                      {src.quote.page
                        ? lang === 'ar'
                          ? ` (ص ${src.quote.page})`
                          : ` (p. ${src.quote.page})`
                        : ''}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-ink-subtle shrink-0">
                  <span className="font-mono-num">
                    {t(UI_TEXT.common.lastVerified, lang)}: {src.lastVerified}
                  </span>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-success hover:text-success-ink font-medium"
                    >
                      <span>{lang === 'ar' ? 'رابط' : 'Link'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
