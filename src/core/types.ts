// Modelo de dados do projeto (formato nativo VAS — ver docs). Tudo é JSON serializável.
export const FORMAT = 'VETORANIMA-PROJECT';
export const FORMAT_VERSION = 2;

export type Mat = [number, number, number, number, number, number];
export interface PNode { x: number; y: number; ix: number; iy: number; ox: number; oy: number; t: 'c' | 's' | 'y' }
export interface PathData { n: PNode[]; closed: boolean }

export type ObjType = 'group' | 'path' | 'rect' | 'ellipse' | 'polygon' | 'star' | 'text' | 'image' | 'bone' | 'ctrl' | 'face';
export type InterpT = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bezier' | 'hold' | 'spring';

export interface Paint { k: 'none' | 'solid' | 'linear' | 'radial' | 'pattern' | 'image'; angle?: number; pat?: 'dots' | 'stripes' | 'grid' | 'checker'; scale?: number; asset?: string; mid?: string }
export interface StrokeStyle { cap: 'butt' | 'round' | 'square'; join: 'miter' | 'round' | 'bevel'; dash: string; o: number; w2: number; c2: string; vs: number; ve: number }

export interface Obj {
  id: string; name: string; type: ObjType; parent: string | null;
  visible: boolean; locked: boolean; solo?: boolean; blend: string; role?: string;
  /** propriedades animáveis (número | cor | PathData) */
  p: Record<string, any>;
  /** dados não animáveis */
  d: Record<string, any>;
}

export interface Key { f: number; v: any; i: InterpT; c?: [number, number, number, number]; sp?: [number, number] }
export interface Track { k: Key[]; cycle?: 'none' | 'loop' | 'pingpong'; expr?: string; exprOffset?: number; rel?: boolean }
export type TrackMap = Record<string, Record<string, Track>>;

export interface IKC { id: string; on: boolean; upper: string; lower: string; target: string; bend: 1 | -1; name: string }
export interface Marker { f: number; name: string }
export interface Transition { type: 'cut' | 'fade' | 'dip' | 'wipe' | 'slide' | 'iris'; dur: number }
export interface Cam { x: number; y: number; zoom: number; rotation: number }
export interface Guide { id: string; axis: 'h' | 'v'; pos: number }

export interface Shot {
  id: string; name: string; dur: number; bg: string;
  objects: Obj[]; tracks: TrackMap; ik: IKC[]; markers: Marker[];
  trIn: Transition; cam: Cam; guides: Guide[];
}
export interface Scene { id: string; name: string; shots: Shot[] }
export interface AssetMeta { id: string; name: string; kind: 'audio' | 'image'; mime: string; size: number; license?: string }
export interface AudioTrack { asset: string; name: string; offset: number; volume: number; mute: boolean }

export interface Project {
  format: string; version: number;
  id: string; name: string; category: string; created: number; modified: number;
  fps: number; width: number; height: number; bg: string;
  scenes: Scene[]; audio: AudioTrack | null;
  assets: Record<string, AssetMeta>; palette: string[];
  meta: { author: string; license: string; notes: string; template?: string };
}

export interface LibItem { id: string; kind: string; name: string; objects: Obj[]; tracks: TrackMap; ik: IKC[]; ext: [number, number, number, number]; license: string; tags?: string[]; data?: any }
export interface Asset { meta: AssetMeta; data: string /* dataURL */ }

// Valores resolvidos por quadro
export interface R { o: Obj; p: any; m: Mat; lm: Mat; kids: R[] }
export interface Evald { byId: Map<string, R>; roots: R[]; cam: Cam }
