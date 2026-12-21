export interface HudData {
  label: string;
  hardness: number;
  status: string;
}

export interface TitleCardData {
  eyebrow: string;
  line1: string;
  line2: string;
  accent: string;
  thumb_top?: string;
  thumb_bottom?: string;
  thumb_arrow?: boolean;
}

export interface ChartBarItem {
  label: string;
  value: number;
  max?: number;
  display: string;
  color?: string;
}

export interface ChartData {
  title: string;
  subtitle?: string;
  bars: ChartBarItem[];
}

export interface TimelineScene {
  id: string;
  badge: string;
  audio_file: string;
  audio_duration_sec: number;
  duration_sec: number;
  start_frame: number;
  duration_frames: number;
  visual_type:
    | 'hook_ice'
    | 'cross_section_new'
    | 'cross_section_old'
    | 'groove_gauge'
    | 'downsize_diagram'
    | 'cost_comparison'
    | 'wiper_comparison'
    | 'law_fines_table'
    | 'summer_pros'
    | 'summer_cons_rain'
    | 'summer_cons_heat'
    | 'conclusion'
    | 'outro_cta';
  image: string;
  video?: string;
  video_rate?: number;
  foreground_image?: string;
  foreground_motion?: 'approach' | 'float' | 'drift_right' | 'drift_left';
  telop: string;
  highlight?: string;
  title_card?: TitleCardData | null;
  hud?: HudData | null;
  points?: string[];
  pose?: string;
  stage?: string;
  burst_text?: string;
  sub_text?: string;
  chart?: ChartData | null;
  rank_tabs?: {
    items: string[];
    active_index: number;
  } | null;
  stat_badge?: {
    label: string;
    value: string;
  } | null;
  diagram?:
    | 'earth_moon_gap'
    | 'sun_mass_9986'
    | 'solar_oort_zoom'
    | 'star_scale_earth_jupiter'
    | 'star_scale_jupiter_sun'
    | 'star_scale_sun_betelgeuse'
    | 'star_scale_betelgeuse_stephenson'
    | null;
  telop_style?: 'hook_red' | 'normal' | 'impact_yellow';
  top_label?: string;
  source_tag?: string;
}

export interface TimelineMeta {
  id: string;
  title: string;
  template?: string;
  series_header?: string;
  episode_subtitle?: string;
  viral_mode?: boolean;
  fps: number;
  width: number;
  height: number;
  total_frames: number;
  total_duration_sec: number;
  speaker_id: number;
  speaker_name: string;
  is_mock_audio: boolean;
}

export interface TimelineData {
  meta: TimelineMeta;
  scenes: TimelineScene[];
}
