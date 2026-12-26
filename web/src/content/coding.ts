import type { CourseContent, LessonContent, Question } from "./types";

/** A program inside notes. Written as it is, so \n stays \n. */
const code = (text: TemplateStringsArray) =>
  text.raw[0]
    .trim()
    .split("\n")
    .map((line) => `\`${line}\``)
    .join("\n");

type Q = [prompt: string, options: string[], answer: number, why: string];
const ask = (rows: Q[]): Question[] => rows.map(([prompt, options, answer, why]) => ({ prompt, options, answer, why }));
const terms = (list: Record<string, string>): LessonContent["terms"] => Object.entries(list).map(([term, meaning]) => ({ term, meaning }));

// Every program here was compiled and run with gcc 13 or Java 21, and every answer is what it really printed.
export const coding: CourseContent[] = [
  {
    id: "coding-c-first-steps",
    domain: "coding",
    title: "First steps in C",
    subject: "Computers",
    level: "College",
    about: "Write, compile and run small C programs, from the first line of output to functions and arrays.",
    lessons: [
      {
        id: "c-hello",
        chapter: "Basics",
        title: "Your first program",
        minutes: 12,
        notes: `A computer cannot run C directly. A **compiler**, such as gcc, first turns your file into a program.

## The smallest useful program
${code`
#include <stdio.h>

int main(void) {
    printf("Hello, EduNest\n");
    return 0;
}
`}

- **#include <stdio.h>** brings in printf.
- Every program starts at **main**.
- **\\n** moves to a new line.
- Each statement ends with a semicolon.

## Compile and run
Save it as hello.c, then type:

${code`
gcc hello.c -o hello
./hello
`}

## Showing a value
${code`
int marks = 87;
printf("Marks: %d\n", marks);
`}

This prints **Marks: 87**. The %d is a place for a whole number.`,
        terms: terms({
          compiler: "It turns your file into a program that can run",
          semicolon: "The mark at the end of each statement",
          main: "The function where every C program starts",
        }),
        questions: ask([
          ["Where does a C program start?", ["At the first line", "At main", "At printf", "At return"], 1, "Whatever else is in the file, running begins at main."],
          ['int marks = 87; What does printf("Marks: %d\\n", marks) print?', ["Marks: %d", "Marks: marks", "Marks: 87", "87"], 2, "%d is replaced by the whole number that follows."],
          ["What does gcc do?", ["Edits the file", "Turns the file into a program", "Shows the output", "Finds the file"], 1, "It is a compiler."],
        ]),
      },
      {
        id: "c-numbers",
        chapter: "Basics",
        title: "Numbers that surprise you",
        minutes: 13,
        notes: `Every variable in C has a **type** that you write down.

${code`
int age = 16;
double height = 1.62;
char grade = 'A';
`}

## Dividing whole numbers
${code`
printf("%d\n", 7 / 2);
printf("%.1f\n", 7 / 2.0);
`}

The first line prints **3**, not 3.5. When both sides are int, C throws the part after the point away. The second prints **3.5**, because 2.0 is a double.

## The remainder
**%** gives what is left over. 17 % 5 is 2, because 5 × 3 = 15.

- n % 2 is 0 for an even number.
- n % 10 is the last digit.

## Changing a variable
${code`
int n = 5;
n = n + 3;
`}

Now n is 8. The right side is worked out first, and then stored.`,
        terms: terms({
          integer: "A whole number, which C calls int",
          double: "The type for numbers with a point",
          remainder: "What the % sign gives",
          type: "What you write before the name of a new variable",
        }),
        questions: ask([
          ['What does printf("%d\\n", 7 / 2) print?', ["3", "3.5", "4", "1"], 0, "Both numbers are int, so the part after the point is thrown away."],
          ["What is 17 % 5 in C?", ["3", "2", "0.85", "12"], 1, "5 goes into 17 three times, and 2 is left."],
          ["int n = 5; n = n + 3; What is n now?", ["5", "3", "8", "53"], 2, "5 + 3 is worked out first, and then stored in n."],
        ]),
      },
      {
        id: "c-choices",
        chapter: "Control",
        title: "Choices and loops",
        minutes: 14,
        notes: `## if and else
${code`
int marks = 87;
if (marks > 90) {
    printf("A\n");
} else if (marks > 75) {
    printf("B\n");
} else {
    printf("C\n");
}
`}

This prints **B**. C tries each condition from the top and stops at the first that is true.

Use **==** to compare. A single = stores a value, and gcc lets you write it by mistake.

## Repeating with for
${code`
for (int i = 1; i <= 5; i++) {
    printf("%d ", i * 7);
}
`}

This prints 7 14 21 28 35. The three parts say where to **start**, when to **go on**, and what to **change** each time.

## Adding up
${code`
int sum = 0;
for (int i = 1; i <= 10; i++) {
    sum = sum + i;
}
`}

At the end, sum is 55. Set it to 0 first. C does not do that for you.`,
        terms: terms({
          loop: "It repeats the same lines",
          condition: "The part in brackets that is either true or false",
          compare: "What == does with two values",
        }),
        questions: ask([
          ["marks is 87. What does the first program print?", ["A", "B", "C", "A and B"], 1, "87 is not more than 90, but it is more than 75."],
          ["How often does for (int i = 0; i < 4; i++) repeat its lines?", ["3 times", "4 times", "5 times", "It never stops"], 1, "For i = 0, 1, 2 and 3."],
          ["Why must sum start at 0?", ["C does not set it for you", "printf needs it", "for changes it to 1", "It makes the loop faster"], 0, "Without it, sum starts with whatever was in that place in memory."],
        ]),
      },
      {
        id: "c-functions-arrays",
        chapter: "Building blocks",
        title: "Functions and arrays",
        minutes: 15,
        notes: `## A function of your own
${code`
#include <stdio.h>

int square(int n) {
    return n * n;
}

int main(void) {
    printf("%d\n", square(6));
    return 0;
}
`}

This prints **36**. The word before the name is the type that comes back. **return** gives the answer.

## Many values under one name
${code`
int days[3] = {30, 45, 60};
int total = 0;
for (int i = 0; i < 3; i++) {
    total = total + days[i];
}
printf("%d %d %d\n", days[0], days[2], total);
`}

This prints **30 60 135**. Counting starts at 0, so the last of three is days[2].

C does **not** stop you at days[3]. It reads whatever lies there, and the program may crash or give nonsense. Checking the limit is your job.

## Text
${code`
char name[] = "Asha";
printf("%s %c\n", name, name[0]);
`}

This prints **Asha A**. Text is an array of characters with a hidden zero at the end, so this one takes 5 places.`,
        terms: terms({
          function: "Lines with a name that can give an answer back",
          array: "Many values of one type under one name",
          return: "The word that gives the answer of a function",
        }),
        questions: ask([
          ["int days[3] = {30, 45, 60}; What is days[2]?", ["30", "45", "60", "An error"], 2, "Counting starts at 0, so 2 is the third value."],
          ["What does square(6) give?", ["12", "36", "66", "6"], 1, "It returns 6 * 6."],
          ['How many places does char name[] = "Asha" take?', ["1", "4", "5", "6"], 2, "Four letters and a hidden zero that marks the end."],
        ]),
      },
    ],
  },
  {
    id: "coding-java-first-steps",
    domain: "coding",
    title: "First steps in Java",
    subject: "Computers",
    level: "College",
    about: "From printing a line to your own class, with the mistakes that beginners meet.",
    lessons: [
      {
        id: "java-hello",
        chapter: "Basics",
        title: "Your first class",
        minutes: 12,
        notes: `In Java, all code lives inside a **class**. The file has the same name as the class: Main.java.

${code`
public class Main {
    public static void main(String[] args) {
        String name = "Asha";
        int marks = 87;
        System.out.println(name + " got " + marks);
    }
}
`}

This prints **Asha got 87**.

## Compile and run
${code`
javac Main.java
java Main
`}

javac makes a file of **bytecode**. The java command runs that on any computer that has Java.

## Joining text and numbers
- "2" + 3 gives 23, because one side is text.
- 2 + 3 gives 5.
- "Total: " + 2 + 3 gives Total: 23. Java goes from left to right.
- "Total: " + (2 + 3) gives Total: 5.`,
        terms: terms({
          class: "In Java, all code lives inside one",
          bytecode: "What javac makes from your file",
          string: "Java's word for text",
        }),
        questions: ask([
          ['What does "Total: " + 2 + 3 give?', ["Total: 5", "Total: 23", "Total: 2 3", "An error"], 1, "From left to right, the text takes in 2 and then 3."],
          ["A public class is called Main. What must the file be called?", ["main.txt", "Main.java", "java.Main", "Any name"], 1, "The file has the name of the class, with the same capital letter."],
          ["Which command turns the file into bytecode?", ["java", "javac", "run", "print"], 1, "The c stands for compiler."],
        ]),
      },
      {
        id: "java-loops",
        chapter: "Basics",
        title: "Choices and loops",
        minutes: 13,
        notes: `## Whole numbers divide to whole numbers
7 / 2 is **3**. 7 / 2.0 is **3.5**, because one side has a point.

## if and else
${code`
int marks = 87;
if (marks >= 35) {
    System.out.println("Pass");
} else {
    System.out.println("Try again");
}
`}

## Repeating with for
${code`
for (int i = 1; i <= 3; i++) {
    System.out.println("Row " + i);
}
`}

This prints Row 1, Row 2 and Row 3.

## Repeating with while
Use while when you do not know how many times:

${code`
int n = 20;
while (n > 3) {
    n = n / 2;
}
System.out.println(n);
`}

n goes 20, 10, 5, 2. Then 2 > 3 is false, so it prints **2**.`,
        terms: terms({
          while: "The loop for when you do not know how many times",
          else: "What runs when the if is false",
          divide: "What the / sign does",
        }),
        questions: ask([
          ["What does the while program print?", ["3", "2", "5", "20"], 1, "20, 10, 5, 2. It stops when n is no longer more than 3."],
          ["What is 7 / 2 in Java?", ["3", "3.5", "4", "An error"], 0, "Two whole numbers give a whole number."],
          ["for (int i = 1; i <= 3; i++) runs its lines", ["2 times", "3 times", "4 times", "for ever"], 1, "For i = 1, 2 and 3."],
        ]),
      },
      {
        id: "java-text-lists",
        chapter: "Working with data",
        title: "Text, arrays and lists",
        minutes: 14,
        notes: `## Comparing text
${code`
String a = "Asha";
String b = new String("Asha");
System.out.println(a == b);
System.out.println(a.equals(b));
`}

This prints **false**, then **true**. For text, == asks whether both are the same object. **equals** asks whether the letters are the same, and that is what you nearly always want.

- a.length() is 4.
- a.charAt(0) is A.

## Arrays have a fixed size
${code`
int[] marks = {45, 80, 62};
int best = marks[0];
for (int m : marks) {
    if (m > best) {
        best = m;
    }
}
System.out.println(best);
`}

This prints **80**. Asking for marks[3] stops the program with ArrayIndexOutOfBoundsException, because the last place is 2.

## Lists can grow
${code`
ArrayList<String> names = new ArrayList<>();
names.add("Asha");
names.add("Ravi");
System.out.println(names.size() + " " + names.get(1));
`}

This prints **2 Ravi**. Put import java.util.ArrayList; at the top of the file.`,
        terms: terms({
          equals: "It asks whether two texts have the same letters",
          length: "How many letters a text has",
          index: "The number of a place in an array, which starts at 0",
        }),
        questions: ask([
          ["How do you ask whether two texts have the same letters?", ["a == b", "a = b", "a.equals(b)", "a.same(b)"], 2, "== asks whether both are the same object."],
          ["int[] marks = {45, 80, 62}; What happens with marks[3]?", ["It gives 62", "It gives 0", "The program stops with an exception", "It adds a place"], 2, "The places are 0, 1 and 2."],
          ['names holds "Asha" and "Ravi". What is names.get(1)?', ["Asha", "Ravi", "2", "An error"], 1, "Counting starts at 0."],
        ]),
      },
      {
        id: "java-objects",
        chapter: "Working with data",
        title: "A class of your own",
        minutes: 15,
        notes: `A class describes a kind of thing. An **object** is one of them.

${code`
class Student {
    String name;
    int marks;

    Student(String name, int marks) {
        this.name = name;
        this.marks = marks;
    }

    boolean passed() {
        return marks >= 35;
    }
}
`}

- **name** and **marks** are fields. Each student has their own.
- The part with the name of the class is the **constructor**. It runs when an object is made.
- **passed** is a method. It works with the fields of that one student.

## Using it
${code`
Student s = new Student("Ravi", 30);
System.out.println(s.name + " " + s.passed());
`}

This prints **Ravi false**, because 30 is less than 35.

**this.name** is the field, and name alone is what was passed in. Without this., the field would stay empty.`,
        terms: terms({
          object: "One thing made from a class",
          constructor: "It runs when an object is made",
          method: "A function that belongs to a class",
          field: "A value that each object keeps for itself",
        }),
        questions: ask([
          ["What does the last program print?", ["Ravi true", "Ravi false", "Ravi 30", "false"], 1, "30 >= 35 is false."],
          ["When does the constructor run?", ["When the program ends", "When an object is made with new", "When a field is read", "Never by itself"], 1, "new Student(...) calls it."],
          ["What is this.name?", ["The field of this object", "The name of the class", "The value passed in", "A new variable"], 0, "this means the object itself."],
        ]),
      },
    ],
  },
];
