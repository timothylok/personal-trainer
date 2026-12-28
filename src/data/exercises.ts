import type { FigureName } from '../Figure';
import type { Area } from './stretches';

export type Group = 'upper' | 'lower' | 'core' | 'cardio';

export interface Move {
  id: number;
  /** Chinese text; English is in en.ts. */
  name: string;
  group: Group;
  gear: string;
  muscles: string;
  /** Full dose from the routine. */
  dose: string;
  /** Reduced dose for the starter level. */
  starterDose: string;
  unit: string;
  perSide: boolean;
  cues: string[];
  avoid: string;
  easier: string;
  /** Where the band goes, and what to check before pulling on it. */
  setup?: string;
  /** free-exercise-db photos as `<id>-<frame>`, in the order the movement happens. */
  frames: string[];
  /** Drawn demonstration, used instead of photos. */
  figure?: FigureName;
  /** Set when the photo differs from the move, so it is not copied blindly. */
  photoNote?: string;
}

export const MOVES: Move[] = [
  {
    id: 1, name: '彈力帶壺鈴彎舉', group: 'upper', gear: '彈力帶、壺鈴', muscles: '肱二頭肌、前臂',
    dose: '10', starterDose: '8', unit: '下', perSide: false,
    setup: '彈力帶踩在雙腳下，兩端和壺鈴一起握住。',
    cues: ['踩穩彈力帶，手肘貼近身側', '吐氣彎舉，只動前臂', '用 2～3 秒慢慢放下'],
    avoid: '甩腰或聳肩借力', easier: '只用彈力帶，不加壺鈴', frames: ['Hammer_Curls-0', 'Hammer_Curls-1'], photoNote: '照片使用啞鈴；你用壺鈴加彈力帶。',
  },
  {
    id: 2, name: '彈力帶反向飛鳥', group: 'upper', gear: '彈力帶', muscles: '後三角肌、上背',
    dose: '12', starterDose: '8', unit: '下', perSide: false,
    setup: '雙手握彈力帶兩端，舉在胸前。',
    cues: ['手臂微彎，舉在胸口高度', '肩胛骨往中間夾，向兩側拉開', '停一秒，再慢慢收回'],
    avoid: '聳肩、挺肚子', easier: '握寬一點，降低張力', frames: ['Back_Flyes_-_With_Bands-0', 'Back_Flyes_-_With_Bands-1'],
  },
  {
    id: 3, name: '彈力帶壺鈴側彎', group: 'core', gear: '彈力帶、壺鈴', muscles: '腹斜肌、腰方肌',
    dose: '10', starterDose: '6', unit: '下', perSide: true,
    setup: '彈力帶一端踩在持重側腳下，和壺鈴一起握住。',
    cues: ['單手持重，身體站直', '沿著身側往下彎，像夾在兩片玻璃之間', '用對側腰腹把身體拉回'],
    avoid: '身體前傾或扭轉', easier: '只用壺鈴，幅度小一點', frames: ['Dumbbell_Side_Bend-0', 'Dumbbell_Side_Bend-1'], photoNote: '照片使用啞鈴。',
  },
  {
    id: 4, name: '單手壺鈴提行', group: 'core', gear: '壺鈴', muscles: '握力、核心、肩穩定',
    dose: '30–40', starterDose: '20', unit: '公尺', perSide: true,
    cues: ['屈髖屈膝、背打直，把壺鈴提起', '肩膀保持水平，收緊腹部，小步穩走', '空間不夠就來回折返'],
    avoid: '身體歪向任何一邊', easier: '換輕一點的壺鈴，或原地踏步 30 秒', frames: ['Farmers_Walk-1'], photoNote: '照片是雙手提行；你只提一邊。',
  },
  {
    id: 5, name: '彈力帶臀部後踢', group: 'lower', gear: '彈力帶', muscles: '臀大肌',
    dose: '12', starterDose: '8', unit: '下', perSide: true,
    setup: '彈力帶固定在前方低處，另一端套在腳踝；沒有固定點就用環狀彈力帶套住雙腳踝。',
    cues: ['扶牆站穩，支撐腳微彎', '腳跟向後推，用臀部發力', '慢慢收回，腳不落地更進階'],
    avoid: '下背過度後仰', easier: '拿掉彈力帶', frames: ['Hip_Extension_with_Bands-0', 'Hip_Extension_with_Bands-1'],
  },
  {
    id: 6, name: '彈力帶髖外展', group: 'lower', gear: '彈力帶', muscles: '臀中肌',
    dose: '12', starterDose: '8', unit: '下', perSide: true,
    setup: '環狀彈力帶套在膝上或腳踝。',
    cues: ['彈力帶套在膝上或腳踝', '身體站直，腳尖朝前', '把腿向側邊推開，再慢慢收回'],
    avoid: '上半身倒向另一側借力', easier: '扶牆，彈力帶套在膝上', frames: ['Monster_Walk-0', 'Monster_Walk-1'], photoNote: '照片是彈力帶側走；你原地單腳向外抬。',
  },
  {
    id: 7, name: '彈力帶單手飛鳥', group: 'upper', gear: '彈力帶', muscles: '胸大肌、前三角',
    dose: '10', starterDose: '6', unit: '下', perSide: true,
    setup: '固定在胸口高度，背對固定點站。先拉一下，確認不會鬆脫。',
    cues: ['彈力帶固定在胸口高度', '手肘微彎，像環抱大樹', '手帶到胸前正中，再慢慢打開'],
    avoid: '身體跟著旋轉', easier: '離固定點近一點', frames: ['Cross_Over_-_With_Bands-0', 'Cross_Over_-_With_Bands-1'], photoNote: '照片是雙手；你一次一手。',
  },
  {
    id: 8, name: 'Pallof 核心環繞推', group: 'core', gear: '彈力帶', muscles: '深層核心、抗旋轉',
    dose: '6', starterDose: '5', unit: '下', perSide: true,
    setup: '固定在胸口高度，側對固定點站。先拉一下，確認不會鬆脫。',
    cues: ['側對固定點，雙手握在胸前', '向前推直，手繞一圈後收回', '全程肚臍朝正前方'],
    avoid: '身體被彈力帶拉著轉', easier: '只做前推與停留，不繞圈', frames: ['Pallof_Press_With_Rotation-0', 'Pallof_Press_With_Rotation-1'], photoNote: '照片帶有轉體；你的身體保持不轉。',
  },
  {
    id: 9, name: '彈力帶單手划船', group: 'upper', gear: '彈力帶', muscles: '背闊肌、上背',
    dose: '10', starterDose: '8', unit: '下', perSide: true,
    setup: '彈力帶踩在前腳下，或固定在前方。先拉一下，確認不會鬆脫。',
    cues: ['背打直，髖部微後推', '手肘往髖部方向拉', '肩胛收緊後慢慢放回'],
    avoid: '聳肩或轉身借力', easier: '站直划船，降低張力', frames: ['One-Arm_Kettlebell_Row-0', 'One-Arm_Kettlebell_Row-1'], photoNote: '照片使用壺鈴；姿勢相同，你用彈力帶。',
  },
  {
    id: 10, name: '彈力帶旋轉出拳', group: 'cardio', gear: '彈力帶', muscles: '腹斜肌、肩、胸',
    dose: '10', starterDose: '8', unit: '下', perSide: true,
    setup: '固定在胸口高度，背對固定點站。先拉一下，確認不會鬆脫。',
    cues: ['背對固定點，前後腳站姿', '後腳腳跟轉出，帶動髖與軀幹', '出拳俐落，收回放慢'],
    avoid: '只用手臂推、膝蓋卡住不轉', easier: '不轉髖，只做單手前推', frames: [], figure: 'punch', photoNote: '示意圖：固定點在身後，換邊時前後腳也交換。',
  },
  {
    id: 11, name: '半跪姿壺鈴肩推', group: 'upper', gear: '壺鈴', muscles: '肩、三頭肌、核心',
    dose: '8–10', starterDose: '6', unit: '下', perSide: true,
    cues: ['持壺鈴那一側的膝蓋跪地，前後膝都約 90 度', '夾緊跪地側臀部，肋骨收好', '向上推直，手臂靠近耳朵'],
    avoid: '拱腰把重量頂上去', easier: '換輕重量', frames: ['One-Arm_Kettlebell_Military_Press_To_The_Side-0', 'One-Arm_Kettlebell_Military_Press_To_The_Side-1'], photoNote: '照片是站姿且身體側傾；你用半跪姿，身體保持直立、眼看前方。',
  },
  {
    id: 12, name: '半跪姿壺鈴伐木式', group: 'core', gear: '壺鈴', muscles: '腹斜肌、肩',
    dose: '8–10', starterDose: '6', unit: '下', perSide: true,
    cues: ['單膝跪地，雙手握壺鈴把手', '從跪地腳那側的髖旁，斜向舉到對側肩上', '下半身不動，控制放下'],
    avoid: '速度過快、腰部代償', easier: '不加重量，先練軌跡', frames: [], figure: 'chop', photoNote: '示意圖（正面）：壺鈴由跪地側髖旁往對側肩上舉。',
  },
  {
    id: 13, name: '伏地挺身接登山者', group: 'cardio', gear: '自身體重', muscles: '胸、肩、核心、心肺',
    dose: '20', starterDose: '8', unit: '下', perSide: false,
    cues: ['身體從頭到腳成一直線', '先做伏地挺身，再交替提膝', '1 下伏地挺身加左右各提膝一次，算 1 下'],
    avoid: '塌腰或屁股翹高', easier: '手撐椅子或牆面，登山者改慢踏', frames: ['Pushups-0', 'Pushups-1', 'Mountain_Climbers-0'], photoNote: '照片依序是伏地挺身、登山者起始姿勢。',
  },
  {
    id: 14, name: '壺鈴屈膝捲腹', group: 'core', gear: '壺鈴', muscles: '腹直肌',
    dose: '10', starterDose: '8', unit: '下', perSide: false,
    cues: ['仰躺屈膝，壺鈴抱在胸前', '吐氣，肋骨往骨盆靠近', '下放時下背貼地'],
    avoid: '用脖子拉起身體', easier: '不拿壺鈴，雙腳踩地', frames: ['Tuck_Crunch-1'], photoNote: '照片未持壺鈴；你把壺鈴抱在胸前。',
  },
  {
    id: 15, name: '背部伸展', group: 'core', gear: '自身體重', muscles: '豎脊肌、臀部',
    dose: '12', starterDose: '8', unit: '下', perSide: false,
    cues: ['俯臥，視線看地板', '胸口微微離地，臀部收緊', '停一秒再放下'],
    avoid: '抬太高、脖子後仰', easier: '只抬胸，雙腳留在地上', frames: ['Superman-0', 'Superman-1'], photoNote: '照片手腳同時抬；先抬胸口即可。',
  },
  {
    id: 16, name: '旋轉式背部伸展', group: 'core', gear: '自身體重', muscles: '豎脊肌、胸椎旋轉',
    dose: '8', starterDose: '5', unit: '下', perSide: true,
    cues: ['俯臥，雙手輕放耳旁', '胸口抬起後向一側轉', '轉回中間再放下'],
    avoid: '用力猛扭下背', easier: '不抬高，只做小幅轉動', frames: [], figure: 'rotext', photoNote: '示意圖：先抬胸，再轉；換邊輪流。',
  },
  {
    id: 17, name: '交叉死蟲式出拳', group: 'core', gear: '自身體重', muscles: '深層核心、協調',
    dose: '10', starterDose: '6', unit: '下', perSide: true,
    cues: ['仰躺，髖膝各 90 度，下背貼地', '一手斜向對側出拳，另一側腿伸出', '吐氣到底，再換邊'],
    avoid: '下背拱起離地', easier: '腳跟點地，不伸直腿', frames: ['Dead_Bug-0', 'Dead_Bug-1'], photoNote: '照片是基本死蟲式；你加上斜向出拳。',
  },
];

/** Optional extra, not one of the routine's 17 moves. Added first in each round when switched on. */
export const EXTRA_SQUAT: Move = {
  id: 18, name: '壺鈴高腳杯深蹲', group: 'lower', gear: '壺鈴', muscles: '股四頭肌、臀部、核心',
  dose: '10', starterDose: '8', unit: '下', perSide: false,
  cues: ['雙手捧壺鈴貼在胸前', '臀部往下坐，膝蓋順著腳尖方向', '腳掌踩穩，站起時夾臀'],
  avoid: '膝蓋內夾、駝背或腳跟離地', easier: '不拿壺鈴，坐到椅子再站起', frames: ['Goblet_Squat-0', 'Goblet_Squat-1'],
};

export interface Drill {
  name: string;
  how: string;
  en: { name: string; how: string };
  seconds: number;
  /** Set on cool-down stretches, which also have a photo. */
  stretch?: { frame: string; areas: Area[]; perSide: boolean };
}

export const WARMUP: Drill[] = [
  { name: '原地踏步或快走', how: '手臂自然擺動，讓身體熱起來', en: { name: "March or brisk walk", how: "Swing your arms naturally and warm up" }, seconds: 90 },
  { name: '手臂繞圈', how: '向前、向後各半，幅度由小到大', en: { name: "Arm circles", how: "Half forward, half back, small to large" }, seconds: 45 },
  { name: '髖關節繞圈', how: '雙手插腰，兩個方向都做', en: { name: "Hip circles", how: "Hands on hips, both directions" }, seconds: 45 },
  { name: '徒手深蹲', how: '慢下快起，蹲到舒服的深度', en: { name: "Bodyweight squat", how: "Slow down, quick up, to a comfortable depth" }, seconds: 60 },
  { name: '鳥狗式', how: '四足跪姿，對側手腳伸直再收回', en: { name: "Bird dog", how: "On all fours, extend opposite arm and leg, then return" }, seconds: 60 },
];

/** Opens every cool-down; the stretches that follow depend on what was trained. */
export const WALK: Drill = {
  name: '慢走緩和', how: '慢慢走動，鼻吸口吐，讓心跳降下來', seconds: 60,
  en: { name: 'Easy walk', how: 'Walk slowly and breathe in through your nose, out through your mouth, as your heart rate settles' },
};
