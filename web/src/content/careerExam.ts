import type { ExamSubject } from "../career/suggest";
import type { Question } from "./types";

type Row = [prompt: string, options: [string, string, string, string], answer: number, why: string];
const part = (subject: ExamSubject, rows: Row[]) => rows.map(([prompt, options, answer, why]) => ({ subject, prompt, options, answer, why }));

// Original questions at the level of Class 10. Run `npm run content` after a change.
export const careerExam: (Question & { subject: ExamSubject })[] = [
  ...part("Maths", [
    ["What is x if 3x − 7 = 11?", ["4", "5", "6", "18"], 2, "Add 7 to both sides to get 3x = 18, so x = 6."],
    ["The roots of x² − 9x + 20 = 0 are", ["4 and 5", "2 and 10", "−4 and −5", "1 and 20"], 0, "4 + 5 = 9 and 4 × 5 = 20."],
    ["What is the 15th term of 4, 9, 14, …?", ["69", "74", "75", "79"], 1, "4 + 14 × 5 = 74."],
    ["A right triangle has short sides 5 cm and 12 cm. How long is the longest side?", ["13 cm", "15 cm", "17 cm", "7 cm"], 0, "25 + 144 = 169, and the square root of 169 is 13."],
    ["Two dice are rolled. What is the chance that the total is 7?", ["1/12", "1/6", "7/36", "1/2"], 1, "6 of the 36 results add up to 7, and 6/36 = 1/6."],
    ["The radius of a circle doubles. Its area becomes", ["2 times as big", "3 times as big", "4 times as big", "8 times as big"], 2, "Area depends on the radius squared, and 2² = 4."],
  ]),
  ...part("Physics", [
    ["A car covers 150 km in 2.5 hours. What is its average speed?", ["50 km/h", "60 km/h", "75 km/h", "375 km/h"], 1, "150 ÷ 2.5 = 60."],
    ["A force of 20 N acts on a mass of 4 kg. What is the acceleration?", ["5 m/s²", "16 m/s²", "24 m/s²", "80 m/s²"], 0, "a = F ÷ m = 20 ÷ 4 = 5 m/s²."],
    ["A 6 Ω resistor is connected to 12 V. How much current flows?", ["0.5 A", "2 A", "18 A", "72 A"], 1, "I = V ÷ R = 12 ÷ 6 = 2 A."],
    ["A straw looks bent in a glass of water. Why?", ["Light changes direction when it leaves the water", "Water bends the straw", "The glass reflects the straw", "Light stops in water"], 0, "Light bends when it passes from water into air. This is refraction."],
    ["A stone is thrown straight up. At its highest point, its", ["speed is zero for a moment", "acceleration is zero", "mass is zero", "weight is zero"], 0, "It stops for a moment, but gravity still pulls it all the time."],
    ["Which of these changes electrical energy mostly into movement?", ["A bulb", "A heater", "A fan", "A battery"], 2, "A fan's motor turns electrical energy into movement."],
  ]),
  ...part("Chemistry", [
    ["A solution has a pH of 2. It is", ["strongly acidic", "neutral", "weakly basic", "strongly basic"], 0, "Below 7 is acidic, and 2 is far below 7."],
    ["Which of these is a chemical change?", ["Ice melting", "Sugar dissolving in water", "Paper burning", "Glass breaking"], 2, "Burning makes new substances, such as ash and carbon dioxide."],
    ["Which numbers balance __ H₂ + __ Cl₂ → __ HCl?", ["1, 1, 1", "1, 1, 2", "2, 1, 2", "2, 2, 2"], 1, "Two H atoms and two Cl atoms make 2 HCl."],
    ["An atom has 11 protons and 12 neutrons. What is its mass number?", ["1", "11", "12", "23"], 3, "The mass number is protons plus neutrons, 11 + 12."],
    ["Why is common salt a poor conductor when solid but a good one in water?", ["Its ions can move only in water", "Water is a metal", "Salt becomes a gas", "It loses its electrons to the air"], 0, "Moving ions carry the charge, and in a solid they are fixed in place."],
    ["Which gas makes limewater milky?", ["Oxygen", "Hydrogen", "Carbon dioxide", "Nitrogen"], 2, "Carbon dioxide forms white calcium carbonate in limewater."],
  ]),
  ...part("Biology", [
    ["Which part of a cell holds most of its DNA?", ["Nucleus", "Cell wall", "Vacuole", "Cell membrane"], 0, "The nucleus holds the chromosomes, which are made of DNA."],
    ["Which blood cells help to fight infection?", ["Red blood cells", "White blood cells", "Platelets", "All of them equally"], 1, "White blood cells attack germs. Red ones carry oxygen, and platelets help blood to clot."],
    ["Where does most digested food pass into the blood?", ["Mouth", "Stomach", "Small intestine", "Large intestine"], 2, "The small intestine has a large folded surface for taking in food."],
    ["In a food chain of grass, deer and tiger, the grass is the", ["producer", "first consumer", "second consumer", "decomposer"], 0, "Grass makes its own food from sunlight."],
    ["A tall pea plant (Tt) is crossed with a short one (tt). About how many young plants are short?", ["None", "A quarter", "Half", "All"], 2, "Half of the young plants get t from both parents."],
    ["What does insulin do?", ["Lowers the sugar in blood", "Raises body temperature", "Breaks down fat in food", "Carries oxygen"], 0, "Insulin helps cells to take sugar out of the blood."],
  ]),
  ...part("Commerce", [
    ["A shop buys a bag for ₹400 and sells it for ₹500. What is the profit as a percent of the cost?", ["20%", "25%", "80%", "100%"], 1, "The profit is ₹100, and 100 ÷ 400 = 25%."],
    ["₹10,000 earns simple interest of 8% a year. How much interest comes in 2 years?", ["₹800", "₹1,600", "₹1,664", "₹16,000"], 1, "8% of 10,000 is 800 a year, so 1,600 in 2 years."],
    ["More people want tomatoes, but the supply stays the same. The price usually", ["rises", "falls", "stays the same", "becomes zero"], 0, "Buyers compete for the same amount, so sellers can ask for more."],
    ["Which of these is an asset of a business?", ["A loan it must repay", "Rent it owes", "Its delivery van", "Wages it has not paid yet"], 2, "An asset is something the business owns. The others are things it owes."],
    ["When most prices rise over a year, it is called", ["inflation", "a budget", "a dividend", "an audit"], 0, "Inflation means that the same money buys less than before."],
    ["Income is ₹30,000 and spending is ₹27,000. What part of the income is saved?", ["3%", "9%", "10%", "90%"], 2, "₹3,000 is saved, and 3,000 ÷ 30,000 = 10%."],
  ]),
  ...part("Social", [
    ["What are the three branches of government in India?", ["Legislature, executive and judiciary", "Army, navy and air force", "Centre, state and village", "President, governor and mayor"], 0, "One makes laws, one carries them out and one judges by them."],
    ["Who elects the members of the Lok Sabha?", ["The President", "Adult citizens", "The state assemblies", "The Supreme Court"], 1, "Every citizen aged 18 or older can vote for a member."],
    ["On a map with a scale of 1 cm to 5 km, two towns are 7 cm apart. How far apart are they?", ["12 km", "30 km", "35 km", "75 km"], 2, "7 × 5 km = 35 km."],
    ["Why did the Dandi March of 1930 take place?", ["To protest against the salt tax", "To open a port", "To elect a leader", "To end the First World War"], 0, "Gandhi walked to the sea and made salt, against the British salt law."],
    ["Which winds bring most of India's rain?", ["Trade winds from the desert", "South-west monsoon winds", "Winds from the North Pole", "Land breezes at night"], 1, "They pick up water over the sea and drop it over India from June to September."],
    ["A newspaper reports a claim. What is the best first step before you believe it?", ["Share it quickly", "Check where the claim comes from", "Count its likes", "Look at the picture only"], 1, "A claim is only as good as its source."],
  ]),
];
