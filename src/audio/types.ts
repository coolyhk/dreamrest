export type BgmMood = 'title' | 'morning' | 'daytime' | 'evening' | 'closed';

export type SfxId =
  | 'door_bell'
  | 'cash_register'
  | 'order_ticket'
  | 'cook_sizzle'
  | 'cook_complete'
  | 'plate_serve'
  | 'eat_bite'
  | 'customer_happy'
  | 'vip_arrival'
  | 'customer_impatient'
  | 'customer_angry'
  | 'low_ingredient'
  | 'build_place'
  | 'build_rotate'
  | 'build_remove'
  | 'build_invalid'
  | 'ui_click'
  | 'ui_panel'
  | 'day_open'
  | 'eod_tally_done'
  | 'star_upgrade';

export interface SfxPlayOptions {
  pan?: number;
  volume?: number;
  variant?: 'open' | 'close';
}

export interface AmbienceState {
  customerCount: number;
  maxSeats: number;
  activeChefs: number;
  weather: 'SUNNY' | 'CLOUDY' | 'RAIN';
}

export interface AudioSettings {
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  masterMuted: boolean;
  bgmMuted: boolean;
  sfxMuted: boolean;
  ambienceMuted: boolean;
}
