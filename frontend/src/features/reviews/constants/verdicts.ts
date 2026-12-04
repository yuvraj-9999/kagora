import type {
  KagoraMeterSummary,
  ReviewVerdict,
} from '@/features/reviews/types/review.types'

export interface VerdictVisualConfig {
  value: ReviewVerdict
  label: string
  hex: string
  /** Arc fill stroke on the Kagora Dial SVG */
  dialStroke: string
  /** Optional rim detail stroke for Absolute Cinema royal gold trim */
  dialRimStroke?: string
  /** Distribution bar inline styling */
  barBackground: string
  barBorderColor?: string
  /** Swatch indicator styling */
  swatchStyle: {
    backgroundColor: string
    borderColor: string
  }
  /** Selector option & VerdictBadge utility classes */
  badgeClass: string
  selectorIdleClass: string
  selectorSelectedClass: string
  headlineTextClass: string
  isRoyal?: boolean
}

export const VERDICT_CONFIG: Record<ReviewVerdict, VerdictVisualConfig> = {
  BRO_NEVER_AGAIN: {
    value: 'BRO_NEVER_AGAIN',
    label: 'Bro, Never Again',
    hex: '#A64D55',
    dialStroke: '#A64D55',
    barBackground: '#A64D55',
    swatchStyle: {
      backgroundColor: '#A64D55',
      borderColor: '#A64D55',
    },
    badgeClass:
      'border-[#A64D55]/45 bg-[#A64D55]/14 text-[#E3A0A6]',
    selectorIdleClass:
      'border-hairline-strong bg-nocturne text-moonstone-secondary hover:border-[#A64D55]/55 hover:bg-[#A64D55]/8 hover:text-[#E9B9BE]',
    selectorSelectedClass:
      'border-[#A64D55] bg-[#A64D55]/20 text-[#F4D6D9]',
    headlineTextClass: 'text-[#E3A0A6]',
  },
  LOWKEY_GOOD: {
    value: 'LOWKEY_GOOD',
    label: 'Lowkey Good',
    hex: '#C18B45',
    dialStroke: '#C18B45',
    barBackground: '#C18B45',
    swatchStyle: {
      backgroundColor: '#C18B45',
      borderColor: '#C18B45',
    },
    badgeClass:
      'border-[#C18B45]/45 bg-[#C18B45]/14 text-[#E4BC82]',
    selectorIdleClass:
      'border-hairline-strong bg-nocturne text-moonstone-secondary hover:border-[#C18B45]/55 hover:bg-[#C18B45]/8 hover:text-[#EDD0A6]',
    selectorSelectedClass:
      'border-[#C18B45] bg-[#C18B45]/20 text-[#F5E1C2]',
    headlineTextClass: 'text-[#E4BC82]',
  },
  CERTIFIED_BANGER: {
    value: 'CERTIFIED_BANGER',
    label: 'Certified Banger',
    hex: '#B96A4B',
    dialStroke: '#B96A4B',
    barBackground: '#B96A4B',
    swatchStyle: {
      backgroundColor: '#B96A4B',
      borderColor: '#B96A4B',
    },
    badgeClass:
      'border-[#B96A4B]/50 bg-[#B96A4B]/16 text-[#E5A388]',
    selectorIdleClass:
      'border-hairline-strong bg-nocturne text-moonstone-secondary hover:border-[#B96A4B]/60 hover:bg-[#B96A4B]/10 hover:text-[#EEBBAE]',
    selectorSelectedClass:
      'border-[#B96A4B] bg-[#B96A4B]/22 text-[#F6D9CC]',
    headlineTextClass: 'text-[#E5A388]',
  },
  ABSOLUTE_CINEMA: {
    value: 'ABSOLUTE_CINEMA',
    label: 'Absolute Cinema',
    hex: '#30143D',
    dialStroke: '#5B2B73',
    dialRimStroke: '#D8BC79',
    barBackground: 'linear-gradient(90deg, #4D2361 0%, #30143D 75%, #B58A3A 100%)',
    barBorderColor: 'rgba(216, 188, 121, 0.55)',
    swatchStyle: {
      backgroundColor: '#30143D',
      borderColor: '#D8BC79',
    },
    badgeClass:
      'border-[#B58A3A]/70 bg-[#30143D]/75 text-[#F1DDAE]',
    selectorIdleClass:
      'border-[#B58A3A]/35 bg-[#30143D]/25 text-[#E8D7B2] hover:border-[#D8BC79]/65 hover:bg-[#30143D]/55 hover:text-[#F1DDAE]',
    selectorSelectedClass:
      'border-[#D8BC79] bg-[#30143D]/85 text-[#F1DDAE] shadow-[inset_0_0_0_1px_rgba(181,138,58,0.4)]',
    headlineTextClass: 'text-[#F1DDAE]',
    isRoyal: true,
  },
}

export const EMPTY_KAGORA_METER: KagoraMeterSummary = {
  status: 'UNRATED',
  overallVerdict: null,
  totalReviews: 0,
  distribution: {
    BRO_NEVER_AGAIN: { count: 0, percentage: 0 },
    LOWKEY_GOOD: { count: 0, percentage: 0 },
    CERTIFIED_BANGER: { count: 0, percentage: 0 },
    ABSOLUTE_CINEMA: { count: 0, percentage: 0 },
  },
}

export function getVerdictConfig(
  verdict: ReviewVerdict | string | null | undefined,
): VerdictVisualConfig | null {
  if (!verdict) return null
  if (verdict in VERDICT_CONFIG) {
    return VERDICT_CONFIG[verdict as ReviewVerdict]
  }
  return null
}

export function getOfficialVerdictConfig(
  kagoraMeter: KagoraMeterSummary | null | undefined,
): VerdictVisualConfig | null {
  if (!kagoraMeter || kagoraMeter.status !== 'OFFICIAL') {
    return null
  }
  return getVerdictConfig(kagoraMeter.overallVerdict)
}
