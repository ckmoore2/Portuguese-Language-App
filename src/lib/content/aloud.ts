import { findLesson, type Example } from "./lessons";

/** Something to talk about for each unit, said three times in less and less time. */
export interface AloudTask {
  title: string;
  prompt: string;
  /** What to cover. They stay on screen while the learner speaks. */
  cues: readonly [string, string, string];
  /** Models to hear first: a lesson the learner has reached, and which of its examples. */
  lines: ReadonlyArray<readonly [lessonId: string, example: number]>;
}

const TASKS: Readonly<Record<string, AloudTask>> = {
  patterns: {
    title: "Leave a message about work",
    prompt: "Tell a colleague where to find something, and what still isn't working.",
    cues: ["Where the information is", "What isn't working yet", "When you can talk"],
    lines: [["ep_sound_bridge", 2], ["cognate_patterns", 2]],
  },
  order_food: {
    title: "Order for the table",
    prompt: "You're at a café with a friend. Order for both of you.",
    cues: ["What you would each like", "A question about the price", "A polite thank you"],
    lines: [["polite_request", 0], ["there_is", 2]],
  },
  get_around: {
    title: "Explain a train trip",
    prompt: "Tell a friend how you'll get to them by train.",
    cues: ["Which station you leave from", "What time the train goes", "Where you'll meet"],
    lines: [["what_time", 2], ["words_tion", 0]],
  },
  introduce: {
    title: "Introduce yourself",
    prompt: "Introduce yourself to a new class. You can make a person up.",
    cues: ["A name", "Where the person is from", "What they do or study"],
    lines: [["pronoun_after", 0], ["ser_origin", 0]],
  },
  family: {
    title: "Describe someone",
    prompt: "Describe a person you know, or one from a film.",
    cues: ["Who they are", "What they look like", "What they're like to be around"],
    lines: [["my_your", 0], ["ser_estar", 2]],
  },
  routine: {
    title: "Talk through a day",
    prompt: "Describe a normal weekday, real or made up.",
    cues: ["How the day starts", "What happens in the middle", "How it ends"],
    lines: [["routine_self", 0], ["every_day", 1]],
  },
  food_shopping: {
    title: "Buy food for dinner",
    prompt: "You're at the market, buying food for dinner.",
    cues: ["What you need", "How much of each thing", "A question for the seller"],
    lines: [["need_to", 2], ["there_is", 2]],
  },
  clothes: {
    title: "Return something",
    prompt: "You're in a shop with clothes that don't fit.",
    cues: ["What you bought", "What's wrong with it", "What you'd like instead"],
    lines: [["this_that", 0], ["false_friends", 2]],
  },
  pharmacy: {
    title: "Ask the pharmacist",
    prompt: "You're at the pharmacy for a made-up problem, such as a cold.",
    cues: ["How you feel", "What you need", "A question about it"],
    lines: [["have_feeling", 0], ["need_to", 2]],
  },
  free_time: {
    title: "Plan a weekend",
    prompt: "Tell a friend about your plan and invite them.",
    cues: ["What you like doing", "What you're going to do", "When and where to meet"],
    lines: [["likes", 0], ["going_to", 1]],
  },
  directions: {
    title: "Give directions",
    prompt: "Guide someone from a station to a café. Use a place you know, or make one up.",
    cues: ["Which way to start", "What to pass or cross", "What the café is next to"],
    lines: [["commands", 1], ["through_in_a", 0]],
  },
  home: {
    title: "Compare two homes",
    prompt: "You've seen two apartments, real or made up. Tell a friend about them.",
    cues: ["One thing about each", "How they compare", "Which one you'd choose, and why"],
    lines: [["words_ty_ly", 2], ["opinions", 0]],
  },
  work: {
    title: "Say what you did",
    prompt: "Tell someone about a day at work, real or made up.",
    cues: ["Two things you did", "Something that went well or badly", "What you haven't done yet"],
    lines: [["past_regular", 0], ["already_yet", 1]],
  },
  health: {
    title: "Explain a problem",
    prompt: "Explain a made-up health problem at the health center.",
    cues: ["What's wrong", "When it started", "What's different from before"],
    lines: [["have_feeling", 0], ["since_ago", 1]],
  },
  official: {
    title: "Sort out an appointment",
    prompt: "Call a public office to change an appointment. Use made-up details.",
    cues: ["Why you're calling", "What the problem is", "What you'd like them to do"],
    lines: [["messages", 0], ["messages", 1]],
  },
};

/**
 * Seconds for each turn. Adapted from Paul Nation's 4/3/2 activity, which uses minutes and new listeners;
 * these are shorter because the learners are beginners talking alone.
 */
export const ALOUD_ROUNDS = [60, 45, 30] as const;

export const findAloud = (unitId: string): AloudTask | undefined => (Object.hasOwn(TASKS, unitId) ? TASKS[unitId] : undefined);

export const usefulLines = (task: AloudTask): Example[] => task.lines.map(([id, index]) => findLesson(id)!.examples[index]);
