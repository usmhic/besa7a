import type { CareAlert, CarePart } from '../care';
import type { Muscle } from '../moves';
import type { DISHES } from '../dishes';
import type { FoodNote, Portion } from '../food';
import type { ReadinessLevel, ReadinessReason } from '../readiness';
import type { Avoid, Condition, Effort, Feel, Goal, Slot, Sport, WorkoutKind } from '../types';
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
    | 'notice'
    | 'gotIt',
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
    | 'healthTitle'
    | 'healthHint'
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
    | 'sports'
    | 'avoid'
    | 'fasting'
    | 'fastingHint'
    | 'conditions'
    | 'sugarMedicine'
    | 'sugarHint'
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
    | 'finish'
    | 'warmup'
    | 'finisher'
    | 'heavier'
    | 'loadHint'
    | 'howWasIt'
    | 'wellDone'
    | 'stopIfPain'
    | 'recorded'
    | 'play'
    | 'pause'
    | 'or'
    | 'rest'
    | 'skip'
    | 'upNext'
    | 'timer'
    | 'leave'
    | 'leaveBody'
    | 'leaveYes'
    | 'keepOn',
    string
  >;
  muscles: Record<Muscle, string>;
  kinds: Record<WorkoutKind, string>;
  efforts: Record<Effort, string>;
  workoutNotes: Record<WorkoutNote, string>;
  /** The one next thing, on top of the Today screen. */
  now: Record<'title' | 'later' | 'allDone' | 'allDoneBody', string>;
  sports: Record<Sport, string>;
  sleepTitle: string;
  sleeps: Record<'bad' | 'short' | 'good', string>;
  eat: Record<'title' | 'swap' | 'eaten' | 'about' | 'estimates' | 'choose' | 'notEaten', string>;
  slots: Record<Slot, string>;
  portions: Record<Portion, string>;
  foodNotes: Record<FoodNote, string>;
  care: Record<
    'title' | 'guide' | 'eat' | 'move' | 'sleep' | 'doctor' | 'sleepText' | 'sources',
    string
  >;
  careAlerts: Record<CareAlert, string>;
  conditions: Record<Condition, Record<'name' | CarePart, string>>;
  week: Record<
    | 'title'
    | 'level'
    | 'left'
    | 'lastOne'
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
    | 'other'
    | 'otherBody'
    | 'otherMake'
    | 'otherAddress'
    | 'otherKey'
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
    | 'source'
    | 'licence',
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
    notice: 'News from Besa7a',
    gotIt: 'Got it',
  },
  tabs: { today: 'Today', week: 'Shape', me: 'Me' },
  welcome: {
    title: 'Get in shape without thinking about it.',
    body: 'Besa7a tells you what to train and what to eat, right now. Gym first, your sports in between.',
    start: 'Start',
    haveAccount: 'I already have an account',
    goalTitle: 'What do you want?',
    bodyTitle: 'About you',
    bodyHint: 'Used only to work out how much you need to eat.',
    trainTitle: 'How do you train?',
    foodTitle: 'What don’t you eat?',
    foodHint: 'Tap anything to leave out. Nothing is fine too.',
    finish: 'Make my plan',
    healthTitle: 'Do you have one of these?',
    healthHint: 'Only what a doctor told you. Your meals and training adapt. Nothing is fine too.',
    medical:
      'Besa7a gives general advice for adults. It does not replace your doctor or your medicine. Follow your doctor’s plan instead if you are pregnant or have type 1 diabetes, kidney or heart disease, cirrhosis or an eating disorder.',
    consent:
      'By continuing you agree that your answers, health conditions included, are stored on the Besa7a server to make your plan. You can delete everything at any time.',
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
    sports: 'Sports you like',
    conditions: 'My health',
    sugarMedicine: 'I take insulin or tablets that can make my sugar drop',
    sugarHint: 'Not sure? Leave this on and ask your pharmacist.',
    avoid: 'I don’t eat',
    fasting: 'I’m fasting (Ramadan)',
    fastingHint: 'Meals become ftour, dinner and suhoor. Training stays light.',
  },
  goals: { lose: 'Lose weight', fit: 'Get in shape', muscle: 'Build muscle' },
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
    bigDay: 'You did a lot of sport yesterday.',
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
    finish: 'Finish',
    warmup: 'Warm up first: walk or climb stairs for 5 minutes.',
    finisher: 'To finish',
    heavier: 'a bit heavier than last time',
    loadHint: 'Pick a weight that leaves you 2 more in the tank.',
    howWasIt: 'How was it?',
    wellDone: 'Besa7a! Well done.',
    stopIfPain: 'Stop if something hurts.',
    recorded: 'Seen by your health app.',
    play: 'Show the movement',
    pause: 'Pause',
    or: 'or',
    rest: 'Rest',
    skip: 'Skip',
    upNext: 'Next: {name}',
    timer: 'Start the timer',
    leave: 'Stop this workout?',
    leaveBody: 'What you did in this session is not saved.',
    leaveYes: 'Stop',
    keepOn: 'Keep going',
  },
  muscles: {
    thighs: 'Thighs',
    glutes: 'Glutes',
    hamstrings: 'Back of thighs',
    chest: 'Chest',
    back: 'Back',
    shoulders: 'Shoulders',
    arms: 'Arms',
    core: 'Belly',
    hips: 'Hips',
  },
  kinds: { strength: 'Full body', sport: 'Sport', walk: 'Walk', rest: 'Stretch and breathe' },
  efforts: { easy: 'Easy', right: 'Just right', hard: 'Too hard' },
  workoutNotes: {
    lighter: 'One round less than usual.',
    sportDay: 'A day for fun. Any of your sports counts.',
    welcomeBack: 'Welcome back. We start a little lower.',
    restDay: 'Your muscles grow on days like this.',
    brisk: 'Walk fast enough that you can talk but not sing.',
    gentleKnees: 'These exercises are kind to your knees.',
    afterFtour: 'Best one or two hours after ftour.',
  },
  now: {
    title: 'Now',
    later: 'A bit later',
    allDone: 'All done for today',
    allDoneBody: 'Rest well. Tomorrow is already planned.',
  },
  sports: {
    football: 'Football',
    running: 'Running',
    swimming: 'Swimming',
    cycling: 'Cycling',
    boxing: 'Boxing',
    padel: 'Padel',
    basketball: 'Basketball',
    hiking: 'Hiking',
    dance: 'Dance',
    yoga: 'Yoga',
  },
  sleepTitle: 'How did you sleep?',
  sleeps: { bad: 'Badly', short: 'A bit short', good: 'Well' },
  eat: {
    title: 'Eat',
    swap: 'Swap',
    eaten: 'Eaten',
    choose: 'Or have',
    notEaten: 'Not eaten after all',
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
    fromWatch: 'Based on the energy your health app says you burn.',
    estimated: 'Connect a health app for a closer estimate.',
    movedALot: 'You moved a lot today: have an extra snack.',
    trendLess: 'A bit less, to match how your weight is moving.',
    trendMore: 'A bit more, to match how your weight is moving.',
    noLossMedicine:
      'This plan does not cut calories, because eating less with your medicine can make your sugar drop. Plan weight loss with your doctor.',
    noLossNeeded: 'You’re at a light weight already, so this plan keeps it steady.',
  },
  care: {
    title: 'Your health',
    guide: 'My guide',
    eat: 'Eat',
    move: 'Move',
    sleep: 'Sleep',
    doctor: 'Doctor',
    sleepText:
      '7 hours or more a night. Too little sleep, night after night, is linked to diabetes and high blood pressure.',
    sources: 'Where this comes from',
  },
  careAlerts: {
    sugarBeforeSport:
      'Before you train, check your sugar. Under 90 mg/dL (5 mmol/L), eat something sweet first and wait until it is higher.',
    pressureBeforeWeights:
      'Breathe out as you lift, and never hold your breath. No weights if your blood pressure is above 180/110. Above 160/100, ask your doctor first.',
    fastingSugar:
      'Agree with your doctor before fasting with diabetes. Break your fast if your sugar is under 70 or above 300 mg/dL (3.9 or 16.6 mmol/L), or if you feel unwell. At ftour, one or two dates are enough, however big the plate.',
    fastingMedicine: 'Ask your doctor or pharmacist when to take your medicine while fasting.',
  },
  conditions: {
    diabetes: {
      name: 'Type 2 diabetes',
      eat: 'Water instead of sweet drinks. Vegetables on half the plate, then beans, fish or chicken, and a little wholegrain bread.',
      move: 'Never more than two days without moving. When you sit for long, get up and walk a little every half hour.',
      doctor:
        'Shaky, sweating or dizzy? Check your sugar. Under 70 mg/dL (3.9 mmol/L), take something sweet right away.',
    },
    pressure: {
      name: 'High blood pressure',
      eat: 'Less than a teaspoon of salt a day in all. Bread, olives, cheese and tins count too.',
      move: 'Walk briskly on most days. At the gym, choose lighter weights and do more repetitions.',
      doctor:
        'Keep taking your medicine, even when you feel well. Chest pain or trouble breathing? Call for help at once.',
    },
    cholesterol: {
      name: 'High cholesterol',
      eat: 'Olive oil instead of butter and smen. Beans, oats, fruit and vegetables every day.',
      move: 'Aim for 150 minutes of brisk walking or sport a week. Your plan is built around that.',
      doctor:
        'Food and sport help your medicine, they do not replace it. Never stop it without asking.',
    },
    liver: {
      name: 'Fatty liver',
      eat: 'No sweet drinks and no alcohol. Vegetables, beans, fish and olive oil.',
      move: 'Moving lowers the fat in your liver, even when your weight stays the same.',
      doctor:
        'If you are overweight, losing 5% of your weight already helps your liver, and 7 to 10% helps more. Take it slowly.',
    },
    knees: {
      name: 'Worn knees (osteoarthritis)',
      eat: 'If you are overweight, any weight you lose helps your knees.',
      move: 'A little pain at the start is normal. Keep going regularly and it usually gets better.',
      doctor: 'See a doctor if a knee is hot and swollen, or gets worse quickly.',
    },
    iron: {
      name: 'Low iron (anaemia)',
      eat: 'Beans, lentils, fish or meat every day, with lemon, tomato or an orange. Tea and coffee between meals, not with them.',
      move: 'Tired? Say so, and the day gets lighter.',
      doctor:
        'Food alone does not treat anaemia. A doctor looks for the cause and can give you iron.',
    },
  },
  week: {
    title: 'Last 7 days',
    level: 'Level {n}',
    left: '{n} more sessions to level {next}',
    lastOne: 'One more session to level {next}',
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
    title: 'Health apps',
    body: 'Sleep, pulse, steps, energy and sport adjust your day. Any watch or app works if it shares with {source}, such as Garmin Connect or Fitbit.',
    connect: 'Connect {source}',
    connected: 'Connected to {source}',
    sync: 'Sync now',
    lastSync: 'Latest data',
    nothing:
      'No data found yet. Check that your health app shares with {source}, and that Besa7a may read it.',
    phoneOnly:
      'Connect your health apps from the Besa7a app on your phone. Their data then shows here too.',
    other: 'Another app',
    otherBody:
      'Any app or automation that can send a web request can add your daily numbers. It can only add them, never read your plan.',
    otherMake: 'Make a key',
    otherAddress: 'Address',
    otherKey: 'Key, shown once. A new key replaces it.',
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
    licence:
      'Besa7a is free software under the AGPL-3.0. You can use it, study it, change it and share it.',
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
