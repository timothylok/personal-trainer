export type Area =
  | 'chest' | 'shoulders' | 'biceps' | 'forearms' | 'back' | 'sides'
  | 'hipFlexors' | 'quads' | 'hamstrings' | 'glutes' | 'lowerBack';

export interface Stretch {
  id: string;
  name: string;
  how: string;
  en: { name: string; how: string };
  areas: Area[];
  perSide: boolean;
  /** free-exercise-db photo of the held position. */
  frames: [string];
}

/** Areas each move (by id) loads enough to be worth stretching afterwards. */
export const MOVE_AREAS: Record<number, Area[]> = {
  1: ['biceps', 'forearms'], 2: ['shoulders', 'back'], 3: ['sides'], 4: ['forearms', 'sides', 'shoulders'],
  5: ['glutes', 'hamstrings'], 6: ['glutes'], 7: ['chest', 'shoulders'], 8: ['sides'], 9: ['back', 'biceps'],
  10: ['sides', 'chest', 'shoulders'], 11: ['shoulders', 'hipFlexors'], 12: ['sides', 'shoulders', 'hipFlexors'],
  13: ['chest', 'shoulders', 'hipFlexors'], 14: ['hipFlexors'], 15: ['lowerBack', 'glutes'], 16: ['lowerBack'],
  17: ['hipFlexors'], 18: ['quads', 'glutes'],
};

/** Listed standing first, then kneeling, then lying, so you go down to the floor once. */
export const STRETCHES: Stretch[] = [
  {
    id: 'chest', name: '彈力帶擴胸伸展', how: '雙手寬握彈力帶，手臂伸直慢慢舉過頭、往後帶，停在胸口有拉伸感的位置。',
    en: { name: 'Band chest stretch', how: 'Hold the band wide, raise straight arms overhead and ease them back until your chest feels a stretch.' },
    areas: ['chest', 'shoulders'], perSide: false, frames: ['Chest_And_Front_Of_Shoulder_Stretch-1'],
  },
  {
    id: 'shoulder', name: '手臂橫胸伸展', how: '一手橫過胸前，另一手輕輕往身體方向帶，肩膀放鬆下沉。',
    en: { name: 'Cross-body shoulder stretch', how: 'Bring one arm across your chest and draw it in gently with the other. Keep the shoulder down.' },
    areas: ['shoulders', 'back'], perSide: true, frames: ['Shoulder_Stretch-1'],
  },
  {
    id: 'biceps', name: '背後扣手二頭伸展', how: '雙手在背後交扣，手臂伸直，慢慢往後上方抬。',
    en: { name: 'Clasped-hands biceps stretch', how: 'Clasp your hands behind your back, straighten your arms and slowly lift them.' },
    areas: ['biceps', 'chest'], perSide: false, frames: ['Standing_Biceps_Stretch-1'],
  },
  {
    id: 'sides', name: '站姿側腰伸展', how: '一手舉過頭，身體往另一側彎，臀部不要歪出去太多。',
    en: { name: 'Standing side stretch', how: 'Reach one arm overhead and bend to the other side without letting your hips swing far out.' },
    areas: ['sides'], perSide: true, frames: ['Standing_Lateral_Stretch-1'],
  },
  {
    id: 'hipFlexor', name: '半跪髖屈肌伸展', how: '單膝跪地，夾緊後側臀部，重心慢慢往前，不要拱腰。',
    en: { name: 'Half-kneeling hip flexor stretch', how: 'Kneel on one knee, squeeze that glute and shift forward slowly without arching your back.' },
    areas: ['hipFlexors', 'quads'], perSide: true, frames: ['Kneeling_Hip_Flexor-1'],
  },
  {
    id: 'forearm', name: '跪姿前臂伸展', how: '手掌貼地、手指朝向膝蓋，身體慢慢往後坐。手腕不適就停。',
    en: { name: 'Kneeling forearm stretch', how: 'Palms on the floor with fingers towards your knees, then sit back slowly. Stop if your wrists complain.' },
    areas: ['forearms'], perSide: false, frames: ['Kneeling_Forearm_Stretch-1'],
  },
  {
    id: 'quad', name: '四足跪姿大腿前側伸展', how: '四足跪姿，手抓同側腳踝，腳跟往臀部靠。抓不到可以用彈力帶勾住。',
    en: { name: 'All-fours thigh stretch', how: 'On all fours, catch one ankle and draw the heel towards your glute. Loop the band round it if you cannot reach.' },
    areas: ['quads'], perSide: true, frames: ['All_Fours_Quad_Stretch-1'],
  },
  {
    id: 'child', name: '嬰兒式', how: '跪坐，上身前趴，手臂往前伸。鼻吸口吐，吐氣比吸氣長。',
    en: { name: "Child's pose", how: 'Sit back on your heels and fold forward with long arms. In through the nose, out longer through the mouth.' },
    areas: ['back', 'lowerBack'], perSide: false, frames: ['Childs_Pose-1'],
  },
  {
    id: 'hamstring', name: '仰躺大腿後側伸展', how: '仰躺，雙手抱住一側大腿後方，膝蓋慢慢伸直到有拉伸感。',
    en: { name: 'Lying hamstring stretch', how: 'On your back, hold behind one thigh and straighten the knee until you feel a stretch.' },
    areas: ['hamstrings'], perSide: true, frames: ['90_90_Hamstring-1'],
  },
  {
    id: 'glute', name: '仰躺臀部伸展', how: '仰躺，一腳踝放在另一腿膝上，抱住下方大腿往胸口帶。',
    en: { name: 'Lying glute stretch', how: 'On your back, rest one ankle on the other knee and draw the lower thigh towards your chest.' },
    areas: ['glutes'], perSide: true, frames: ['Ankle_On_The_Knee-1'],
  },
  {
    id: 'twist', name: '仰躺轉腰伸展', how: '仰躺，一腳彎曲跨向身體另一側，肩膀盡量貼地。',
    en: { name: 'Lying twist', how: 'On your back, take one bent knee across your body and keep your shoulders down.' },
    areas: ['lowerBack', 'glutes'], perSide: true, frames: ['Knee_Across_The_Body-1'],
  },
];
