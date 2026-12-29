# How Besa7a decides

Every rule, in plain words. The code is in [`packages/core/src`](../packages/core/src). The numbers are
simple, careful rules of thumb, not a medical device, and nobody has tested them in a clinical study.

## What now

The card on top shows the first of these that fits the time: a meal whose hours have come (breakfast 5 to 11,
lunch 12 to 16, snack 16 to 19, dinner from 19), then today's workout (6 to 22), then the next meal.
While fasting it is ftour first, then training, then dinner from 21.

## How ready you are

Warning points add up. **0: ready. 1 or 2: lighter. 3 or more: rest.**

| Sign                                                  | Points |
| ----------------------------------------------------- | ------ |
| Slept under 6 hours / under 5 hours                   | 1 / 2  |
| Resting pulse 5 / 10 beats above your usual           | 1 / 2  |
| Heart rate variability more than 25% below your usual | 1      |
| 90 minutes of sport or more yesterday                 | 1      |
| You say you are tired                                 | 1      |
| You say you feel great                                | −1     |

"Unwell" always means rest. You can tell it how you slept with one tap if nothing measures it. "Your usual" is the middle value of your last 28 days and needs at least 7
of them. Fasting days are never more than light.

## The workout

- **When.** If the last week has room left. With 2 or 3 days a week there is always a day between
  sessions; with 4 or 5, never more than 2 or 3 in a row. Other days are a sport or a walk.
- **Sport.** If you picked sports and feel ready, up to two free days a week suggest one of them, never two
  days in a row. 20 recorded minutes tick the day by themselves. Sport does not replace a gym session.
- **What.** Two full-body sessions that alternate, four exercises each.
- **How much.** 3 rounds (2 for the first six sessions of a beginner), one fewer on a light day. With
  "lose weight", a 10-minute brisk walk follows on full days.
- **Progress.** "Easy" moves you up a step, "just right" half a step, "too hard" one step down. Steps
  go 8, 10, 12 times, then a harder version, then more weight. After two weeks away you start 3 steps lower.

## Health conditions

Type 2 diabetes, high blood pressure, high cholesterol, fatty liver, worn knees and low iron change the meals, the
training and what is said each day. [All of it, with sources](health.md).

## Your level

Every gym or sport day counts as one session. Level 2 takes 2 sessions, level 3 takes 3 more, then 4, and so
on. Levels never go down.

## The food

- **Energy at rest** comes from the Mifflin-St Jeor formula.
- **Movement** comes from your health app once it has 5 days of data (the average of 14 days, counting 80%
  because watches tend to overstate it). Without one it is estimated from your training days.
- **Goal.** Lose: 15% less, at most 500 kcal. Muscle: 10% more, at most 350 kcal.
- **The scale.** With two weeks of weights, up to 150 kcal more or less when the trend does not fit the goal.
- **A very active day** (250 kcal above usual, or 15,000 steps) adds a snack. A quiet day removes nothing.
- **Floors.** Never below your energy at rest, nor below 1,200 kcal (1,500 for men). Under a BMI of 20,
  "lose weight" keeps your weight steady instead.
- **Dishes** rotate daily. Their calories and protein are rounded estimates for home cooking.
  The people who run Besa7a can take a dish out for everyone. What you ate stays, and other days do not change. The last
  dish of a meal that suits everyone cannot be taken out.
