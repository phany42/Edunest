import { coding } from "./coding.ts";
import { spoken } from "./spoken.ts";
import type { CourseContent } from "./types";

// EduNest's own starting lessons. Notes and questions are original; videos stay on YouTube and play inside the lesson.
// Run `npm run content` after a change to rebuild the database migration.
const first: CourseContent[] = [
  {
    id: "maths-10-quadratics",
    domain: "study",
    title: "Quadratic equations",
    subject: "Maths",
    level: "Class 10",
    about: "Recognise a quadratic equation, solve it by factorising or by formula, and tell how many answers it has.",
    lessons: [
      {
        id: "quadratics-what",
        chapter: "Getting started",
        title: "What makes an equation quadratic",
        minutes: 8,
        notes: `A quadratic equation can be written as **ax² + bx + c = 0**, where a is not 0. The highest power of x is 2.

## Spotting one
- 2x² − 5x + 3 = 0 is quadratic: a = 2, b = −5, c = 3.
- x² = 16 is quadratic, because it is the same as x² − 16 = 0. Here b = 0.
- 3x + 7 = 0 is not quadratic. There is no x² term.

## Roots
A **root** is a value of x that makes the equation true. For x² − 5x + 6 = 0, try x = 2: 4 − 10 + 6 = 0. So 2 is a root. Try x = 3: 9 − 15 + 6 = 0. So 3 is a root too.

A quadratic equation has at most two real roots.

## Always simplify first
(x + 1)² = x² + 4 looks quadratic. Expand it: x² + 2x + 1 = x² + 4. The x² terms cancel, leaving 2x = 3. It is not quadratic after all.`,
        terms: [
          { term: "root", meaning: "A value of x that makes the equation true" },
          { term: "quadratic", meaning: "An equation whose highest power of x is 2" },
          { term: "simplify", meaning: "What to do to both sides before deciding what kind of equation it is" },
        ],
        questions: [
          {
            prompt: "Which of these is a quadratic equation?",
            options: ["x³ + 2x = 0", "4x − 9 = 0", "x² − 3x = 10", "1/x = 5"],
            answer: 2,
            why: "Its highest power of x is 2, and it can be written as x² − 3x − 10 = 0.",
          },
          {
            prompt: "In 5x² − 7 = 0, what is b?",
            options: ["5", "−7", "0", "7"],
            answer: 2,
            why: "There is no x term, so b = 0.",
          },
          {
            prompt: "Which value is a root of x² − 7x + 12 = 0?",
            options: ["2", "3", "5", "6"],
            answer: 1,
            why: "9 − 21 + 12 = 0, so x = 3 works. The other root is 4.",
          },
        ],
      },
      {
        id: "quadratics-factorise",
        chapter: "Solving",
        title: "Solving by factorising",
        minutes: 14,
        video: "7Fx8eyl6cgU",
        notes: `If two numbers multiply to 0, at least one of them is 0. Factorising uses this fact.

## Split the middle term
To solve x² + 5x + 6 = 0, find two numbers that **add to 5** and **multiply to 6**. They are 2 and 3.
- x² + 2x + 3x + 6 = 0
- x(x + 2) + 3(x + 2) = 0
- (x + 2)(x + 3) = 0

So x = −2 or x = −3.

## When a is not 1
For 2x² + 7x + 3 = 0, multiply a and c: 2 × 3 = 6. Find two numbers that add to 7 and multiply to 6: they are 6 and 1.
- 2x² + 6x + x + 3 = 0
- 2x(x + 3) + 1(x + 3) = 0
- (2x + 1)(x + 3) = 0

So x = −1/2 or x = −3.

## Check your answer
Put each root back into the first equation. It takes a few seconds and catches sign mistakes.`,
        terms: [
          { term: "factorise", meaning: "Write an expression as things multiplied together" },
          { term: "zero", meaning: "If two numbers multiply to this, one of them must be this too" },
          { term: "middle", meaning: "The term you split when solving x² + 5x + 6 = 0" },
        ],
        questions: [
          {
            prompt: "The roots of x² − 9x + 20 = 0 are",
            options: ["4 and 5", "−4 and −5", "2 and 10", "−2 and −10"],
            answer: 0,
            why: "−4 and −5 add to −9 and multiply to 20, so (x − 4)(x − 5) = 0.",
          },
          {
            prompt: "To factorise 3x² + 10x + 8, which pair splits the middle term?",
            options: ["8 and 2", "5 and 5", "6 and 4", "12 and 2"],
            answer: 2,
            why: "The pair must add to 10 and multiply to 3 × 8 = 24. That is 6 and 4.",
          },
          {
            prompt: "If (2x − 3)(x + 4) = 0, then x is",
            options: ["3 or −4", "3/2 or −4", "−3/2 or 4", "2/3 or 4"],
            answer: 1,
            why: "2x − 3 = 0 gives x = 3/2, and x + 4 = 0 gives x = −4.",
          },
        ],
      },
      {
        id: "quadratics-formula",
        chapter: "Solving",
        title: "The quadratic formula and the discriminant",
        minutes: 12,
        notes: `Some quadratics do not factorise neatly. The formula always works:

**x = (−b ± √(b² − 4ac)) / 2a**

## Example
Solve x² − 4x + 1 = 0. Here a = 1, b = −4, c = 1.
- b² − 4ac = 16 − 4 = 12
- x = (4 ± √12) / 2 = 2 ± √3

## The discriminant
The part under the root, **D = b² − 4ac**, tells you about the roots before you solve anything.
- D greater than 0: two different real roots
- D equal to 0: two equal real roots
- D less than 0: no real roots

For x² + 2x + 5 = 0, D = 4 − 20 = −16. There are no real roots, so you can stop there.`,
        terms: [
          { term: "discriminant", meaning: "The part under the root, b² − 4ac" },
          { term: "formula", meaning: "It solves every quadratic, even one that does not factorise neatly" },
          { term: "equal", meaning: "The kind of roots you get when D is 0" },
        ],
        questions: [
          {
            prompt: "The discriminant of 2x² − 4x + 2 = 0 is",
            options: ["0", "8", "32", "−16"],
            answer: 0,
            why: "D = (−4)² − 4 × 2 × 2 = 16 − 16 = 0.",
          },
          {
            prompt: "If D is less than 0, the equation has",
            options: ["two equal roots", "one root", "two different real roots", "no real roots"],
            answer: 3,
            why: "A negative number has no real square root.",
          },
          {
            prompt: "For which value of k does x² + kx + 9 = 0 have equal roots?",
            options: ["3", "6", "9", "36"],
            answer: 1,
            why: "Equal roots need k² − 36 = 0, so k = 6 or k = −6.",
          },
        ],
      },
    ],
  },
  {
    id: "maths-10-progressions",
    domain: "study",
    title: "Arithmetic progressions",
    subject: "Maths",
    level: "Class 10",
    about: "Find any term of a steady number pattern and add hundreds of terms in one line.",
    lessons: [
      {
        id: "ap-nth-term",
        chapter: "Patterns",
        title: "The nth term",
        minutes: 13,
        video: "Pllop3NAZ6g",
        notes: `In an **arithmetic progression (AP)** you add the same number each time. That number is the **common difference, d**. The first term is **a**.

3, 7, 11, 15, … is an AP with a = 3 and d = 4.

## Jumping to any term
To reach the 2nd term you add d once. To reach the 10th you add d nine times. So:

**aₙ = a + (n − 1)d**

The 20th term of 3, 7, 11, … is 3 + 19 × 4 = 79.

## Is a number in the AP?
Is 100 in 3, 7, 11, …? Set 3 + (n − 1) × 4 = 100. Then n − 1 = 24.25. That is not a whole number, so 100 is not in the AP.

d can be negative. In 20, 17, 14, … d = −3.`,
        terms: [
          { term: "progression", meaning: "A list of numbers that follows a rule, such as 3, 7, 11, 15" },
          { term: "difference", meaning: "The number you add each time, written as d" },
          { term: "first", meaning: "The term that the letter a stands for" },
          { term: "negative", meaning: "What d is when the numbers go down" },
        ],
        questions: [
          {
            prompt: "The common difference of 10, 6, 2, −2, … is",
            options: ["4", "−4", "6", "2"],
            answer: 1,
            why: "6 − 10 = −4, and every step is the same.",
          },
          {
            prompt: "The 15th term of 2, 5, 8, … is",
            options: ["42", "44", "45", "47"],
            answer: 1,
            why: "2 + 14 × 3 = 44.",
          },
          {
            prompt: "Which term of 7, 13, 19, … is 67?",
            options: ["10th", "11th", "12th", "9th"],
            answer: 1,
            why: "7 + (n − 1) × 6 = 67 gives n − 1 = 10, so n = 11.",
          },
        ],
      },
      {
        id: "ap-sum",
        chapter: "Adding up",
        title: "The sum of n terms",
        minutes: 11,
        notes: `To add 1 + 2 + 3 + … + 100, pair the ends: 1 + 100 = 101, 2 + 99 = 101, and so on. There are 50 pairs, so the sum is 50 × 101 = 5050.

The same idea gives a formula for every AP:

**Sₙ = n/2 × (2a + (n − 1)d)**

If you already know the last term l, it is shorter: **Sₙ = n/2 × (a + l)**.

## Example
Add the first 12 terms of 5, 8, 11, …
- a = 5, d = 3, n = 12
- S = 12/2 × (10 + 11 × 3) = 6 × 43 = 258

## In real life
You save ₹100 in the first month and ₹50 more each month after that. In 12 months you save 6 × (200 + 550) = ₹4,500.`,
        terms: [
          { term: "pair", meaning: "Join the first and last terms, the second and second last, and so on" },
          { term: "sum", meaning: "What you get when you add all the terms" },
          { term: "last", meaning: "The term that the letter l stands for" },
        ],
        questions: [
          {
            prompt: "The sum of the first 20 natural numbers is",
            options: ["190", "200", "210", "420"],
            answer: 2,
            why: "20/2 × (1 + 20) = 210.",
          },
          {
            prompt: "The sum of the first 10 terms of 2, 4, 6, … is",
            options: ["100", "110", "120", "90"],
            answer: 1,
            why: "10/2 × (4 + 9 × 2) = 5 × 22 = 110.",
          },
          {
            prompt: "An AP has first term 4, last term 40 and 10 terms. Its sum is",
            options: ["220", "440", "200", "176"],
            answer: 0,
            why: "10/2 × (4 + 40) = 220.",
          },
        ],
      },
    ],
  },
  {
    id: "maths-10-trigonometry",
    domain: "study",
    title: "Introduction to trigonometry",
    subject: "Maths",
    level: "Class 10",
    about: "Use the sides of a right triangle to find heights and distances you cannot measure.",
    lessons: [
      {
        id: "trig-ratios",
        chapter: "Ratios",
        title: "Sine, cosine and tangent",
        minutes: 15,
        video: "F21S9Wpi0y8",
        notes: `Take a right triangle and pick one of the smaller angles, A.
- The **hypotenuse** is the longest side, opposite the right angle.
- The **opposite** side faces angle A.
- The **adjacent** side touches angle A and is not the hypotenuse.

## The three ratios
- sin A = opposite / hypotenuse
- cos A = adjacent / hypotenuse
- tan A = opposite / adjacent

Notice that tan A = sin A / cos A.

## Example
A triangle has sides 3, 4 and 5. For the angle opposite the side 3: sin A = 3/5, cos A = 4/5, tan A = 3/4.

The ratios depend only on the angle. A bigger triangle with the same angles gives the same values.`,
        terms: [
          { term: "hypotenuse", meaning: "The longest side of a right triangle" },
          { term: "opposite", meaning: "The side that faces the angle" },
          { term: "adjacent", meaning: "The side that touches the angle but is not the longest one" },
          { term: "tangent", meaning: "The ratio written as tan" },
        ],
        questions: [
          {
            prompt: "In a right triangle with sides 5, 12 and 13, sin of the angle opposite 5 is",
            options: ["5/12", "12/13", "5/13", "13/5"],
            answer: 2,
            why: "Opposite is 5 and the hypotenuse is 13.",
          },
          {
            prompt: "tan A is equal to",
            options: ["cos A / sin A", "sin A / cos A", "sin A × cos A", "1 / sin A"],
            answer: 1,
            why: "(opposite/hypotenuse) ÷ (adjacent/hypotenuse) = opposite/adjacent.",
          },
          {
            prompt: "Can sin A be greater than 1 in a right triangle?",
            options: ["Yes, for large triangles", "Yes, for angles over 45°", "No, the hypotenuse is the longest side", "Only when A = 60°"],
            answer: 2,
            why: "The opposite side is always shorter than the hypotenuse.",
          },
        ],
      },
      {
        id: "trig-heights",
        chapter: "Using it",
        title: "Heights and distances",
        minutes: 12,
        notes: `The values to remember:
- sin 30° = 1/2, cos 30° = √3/2, tan 30° = 1/√3
- sin 45° = 1/√2, cos 45° = 1/√2, tan 45° = 1
- sin 60° = √3/2, cos 60° = 1/2, tan 60° = √3

## Angle of elevation
When you look **up** at something, the angle between your line of sight and the level ground is the angle of elevation. Looking **down** gives the angle of depression.

## Example
You stand 30 m from a tower. The angle of elevation of its top is 60°. How tall is it?
- You know the adjacent side, 30 m, and want the opposite side. So use tan.
- tan 60° = h / 30
- h = 30√3, which is about 52 m

Draw the triangle first. Then ask which two sides are involved. That tells you the ratio to use.`,
        terms: [
          { term: "elevation", meaning: "The angle when you look up at something" },
          { term: "depression", meaning: "The angle when you look down at something" },
          { term: "triangle", meaning: "What to draw first in a heights and distances problem" },
        ],
        questions: [
          {
            prompt: "tan 45° equals",
            options: ["0", "1/2", "1", "√3"],
            answer: 2,
            why: "In a 45° right triangle the two shorter sides are equal.",
          },
          {
            prompt: "A pole's shadow is as long as the pole. The Sun's angle of elevation is",
            options: ["30°", "45°", "60°", "90°"],
            answer: 1,
            why: "Height ÷ shadow = 1, and tan 45° = 1.",
          },
          {
            prompt: "A 10 m ladder makes 60° with the ground. How high does it reach?",
            options: ["5 m", "5√3 m", "10√3 m", "10/√3 m"],
            answer: 1,
            why: "sin 60° = h/10, so h = 10 × √3/2 = 5√3 m.",
          },
        ],
      },
    ],
  },
  {
    id: "physics-9-motion-laws",
    domain: "study",
    title: "Newton's laws of motion",
    subject: "Physics",
    level: "Class 9",
    about: "Why seat belts matter, why a loaded lorry is slow to start, and how a rocket pushes itself up.",
    lessons: [
      {
        id: "newton-first",
        chapter: "The three laws",
        title: "The first law and inertia",
        minutes: 12,
        video: "5-ZFOhHQS68",
        notes: `**First law:** an object stays at rest, or keeps moving in a straight line at the same speed, unless an unbalanced force acts on it.

## Inertia
Inertia is an object's resistance to a change in its motion. **Mass measures inertia.** A cricket ball is harder to stop than a tennis ball at the same speed.

## Around you
- A bus brakes suddenly and you lean forward. Your body keeps moving. The seat belt supplies the force that stops you.
- You shake a branch and mangoes fall. The branch moves, but the fruit tends to stay where it was.

## Why does a rolling ball stop?
It seems to break the law, but friction is an unbalanced force. With less friction, as on ice, it rolls much further.`,
        terms: [
          { term: "inertia", meaning: "An object's resistance to a change in its motion" },
          { term: "friction", meaning: "The force that slows a rolling ball" },
          { term: "mass", meaning: "It measures how hard an object is to start or stop" },
          { term: "unbalanced", meaning: "The kind of force that changes how an object moves" },
        ],
        questions: [
          {
            prompt: "Which has the most inertia?",
            options: ["A bicycle", "A loaded lorry", "A football", "An empty car"],
            answer: 1,
            why: "Inertia depends on mass, and the lorry has the most.",
          },
          {
            prompt: "A book lies still on a table because",
            options: ["no forces act on it", "the forces on it are balanced", "it has no inertia", "gravity does not reach it"],
            answer: 1,
            why: "Gravity pulls down and the table pushes up equally.",
          },
          {
            prompt: "Passengers fall backwards when a bus starts suddenly because",
            options: ["their upper body tends to stay at rest", "the bus pushes them back", "air pushes them", "gravity increases"],
            answer: 0,
            why: "The feet move with the bus while the upper body stays at rest for a moment.",
          },
        ],
      },
      {
        id: "newton-second",
        chapter: "The three laws",
        title: "The second law: F = ma",
        minutes: 13,
        video: "EwGGh1dC3kQ",
        notes: `**Second law:** the force on an object equals its mass times its acceleration.

**F = ma**

Force is in newtons (N), mass in kilograms, acceleration in m/s². One newton gives 1 kg an acceleration of 1 m/s².

## What it says
- Push the same trolley twice as hard and it accelerates twice as much.
- Push a trolley of twice the mass with the same force and it accelerates half as much.

## Example
A 1,000 kg car speeds up from 0 to 20 m/s in 10 s.
- a = 20 / 10 = 2 m/s²
- F = 1,000 × 2 = 2,000 N

## Why a fielder pulls the hands back
Catching the ball over a longer time makes the acceleration smaller, so the force on the hands is smaller.`,
        terms: [
          { term: "newton", meaning: "The unit of force" },
          { term: "acceleration", meaning: "How quickly speed changes, measured in m/s²" },
          { term: "force", meaning: "Mass times acceleration" },
        ],
        questions: [
          {
            prompt: "What force gives a 5 kg mass an acceleration of 3 m/s²?",
            options: ["8 N", "15 N", "1.67 N", "2 N"],
            answer: 1,
            why: "F = 5 × 3 = 15 N.",
          },
          {
            prompt: "The same force acts on 2 kg and 4 kg. The 2 kg mass accelerates",
            options: ["half as much", "the same", "twice as much", "four times as much"],
            answer: 2,
            why: "a = F/m, so half the mass gives twice the acceleration.",
          },
          {
            prompt: "A 20 N force acts on 4 kg. The acceleration is",
            options: ["80 m/s²", "5 m/s²", "0.2 m/s²", "16 m/s²"],
            answer: 1,
            why: "a = 20 / 4 = 5 m/s².",
          },
        ],
      },
      {
        id: "newton-third",
        chapter: "The three laws",
        title: "The third law: action and reaction",
        minutes: 10,
        video: "J8mLQQZeIH8",
        notes: `**Third law:** when one object pushes a second, the second pushes back with an equal force in the opposite direction.

## The part people miss
The two forces act on **different objects**, so they do not cancel.
- You push the ground backwards. The ground pushes you forwards, and you walk.
- A rocket pushes hot gas down. The gas pushes the rocket up. This works in space too, because the rocket does not push against air.

## Equal force, different result
When a gun fires, the bullet and the gun feel the same size of force. The bullet has a tiny mass, so it shoots away. The gun has a larger mass, so it only kicks back a little. That is F = ma again.`,
        terms: [
          { term: "reaction", meaning: "The push you get back when you push something" },
          { term: "rocket", meaning: "It pushes gas down, and the gas pushes it up" },
          { term: "different", meaning: "The two forces act on objects that are this, so they do not cancel" },
        ],
        questions: [
          {
            prompt: "Action and reaction forces do not cancel because they",
            options: ["are not equal", "act on different objects", "act at different times", "act in the same direction"],
            answer: 1,
            why: "Only forces on the same object can cancel.",
          },
          {
            prompt: "A swimmer moves forward by pushing the water",
            options: ["forward", "backward", "upward", "sideways"],
            answer: 1,
            why: "The water pushes the swimmer forward in return.",
          },
          {
            prompt: "A gun recoils less than the bullet flies because the gun",
            options: ["feels a smaller force", "has more mass", "is held tightly", "has no inertia"],
            answer: 1,
            why: "The forces are equal, but more mass means less acceleration.",
          },
        ],
      },
    ],
  },
  {
    id: "physics-10-electricity",
    domain: "study",
    title: "Electricity",
    subject: "Physics",
    level: "Class 10",
    about: "Current, voltage and resistance, and how to work out what an appliance adds to the electricity bill.",
    lessons: [
      {
        id: "electricity-ohm",
        chapter: "Circuits",
        title: "Current, voltage and Ohm's law",
        minutes: 14,
        video: "EcHtn6cwNVw",
        notes: `- **Current (I)** is how much charge flows each second. Unit: ampere (A).
- **Voltage (V)**, or potential difference, is the push that makes charge flow. Unit: volt (V).
- **Resistance (R)** is how strongly something opposes the flow. Unit: ohm (Ω).

## Ohm's law
At a steady temperature, the current through a conductor is proportional to the voltage across it:

**V = IR**

A 12 V battery across a 4 Ω resistor gives I = 12 / 4 = 3 A.

## What changes resistance?
- A longer wire has more resistance.
- A thicker wire has less.
- The material matters: copper has very little, nichrome has a lot, which is why heaters use it.`,
        terms: [
          { term: "current", meaning: "How much charge flows each second" },
          { term: "voltage", meaning: "The push that makes charge flow" },
          { term: "resistance", meaning: "How strongly something opposes the flow of charge" },
          { term: "ampere", meaning: "The unit of electric current" },
          { term: "nichrome", meaning: "A metal used in heaters because it opposes the flow a lot" },
        ],
        questions: [
          {
            prompt: "A 6 V battery drives 2 A through a resistor. Its resistance is",
            options: ["12 Ω", "3 Ω", "8 Ω", "0.33 Ω"],
            answer: 1,
            why: "R = V/I = 6/2 = 3 Ω.",
          },
          {
            prompt: "Making a wire twice as long",
            options: ["halves its resistance", "doubles its resistance", "does not change it", "makes it zero"],
            answer: 1,
            why: "Resistance is proportional to length.",
          },
          {
            prompt: "The unit of electric current is the",
            options: ["volt", "ohm", "ampere", "watt"],
            answer: 2,
            why: "Current is measured in amperes. One ampere is one coulomb each second.",
          },
        ],
      },
      {
        id: "electricity-combine",
        chapter: "Circuits",
        title: "Series and parallel",
        minutes: 11,
        notes: `## In series
Resistors sit one after another, so the same current passes through each.

**R = R₁ + R₂ + R₃**

If one bulb in a series string fails, all go out.

## In parallel
Each resistor connects across the same two points, so each has the same voltage.

**1/R = 1/R₁ + 1/R₂ + 1/R₃**

The total is always **smaller than the smallest** resistor.

## Example
6 Ω and 3 Ω:
- in series: 6 + 3 = 9 Ω
- in parallel: 1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω

Homes are wired in parallel. Every appliance gets the full voltage, and each can be switched off by itself.`,
        terms: [
          { term: "series", meaning: "Resistors placed one after another" },
          { term: "parallel", meaning: "Resistors connected across the same two points" },
          { term: "resistor", meaning: "6 Ω and 3 Ω are values of this part of a circuit" },
        ],
        questions: [
          {
            prompt: "Two 10 Ω resistors in parallel make",
            options: ["20 Ω", "10 Ω", "5 Ω", "100 Ω"],
            answer: 2,
            why: "1/R = 1/10 + 1/10 = 1/5, so R = 5 Ω.",
          },
          {
            prompt: "In a series circuit, which is the same everywhere?",
            options: ["Voltage", "Current", "Resistance", "Power"],
            answer: 1,
            why: "There is only one path, so the same current flows through every part.",
          },
          {
            prompt: "Homes are wired in parallel so that",
            options: ["less wire is used", "each appliance works on its own at full voltage", "the current is the same in all", "the bill is lower"],
            answer: 1,
            why: "Each branch gets the full voltage and has its own switch.",
          },
        ],
      },
      {
        id: "electricity-power",
        chapter: "At home",
        title: "Power and your electricity bill",
        minutes: 9,
        notes: `**Power** is how fast energy is used: **P = VI**. The unit is the watt (W).

With Ohm's law you can also write P = I²R and P = V²/R.

## Units on the bill
One "unit" is one **kilowatt hour (kWh)**: 1,000 W used for 1 hour.

**Energy in kWh = power in kW × hours**

## Example
A 1,500 W geyser runs for 30 minutes a day for 30 days.
- 1.5 kW × 0.5 h × 30 = 22.5 units
- At ₹6 a unit, that is ₹135.

A 9 W LED bulb used 5 hours a day for 30 days uses only 1.35 units.`,
        terms: [
          { term: "power", meaning: "How fast energy is used" },
          { term: "watt", meaning: "The unit of P in P = VI" },
          { term: "kilowatt", meaning: "1,000 W" },
          { term: "geyser", meaning: "A machine that heats water and uses many units" },
        ],
        questions: [
          {
            prompt: "A 230 V heater draws 5 A. Its power is",
            options: ["46 W", "235 W", "1,150 W", "2,300 W"],
            answer: 2,
            why: "P = VI = 230 × 5 = 1,150 W.",
          },
          {
            prompt: "A 100 W fan runs for 10 hours. It uses",
            options: ["1 unit", "10 units", "0.1 unit", "100 units"],
            answer: 0,
            why: "0.1 kW × 10 h = 1 kWh, which is 1 unit.",
          },
          {
            prompt: "One kilowatt hour measures",
            options: ["power", "energy", "current", "voltage"],
            answer: 1,
            why: "Power × time = energy.",
          },
        ],
      },
    ],
  },
  {
    id: "chemistry-10-reactions",
    domain: "study",
    title: "Chemical reactions and equations",
    subject: "Chemistry",
    level: "Class 10",
    about: "Balance any simple equation and recognise the main types of reaction.",
    lessons: [
      {
        id: "reactions-balance",
        chapter: "Equations",
        title: "Balancing chemical equations",
        minutes: 14,
        video: "RnGu3xO2h74",
        notes: `Atoms are not made or destroyed in a chemical reaction. So each side of the equation must have the **same number of each kind of atom**.

## How to balance
Balance H₂ + O₂ → H₂O.
- Oxygen: 2 on the left, 1 on the right. Write 2 in front of H₂O.
- Now hydrogen: 2 on the left, 4 on the right. Write 2 in front of H₂.
- **2H₂ + O₂ → 2H₂O**. Count again: 4 H and 2 O on each side.

## Two rules
- Change only the numbers **in front**. Never change the small numbers in a formula: H₂O₂ is a different substance.
- Leave single elements, such as O₂, until last.

## Another one
Fe + H₂O → Fe₃O₄ + H₂ balances to **3Fe + 4H₂O → Fe₃O₄ + 4H₂**.`,
        terms: [
          { term: "atom", meaning: "It is never made or destroyed in a chemical reaction" },
          { term: "balance", meaning: "Make each side of an equation have the same number of each kind of particle" },
          { term: "equation", meaning: "H₂ + O₂ → H₂O is a chemical one" },
        ],
        questions: [
          {
            prompt: "Balance: N₂ + 3H₂ → ?NH₃",
            options: ["1", "2", "3", "6"],
            answer: 1,
            why: "2NH₃ has 2 N and 6 H, the same as the left side.",
          },
          {
            prompt: "Equations are balanced because",
            options: ["energy is lost", "atoms are conserved", "molecules are conserved", "volume is conserved"],
            answer: 1,
            why: "This is the law of conservation of mass.",
          },
          {
            prompt: "In 2Mg + O₂ → 2MgO, how many oxygen atoms are on the right?",
            options: ["1", "2", "4", "0"],
            answer: 1,
            why: "Two MgO units have one oxygen atom each.",
          },
        ],
      },
      {
        id: "reactions-types",
        chapter: "Types",
        title: "Types of reaction",
        minutes: 11,
        notes: `## Combination
Two or more substances join into one: CaO + H₂O → Ca(OH)₂. This is quicklime in water, and it gives out a lot of heat.

## Decomposition
One substance breaks up: CaCO₃ → CaO + CO₂ when heated.

## Displacement
A more reactive element takes the place of a less reactive one: Fe + CuSO₄ → FeSO₄ + Cu. An iron nail in blue copper sulphate turns brown with copper.

## Double displacement
Two compounds swap parts: Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl. White barium sulphate settles as a solid, called a **precipitate**.

## Oxidation and reduction
Gaining oxygen is **oxidation**. Losing oxygen is **reduction**. In CuO + H₂ → Cu + H₂O, copper oxide is reduced and hydrogen is oxidised, both at once. Rusting and food going rancid are slow oxidation.`,
        terms: [
          { term: "combination", meaning: "Two or more substances join into one" },
          { term: "decomposition", meaning: "One substance breaks up into others" },
          { term: "displacement", meaning: "A more reactive element takes the place of a less reactive one" },
          { term: "precipitate", meaning: "A solid that settles out of a solution" },
          { term: "oxidation", meaning: "Gaining oxygen" },
          { term: "reduction", meaning: "Losing oxygen" },
        ],
        questions: [
          {
            prompt: "Zn + CuSO₄ → ZnSO₄ + Cu is a",
            options: ["combination", "decomposition", "displacement", "double displacement"],
            answer: 2,
            why: "Zinc is more reactive, so it takes copper's place.",
          },
          {
            prompt: "In CuO + H₂ → Cu + H₂O, which is reduced?",
            options: ["H₂", "CuO", "H₂O", "Cu"],
            answer: 1,
            why: "Copper oxide loses oxygen.",
          },
          {
            prompt: "Heating limestone to give quicklime and carbon dioxide is",
            options: ["combination", "decomposition", "displacement", "neutralisation"],
            answer: 1,
            why: "One substance breaks into two.",
          },
        ],
      },
    ],
  },
  {
    id: "biology-10-life-processes",
    domain: "study",
    title: "Life processes",
    subject: "Biology",
    level: "Class 10",
    about: "How plants make food and how the heart keeps blood moving around your body.",
    lessons: [
      {
        id: "life-photosynthesis",
        chapter: "Nutrition",
        title: "Photosynthesis",
        minutes: 12,
        video: "WMgJtmjWHYg",
        notes: `Green plants make their own food from carbon dioxide and water, using light.

**6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂** (with light and chlorophyll)

## What happens
- Chlorophyll in the **chloroplasts** absorbs light energy.
- Light energy splits water into hydrogen and oxygen.
- Carbon dioxide is reduced to glucose.

## Getting the materials
- Carbon dioxide enters through tiny pores called **stomata**. Guard cells open and close them.
- Water comes up from the roots through the **xylem**.

Extra glucose is stored as **starch**. That is why a leaf that has been in sunlight turns blue-black with iodine.

Desert plants open their stomata at night to save water, and store the carbon dioxide until morning.`,
        terms: [
          { term: "chloroplast", meaning: "The part of a leaf cell that absorbs light" },
          { term: "stomata", meaning: "Tiny pores through which carbon dioxide enters a leaf" },
          { term: "xylem", meaning: "It carries water up from the roots" },
          { term: "starch", meaning: "Extra glucose is stored as this" },
        ],
        questions: [
          {
            prompt: "The oxygen given out in photosynthesis comes from",
            options: ["carbon dioxide", "water", "glucose", "air"],
            answer: 1,
            why: "Water molecules are split, and oxygen is released.",
          },
          {
            prompt: "Which cells open and close stomata?",
            options: ["Root hairs", "Guard cells", "Xylem cells", "Red blood cells"],
            answer: 1,
            why: "Guard cells swell to open the pore and shrink to close it.",
          },
          {
            prompt: "Iodine turns a leaf blue-black because of",
            options: ["glucose", "chlorophyll", "starch", "oxygen"],
            answer: 2,
            why: "Iodine is the test for starch.",
          },
        ],
      },
      {
        id: "life-heart",
        chapter: "Transport",
        title: "How blood flows through the heart",
        minutes: 13,
        video: "7XaftdE_h60",
        notes: `The human heart has **four chambers**: two atria on top, which receive blood, and two ventricles below, which pump it out.

## The route
- Blood low in oxygen returns from the body to the **right atrium**, then the **right ventricle**.
- The right ventricle pumps it to the **lungs**, where it picks up oxygen.
- It returns to the **left atrium**, then the **left ventricle**.
- The left ventricle pumps it to the whole body through the **aorta**.

Blood passes through the heart twice on each trip. This is **double circulation**.

## Details that explain a lot
- The left ventricle has the thickest wall, because it pumps the furthest.
- **Valves** stop blood flowing backwards.
- **Arteries** carry blood away from the heart. **Veins** bring it back.
- The walls between left and right keep the two kinds of blood apart, so the body gets as much oxygen as possible.`,
        terms: [
          { term: "atrium", meaning: "An upper chamber of the heart, which receives blood" },
          { term: "ventricle", meaning: "A lower chamber of the heart, which pumps blood out" },
          { term: "aorta", meaning: "The artery that carries blood from the heart to the whole body" },
          { term: "valve", meaning: "It stops blood flowing backwards" },
          { term: "vein", meaning: "It brings blood back to the heart" },
        ],
        questions: [
          {
            prompt: "Which chamber pumps blood to the whole body?",
            options: ["Right atrium", "Left atrium", "Right ventricle", "Left ventricle"],
            answer: 3,
            why: "The left ventricle pushes blood into the aorta.",
          },
          {
            prompt: "The pulmonary artery carries blood",
            options: ["low in oxygen, to the lungs", "rich in oxygen, to the lungs", "rich in oxygen, to the body", "low in oxygen, to the body"],
            answer: 0,
            why: "It leaves the right ventricle for the lungs, where blood picks up oxygen.",
          },
          {
            prompt: "Valves in the heart",
            options: ["pump blood", "add oxygen", "stop blood flowing backwards", "make red blood cells"],
            answer: 2,
            why: "They let blood through in one direction only.",
          },
        ],
      },
    ],
  },
  {
    id: "english-tenses",
    domain: "languages",
    title: "English tenses made clear",
    subject: "English",
    level: "All classes",
    about: "Choose the right tense when you speak and write, without memorising long tables.",
    lessons: [
      {
        id: "tenses-simple",
        chapter: "Simple tenses",
        title: "Past, present and future",
        minutes: 10,
        video: "faUvT7zfsyk",
        notes: `A tense tells the reader **when** something happens.

## Simple present
For habits and facts: I **walk** to school. Water **boils** at 100 °C.
With he, she, it or one name, add **s**: She **walks**.

## Simple past
For finished actions: I **walked** to school yesterday.
Many common verbs are irregular: go, **went**; buy, **bought**; teach, **taught**.

## Simple future
For what comes later: I **will walk** tomorrow.

## Questions and negatives
Use do, does or did, and then the **plain** verb.
- He goes. Does he **go**? He does not **go**.
- She went. Did she **go**? She did not **go**.

"Did she went?" is wrong, because did already shows the past.`,
        terms: [
          { term: "tense", meaning: "It tells the reader when something happens" },
          { term: "irregular", meaning: "A verb like go, went, which does not simply add -ed" },
          { term: "habit", meaning: "Something you do often, told in the simple present" },
          { term: "taught", meaning: "The past of teach" },
        ],
        questions: [
          {
            prompt: "Choose the correct sentence.",
            options: ["She walk to school.", "She walks to school.", "She walking to school.", "She do walk to school."],
            answer: 1,
            why: "With she, the simple present verb takes s.",
          },
          {
            prompt: "Did he ___ the match?",
            options: ["won", "wins", "win", "winning"],
            answer: 2,
            why: "After did, use the plain verb.",
          },
          {
            prompt: "The past tense of teach is",
            options: ["teached", "taught", "tought", "teaches"],
            answer: 1,
            why: "Teach is irregular: teach, taught, taught.",
          },
        ],
      },
      {
        id: "tenses-perfect",
        chapter: "Continuous and perfect",
        title: "I am doing, I have done, I did",
        minutes: 11,
        notes: `## Present continuous
Something happening now: I **am reading**. Use am, is or are with the -ing form.

Verbs of knowing and feeling do not usually take -ing. Say "I **know** the answer", not "I am knowing the answer".

## Present perfect
Something finished, when the result matters now or the time is not given: I **have finished** my homework.

If you name a finished time, use the simple past: I **finished** it yesterday. "I have finished it yesterday" is wrong.

## Since and for
- **since** + starting point: I have lived here since 2020.
- **for** + length of time: I have lived here for six years.

## Past perfect
The earlier of two past actions: The train **had left** before we reached the station.`,
        terms: [
          { term: "since", meaning: "The word before a starting point, as in \"... 2020\"" },
          { term: "continuous", meaning: "The tense in \"I am reading\"" },
          { term: "perfect", meaning: "The tense in \"I have finished\"" },
        ],
        questions: [
          {
            prompt: "I have studied here ___ 2022.",
            options: ["for", "since", "from", "in"],
            answer: 1,
            why: "2022 is a starting point, so use since.",
          },
          {
            prompt: "Choose the correct sentence.",
            options: ["I have seen him yesterday.", "I saw him yesterday.", "I seen him yesterday.", "I am seeing him yesterday."],
            answer: 1,
            why: "Yesterday is a finished time, so use the simple past.",
          },
          {
            prompt: "When we arrived, the film ___.",
            options: ["has started", "had started", "starts", "is starting"],
            answer: 1,
            why: "The film started before another past action.",
          },
        ],
      },
    ],
  },
  {
    id: "history-ancient-india",
    domain: "study",
    title: "Ancient India",
    subject: "History",
    level: "All classes",
    about: "The planned cities of the Indus Valley, and how the emperor Ashoka turned away from war.",
    lessons: [
      {
        id: "history-indus",
        chapter: "First cities",
        title: "The Indus Valley Civilisation",
        minutes: 14,
        video: "n7ndRwqJYDM",
        notes: `One of the world's first city civilisations grew around the Indus river. Its cities were at their height from about **2600 to 1900 BCE**.

## The cities
**Harappa** and **Mohenjo-daro** are now in Pakistan. **Dholavira** and **Lothal** are in Gujarat, and **Rakhigarhi** is in Haryana.
- Streets crossed at right angles.
- Houses used baked bricks of a standard shape.
- Covered drains ran along the streets.
- Mohenjo-daro had a large public pool, the Great Bath.

## Work and trade
People farmed wheat and barley and were among the first to grow cotton. Standard weights helped trade, which reached Mesopotamia.

## What we do not know
Their writing, found on small seals, has **not been read yet**. The cities declined after about 1900 BCE. Changes in climate and rivers are likely reasons, but scholars still debate it.`,
        terms: [
          { term: "harappa", meaning: "A great Indus city that is now in Pakistan" },
          { term: "dholavira", meaning: "An Indus city in Gujarat, besides Lothal" },
          { term: "cotton", meaning: "A crop that the Indus people were among the first to grow" },
          { term: "drain", meaning: "A covered one ran along each Indus street" },
          { term: "seal", meaning: "The small object on which Indus writing is found" },
        ],
        questions: [
          {
            prompt: "The Great Bath was found at",
            options: ["Lothal", "Mohenjo-daro", "Rakhigarhi", "Dholavira"],
            answer: 1,
            why: "It is one of the best-known buildings of Mohenjo-daro.",
          },
          {
            prompt: "What do we know about the Indus script?",
            options: ["It is an early form of Hindi", "It has not been read yet", "It was used only for poems", "It was copied from Egypt"],
            answer: 1,
            why: "No one has yet worked out how to read it.",
          },
          {
            prompt: "Which sites are in Gujarat?",
            options: ["Harappa and Lothal", "Dholavira and Lothal", "Mohenjo-daro and Harappa", "Rakhigarhi and Harappa"],
            answer: 1,
            why: "Dholavira is in Kutch, and Lothal is near Ahmedabad.",
          },
        ],
      },
      {
        id: "history-ashoka",
        chapter: "Empires",
        title: "Buddha and Ashoka",
        minutes: 14,
        video: "8Nn5uqE3C9w",
        notes: `## The Buddha
Siddhartha Gautama left a life of comfort to understand why people suffer. After his enlightenment at Bodh Gaya he taught the **Four Noble Truths** and the **Eightfold Path**, a middle way between luxury and hardship.

## Ashoka
Ashoka was the third **Maurya** emperor. He ruled from about 268 to 232 BCE, from Pataliputra, today's Patna.

After the **Kalinga war**, in what is now Odisha, he saw the deaths and suffering it had caused. He gave up wars of conquest and chose to rule by **dhamma**: kindness, honesty, and respect for all faiths.

## How we know
He had his messages carved on rocks and pillars in the languages people spoke. The lion capital from his pillar at Sarnath is now India's national emblem, and the wheel on the flag is the Ashoka Chakra.`,
        terms: [
          { term: "dhamma", meaning: "Ashoka's rule of kindness, honesty and respect for all faiths" },
          { term: "kalinga", meaning: "The war that made Ashoka give up conquest" },
          { term: "maurya", meaning: "The family of emperors to which Ashoka belonged" },
          { term: "sarnath", meaning: "The place of the pillar whose lions became India's emblem" },
        ],
        questions: [
          {
            prompt: "Which war changed Ashoka's way of ruling?",
            options: ["Panipat", "Kalinga", "Plassey", "Hydaspes"],
            answer: 1,
            why: "The suffering at Kalinga led him to give up wars of conquest.",
          },
          {
            prompt: "Ashoka belonged to which dynasty?",
            options: ["Gupta", "Chola", "Maurya", "Mughal"],
            answer: 2,
            why: "He was the grandson of Chandragupta Maurya.",
          },
          {
            prompt: "India's national emblem comes from Ashoka's pillar at",
            options: ["Sanchi", "Sarnath", "Delhi", "Vaishali"],
            answer: 1,
            why: "It is the lion capital found at Sarnath.",
          },
        ],
      },
    ],
  },
  {
    id: "computers-python",
    domain: "coding",
    title: "First steps in Python",
    subject: "Computers",
    level: "College",
    about: "Write small programs that remember things, make choices and repeat work for you.",
    lessons: [
      {
        id: "python-variables",
        chapter: "Basics",
        title: "Variables and printing",
        minutes: 13,
        video: "6nStsY-48Gw",
        notes: `Python runs your program one line at a time, from top to bottom.

## Showing something
\`print("Hello, EduNest")\`

Text goes inside quotes. It is called a **string**.

## Remembering something
A **variable** is a name for a value:

\`name = "Asha"\`
\`marks = 87\`
\`print(name, marks)\`

The = sign means "store this". It does not ask whether two things are equal. For that, use ==.

## Types matter
- "5" + "5" gives "55", because both are strings.
- 5 + 5 gives 10, because both are numbers.
- int("5") turns the string into a number.

Names can use letters, digits and _, but cannot start with a digit. marks_1 is fine; 1_marks is not.`,
        terms: [
          { term: "variable", meaning: "A name for a value" },
          { term: "string", meaning: "Text inside quotes" },
          { term: "print", meaning: "The word that shows something on the screen" },
          { term: "number", meaning: "5 + 5 gives 10 because both are this" },
        ],
        questions: [
          {
            prompt: 'What does print("2" + "3") show?',
            options: ["5", "23", "2 + 3", "An error"],
            answer: 1,
            why: "Both are strings, so + joins them.",
          },
          {
            prompt: "Which is a valid variable name?",
            options: ["2marks", "total-marks", "total_marks", "total marks"],
            answer: 2,
            why: "Names use letters, digits and _, and do not start with a digit.",
          },
          {
            prompt: "Which checks whether two values are equal?",
            options: ["=", "==", "=>", "equals"],
            answer: 1,
            why: "A single = stores a value. A double == compares.",
          },
        ],
      },
      {
        id: "python-loops",
        chapter: "Basics",
        title: "Choices and loops",
        minutes: 14,
        video: "dHANJ4l6fwA",
        notes: `## Choices
\`if marks >= 35:\`
\`    print("Pass")\`
\`else:\`
\`    print("Try again")\`

The spaces at the start of a line matter. They show which lines belong to the if.

## Repeating with for
\`for n in range(1, 6):\`
\`    print(n * 7)\`

This prints 7, 14, 21, 28 and 35. **range(1, 6)** gives 1, 2, 3, 4, 5. It stops **before** 6.

## Repeating with while
A while loop runs as long as its condition is true:

\`count = 3\`
\`while count > 0:\`
\`    print(count)\`
\`    count = count - 1\`

If you forget the last line, count never changes and the loop never ends.`,
        terms: [
          { term: "while", meaning: "This loop runs as long as its condition is true" },
          { term: "range", meaning: "It gives the numbers for a loop and stops before its last one" },
          { term: "else", meaning: "What runs when the if is not true" },
          { term: "condition", meaning: "The part that is either true or false" },
        ],
        questions: [
          {
            prompt: "range(1, 4) gives",
            options: ["1, 2, 3, 4", "1, 2, 3", "0, 1, 2, 3", "1, 4"],
            answer: 1,
            why: "The end value is not included.",
          },
          {
            prompt: "What shows which lines belong to an if?",
            options: ["Brackets", "Commas", "Spaces at the start of the line", "The word end"],
            answer: 2,
            why: "Python uses indentation.",
          },
          {
            prompt: "A while loop never ends when",
            options: ["its condition never becomes false", "it has no print", "range is missing", "the file is long"],
            answer: 0,
            why: "Something inside the loop must change the condition.",
          },
        ],
      },
    ],
  },
  {
    id: "aptitude-percentages",
    domain: "study",
    title: "Percentages for exams",
    subject: "Aptitude",
    level: "Job exams",
    about: "Fast, reliable methods for the percentage questions in bank, railway and state exams.",
    lessons: [
      {
        id: "percent-basics",
        chapter: "Percentages",
        title: "Finding a percentage quickly",
        minutes: 9,
        video: "FaDtge_vkbg",
        notes: `**Percent** means out of 100. 15% is 15/100, or 0.15.

## Build from 10% and 1%
To find 35% of 640:
- 10% is 64, so 30% is 192.
- 5% is half of 10%, which is 32.
- 192 + 32 = **224**

## Worth remembering
- 50% = 1/2, 25% = 1/4, 20% = 1/5
- 12.5% = 1/8, 33⅓% = 1/3

12.5% of 480 is 480 / 8 = 60, with no long multiplication.

## Swap it
x% of y is the same as y% of x. 16% of 25 looks awkward, but 25% of 16 is 4.`,
        terms: [
          { term: "percent", meaning: "Out of 100" },
          { term: "half", meaning: "50% written as a word" },
          { term: "quarter", meaning: "25% written as a word" },
        ],
        questions: [
          {
            prompt: "12.5% of 640 is",
            options: ["64", "80", "75", "96"],
            answer: 1,
            why: "12.5% is 1/8, and 640 / 8 = 80.",
          },
          {
            prompt: "36% of 50 is",
            options: ["18", "16", "20", "36"],
            answer: 0,
            why: "Swap it: 50% of 36 is 18.",
          },
          {
            prompt: "45 is what percent of 180?",
            options: ["20%", "25%", "30%", "45%"],
            answer: 1,
            why: "45/180 = 1/4 = 25%.",
          },
        ],
      },
      {
        id: "percent-change",
        chapter: "Percentages",
        title: "Increase, decrease and discount",
        minutes: 10,
        video: "4bVbpQ9koPk",
        notes: `## Use one multiplication
- Increase by 20%: multiply by 1.20
- Decrease by 15%: multiply by 0.85

A ₹1,200 shirt at 15% off costs 1,200 × 0.85 = **₹1,020**.

## Two changes in a row
Multiply them. Up 10%, then down 10%: 1.10 × 0.90 = 0.99. The result is a **1% fall**, not back to the start.

## Going back to the first price
A price after a 20% increase is ₹600. What was it before? Do not take 20% off 600. Divide instead: 600 / 1.20 = **₹500**.

## Percentage change
**Change ÷ original × 100**. From 80 to 100 is 20/80 = 25% up. From 100 to 80 is 20/100 = 20% down. The original is different, so the percentage is too.`,
        terms: [
          { term: "increase", meaning: "Multiply by 1.20 for this kind of 20% change" },
          { term: "decrease", meaning: "Multiply by 0.85 for this kind of 15% change" },
          { term: "original", meaning: "The number you divide by to find a percentage change" },
        ],
        questions: [
          {
            prompt: "A price rises 20%, then falls 20%. Overall it",
            options: ["does not change", "falls 4%", "rises 4%", "falls 2%"],
            answer: 1,
            why: "1.2 × 0.8 = 0.96, a fall of 4%.",
          },
          {
            prompt: "After a 25% discount, a bag costs ₹900. The marked price was",
            options: ["₹1,125", "₹1,200", "₹1,175", "₹1,000"],
            answer: 1,
            why: "900 / 0.75 = 1,200.",
          },
          {
            prompt: "Marks go from 40 to 50. The increase is",
            options: ["10%", "20%", "25%", "50%"],
            answer: 2,
            why: "10/40 = 25%.",
          },
        ],
      },
    ],
  },
];

/** With the courses that still wait for someone to read them. */
export const allCourses = [...first, ...coding, ...spoken];
export const courses = allCourses.filter((c) => c.published !== false);
