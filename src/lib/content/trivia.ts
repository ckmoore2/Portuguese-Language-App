/**
 * Every question rests on an entry in facts.ts and shows that entry's source after the answer.
 * If a fact changes there, change its questions here.
 */
export interface TriviaQuestion {
  factId: string;
  question: string;
  answer: string;
  wrong: readonly [string, string, string];
}

export const TRIVIA: readonly TriviaQuestion[] = [
  { factId: "nif", question: "A bank asks for your NIF. What do they want?", answer: "Your tax number", wrong: ["Your health service number", "Your passport number", "Your proof of address"] },
  { factId: "nif", question: "What does the government charge for a NIF application?", answer: "Nothing", wrong: ["€10", "€50", "€100"] },
  { factId: "emergency", question: "Which number do you dial in an emergency?", answer: "112", wrong: ["911", "999", "808"] },
  { factId: "emergency", question: "When do you call SNS 24?", answer: "For health advice that isn't an emergency", wrong: ["To report a crime", "To renew a visa", "To book a train"] },
  { factId: "couvert", question: "Bread you didn't ask for lands on your table, and you don't touch it. What do you owe for it?", answer: "Nothing", wrong: ["Half price", "Full price", "A cover charge per person"] },
  { factId: "deposit", question: "What is the most a landlord can ask for as a security deposit?", answer: "Two months' rent", wrong: ["One month's rent", "Four months' rent", "Six months' rent"] },
  { factId: "t_numbers", question: "A listing says T2. What does it have?", answer: "Two bedrooms and a living room", wrong: ["Two rooms in total", "Two bathrooms", "Two floors"] },
  { factId: "t_numbers", question: "What is a T0?", answer: "A studio", wrong: ["A ground-floor apartment", "A parking space", "A shared room"] },
  { factId: "discrimination", question: "What does Law 93/2017 ban?", answer: "Discrimination based on race, color, nationality or origin", wrong: ["Short-term rentals", "Smoking in cafés", "Cash payments over a set amount"] },
  { factId: "mocambo", question: "Which Lisbon neighborhood was once called Mocambo?", answer: "Madragoa", wrong: ["Alfama", "Belém", "Chiado"] },
  { factId: "african_lisbon_tour", question: "Naky Gaglo started the African Lisbon Tour. Where is he from originally?", answer: "Togo", wrong: ["Cape Verde", "Angola", "Senegal"] },
  { factId: "navegante", question: "On a Lisbon transit card, what is zapping?", answer: "Pay-as-you-go credit", wrong: ["A monthly pass", "A fine", "A student discount"] },
  { factId: "andante", question: "You change metro lines in Porto. What do you do with your Andante card?", answer: "Validate it again", wrong: ["Nothing until you leave", "Buy a new one", "Show it to the driver"] },
  { factId: "beer_words", question: "You want a small draft beer in Porto. What do you ask for?", answer: "Um fino", wrong: ["Uma imperial", "Uma torrada", "Um galão"] },
  { factId: "beer_words", question: "And in Lisbon, what is a small draft beer called?", answer: "Uma imperial", wrong: ["Um fino", "Uma meia de leite", "Um moscatel"] },
  { factId: "choco", question: "In Setúbal you order choco frito. What arrives?", answer: "Fried cuttlefish", wrong: ["Fried chocolate dough", "Fried chicken", "Fried cod"] },
];
