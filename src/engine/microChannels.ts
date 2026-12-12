import { LocalizedText, MicroInvestorInput } from '../types';
import {
  MICRO_CHANNEL_FACT_STORE,
  MicroChannel,
  MicroFigure,
  MicroMinimum,
  formatMicroMinimum,
  formatMicroMinimumLocalized,
} from '../data/microChannels';

/**
 * Evaluates the researched micro channels against a visitor's budget.
 *
 * It compares numbers that are already in the fact store and nothing else. Where
 * a channel publishes no minimum in the visitor's currency the result is
 * "unknown", not "eligible": the app is not allowed to assume a minimum, convert
 * one, or infer a return. Where a channel publishes no document at all it is
 * returned as unavailable with the reason the research recorded.
 */
export interface MicroChannelEvaluation {
  channel: MicroChannel;
  /** true = budget covers the published minimum, false = it does not, null = not published. */
  eligibleForBudget: boolean | null;
  publishedMinimum: MicroMinimum | null;
  /** Figures that carry the minimum or the return, in the visitor's currency where one is published. */
  figures: MicroFigure[];
  reason: LocalizedText;
}

const currencyOf = (figure: MicroFigure): string | undefined =>
  figure.currency ?? figure.minimum_to_start?.unit;

const inCurrency = (figures: MicroFigure[], currency: string): MicroFigure[] =>
  figures.filter((figure) => currencyOf(figure) === currency);

const cheapestMinimum = (figures: MicroFigure[]): MicroMinimum | null => {
  const minimums = figures
    .map((figure) => figure.minimum_to_start)
    .filter((min): min is MicroMinimum => !!min && typeof min.value === 'number');
  if (!minimums.length) return null;
  return minimums.reduce((lowest, min) => (min.value < lowest.value ? min : lowest));
};

export const evaluateMicroInvestorOptions = (
  input: Pick<MicroInvestorInput, 'budgetAmount' | 'currency'>
): MicroChannelEvaluation[] =>
  MICRO_CHANNEL_FACT_STORE.map((channel) => {
    const published = channel.figures;
    const sameCurrency = inCurrency(published, input.currency);
    const minimum = cheapestMinimum(sameCurrency);

    if (channel.status === 'unavailable' || !published.length) {
      return {
        channel,
        eligibleForBudget: null,
        publishedMinimum: null,
        figures: [],
        reason: {
          ar: 'لا يوجد مستند منشور لهذه القناة، لذلك لا يوجد رقم للمقارنة.',
          en: 'No published document for this channel, so there is no figure to compare.',
        },
      };
    }

    if (!minimum) {
      const publishesAnyMinimum = published.some(
        (figure) => !!figure.minimum_to_start && typeof figure.minimum_to_start.value === 'number'
      );
      const otherCurrencies = Array.from(
        new Set(published.map((figure) => currencyOf(figure)).filter((c): c is string => !!c))
      );
      if (!publishesAnyMinimum) {
        return {
          channel,
          eligibleForBudget: null,
          publishedMinimum: null,
          figures: sameCurrency.length ? sameCurrency : published,
          reason: {
            ar: 'لا ينشر المصدر حدًا أدنى للبدء، لذلك تُعرض الأرقام المنشورة بدون حد أدنى، ولا يُطبَّق أي تحويل بين العملات.',
            en: 'The source publishes no minimum to start, so the published figures are listed without a minimum and no currency conversion is applied.',
          },
        };
      }
      return {
        channel,
        eligibleForBudget: null,
        publishedMinimum: null,
        figures: sameCurrency,
        reason: otherCurrencies.length
          ? {
              ar: `لا يوجد حد أدنى منشور بعملة ${input.currency}. المنشور بعملة ${otherCurrencies.join(' / ')} فقط، ولا يتم التحويل.`,
              en: `No published minimum in ${input.currency}. The document publishes ${otherCurrencies.join(' / ')} only, and the app does not convert.`,
            }
          : {
              ar: 'المستند لا ينشر حدًا أدنى للبدء.',
              en: 'The document publishes no minimum to start.',
            },
      };
    }

    const covers = input.budgetAmount >= minimum.value;
    return {
      channel,
      eligibleForBudget: covers,
      publishedMinimum: minimum,
      figures: sameCurrency,
      reason: covers
        ? {
            ar: `ميزانيتك تغطي الحد الأدنى المنشور (${formatMicroMinimumLocalized(minimum, 'ar')}).`,
            en: `Your budget covers the published minimum (${formatMicroMinimumLocalized(minimum, 'en')}).`,
          }
        : {
            ar: `ميزانيتك أقل من الحد الأدنى المنشور (${formatMicroMinimumLocalized(minimum, 'ar')}).`,
            en: `Your budget is below the published minimum (${formatMicroMinimumLocalized(minimum, 'en')}).`,
          },
    };
  });

/** Channels the visitor's budget can actually reach, by published minimum. */
export const eligibleMicroChannels = (input: Pick<MicroInvestorInput, 'budgetAmount' | 'currency'>) =>
  evaluateMicroInvestorOptions(input).filter((item) => item.eligibleForBudget === true);
