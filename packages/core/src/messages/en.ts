import type { DISHES } from '../dishes';
import type { FoodNote, Portion } from '../food';
import type { ReadinessLevel, ReadinessReason } from '../readiness';
import type { Avoid, Effort, Feel, Goal, Slot, WorkoutKind } from '../types';
import type { ExerciseId, WorkoutNote } from '../workout';

export interface Messages {
  tagline: string;
  greeting: string;
  common: Record<
    | 'next'
    | 'back'
    | 'save'
    | 'saved'
    | 'cancel'
    | 'retry'
    | 'close'
    | 'loading'
    | 'offline'
    | 'min'
    | 'reps'
    | 'seconds'
    | 'eachSide'
    | 'kcal'
    | 'proteinShort'
    | 'kg'
    | 'cm'
    | 'hourShort'
    | 'minuteShort',
    string
  >;
  tabs: Record<'today' | 'week' | 'me', string>;
  welcome: Record<
    | 'title'
    | 'body'
    | 'start'
    | 'haveAccount'
    | 'goalTitle'
    | 'bodyTitle'
    | 'bodyHint'
    | 'trainTitle'
    | 'foodTitle'
    | 'foodHint'
    | 'finish'
    | 'medical'
    | 'consent',
    string
  >;
  fields: Record<
    | 'sex'
    | 'birthYear'
    | 'height'
    | 'weight'
    | 'days'
    | 'place'
    | 'level'
    | 'avoid'
    | 'fasting'
    | 'fastingHint'
    | 'goal',
    string
  >;
  goals: Record<Goal, string>;
  sexes: Record<'female' | 'male' | 'other', string>;
  places: Record<'home' | 'gym', string>;
  levels: Record<'new' | 'regular', string>;
  avoids: Record<Avoid, string>;
  feelTitle: string;
  feels: Record<Feel, string>;
  ready: Record<ReadinessLevel, string>;
  reasons: Record<ReadinessReason, string>;
  move: Record<
    | 'title'
    | 'start'
    | 'done'
    | 'undo'
    | 'rounds'
    | 'roundOf'
    | 'nextRound'
    | 'finish'
    | 'warmup'
    | 'finisher'
    | 'heavier'
    | 'loadHint'
    | 'restHint'
    | 'howWasIt'
    | 'wellDone'
    | 'stopIfPain',
    string
  >;
  kinds: Record<WorkoutKind, string>;
  efforts: Record<Effort, string>;
  workoutNotes: Record<WorkoutNote, string>;
  eat: Record<'title' | 'swap' | 'eaten' | 'about' | 'estimates', string>;
  slots: Record<Slot, string>;
  portions: Record<Portion, string>;
  foodNotes: Record<FoodNote, string>;
  week: Record<
    | 'title'
    | 'workouts'
    | 'sleep'
    | 'steps'
    | 'weight'
    | 'addWeight'
    | 'noWeight'
    | 'meals'
    | 'none',
    string
  >;
  watch: Record<
    | 'title'
    | 'body'
    | 'connect'
    | 'connected'
    | 'sync'
    | 'lastSync'
    | 'nothing'
    | 'phoneOnly'
    | 'unavailable'
    | 'privacy',
    string
  >;
  me: Record<
    | 'title'
    | 'plan'
    | 'edit'
    | 'language'
    | 'account'
    | 'accountHint'
    | 'email'
    | 'password'
    | 'passwordHint'
    | 'keep'
    | 'signIn'
    | 'signOut'
    | 'signOutWarning'
    | 'export'
    | 'delete'
    | 'deleteWarning'
    | 'deleteConfirm'
    | 'source',
    string
  >;
  errors: Record<
    'network' | 'invalid' | 'adultsOnly' | 'credentials' | 'emailTaken' | 'tooMany' | 'unknown',
    string
  >;
  exercises: Record<ExerciseId, readonly [name: string, how: string]>;
  dishes: Record<(typeof DISHES)[number]['id'], string>;
}

export const en: Messages = {
  tagline: 'Your gym partner. One workout, a few meals, that’s it.',
  greeting: 'Besa7a!',
  common: {
    next: 'Next',
    back: 'Back',
    save: 'Save',
    saved: 'Saved',
    cancel: 'Cancel',
    retry: 'Try again',
    close: 'Close',
    loading: 'One moment…',
    offline: 'No connection. What you tick is kept and sent later.',
    min: 'min',
    reps: 'times',
    seconds: 'seconds',
    eachSide: 'each side',
    kcal: 'kcal',
    proteinShort: 'protein',
    kg: 'kg',
    cm: 'cm',
    hourShort: 'h',
    minuteShort: 'min',
  },
  tabs: { today: 'Today', week: 'Week', me: 'Me' },
  welcome: {
    title: 'What to do today. What to eat today.',
    body: 'Besa7a reads your watch, adjusts both, and stays out of your way.',
    start: 'Start',
    haveAccount: 'I already have an account',
    goalTitle: 'What do you want?',
    bodyTitle: 'About you',
    bodyHint: 'Used only to work out how much you need to eat.',
    trainTitle: 'How do you train?',
    foodTitle: 'What don’t you eat?',
    foodHint: 'Tap anything to leave out. Nothing is fine too.',
    finish: 'Make my plan',
    medical:
      'Besa7a gives general advice for healthy adults, not medical advice. Talk to a doctor first if you are pregnant, have a health condition, take medication or have had an eating disorder.',
    consent:
      'By continuing you agree that your answers are stored on the Besa7a server to make your plan. You can delete everything at any time.',
  },
  fields: {
    goal: 'Goal',
    sex: 'Sex',
    birthYear: 'Year of birth',
    height: 'Height',
    weight: 'Weight',
    days: 'Days a week',
    place: 'Where',
    level: 'Experience',
    avoid: 'I don’t eat',
    fasting: 'I’m fasting (Ramadan)',
    fastingHint: 'Meals become ftour, dinner and suhoor. Training stays light.',
  },
  goals: { lose: 'Lose weight', fit: 'Stay fit', muscle: 'Build muscle' },
  sexes: { female: 'Woman', male: 'Man', other: 'Rather not say' },
  places: { home: 'At home', gym: 'At the gym' },
  levels: { new: 'I’m starting', regular: 'I train already' },
  avoids: {
    meat: 'Meat',
    fish: 'Fish',
    dairy: 'Dairy',
    egg: 'Eggs',
    gluten: 'Gluten',
    nuts: 'Nuts',
  },
  feelTitle: 'How do you feel?',
  feels: { great: 'Great', ok: 'Fine', tired: 'Tired', unwell: 'Unwell' },
  ready: { full: 'Ready to go', light: 'Take it lighter', rest: 'Rest today' },
  reasons: {
    unwell: 'You feel unwell. If it lasts, see a doctor.',
    tired: 'You said you’re tired.',
    great: 'You feel great.',
    sleepVeryShort: 'You slept very little.',
    sleepShort: 'You slept a bit short.',
    sleepGood: 'You slept well.',
    heartHigh: 'Your resting pulse is above your usual.',
    hrvLow: 'Your heart rate variability is below your usual.',
    fasting: 'You’re fasting.',
    noSignals: 'Nothing says otherwise.',
  },
  move: {
    title: 'Move',
    start: 'Start',
    done: 'Done',
    undo: 'Undo',
    rounds: '{n} rounds',
    roundOf: 'Round {n} of {total}',
    nextRound: 'Round done',
    finish: 'Finish',
    warmup: 'Warm up first: walk or climb stairs for 5 minutes.',
    finisher: 'To finish',
    heavier: 'a bit heavier than last time',
    loadHint: 'Pick a weight that leaves you 2 more in the tank.',
    restHint: 'Rest 1 minute when you need it.',
    howWasIt: 'How was it?',
    wellDone: 'Besa7a! Well done.',
    stopIfPain: 'Stop if something hurts.',
  },
  kinds: { strength: 'Full body', walk: 'Easy walk', rest: 'Stretch and breathe' },
  efforts: { easy: 'Easy', right: 'Just right', hard: 'Too hard' },
  workoutNotes: {
    lighter: 'One round less than usual.',
    welcomeBack: 'Welcome back. We start a little lower.',
    restDay: 'Your muscles grow on days like this.',
    afterFtour: 'Best one or two hours after ftour.',
  },
  eat: {
    title: 'Eat',
    swap: 'Something else',
    eaten: 'Eaten',
    about: 'About {kcal} kcal and {protein} g of protein today',
    estimates: 'Portions and calories are estimates.',
  },
  slots: {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    snack: 'Snack',
    dinner: 'Dinner',
    ftour: 'Ftour',
    suhoor: 'Suhoor',
    extra: 'Extra snack',
  },
  portions: {
    small: 'Small plate',
    normal: 'Normal plate',
    large: 'Large plate',
    double: 'Double plate',
  },
  foodNotes: {
    fromWatch: 'Based on what your watch says you burn.',
    estimated: 'Connect a watch for a closer estimate.',
    movedALot: 'You moved a lot today: have an extra snack.',
    trendLess: 'A bit less, to match how your weight is moving.',
    trendMore: 'A bit more, to match how your weight is moving.',
    noLossNeeded: 'You’re at a light weight already, so this plan keeps it steady.',
  },
  week: {
    title: 'Last 7 days',
    workouts: 'Workouts',
    sleep: 'Sleep, average',
    steps: 'Steps, average',
    meals: 'Meals ticked',
    weight: 'Weight',
    addWeight: 'Add today’s weight',
    noWeight: 'Weigh yourself once or twice a week. The plan follows.',
    none: 'No data',
  },
  watch: {
    title: 'Watch',
    body: 'Sleep, pulse, steps and energy adjust your day. Any watch or band works if its app shares with {source}.',
    connect: 'Connect {source}',
    connected: 'Connected to {source}',
    sync: 'Sync now',
    lastSync: 'Latest data: {date}',
    nothing:
      'No data found yet. Check that your watch’s app shares with {source}, and that Besa7a may read it.',
    phoneOnly: 'Connect your watch from the Besa7a app on your phone. It then shows here too.',
    unavailable: 'Health Connect is missing or needs an update on this phone.',
    privacy: 'Besa7a stores one total per day, never the detail, and never shares it.',
  },
  me: {
    title: 'Me',
    plan: 'My plan',
    edit: 'Change my plan',
    language: 'Language',
    account: 'Account',
    accountHint: 'Add an email to find your plan again on another phone.',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 8 characters',
    keep: 'Keep my plan',
    signIn: 'Sign in',
    signOut: 'Sign out',
    signOutWarning: 'Without an email, your plan can’t be found again. Sign out anyway?',
    export: 'Download my data',
    delete: 'Delete everything',
    deleteWarning: 'This removes your plan, your history and your account for good.',
    deleteConfirm: 'Yes, delete',
    source: 'Source code',
  },
  errors: {
    network: 'Can’t reach Besa7a. Check your connection.',
    invalid: 'Something doesn’t look right. Check the numbers.',
    adultsOnly: 'Besa7a is for adults, 18 and over.',
    credentials: 'Wrong email or password.',
    emailTaken: 'This email already has an account.',
    tooMany: 'Too many tries. Wait a minute.',
    unknown: 'That didn’t work. Try again.',
  },
  exercises: {
    chairSquat: ['Chair squat', 'Sit down on a chair slowly, then stand up without your hands.'],
    squat: ['Squat', 'Feet shoulder-width. Sit back and down, heels on the floor.'],
    splitSquat: ['Split squat', 'One foot far in front. Lower the back knee towards the floor.'],
    legPress: ['Leg press', 'Push through your heels. Don’t lock your knees.'],
    gobletSquat: ['Goblet squat', 'Hold a dumbbell at your chest and squat, back straight.'],
    wallPushup: ['Wall push-up', 'Hands on the wall. Bring your chest close, push back.'],
    kneePushup: ['Knee push-up', 'On your knees, body in one line. Chest towards the floor.'],
    pushup: ['Push-up', 'Body in one line. Chest towards the floor, then push.'],
    chestPress: ['Chest press machine', 'Handles at chest height. Push, then return slowly.'],
    dumbbellBench: [
      'Dumbbell bench press',
      'On your back, press the dumbbells up over your chest.',
    ],
    backpackRow: ['Backpack row', 'Lean forward, back flat. Pull a filled backpack to your belly.'],
    seatedRow: ['Seated row', 'Sit tall. Pull to your belly, shoulders back.'],
    latPulldown: ['Lat pulldown', 'Pull the bar to your upper chest, elbows down.'],
    gluteBridge: ['Glute bridge', 'On your back, knees bent. Lift your hips and squeeze.'],
    singleLegBridge: ['One-leg bridge', 'Same as the bridge, with one leg in the air.'],
    romanianDeadlift: [
      'Romanian deadlift',
      'Dumbbells along your legs. Hips back, back flat, stand up.',
    ],
    backpackPress: [
      'Backpack press',
      'Hold a filled backpack at your shoulders and press it overhead.',
    ],
    shoulderPress: ['Shoulder press', 'Dumbbells at your shoulders. Press overhead, belly tight.'],
    stepUp: ['Step-up', 'Step onto a stair or low bench, stand tall, step down.'],
    reverseLunge: ['Reverse lunge', 'Step back, lower the knee, come back up.'],
    deadBug: [
      'Dead bug',
      'On your back. Lower the opposite arm and leg, back pressed to the floor.',
    ],
    plank: ['Plank', 'On your elbows, body in one line. Breathe.'],
    briskWalk: ['Brisk walk', 'Fast enough to breathe harder, slow enough to talk.'],
    easyWalk: ['Easy walk', 'Outside if you can. No need to hurry.'],
    catCow: ['Cat and cow', 'On hands and knees, round your back, then hollow it, slowly.'],
    hipStretch: ['Hip stretch', 'One knee down, push the hips gently forward.'],
    calmBreathing: ['Calm breathing', 'In for 4 seconds, out for 6. Lie down if you like.'],
  },
  dishes: {
    eggsTomatoBread: 'Eggs with tomato and barley bread',
    bissara: 'Bissara (split pea soup) with olive oil',
    oatsBananaMilk: 'Oats with milk and banana',
    yogurtFruitAlmonds: 'Thick yogurt with fruit and almonds',
    baghrirCheese: 'Baghrir with fresh cheese and a little honey',
    chickpeaPotatoSalad: 'Chickpea and potato salad with cumin',
    chickenTagine: 'Chicken tagine with olives and lemon',
    sardinesRiceSalad: 'Grilled sardines, rice and salad',
    lentilsCarrots: 'Lentils with carrots',
    veggieCouscous: 'Vegetable couscous with chickpeas',
    keftaEggTagine: 'Kefta tagine with egg',
    loubia: 'Loubia (white beans in tomato)',
    chickenRiceSalad: 'Chicken, rice and salad',
    tunaPotatoEgg: 'Tuna, potato and egg salad',
    veggieOmelette: 'Vegetable omelette and salad',
    brochettesZaalouk: 'Chicken brochettes and zaalouk',
    chermoulaFish: 'Baked chermoula fish and vegetables',
    lentilSoup: 'Lentil soup',
    chickpeaSpinach: 'Chickpeas with spinach',
    turkeySandwich: 'Turkey sandwich on wholemeal bread',
    hariraDatesEgg: 'Harira, dates and a boiled egg',
    chickenSoupDates: 'Chicken soup, dates and salad',
    lentilHariraDates: 'Lentil and chickpea soup with dates',
    bissaraDatesFruit: 'Bissara, dates and fruit',
    datesAlmonds: 'Dates and almonds',
    yogurtFruit: 'Yogurt and fruit',
    boiledEggsOrange: 'Two boiled eggs and an orange',
    roastedChickpeas: 'Roasted chickpeas',
    hummusVeg: 'Hummus with raw vegetables',
    jbenCucumber: 'Jben (fresh cheese) with cucumber',
  },
};
