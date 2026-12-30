import type { CustomerArchetypeId, NationalityCode } from '../sim/types';
import { NATION_PORTRAIT_DATA } from './nationPortraitAssets';
import { SHOWCASE_ART } from './showcaseAssets';

const VALID_PORTRAITS = new Set<string>(Object.keys(NATION_PORTRAIT_DATA));

const ARCH_DEFAULT_PORTRAIT: Record<Exclude<CustomerArchetypeId, 'FOOD_CRITIC_VIP'>, string> = {
  STUDENT: 'HK_4',
  OFFICE_WORKER: 'HK_0',
  COUPLE: 'JP_1',
  FAMILY: 'US_2',
  SENIOR: 'UK_2',
  TOURIST_GROUP: 'US_3',
  WEALTHY_DINER: 'HK_1',
};

function resolvePortraitUrl(portraitId: string): string {
  const key = VALID_PORTRAITS.has(portraitId) ? portraitId : 'HK_0';
  return NATION_PORTRAIT_DATA[key] ?? NATION_PORTRAIT_DATA.HK_0;
}

export function getNationPortrait(portraitId: string): string {
  return resolvePortraitUrl(portraitId);
}

export function pickNationPortraitId(nat: NationalityCode, rng: () => number): string {
  const idx = Math.floor(rng() * 5);
  return `${nat}_${idx}`;
}

export function getCustomerPortrait(archetypeId: CustomerArchetypeId, portraitId?: string): string {
  if (archetypeId === 'FOOD_CRITIC_VIP') return SHOWCASE_ART['critic-vip'];
  const key = portraitId && VALID_PORTRAITS.has(portraitId) ? portraitId : ARCH_DEFAULT_PORTRAIT[archetypeId];
  return resolvePortraitUrl(key);
}
