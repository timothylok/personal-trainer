import type { Move } from './exercises';

export type MoveText = Pick<Move, 'name' | 'gear' | 'muscles' | 'unit' | 'cues' | 'avoid' | 'easier' | 'setup' | 'photoNote' | 'videoNote'>;

/** English text for the moves in exercises.ts, keyed by move id. */
export const MOVE_TEXT_EN: Record<number, MoveText> = {
  1: {
    videoNote: 'The band is not drawn in the video: stand on it and hold its ends with the kettlebell.',
    name: 'Band + kettlebell curl', gear: 'Band, kettlebell', muscles: 'Biceps, forearms', unit: 'reps',
    setup: 'Stand on the band with both feet and hold its ends together with the kettlebell.',
    cues: ['Feet firm on the band, elbows close to your sides', 'Breathe out and curl, moving only your forearms', 'Lower slowly over 2–3 seconds'],
    avoid: 'Swinging your back or shrugging', easier: 'Use the band only, no kettlebell', photoNote: 'The photo uses dumbbells; you use a kettlebell and band.',
  },
  2: {
    name: 'Band reverse fly', gear: 'Band', muscles: 'Rear shoulders, upper back', unit: 'reps',
    setup: 'Hold both ends of the band in front of your chest.',
    cues: ['Arms slightly bent, held at chest height', 'Squeeze your shoulder blades and pull out to the sides', 'Pause, then return slowly'],
    avoid: 'Shrugging or pushing your belly forward', easier: 'Hold the band wider for less tension', photoNote: undefined,
  },
  3: {
    videoNote: 'The band is not drawn in the video: step on one end with the weighted-side foot and hold the other with the kettlebell.',
    name: 'Band + kettlebell side bend', gear: 'Band, kettlebell', muscles: 'Obliques, lower back', unit: 'reps',
    setup: 'Step on one end of the band with the foot on the weighted side and hold it with the kettlebell.',
    cues: ['Hold the weight in one hand and stand tall', 'Bend straight to the side, as if between two panes of glass', 'Pull back up with the opposite side of your waist'],
    avoid: 'Leaning forward or twisting', easier: 'Kettlebell only, smaller range', photoNote: 'The photo uses a dumbbell.',
  },
  4: {
    videoNote: 'The video shows the steps on the spot; you walk forward.',
    name: 'Single-arm kettlebell carry', gear: 'Kettlebell', muscles: 'Grip, core, shoulder stability', unit: 'm',
    cues: ['Bend hips and knees and lift with a flat back', 'Shoulders level, core tight, short steady steps', 'Short on space? Walk back and forth'],
    avoid: 'Leaning to either side', easier: 'Use a lighter kettlebell, or march on the spot for 30 seconds', photoNote: 'The photo carries in both hands; you carry on one side.',
  },
  5: {
    name: 'Band kickback', gear: 'Band', muscles: 'Glutes', unit: 'reps',
    setup: 'Anchor the band low in front and loop it round your ankle. With no anchor, loop a mini band round both ankles.',
    cues: ['Hold a wall, standing leg slightly bent', 'Push your heel back using your glute', 'Return slowly; not touching down is harder'],
    avoid: 'Arching your lower back', easier: 'Take the band off', photoNote: undefined,
  },
  6: {
    name: 'Band hip abduction', gear: 'Band', muscles: 'Side glutes', unit: 'reps',
    setup: 'Loop a mini band above your knees or round your ankles.',
    cues: ['Band above the knees or at the ankles', 'Stand tall, toes forward', 'Push the leg out to the side, then return slowly'],
    avoid: 'Leaning your body the other way for momentum', easier: 'Hold a wall, band above the knees', photoNote: 'The photo is a band side walk; you lift one leg out on the spot.',
  },
  7: {
    name: 'Single-arm band fly', gear: 'Band', muscles: 'Chest, front shoulder', unit: 'reps',
    setup: 'Anchor at chest height and stand with your back to it. Pull first to make sure it will not slip.',
    cues: ['Band anchored at chest height', 'Elbow slightly bent, as if hugging a tree', 'Bring your hand to the middle of your chest, then open slowly'],
    avoid: 'Letting your body turn with it', easier: 'Stand closer to the anchor', photoNote: 'The photo uses both arms; you use one at a time.',
  },
  8: {
    name: 'Pallof press circle', gear: 'Band', muscles: 'Deep core, anti-rotation', unit: 'reps',
    setup: 'Anchor at chest height and stand side-on. Pull first to make sure it will not slip.',
    cues: ['Side-on to the anchor, both hands at your chest', 'Press straight out, draw one circle, bring it back', 'Keep your belly button facing forward'],
    avoid: 'Letting the band turn your body', easier: 'Press and hold only, no circle', photoNote: 'The photo adds a torso turn; keep your body still.',
  },
  9: {
    name: 'Single-arm band row', gear: 'Band', muscles: 'Lats, upper back', unit: 'reps',
    setup: 'Stand on the band with your front foot, or anchor it in front. Pull first to make sure it will not slip.',
    cues: ['Back flat, hips pushed slightly back', 'Pull your elbow towards your hip', 'Squeeze your shoulder blade, then release slowly'],
    avoid: 'Shrugging or twisting for momentum', easier: 'Row standing upright with less tension', photoNote: 'The photo uses a kettlebell; same position, you use a band.',
  },
  10: {
    name: 'Rotational band punch', gear: 'Band', muscles: 'Obliques, shoulders, chest', unit: 'reps',
    setup: 'Anchor at chest height and stand with your back to it. Pull first to make sure it will not slip.',
    cues: ['Back to the anchor, one foot in front of the other', 'Pivot your back heel so hips and torso turn', 'Punch sharply, return slowly'],
    avoid: 'Pushing with the arm only while your knees stay locked', easier: 'No hip turn, just a one-arm press', photoNote: 'Drawing: anchor behind you. Swap your feet when you switch sides.',
  },
  11: {
    name: 'Half-kneeling kettlebell press', gear: 'Kettlebell', muscles: 'Shoulders, triceps, core', unit: 'reps',
    cues: ['Kneel on the knee of the working side, both knees near 90°', 'Squeeze the glute of the kneeling leg and keep your ribs down', 'Press straight up, arm close to your ear'],
    avoid: 'Arching your back to get the weight up', easier: 'Use a lighter weight', photoNote: 'The photo stands and leans; you half-kneel, stay upright and look ahead.',
  },
  12: {
    name: 'Half-kneeling kettlebell chop', gear: 'Kettlebell', muscles: 'Obliques, shoulders', unit: 'reps',
    cues: ['Kneel on one knee, both hands on the handle', 'From the hip on the kneeling side, lift diagonally above the other shoulder', 'Keep your lower body still and lower with control'],
    avoid: 'Rushing, or letting your lower back do the work', easier: 'No weight; practise the path first', photoNote: 'Drawing (front view): lift from the kneeling-side hip to the other shoulder.',
  },
  13: {
    name: 'Push-up to mountain climbers', gear: 'Body weight', muscles: 'Chest, shoulders, core, cardio', unit: 'reps',
    cues: ['A straight line from head to heels', 'Do the push-up, then drive each knee in turn', 'One push-up plus one knee each side counts as 1 rep'],
    avoid: 'Sagging hips or a raised bottom', easier: 'Hands on a chair or wall, step the climbers slowly', photoNote: 'Photos: the push-up, then the mountain climber start.',
  },
  14: {
    name: 'Kettlebell tuck crunch', gear: 'Kettlebell', muscles: 'Abs', unit: 'reps',
    cues: ['Lie on your back, knees bent, kettlebell on your chest', 'Breathe out and draw your ribs towards your hips', 'Keep your lower back on the floor as you lower'],
    avoid: 'Pulling with your neck', easier: 'No kettlebell, feet on the floor', photoNote: 'The photo has no weight; you hold the kettlebell to your chest.',
  },
  15: {
    name: 'Back extension', gear: 'Body weight', muscles: 'Lower back, glutes', unit: 'reps',
    cues: ['Lie face down, eyes on the floor', 'Lift your chest slightly and squeeze your glutes', 'Pause, then lower'],
    avoid: 'Lifting too high or tipping your head back', easier: 'Lift the chest only, feet stay down', photoNote: 'The photo lifts arms and legs together; start with just your chest.',
  },
  16: {
    name: 'Rotational back extension', gear: 'Body weight', muscles: 'Lower back, upper-back rotation', unit: 'reps',
    cues: ['Lie face down, fingertips by your ears', 'Lift your chest, then turn to one side', 'Come back to the middle and lower'],
    avoid: 'Wrenching your lower back', easier: 'Stay low and make a small turn', photoNote: 'Drawing: lift first, then turn; alternate sides.',
  },
  17: {
    name: 'Cross-body dead bug punch', gear: 'Body weight', muscles: 'Deep core, coordination', unit: 'reps',
    cues: ['On your back, hips and knees at 90°, lower back down', 'Punch one hand across as the opposite leg reaches out', 'Breathe all the way out, then switch'],
    avoid: 'Your lower back lifting off the floor', easier: 'Tap your heel down instead of straightening the leg', photoNote: 'The photo is a basic dead bug; add the diagonal punch.',
  },
  18: {
    name: 'Kettlebell goblet squat', gear: 'Kettlebell', muscles: 'Thighs, glutes, core', unit: 'reps',
    cues: ['Hold the kettlebell against your chest with both hands', 'Sit your hips down, knees following your toes', 'Whole foot on the floor, squeeze your glutes to stand'],
    avoid: 'Knees caving in, rounding your back or heels lifting', easier: 'No kettlebell; sit to a chair and stand up', setup: undefined, photoNote: undefined,
  },
};
