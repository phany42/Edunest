import type { CourseContent, LessonContent, Phrase, Question } from "./types";

type Row = [say: string, means: string, sound?: string];
const phrases = (lang: Phrase["lang"], rows: Row[]): Phrase[] => rows.map(([say, means, sound]) => ({ say, means, sound, lang }));
type Q = [prompt: string, options: string[], answer: number, why: string];
const ask = (rows: Q[]): Question[] => rows.map(([prompt, options, answer, why]) => ({ prompt, options, answer, why }));
const how =
  "Listen to a phrase and read what it is for. Hide it, say it aloud, then check yourself. A phrase you were not sure about comes back at the end.";

type English = { id: string; title: string; tip: string; rows: Row[]; terms: LessonContent["terms"]; questions: Q[] };
const english: English[] = [
  {
    id: "spoken-english-meeting",
    title: "Meeting someone",
    tip: "In a first talk, a short question back keeps it going: And you?",
    rows: [
      ["Hi, I'm Asha. Nice to meet you.", "Say who you are"],
      ["Nice to meet you too.", "Answer to nice to meet you"],
      ["Where are you from?", "Ask about someone's home town"],
      ["I'm from Vijayawada. And you?", "Answer, and ask the same back"],
      ["What do you do?", "Ask about someone's work or studies"],
      ["I'm in my second year of college.", "Say what you study"],
      ["Sorry, could you say that again?", "You did not hear or understand"],
      ["It was nice talking to you.", "End a talk kindly"],
    ],
    terms: [
      { term: "again", meaning: "Could you say that ...? You did not hear" },
      { term: "meet", meaning: "Nice to ... you" },
      { term: "talking", meaning: "It was nice ... to you" },
    ],
    questions: [
      ["Someone says: Nice to meet you. What do you answer?", ["Yes, I am", "Nice to meet you too", "I am fine", "Thank you, bye"], 1, "Too means you feel the same."],
      ["What do you do? asks about", ["your work or studies", "what you are doing this minute", "your health", "your plans for today"], 0, "What are you doing? is the question about this minute."],
      ["Which is right?", ["I am from Vijayawada", "I am coming from Vijayawada since birth", "I from Vijayawada", "I am of Vijayawada"], 0, "I am from ... names your home town."],
    ],
  },
  {
    id: "spoken-english-college",
    title: "In class and at college",
    tip: "Could you and May I sound more polite than Can you and I want.",
    rows: [
      ["May I come in?", "Ask to enter a room"],
      ["Could you explain that once more, please?", "Ask a teacher to repeat"],
      ["I didn't understand the last step.", "Say exactly what was unclear"],
      ["When is the assignment due?", "Ask for the last date"],
      ["Can I borrow your notes?", "Ask a friend to lend you notes"],
      ["I'll give them back tomorrow.", "Promise to return them"],
      ["I was absent yesterday because I was ill.", "Give a reason"],
      ["Shall we study together this evening?", "Suggest a plan"],
    ],
    terms: [
      { term: "borrow", meaning: "Take something for a while and give it back" },
      { term: "absent", meaning: "Not in class" },
      { term: "explain", meaning: "Make something clear" },
    ],
    questions: [
      ["You take a friend's book for two days. You", ["lend it", "borrow it", "rent it", "keep it"], 1, "You borrow. Your friend lends."],
      ["When is it due? asks for", ["the price", "the last date", "the place", "the reason"], 1, "Due means it must be given in by then."],
      ["Which is right?", ["I didn't understood", "I didn't understand", "I not understand", "I don't understood"], 1, "After didn't comes the plain form of the verb."],
    ],
  },
  {
    id: "spoken-english-phone",
    title: "On the phone",
    tip: "The other person cannot see you, so say who you are first.",
    rows: [
      ["Hello, this is Ravi speaking.", "Say who is calling"],
      ["May I speak to Ms. Rao, please?", "Ask for a person"],
      ["Could you hold on for a minute?", "Ask someone to wait"],
      ["I'm sorry, she's not available now.", "Say that someone cannot come"],
      ["Can I take a message?", "Offer to pass something on"],
      ["The line is not clear. Could you speak up?", "You cannot hear well"],
      ["I'll call you back in ten minutes.", "Promise to call again"],
      ["Thank you for calling. Goodbye.", "End the call"],
    ],
    terms: [
      { term: "message", meaning: "Can I take a ...? You will pass it on" },
      { term: "available", meaning: "Free to talk" },
      { term: "hold", meaning: "... on means wait" },
    ],
    questions: [
      ["Hold on means", ["wait", "hang up", "speak louder", "call later"], 0, "It asks the other person to stay on the line."],
      ["You cannot hear well. You ask", ["Could you speak up?", "Could you shut up?", "Could you hold up?", "Could you call up?"], 0, "Speak up means speak louder."],
      ["How do you say who you are on the phone?", ["I am Ravi here speaking", "This is Ravi speaking", "Myself Ravi", "It is me who is Ravi"], 1, "On the phone, English uses this is."],
    ],
  },
  {
    id: "spoken-english-interview",
    title: "At a job interview",
    tip: "Give one real example for each thing you say about yourself.",
    rows: [
      ["Good morning. Thank you for inviting me.", "Greet the people who ask"],
      ["I have just completed my B.Com.", "Say what you finished"],
      ["I'm good at working with numbers.", "Say one strength"],
      ["For example, I kept the accounts of our college fest.", "Prove it with an example"],
      ["I'm still learning to speak in front of a group.", "Name something you are working on"],
      ["Could you tell me more about the work?", "Ask about the job"],
      ["When can I expect to hear from you?", "Ask about the next step"],
      ["Thank you for your time.", "End the interview"],
    ],
    terms: [
      { term: "example", meaning: "It proves what you say about yourself" },
      { term: "strength", meaning: "Something you are good at" },
      { term: "interview", meaning: "The talk before you get a job" },
    ],
    questions: [
      ["Which is right?", ["I have completed my B.Com. last year", "I completed my B.Com. last year", "I am completed my B.Com.", "I have complete my B.Com."], 1, "With a finished time such as last year, use the simple past."],
      ["I'm good ___ working with numbers.", ["in", "at", "on", "with"], 1, "Good at is followed by what you do well."],
      ["What makes a strength believable?", ["Saying it twice", "A real example", "A long answer", "Speaking fast"], 1, "An example shows that you have done it."],
    ],
  },
];

// Not shown to students until a Telugu speaker has read every phrase.
const telugu: { id: string; title: string; rows: Row[] }[] = [
  {
    id: "spoken-telugu-greetings",
    title: "Greetings",
    rows: [
      ["నమస్కారం", "Hello", "namaskaram"],
      ["మీ పేరు ఏమిటి?", "What is your name?", "mee peru emiti"],
      ["నా పేరు ఆశ", "My name is Asha", "naa peru Asha"],
      ["మీరు ఎలా ఉన్నారు?", "How are you?", "meeru elaa unnaaru"],
      ["నేను బాగున్నాను", "I am well", "nenu baagunnaanu"],
      ["మీది ఏ ఊరు?", "Which town are you from?", "meedi e ooru"],
      ["ధన్యవాదాలు", "Thank you", "dhanyavaadaalu"],
      ["మళ్ళీ కలుద్దాం", "See you again", "mallee kaluddaam"],
    ],
  },
  {
    id: "spoken-telugu-shop",
    title: "At a shop",
    rows: [
      ["ఇది ఎంత?", "How much is this?", "idi enta"],
      ["ఒక కిలో ఇవ్వండి", "Please give me one kilo", "oka kilo ivvandi"],
      ["కొంచెం తగ్గించండి", "Please lower the price a little", "konchem tagginchandi"],
      ["నాకు ఇది కావాలి", "I want this", "naaku idi kaavaali"],
      ["నాకు వద్దు", "I do not want it", "naaku vaddu"],
      ["సంచి ఉందా?", "Do you have a bag?", "sanchi undaa"],
      ["చిల్లర లేదు", "I have no change", "chillara ledu"],
      ["మొత్తం ఎంత?", "How much in all?", "mottam enta"],
    ],
  },
  {
    id: "spoken-telugu-way",
    title: "Finding the way",
    rows: [
      ["బస్ స్టాండ్ ఎక్కడ ఉంది?", "Where is the bus stand?", "bus stand ekkada undi"],
      ["ఎంత దూరం?", "How far is it?", "enta dooram"],
      ["నేరుగా వెళ్ళండి", "Go straight", "nerugaa vellandi"],
      ["కుడి వైపు తిరగండి", "Turn right", "kudi vaipu tiragandi"],
      ["ఎడమ వైపు తిరగండి", "Turn left", "edama vaipu tiragandi"],
      ["ఇక్కడ ఆపండి", "Stop here", "ikkada aapandi"],
      ["ఈ బస్సు ఎక్కడికి వెళ్తుంది?", "Where does this bus go?", "ee bassu ekkadiki veltundi"],
      ["నాకు సహాయం చేయండి", "Please help me", "naaku sahaayam cheyandi"],
    ],
  },
  {
    id: "spoken-telugu-class",
    title: "At school",
    rows: [
      ["నాకు అర్థం కాలేదు", "I did not understand", "naaku artham kaaledu"],
      ["మళ్ళీ చెప్పండి", "Please say it again", "mallee cheppandi"],
      ["నెమ్మదిగా మాట్లాడండి", "Please speak slowly", "nemmadigaa maatlaadandi"],
      ["ఇది ఎలా చేయాలి?", "How is this done?", "idi elaa cheyaali"],
      ["నాకు తెలుసు", "I know", "naaku telusu"],
      ["నాకు తెలియదు", "I do not know", "naaku teliyadu"],
      ["పుస్తకం ఇవ్వండి", "Please give me the book", "pustakam ivvandi"],
      ["రేపు పరీక్ష ఉంది", "There is an exam tomorrow", "repu pareeksha undi"],
    ],
  },
];

export const spoken: CourseContent[] = [
  {
    id: "spoken-english-daily",
    domain: "languages",
    title: "Spoken English for every day",
    subject: "English",
    level: "All classes",
    about: "Phrases to hear, hide and say aloud: meeting people, college, the phone and a job interview.",
    lessons: english.map(({ id, title, tip, rows, terms, questions }) => ({
      id,
      chapter: "Everyday talk",
      title,
      minutes: 10,
      notes: `${how}\n\n**Tip:** ${tip}`,
      phrases: phrases("en-IN", rows),
      terms,
      questions: ask(questions),
    })),
  },
  {
    id: "spoken-telugu-daily",
    published: false,
    domain: "languages",
    title: "Spoken Telugu for every day",
    subject: "Telugu",
    level: "All classes",
    about: "First phrases in Telugu for greeting people, shopping, finding the way and school.",
    lessons: telugu.map(({ id, title, rows }) => ({
      id,
      chapter: "First words",
      title,
      minutes: 10,
      notes: how,
      phrases: phrases("te-IN", rows),
      terms: [],
      questions: [],
    })),
  },
];
