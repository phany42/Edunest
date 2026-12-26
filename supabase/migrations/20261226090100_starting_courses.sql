-- Made by web/scripts/content-sql.ts from web/src/content/courses.ts. Do not edit by hand.

insert into public.courses (id, title, subject, level, about, position, published) values
    ('maths-10-quadratics', 'Quadratic equations', 'Maths', 'Class 10', 'Recognise a quadratic equation, solve it by factorising or by formula, and tell how many answers it has.', 0, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('quadratics-what', 'maths-10-quadratics', 'Getting started', 'What makes an equation quadratic', 8, null, 'A quadratic equation can be written as **ax² + bx + c = 0**, where a is not 0. The highest power of x is 2.

## Spotting one
- 2x² − 5x + 3 = 0 is quadratic: a = 2, b = −5, c = 3.
- x² = 16 is quadratic, because it is the same as x² − 16 = 0. Here b = 0.
- 3x + 7 = 0 is not quadratic. There is no x² term.

## Roots
A **root** is a value of x that makes the equation true. For x² − 5x + 6 = 0, try x = 2: 4 − 10 + 6 = 0. So 2 is a root. Try x = 3: 9 − 15 + 6 = 0. So 3 is a root too.

A quadratic equation has at most two real roots.

## Always simplify first
(x + 1)² = x² + 4 looks quadratic. Expand it: x² + 2x + 1 = x² + 4. The x² terms cancel, leaving 2x = 3. It is not quadratic after all.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('quadratics-what', 0, 'Which of these is a quadratic equation?', array['x³ + 2x = 0', '4x − 9 = 0', 'x² − 3x = 10', '1/x = 5'], 2, 'Its highest power of x is 2, and it can be written as x² − 3x − 10 = 0.'),
    ('quadratics-what', 1, 'In 5x² − 7 = 0, what is b?', array['5', '−7', '0', '7'], 2, 'There is no x term, so b = 0.'),
    ('quadratics-what', 2, 'Which value is a root of x² − 7x + 12 = 0?', array['2', '3', '5', '6'], 1, '9 − 21 + 12 = 0, so x = 3 works. The other root is 4.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('quadratics-factorise', 'maths-10-quadratics', 'Solving', 'Solving by factorising', 14, '7Fx8eyl6cgU', 'If two numbers multiply to 0, at least one of them is 0. Factorising uses this fact.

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
Put each root back into the first equation. It takes a few seconds and catches sign mistakes.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('quadratics-factorise', 0, 'The roots of x² − 9x + 20 = 0 are', array['4 and 5', '−4 and −5', '2 and 10', '−2 and −10'], 0, '−4 and −5 add to −9 and multiply to 20, so (x − 4)(x − 5) = 0.'),
    ('quadratics-factorise', 1, 'To factorise 3x² + 10x + 8, which pair splits the middle term?', array['8 and 2', '5 and 5', '6 and 4', '12 and 2'], 2, 'The pair must add to 10 and multiply to 3 × 8 = 24. That is 6 and 4.'),
    ('quadratics-factorise', 2, 'If (2x − 3)(x + 4) = 0, then x is', array['3 or −4', '3/2 or −4', '−3/2 or 4', '2/3 or 4'], 1, '2x − 3 = 0 gives x = 3/2, and x + 4 = 0 gives x = −4.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('quadratics-formula', 'maths-10-quadratics', 'Solving', 'The quadratic formula and the discriminant', 12, null, 'Some quadratics do not factorise neatly. The formula always works:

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

For x² + 2x + 5 = 0, D = 4 − 20 = −16. There are no real roots, so you can stop there.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('quadratics-formula', 0, 'The discriminant of 2x² − 4x + 2 = 0 is', array['0', '8', '32', '−16'], 0, 'D = (−4)² − 4 × 2 × 2 = 16 − 16 = 0.'),
    ('quadratics-formula', 1, 'If D is less than 0, the equation has', array['two equal roots', 'one root', 'two different real roots', 'no real roots'], 3, 'A negative number has no real square root.'),
    ('quadratics-formula', 2, 'For which value of k does x² + kx + 9 = 0 have equal roots?', array['3', '6', '9', '36'], 1, 'Equal roots need k² − 36 = 0, so k = 6 or k = −6.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('maths-10-progressions', 'Arithmetic progressions', 'Maths', 'Class 10', 'Find any term of a steady number pattern and add hundreds of terms in one line.', 1, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('ap-nth-term', 'maths-10-progressions', 'Patterns', 'The nth term', 13, 'Pllop3NAZ6g', 'In an **arithmetic progression (AP)** you add the same number each time. That number is the **common difference, d**. The first term is **a**.

3, 7, 11, 15, … is an AP with a = 3 and d = 4.

## Jumping to any term
To reach the 2nd term you add d once. To reach the 10th you add d nine times. So:

**aₙ = a + (n − 1)d**

The 20th term of 3, 7, 11, … is 3 + 19 × 4 = 79.

## Is a number in the AP?
Is 100 in 3, 7, 11, …? Set 3 + (n − 1) × 4 = 100. Then n − 1 = 24.25. That is not a whole number, so 100 is not in the AP.

d can be negative. In 20, 17, 14, … d = −3.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('ap-nth-term', 0, 'The common difference of 10, 6, 2, −2, … is', array['4', '−4', '6', '2'], 1, '6 − 10 = −4, and every step is the same.'),
    ('ap-nth-term', 1, 'The 15th term of 2, 5, 8, … is', array['42', '44', '45', '47'], 1, '2 + 14 × 3 = 44.'),
    ('ap-nth-term', 2, 'Which term of 7, 13, 19, … is 67?', array['10th', '11th', '12th', '9th'], 1, '7 + (n − 1) × 6 = 67 gives n − 1 = 10, so n = 11.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('ap-sum', 'maths-10-progressions', 'Adding up', 'The sum of n terms', 11, null, 'To add 1 + 2 + 3 + … + 100, pair the ends: 1 + 100 = 101, 2 + 99 = 101, and so on. There are 50 pairs, so the sum is 50 × 101 = 5050.

The same idea gives a formula for every AP:

**Sₙ = n/2 × (2a + (n − 1)d)**

If you already know the last term l, it is shorter: **Sₙ = n/2 × (a + l)**.

## Example
Add the first 12 terms of 5, 8, 11, …
- a = 5, d = 3, n = 12
- S = 12/2 × (10 + 11 × 3) = 6 × 43 = 258

## In real life
You save ₹100 in the first month and ₹50 more each month after that. In 12 months you save 6 × (200 + 550) = ₹4,500.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('ap-sum', 0, 'The sum of the first 20 natural numbers is', array['190', '200', '210', '420'], 2, '20/2 × (1 + 20) = 210.'),
    ('ap-sum', 1, 'The sum of the first 10 terms of 2, 4, 6, … is', array['100', '110', '120', '90'], 1, '10/2 × (4 + 9 × 2) = 5 × 22 = 110.'),
    ('ap-sum', 2, 'An AP has first term 4, last term 40 and 10 terms. Its sum is', array['220', '440', '200', '176'], 0, '10/2 × (4 + 40) = 220.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('maths-10-trigonometry', 'Introduction to trigonometry', 'Maths', 'Class 10', 'Use the sides of a right triangle to find heights and distances you cannot measure.', 2, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('trig-ratios', 'maths-10-trigonometry', 'Ratios', 'Sine, cosine and tangent', 15, 'F21S9Wpi0y8', 'Take a right triangle and pick one of the smaller angles, A.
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

The ratios depend only on the angle. A bigger triangle with the same angles gives the same values.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('trig-ratios', 0, 'In a right triangle with sides 5, 12 and 13, sin of the angle opposite 5 is', array['5/12', '12/13', '5/13', '13/5'], 2, 'Opposite is 5 and the hypotenuse is 13.'),
    ('trig-ratios', 1, 'tan A is equal to', array['cos A / sin A', 'sin A / cos A', 'sin A × cos A', '1 / sin A'], 1, '(opposite/hypotenuse) ÷ (adjacent/hypotenuse) = opposite/adjacent.'),
    ('trig-ratios', 2, 'Can sin A be greater than 1 in a right triangle?', array['Yes, for large triangles', 'Yes, for angles over 45°', 'No, the hypotenuse is the longest side', 'Only when A = 60°'], 2, 'The opposite side is always shorter than the hypotenuse.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('trig-heights', 'maths-10-trigonometry', 'Using it', 'Heights and distances', 12, null, 'The values to remember:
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

Draw the triangle first. Then ask which two sides are involved. That tells you the ratio to use.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('trig-heights', 0, 'tan 45° equals', array['0', '1/2', '1', '√3'], 2, 'In a 45° right triangle the two shorter sides are equal.'),
    ('trig-heights', 1, 'A pole''s shadow is as long as the pole. The Sun''s angle of elevation is', array['30°', '45°', '60°', '90°'], 1, 'Height ÷ shadow = 1, and tan 45° = 1.'),
    ('trig-heights', 2, 'A 10 m ladder makes 60° with the ground. How high does it reach?', array['5 m', '5√3 m', '10√3 m', '10/√3 m'], 1, 'sin 60° = h/10, so h = 10 × √3/2 = 5√3 m.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('physics-9-motion-laws', 'Newton''s laws of motion', 'Physics', 'Class 9', 'Why seat belts matter, why a loaded lorry is slow to start, and how a rocket pushes itself up.', 3, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('newton-first', 'physics-9-motion-laws', 'The three laws', 'The first law and inertia', 12, '5-ZFOhHQS68', '**First law:** an object stays at rest, or keeps moving in a straight line at the same speed, unless an unbalanced force acts on it.

## Inertia
Inertia is an object''s resistance to a change in its motion. **Mass measures inertia.** A cricket ball is harder to stop than a tennis ball at the same speed.

## Around you
- A bus brakes suddenly and you lean forward. Your body keeps moving. The seat belt supplies the force that stops you.
- You shake a branch and mangoes fall. The branch moves, but the fruit tends to stay where it was.

## Why does a rolling ball stop?
It seems to break the law, but friction is an unbalanced force. With less friction, as on ice, it rolls much further.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('newton-first', 0, 'Which has the most inertia?', array['A bicycle', 'A loaded lorry', 'A football', 'An empty car'], 1, 'Inertia depends on mass, and the lorry has the most.'),
    ('newton-first', 1, 'A book lies still on a table because', array['no forces act on it', 'the forces on it are balanced', 'it has no inertia', 'gravity does not reach it'], 1, 'Gravity pulls down and the table pushes up equally.'),
    ('newton-first', 2, 'Passengers fall backwards when a bus starts suddenly because', array['their upper body tends to stay at rest', 'the bus pushes them back', 'air pushes them', 'gravity increases'], 0, 'The feet move with the bus while the upper body stays at rest for a moment.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('newton-second', 'physics-9-motion-laws', 'The three laws', 'The second law: F = ma', 13, 'EwGGh1dC3kQ', '**Second law:** the force on an object equals its mass times its acceleration.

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
Catching the ball over a longer time makes the acceleration smaller, so the force on the hands is smaller.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('newton-second', 0, 'What force gives a 5 kg mass an acceleration of 3 m/s²?', array['8 N', '15 N', '1.67 N', '2 N'], 1, 'F = 5 × 3 = 15 N.'),
    ('newton-second', 1, 'The same force acts on 2 kg and 4 kg. The 2 kg mass accelerates', array['half as much', 'the same', 'twice as much', 'four times as much'], 2, 'a = F/m, so half the mass gives twice the acceleration.'),
    ('newton-second', 2, 'A 20 N force acts on 4 kg. The acceleration is', array['80 m/s²', '5 m/s²', '0.2 m/s²', '16 m/s²'], 1, 'a = 20 / 4 = 5 m/s².');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('newton-third', 'physics-9-motion-laws', 'The three laws', 'The third law: action and reaction', 10, 'J8mLQQZeIH8', '**Third law:** when one object pushes a second, the second pushes back with an equal force in the opposite direction.

## The part people miss
The two forces act on **different objects**, so they do not cancel.
- You push the ground backwards. The ground pushes you forwards, and you walk.
- A rocket pushes hot gas down. The gas pushes the rocket up. This works in space too, because the rocket does not push against air.

## Equal force, different result
When a gun fires, the bullet and the gun feel the same size of force. The bullet has a tiny mass, so it shoots away. The gun has a larger mass, so it only kicks back a little. That is F = ma again.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('newton-third', 0, 'Action and reaction forces do not cancel because they', array['are not equal', 'act on different objects', 'act at different times', 'act in the same direction'], 1, 'Only forces on the same object can cancel.'),
    ('newton-third', 1, 'A swimmer moves forward by pushing the water', array['forward', 'backward', 'upward', 'sideways'], 1, 'The water pushes the swimmer forward in return.'),
    ('newton-third', 2, 'A gun recoils less than the bullet flies because the gun', array['feels a smaller force', 'has more mass', 'is held tightly', 'has no inertia'], 1, 'The forces are equal, but more mass means less acceleration.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('physics-10-electricity', 'Electricity', 'Physics', 'Class 10', 'Current, voltage and resistance, and how to work out what an appliance adds to the electricity bill.', 4, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('electricity-ohm', 'physics-10-electricity', 'Circuits', 'Current, voltage and Ohm''s law', 14, 'EcHtn6cwNVw', '- **Current (I)** is how much charge flows each second. Unit: ampere (A).
- **Voltage (V)**, or potential difference, is the push that makes charge flow. Unit: volt (V).
- **Resistance (R)** is how strongly something opposes the flow. Unit: ohm (Ω).

## Ohm''s law
At a steady temperature, the current through a conductor is proportional to the voltage across it:

**V = IR**

A 12 V battery across a 4 Ω resistor gives I = 12 / 4 = 3 A.

## What changes resistance?
- A longer wire has more resistance.
- A thicker wire has less.
- The material matters: copper has very little, nichrome has a lot, which is why heaters use it.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('electricity-ohm', 0, 'A 6 V battery drives 2 A through a resistor. Its resistance is', array['12 Ω', '3 Ω', '8 Ω', '0.33 Ω'], 1, 'R = V/I = 6/2 = 3 Ω.'),
    ('electricity-ohm', 1, 'Making a wire twice as long', array['halves its resistance', 'doubles its resistance', 'does not change it', 'makes it zero'], 1, 'Resistance is proportional to length.'),
    ('electricity-ohm', 2, 'The unit of electric current is the', array['volt', 'ohm', 'ampere', 'watt'], 2, 'Current is measured in amperes. One ampere is one coulomb each second.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('electricity-combine', 'physics-10-electricity', 'Circuits', 'Series and parallel', 11, null, '## In series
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

Homes are wired in parallel. Every appliance gets the full voltage, and each can be switched off by itself.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('electricity-combine', 0, 'Two 10 Ω resistors in parallel make', array['20 Ω', '10 Ω', '5 Ω', '100 Ω'], 2, '1/R = 1/10 + 1/10 = 1/5, so R = 5 Ω.'),
    ('electricity-combine', 1, 'In a series circuit, which is the same everywhere?', array['Voltage', 'Current', 'Resistance', 'Power'], 1, 'There is only one path, so the same current flows through every part.'),
    ('electricity-combine', 2, 'Homes are wired in parallel so that', array['less wire is used', 'each appliance works on its own at full voltage', 'the current is the same in all', 'the bill is lower'], 1, 'Each branch gets the full voltage and has its own switch.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('electricity-power', 'physics-10-electricity', 'At home', 'Power and your electricity bill', 9, null, '**Power** is how fast energy is used: **P = VI**. The unit is the watt (W).

With Ohm''s law you can also write P = I²R and P = V²/R.

## Units on the bill
One "unit" is one **kilowatt hour (kWh)**: 1,000 W used for 1 hour.

**Energy in kWh = power in kW × hours**

## Example
A 1,500 W geyser runs for 30 minutes a day for 30 days.
- 1.5 kW × 0.5 h × 30 = 22.5 units
- At ₹6 a unit, that is ₹135.

A 9 W LED bulb used 5 hours a day for 30 days uses only 1.35 units.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('electricity-power', 0, 'A 230 V heater draws 5 A. Its power is', array['46 W', '235 W', '1,150 W', '2,300 W'], 2, 'P = VI = 230 × 5 = 1,150 W.'),
    ('electricity-power', 1, 'A 100 W fan runs for 10 hours. It uses', array['1 unit', '10 units', '0.1 unit', '100 units'], 0, '0.1 kW × 10 h = 1 kWh, which is 1 unit.'),
    ('electricity-power', 2, 'One kilowatt hour measures', array['power', 'energy', 'current', 'voltage'], 1, 'Power × time = energy.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('chemistry-10-reactions', 'Chemical reactions and equations', 'Chemistry', 'Class 10', 'Balance any simple equation and recognise the main types of reaction.', 5, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('reactions-balance', 'chemistry-10-reactions', 'Equations', 'Balancing chemical equations', 14, 'RnGu3xO2h74', 'Atoms are not made or destroyed in a chemical reaction. So each side of the equation must have the **same number of each kind of atom**.

## How to balance
Balance H₂ + O₂ → H₂O.
- Oxygen: 2 on the left, 1 on the right. Write 2 in front of H₂O.
- Now hydrogen: 2 on the left, 4 on the right. Write 2 in front of H₂.
- **2H₂ + O₂ → 2H₂O**. Count again: 4 H and 2 O on each side.

## Two rules
- Change only the numbers **in front**. Never change the small numbers in a formula: H₂O₂ is a different substance.
- Leave single elements, such as O₂, until last.

## Another one
Fe + H₂O → Fe₃O₄ + H₂ balances to **3Fe + 4H₂O → Fe₃O₄ + 4H₂**.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('reactions-balance', 0, 'Balance: N₂ + 3H₂ → ?NH₃', array['1', '2', '3', '6'], 1, '2NH₃ has 2 N and 6 H, the same as the left side.'),
    ('reactions-balance', 1, 'Equations are balanced because', array['energy is lost', 'atoms are conserved', 'molecules are conserved', 'volume is conserved'], 1, 'This is the law of conservation of mass.'),
    ('reactions-balance', 2, 'In 2Mg + O₂ → 2MgO, how many oxygen atoms are on the right?', array['1', '2', '4', '0'], 1, 'Two MgO units have one oxygen atom each.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('reactions-types', 'chemistry-10-reactions', 'Types', 'Types of reaction', 11, null, '## Combination
Two or more substances join into one: CaO + H₂O → Ca(OH)₂. This is quicklime in water, and it gives out a lot of heat.

## Decomposition
One substance breaks up: CaCO₃ → CaO + CO₂ when heated.

## Displacement
A more reactive element takes the place of a less reactive one: Fe + CuSO₄ → FeSO₄ + Cu. An iron nail in blue copper sulphate turns brown with copper.

## Double displacement
Two compounds swap parts: Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl. White barium sulphate settles as a solid, called a **precipitate**.

## Oxidation and reduction
Gaining oxygen is **oxidation**. Losing oxygen is **reduction**. In CuO + H₂ → Cu + H₂O, copper oxide is reduced and hydrogen is oxidised, both at once. Rusting and food going rancid are slow oxidation.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('reactions-types', 0, 'Zn + CuSO₄ → ZnSO₄ + Cu is a', array['combination', 'decomposition', 'displacement', 'double displacement'], 2, 'Zinc is more reactive, so it takes copper''s place.'),
    ('reactions-types', 1, 'In CuO + H₂ → Cu + H₂O, which is reduced?', array['H₂', 'CuO', 'H₂O', 'Cu'], 1, 'Copper oxide loses oxygen.'),
    ('reactions-types', 2, 'Heating limestone to give quicklime and carbon dioxide is', array['combination', 'decomposition', 'displacement', 'neutralisation'], 1, 'One substance breaks into two.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('biology-10-life-processes', 'Life processes', 'Biology', 'Class 10', 'How plants make food and how the heart keeps blood moving around your body.', 6, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('life-photosynthesis', 'biology-10-life-processes', 'Nutrition', 'Photosynthesis', 12, 'WMgJtmjWHYg', 'Green plants make their own food from carbon dioxide and water, using light.

**6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂** (with light and chlorophyll)

## What happens
- Chlorophyll in the **chloroplasts** absorbs light energy.
- Light energy splits water into hydrogen and oxygen.
- Carbon dioxide is reduced to glucose.

## Getting the materials
- Carbon dioxide enters through tiny pores called **stomata**. Guard cells open and close them.
- Water comes up from the roots through the **xylem**.

Extra glucose is stored as **starch**. That is why a leaf that has been in sunlight turns blue-black with iodine.

Desert plants open their stomata at night to save water, and store the carbon dioxide until morning.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('life-photosynthesis', 0, 'The oxygen given out in photosynthesis comes from', array['carbon dioxide', 'water', 'glucose', 'air'], 1, 'Water molecules are split, and oxygen is released.'),
    ('life-photosynthesis', 1, 'Which cells open and close stomata?', array['Root hairs', 'Guard cells', 'Xylem cells', 'Red blood cells'], 1, 'Guard cells swell to open the pore and shrink to close it.'),
    ('life-photosynthesis', 2, 'Iodine turns a leaf blue-black because of', array['glucose', 'chlorophyll', 'starch', 'oxygen'], 2, 'Iodine is the test for starch.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('life-heart', 'biology-10-life-processes', 'Transport', 'How blood flows through the heart', 13, '7XaftdE_h60', 'The human heart has **four chambers**: two atria on top, which receive blood, and two ventricles below, which pump it out.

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
- The walls between left and right keep the two kinds of blood apart, so the body gets as much oxygen as possible.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('life-heart', 0, 'Which chamber pumps blood to the whole body?', array['Right atrium', 'Left atrium', 'Right ventricle', 'Left ventricle'], 3, 'The left ventricle pushes blood into the aorta.'),
    ('life-heart', 1, 'The pulmonary artery carries blood', array['low in oxygen, to the lungs', 'rich in oxygen, to the lungs', 'rich in oxygen, to the body', 'low in oxygen, to the body'], 0, 'It leaves the right ventricle for the lungs, where blood picks up oxygen.'),
    ('life-heart', 2, 'Valves in the heart', array['pump blood', 'add oxygen', 'stop blood flowing backwards', 'make red blood cells'], 2, 'They let blood through in one direction only.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('english-tenses', 'English tenses made clear', 'English', 'All classes', 'Choose the right tense when you speak and write, without memorising long tables.', 7, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('tenses-simple', 'english-tenses', 'Simple tenses', 'Past, present and future', 10, 'faUvT7zfsyk', 'A tense tells the reader **when** something happens.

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

"Did she went?" is wrong, because did already shows the past.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('tenses-simple', 0, 'Choose the correct sentence.', array['She walk to school.', 'She walks to school.', 'She walking to school.', 'She do walk to school.'], 1, 'With she, the simple present verb takes s.'),
    ('tenses-simple', 1, 'Did he ___ the match?', array['won', 'wins', 'win', 'winning'], 2, 'After did, use the plain verb.'),
    ('tenses-simple', 2, 'The past tense of teach is', array['teached', 'taught', 'tought', 'teaches'], 1, 'Teach is irregular: teach, taught, taught.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('tenses-perfect', 'english-tenses', 'Continuous and perfect', 'I am doing, I have done, I did', 11, null, '## Present continuous
Something happening now: I **am reading**. Use am, is or are with the -ing form.

Verbs of knowing and feeling do not usually take -ing. Say "I **know** the answer", not "I am knowing the answer".

## Present perfect
Something finished, when the result matters now or the time is not given: I **have finished** my homework.

If you name a finished time, use the simple past: I **finished** it yesterday. "I have finished it yesterday" is wrong.

## Since and for
- **since** + starting point: I have lived here since 2020.
- **for** + length of time: I have lived here for six years.

## Past perfect
The earlier of two past actions: The train **had left** before we reached the station.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('tenses-perfect', 0, 'I have studied here ___ 2022.', array['for', 'since', 'from', 'in'], 1, '2022 is a starting point, so use since.'),
    ('tenses-perfect', 1, 'Choose the correct sentence.', array['I have seen him yesterday.', 'I saw him yesterday.', 'I seen him yesterday.', 'I am seeing him yesterday.'], 1, 'Yesterday is a finished time, so use the simple past.'),
    ('tenses-perfect', 2, 'When we arrived, the film ___.', array['has started', 'had started', 'starts', 'is starting'], 1, 'The film started before another past action.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('history-ancient-india', 'Ancient India', 'History', 'All classes', 'The planned cities of the Indus Valley, and how the emperor Ashoka turned away from war.', 8, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('history-indus', 'history-ancient-india', 'First cities', 'The Indus Valley Civilisation', 14, 'n7ndRwqJYDM', 'One of the world''s first city civilisations grew around the Indus river. Its cities were at their height from about **2600 to 1900 BCE**.

## The cities
**Harappa** and **Mohenjo-daro** are now in Pakistan. **Dholavira** and **Lothal** are in Gujarat, and **Rakhigarhi** is in Haryana.
- Streets crossed at right angles.
- Houses used baked bricks of a standard shape.
- Covered drains ran along the streets.
- Mohenjo-daro had a large public pool, the Great Bath.

## Work and trade
People farmed wheat and barley and were among the first to grow cotton. Standard weights helped trade, which reached Mesopotamia.

## What we do not know
Their writing, found on small seals, has **not been read yet**. The cities declined after about 1900 BCE. Changes in climate and rivers are likely reasons, but scholars still debate it.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('history-indus', 0, 'The Great Bath was found at', array['Lothal', 'Mohenjo-daro', 'Rakhigarhi', 'Dholavira'], 1, 'It is one of the best-known buildings of Mohenjo-daro.'),
    ('history-indus', 1, 'What do we know about the Indus script?', array['It is an early form of Hindi', 'It has not been read yet', 'It was used only for poems', 'It was copied from Egypt'], 1, 'No one has yet worked out how to read it.'),
    ('history-indus', 2, 'Which sites are in Gujarat?', array['Harappa and Lothal', 'Dholavira and Lothal', 'Mohenjo-daro and Harappa', 'Rakhigarhi and Harappa'], 1, 'Dholavira is in Kutch, and Lothal is near Ahmedabad.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('history-ashoka', 'history-ancient-india', 'Empires', 'Buddha and Ashoka', 14, '8Nn5uqE3C9w', '## The Buddha
Siddhartha Gautama left a life of comfort to understand why people suffer. After his enlightenment at Bodh Gaya he taught the **Four Noble Truths** and the **Eightfold Path**, a middle way between luxury and hardship.

## Ashoka
Ashoka was the third **Maurya** emperor. He ruled from about 268 to 232 BCE, from Pataliputra, today''s Patna.

After the **Kalinga war**, in what is now Odisha, he saw the deaths and suffering it had caused. He gave up wars of conquest and chose to rule by **dhamma**: kindness, honesty, and respect for all faiths.

## How we know
He had his messages carved on rocks and pillars in the languages people spoke. The lion capital from his pillar at Sarnath is now India''s national emblem, and the wheel on the flag is the Ashoka Chakra.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('history-ashoka', 0, 'Which war changed Ashoka''s way of ruling?', array['Panipat', 'Kalinga', 'Plassey', 'Hydaspes'], 1, 'The suffering at Kalinga led him to give up wars of conquest.'),
    ('history-ashoka', 1, 'Ashoka belonged to which dynasty?', array['Gupta', 'Chola', 'Maurya', 'Mughal'], 2, 'He was the grandson of Chandragupta Maurya.'),
    ('history-ashoka', 2, 'India''s national emblem comes from Ashoka''s pillar at', array['Sanchi', 'Sarnath', 'Delhi', 'Vaishali'], 1, 'It is the lion capital found at Sarnath.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('computers-python', 'First steps in Python', 'Computers', 'College', 'Write small programs that remember things, make choices and repeat work for you.', 9, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('python-variables', 'computers-python', 'Basics', 'Variables and printing', 13, '6nStsY-48Gw', 'Python runs your program one line at a time, from top to bottom.

## Showing something
`print("Hello, EduNest")`

Text goes inside quotes. It is called a **string**.

## Remembering something
A **variable** is a name for a value:

`name = "Asha"`
`marks = 87`
`print(name, marks)`

The = sign means "store this". It does not ask whether two things are equal. For that, use ==.

## Types matter
- "5" + "5" gives "55", because both are strings.
- 5 + 5 gives 10, because both are numbers.
- int("5") turns the string into a number.

Names can use letters, digits and _, but cannot start with a digit. marks_1 is fine; 1_marks is not.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('python-variables', 0, 'What does print("2" + "3") show?', array['5', '23', '2 + 3', 'An error'], 1, 'Both are strings, so + joins them.'),
    ('python-variables', 1, 'Which is a valid variable name?', array['2marks', 'total-marks', 'total_marks', 'total marks'], 2, 'Names use letters, digits and _, and do not start with a digit.'),
    ('python-variables', 2, 'Which checks whether two values are equal?', array['=', '==', '=>', 'equals'], 1, 'A single = stores a value. A double == compares.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('python-loops', 'computers-python', 'Basics', 'Choices and loops', 14, 'dHANJ4l6fwA', '## Choices
`if marks >= 35:`
`    print("Pass")`
`else:`
`    print("Try again")`

The spaces at the start of a line matter. They show which lines belong to the if.

## Repeating with for
`for n in range(1, 6):`
`    print(n * 7)`

This prints 7, 14, 21, 28 and 35. **range(1, 6)** gives 1, 2, 3, 4, 5. It stops **before** 6.

## Repeating with while
A while loop runs as long as its condition is true:

`count = 3`
`while count > 0:`
`    print(count)`
`    count = count - 1`

If you forget the last line, count never changes and the loop never ends.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('python-loops', 0, 'range(1, 4) gives', array['1, 2, 3, 4', '1, 2, 3', '0, 1, 2, 3', '1, 4'], 1, 'The end value is not included.'),
    ('python-loops', 1, 'What shows which lines belong to an if?', array['Brackets', 'Commas', 'Spaces at the start of the line', 'The word end'], 2, 'Python uses indentation.'),
    ('python-loops', 2, 'A while loop never ends when', array['its condition never becomes false', 'it has no print', 'range is missing', 'the file is long'], 0, 'Something inside the loop must change the condition.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('aptitude-percentages', 'Percentages for exams', 'Aptitude', 'Job exams', 'Fast, reliable methods for the percentage questions in bank, railway and state exams.', 10, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('percent-basics', 'aptitude-percentages', 'Percentages', 'Finding a percentage quickly', 9, 'FaDtge_vkbg', '**Percent** means out of 100. 15% is 15/100, or 0.15.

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
x% of y is the same as y% of x. 16% of 25 looks awkward, but 25% of 16 is 4.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('percent-basics', 0, '12.5% of 640 is', array['64', '80', '75', '96'], 1, '12.5% is 1/8, and 640 / 8 = 80.'),
    ('percent-basics', 1, '36% of 50 is', array['18', '16', '20', '36'], 0, 'Swap it: 50% of 36 is 18.'),
    ('percent-basics', 2, '45 is what percent of 180?', array['20%', '25%', '30%', '45%'], 1, '45/180 = 1/4 = 25%.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('percent-change', 'aptitude-percentages', 'Percentages', 'Increase, decrease and discount', 10, '4bVbpQ9koPk', '## Use one multiplication
- Increase by 20%: multiply by 1.20
- Decrease by 15%: multiply by 0.85

A ₹1,200 shirt at 15% off costs 1,200 × 0.85 = **₹1,020**.

## Two changes in a row
Multiply them. Up 10%, then down 10%: 1.10 × 0.90 = 0.99. The result is a **1% fall**, not back to the start.

## Going back to the first price
A price after a 20% increase is ₹600. What was it before? Do not take 20% off 600. Divide instead: 600 / 1.20 = **₹500**.

## Percentage change
**Change ÷ original × 100**. From 80 to 100 is 20/80 = 25% up. From 100 to 80 is 20/100 = 20% down. The original is different, so the percentage is too.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('percent-change', 0, 'A price rises 20%, then falls 20%. Overall it', array['does not change', 'falls 4%', 'rises 4%', 'falls 2%'], 1, '1.2 × 0.8 = 0.96, a fall of 4%.'),
    ('percent-change', 1, 'After a 25% discount, a bag costs ₹900. The marked price was', array['₹1,125', '₹1,200', '₹1,175', '₹1,000'], 1, '900 / 0.75 = 1,200.'),
    ('percent-change', 2, 'Marks go from 40 to 50. The increase is', array['10%', '20%', '25%', '50%'], 2, '10/40 = 25%.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('coding-c-first-steps', 'First steps in C', 'Computers', 'College', 'Write, compile and run small C programs, from the first line of output to functions and arrays.', 11, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('c-hello', 'coding-c-first-steps', 'Basics', 'Your first program', 12, null, 'A computer cannot run C directly. A **compiler**, such as gcc, first turns your file into a program.

## The smallest useful program
`#include <stdio.h>`
``
`int main(void) {`
`    printf("Hello, EduNest\n");`
`    return 0;`
`}`

- **#include <stdio.h>** brings in printf.
- Every program starts at **main**.
- **\n** moves to a new line.
- Each statement ends with a semicolon.

## Compile and run
Save it as hello.c, then type:

`gcc hello.c -o hello`
`./hello`

## Showing a value
`int marks = 87;`
`printf("Marks: %d\n", marks);`

This prints **Marks: 87**. The %d is a place for a whole number.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('c-hello', 0, 'Where does a C program start?', array['At the first line', 'At main', 'At printf', 'At return'], 1, 'Whatever else is in the file, running begins at main.'),
    ('c-hello', 1, 'int marks = 87; What does printf("Marks: %d\n", marks) print?', array['Marks: %d', 'Marks: marks', 'Marks: 87', '87'], 2, '%d is replaced by the whole number that follows.'),
    ('c-hello', 2, 'What does gcc do?', array['Edits the file', 'Turns the file into a program', 'Shows the output', 'Finds the file'], 1, 'It is a compiler.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('c-numbers', 'coding-c-first-steps', 'Basics', 'Numbers that surprise you', 13, null, 'Every variable in C has a **type** that you write down.

`int age = 16;`
`double height = 1.62;`
`char grade = ''A'';`

## Dividing whole numbers
`printf("%d\n", 7 / 2);`
`printf("%.1f\n", 7 / 2.0);`

The first line prints **3**, not 3.5. When both sides are int, C throws the part after the point away. The second prints **3.5**, because 2.0 is a double.

## The remainder
**%** gives what is left over. 17 % 5 is 2, because 5 × 3 = 15.

- n % 2 is 0 for an even number.
- n % 10 is the last digit.

## Changing a variable
`int n = 5;`
`n = n + 3;`

Now n is 8. The right side is worked out first, and then stored.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('c-numbers', 0, 'What does printf("%d\n", 7 / 2) print?', array['3', '3.5', '4', '1'], 0, 'Both numbers are int, so the part after the point is thrown away.'),
    ('c-numbers', 1, 'What is 17 % 5 in C?', array['3', '2', '0.85', '12'], 1, '5 goes into 17 three times, and 2 is left.'),
    ('c-numbers', 2, 'int n = 5; n = n + 3; What is n now?', array['5', '3', '8', '53'], 2, '5 + 3 is worked out first, and then stored in n.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('c-choices', 'coding-c-first-steps', 'Control', 'Choices and loops', 14, null, '## if and else
`int marks = 87;`
`if (marks > 90) {`
`    printf("A\n");`
`} else if (marks > 75) {`
`    printf("B\n");`
`} else {`
`    printf("C\n");`
`}`

This prints **B**. C tries each condition from the top and stops at the first that is true.

Use **==** to compare. A single = stores a value, and gcc lets you write it by mistake.

## Repeating with for
`for (int i = 1; i <= 5; i++) {`
`    printf("%d ", i * 7);`
`}`

This prints 7 14 21 28 35. The three parts say where to **start**, when to **go on**, and what to **change** each time.

## Adding up
`int sum = 0;`
`for (int i = 1; i <= 10; i++) {`
`    sum = sum + i;`
`}`

At the end, sum is 55. Set it to 0 first. C does not do that for you.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('c-choices', 0, 'marks is 87. What does the first program print?', array['A', 'B', 'C', 'A and B'], 1, '87 is not more than 90, but it is more than 75.'),
    ('c-choices', 1, 'How often does for (int i = 0; i < 4; i++) repeat its lines?', array['3 times', '4 times', '5 times', 'It never stops'], 1, 'For i = 0, 1, 2 and 3.'),
    ('c-choices', 2, 'Why must sum start at 0?', array['C does not set it for you', 'printf needs it', 'for changes it to 1', 'It makes the loop faster'], 0, 'Without it, sum starts with whatever was in that place in memory.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('c-functions-arrays', 'coding-c-first-steps', 'Building blocks', 'Functions and arrays', 15, null, '## A function of your own
`#include <stdio.h>`
``
`int square(int n) {`
`    return n * n;`
`}`
``
`int main(void) {`
`    printf("%d\n", square(6));`
`    return 0;`
`}`

This prints **36**. The word before the name is the type that comes back. **return** gives the answer.

## Many values under one name
`int days[3] = {30, 45, 60};`
`int total = 0;`
`for (int i = 0; i < 3; i++) {`
`    total = total + days[i];`
`}`
`printf("%d %d %d\n", days[0], days[2], total);`

This prints **30 60 135**. Counting starts at 0, so the last of three is days[2].

C does **not** stop you at days[3]. It reads whatever lies there, and the program may crash or give nonsense. Checking the limit is your job.

## Text
`char name[] = "Asha";`
`printf("%s %c\n", name, name[0]);`

This prints **Asha A**. Text is an array of characters with a hidden zero at the end, so this one takes 5 places.', 3);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('c-functions-arrays', 0, 'int days[3] = {30, 45, 60}; What is days[2]?', array['30', '45', '60', 'An error'], 2, 'Counting starts at 0, so 2 is the third value.'),
    ('c-functions-arrays', 1, 'What does square(6) give?', array['12', '36', '66', '6'], 1, 'It returns 6 * 6.'),
    ('c-functions-arrays', 2, 'How many places does char name[] = "Asha" take?', array['1', '4', '5', '6'], 2, 'Four letters and a hidden zero that marks the end.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('coding-java-first-steps', 'First steps in Java', 'Computers', 'College', 'From printing a line to your own class, with the mistakes that beginners meet.', 12, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('java-hello', 'coding-java-first-steps', 'Basics', 'Your first class', 12, null, 'In Java, all code lives inside a **class**. The file has the same name as the class: Main.java.

`public class Main {`
`    public static void main(String[] args) {`
`        String name = "Asha";`
`        int marks = 87;`
`        System.out.println(name + " got " + marks);`
`    }`
`}`

This prints **Asha got 87**.

## Compile and run
`javac Main.java`
`java Main`

javac makes a file of **bytecode**. The java command runs that on any computer that has Java.

## Joining text and numbers
- "2" + 3 gives 23, because one side is text.
- 2 + 3 gives 5.
- "Total: " + 2 + 3 gives Total: 23. Java goes from left to right.
- "Total: " + (2 + 3) gives Total: 5.', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('java-hello', 0, 'What does "Total: " + 2 + 3 give?', array['Total: 5', 'Total: 23', 'Total: 2 3', 'An error'], 1, 'From left to right, the text takes in 2 and then 3.'),
    ('java-hello', 1, 'A public class is called Main. What must the file be called?', array['main.txt', 'Main.java', 'java.Main', 'Any name'], 1, 'The file has the name of the class, with the same capital letter.'),
    ('java-hello', 2, 'Which command turns the file into bytecode?', array['java', 'javac', 'run', 'print'], 1, 'The c stands for compiler.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('java-loops', 'coding-java-first-steps', 'Basics', 'Choices and loops', 13, null, '## Whole numbers divide to whole numbers
7 / 2 is **3**. 7 / 2.0 is **3.5**, because one side has a point.

## if and else
`int marks = 87;`
`if (marks >= 35) {`
`    System.out.println("Pass");`
`} else {`
`    System.out.println("Try again");`
`}`

## Repeating with for
`for (int i = 1; i <= 3; i++) {`
`    System.out.println("Row " + i);`
`}`

This prints Row 1, Row 2 and Row 3.

## Repeating with while
Use while when you do not know how many times:

`int n = 20;`
`while (n > 3) {`
`    n = n / 2;`
`}`
`System.out.println(n);`

n goes 20, 10, 5, 2. Then 2 > 3 is false, so it prints **2**.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('java-loops', 0, 'What does the while program print?', array['3', '2', '5', '20'], 1, '20, 10, 5, 2. It stops when n is no longer more than 3.'),
    ('java-loops', 1, 'What is 7 / 2 in Java?', array['3', '3.5', '4', 'An error'], 0, 'Two whole numbers give a whole number.'),
    ('java-loops', 2, 'for (int i = 1; i <= 3; i++) runs its lines', array['2 times', '3 times', '4 times', 'for ever'], 1, 'For i = 1, 2 and 3.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('java-text-lists', 'coding-java-first-steps', 'Working with data', 'Text, arrays and lists', 14, null, '## Comparing text
`String a = "Asha";`
`String b = new String("Asha");`
`System.out.println(a == b);`
`System.out.println(a.equals(b));`

This prints **false**, then **true**. For text, == asks whether both are the same object. **equals** asks whether the letters are the same, and that is what you nearly always want.

- a.length() is 4.
- a.charAt(0) is A.

## Arrays have a fixed size
`int[] marks = {45, 80, 62};`
`int best = marks[0];`
`for (int m : marks) {`
`    if (m > best) {`
`        best = m;`
`    }`
`}`
`System.out.println(best);`

This prints **80**. Asking for marks[3] stops the program with ArrayIndexOutOfBoundsException, because the last place is 2.

## Lists can grow
`ArrayList<String> names = new ArrayList<>();`
`names.add("Asha");`
`names.add("Ravi");`
`System.out.println(names.size() + " " + names.get(1));`

This prints **2 Ravi**. Put import java.util.ArrayList; at the top of the file.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('java-text-lists', 0, 'How do you ask whether two texts have the same letters?', array['a == b', 'a = b', 'a.equals(b)', 'a.same(b)'], 2, '== asks whether both are the same object.'),
    ('java-text-lists', 1, 'int[] marks = {45, 80, 62}; What happens with marks[3]?', array['It gives 62', 'It gives 0', 'The program stops with an exception', 'It adds a place'], 2, 'The places are 0, 1 and 2.'),
    ('java-text-lists', 2, 'names holds "Asha" and "Ravi". What is names.get(1)?', array['Asha', 'Ravi', '2', 'An error'], 1, 'Counting starts at 0.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('java-objects', 'coding-java-first-steps', 'Working with data', 'A class of your own', 15, null, 'A class describes a kind of thing. An **object** is one of them.

`class Student {`
`    String name;`
`    int marks;`
``
`    Student(String name, int marks) {`
`        this.name = name;`
`        this.marks = marks;`
`    }`
``
`    boolean passed() {`
`        return marks >= 35;`
`    }`
`}`

- **name** and **marks** are fields. Each student has their own.
- The part with the name of the class is the **constructor**. It runs when an object is made.
- **passed** is a method. It works with the fields of that one student.

## Using it
`Student s = new Student("Ravi", 30);`
`System.out.println(s.name + " " + s.passed());`

This prints **Ravi false**, because 30 is less than 35.

**this.name** is the field, and name alone is what was passed in. Without this., the field would stay empty.', 3);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('java-objects', 0, 'What does the last program print?', array['Ravi true', 'Ravi false', 'Ravi 30', 'false'], 1, '30 >= 35 is false.'),
    ('java-objects', 1, 'When does the constructor run?', array['When the program ends', 'When an object is made with new', 'When a field is read', 'Never by itself'], 1, 'new Student(...) calls it.'),
    ('java-objects', 2, 'What is this.name?', array['The field of this object', 'The name of the class', 'The value passed in', 'A new variable'], 0, 'this means the object itself.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('spoken-english-daily', 'Spoken English for every day', 'English', 'All classes', 'Phrases to hear, hide and say aloud: meeting people, college, the phone and a job interview.', 13, true);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-english-meeting', 'spoken-english-daily', 'Everyday talk', 'Meeting someone', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.

**Tip:** In a first talk, a short question back keeps it going: And you?', 0);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('spoken-english-meeting', 0, 'Someone says: Nice to meet you. What do you answer?', array['Yes, I am', 'Nice to meet you too', 'I am fine', 'Thank you, bye'], 1, 'Too means you feel the same.'),
    ('spoken-english-meeting', 1, 'What do you do? asks about', array['your work or studies', 'what you are doing this minute', 'your health', 'your plans for today'], 0, 'What are you doing? is the question about this minute.'),
    ('spoken-english-meeting', 2, 'Which is right?', array['I am from Vijayawada', 'I am coming from Vijayawada since birth', 'I from Vijayawada', 'I am of Vijayawada'], 0, 'I am from ... names your home town.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-english-college', 'spoken-english-daily', 'Everyday talk', 'In class and at college', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.

**Tip:** Could you and May I sound more polite than Can you and I want.', 1);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('spoken-english-college', 0, 'You take a friend''s book for two days. You', array['lend it', 'borrow it', 'rent it', 'keep it'], 1, 'You borrow. Your friend lends.'),
    ('spoken-english-college', 1, 'When is it due? asks for', array['the price', 'the last date', 'the place', 'the reason'], 1, 'Due means it must be given in by then.'),
    ('spoken-english-college', 2, 'Which is right?', array['I didn''t understood', 'I didn''t understand', 'I not understand', 'I don''t understood'], 1, 'After didn''t comes the plain form of the verb.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-english-phone', 'spoken-english-daily', 'Everyday talk', 'On the phone', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.

**Tip:** The other person cannot see you, so say who you are first.', 2);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('spoken-english-phone', 0, 'Hold on means', array['wait', 'hang up', 'speak louder', 'call later'], 0, 'It asks the other person to stay on the line.'),
    ('spoken-english-phone', 1, 'You cannot hear well. You ask', array['Could you speak up?', 'Could you shut up?', 'Could you hold up?', 'Could you call up?'], 0, 'Speak up means speak louder.'),
    ('spoken-english-phone', 2, 'How do you say who you are on the phone?', array['I am Ravi here speaking', 'This is Ravi speaking', 'Myself Ravi', 'It is me who is Ravi'], 1, 'On the phone, English uses this is.');
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-english-interview', 'spoken-english-daily', 'Everyday talk', 'At a job interview', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.

**Tip:** Give one real example for each thing you say about yourself.', 3);
insert into public.questions (lesson_id, position, prompt, options, answer, why) values
    ('spoken-english-interview', 0, 'Which is right?', array['I have completed my B.Com. last year', 'I completed my B.Com. last year', 'I am completed my B.Com.', 'I have complete my B.Com.'], 1, 'With a finished time such as last year, use the simple past.'),
    ('spoken-english-interview', 1, 'I''m good ___ working with numbers.', array['in', 'at', 'on', 'with'], 1, 'Good at is followed by what you do well.'),
    ('spoken-english-interview', 2, 'What makes a strength believable?', array['Saying it twice', 'A real example', 'A long answer', 'Speaking fast'], 1, 'An example shows that you have done it.');
insert into public.courses (id, title, subject, level, about, position, published) values
    ('spoken-telugu-daily', 'Spoken Telugu for every day', 'Telugu', 'All classes', 'First phrases in Telugu for greeting people, shopping, finding the way and school.', 14, false);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-telugu-greetings', 'spoken-telugu-daily', 'First words', 'Greetings', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.', 0);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-telugu-shop', 'spoken-telugu-daily', 'First words', 'At a shop', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.', 1);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-telugu-way', 'spoken-telugu-daily', 'First words', 'Finding the way', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.', 2);
insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values
    ('spoken-telugu-class', 'spoken-telugu-daily', 'First words', 'At school', 10, null, 'Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.', 3);
