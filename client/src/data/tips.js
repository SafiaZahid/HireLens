// A new interview tip every day: the index is derived from the calendar date, so everyone sees the same tip
// on the same day and it rotates automatically with no backend.
export const TIPS = [
  { cat: "Preparation", title: "Research the company in 15 minutes", text: "Read their About page, latest news and the job post twice. Prepare one specific thing you like about their product and one question it raises." },
  { cat: "Preparation", title: "Match your skills to the job post", text: "Highlight the 3 to 5 skills the job mentions most. For each, prepare a one-minute story that proves you have used it." },
  { cat: "Behavioral", title: "Use the STAR method", text: "Answer behavioral questions as Situation, Task, Action, Result. Spend most of your time on the Action and end with a measurable Result." },
  { cat: "Behavioral", title: "Prepare a 60-second introduction", text: "Present, past, future: what you do now, what you've achieved, and why this role is the logical next step. Practice it out loud." },
  { cat: "Technical", title: "Think out loud while solving problems", text: "Interviewers hire your reasoning, not just your answer. Restate the problem, explain trade-offs, then code or design step by step." },
  { cat: "Technical", title: "Ask clarifying questions first", text: "Before solving, confirm inputs, edge cases and constraints. It shows maturity and prevents solving the wrong problem." },
  { cat: "Behavioral", title: "Have a failure story ready", text: "Choose a real mistake, own it, explain what you changed afterwards. Honest learning beats a fake 'my weakness is perfectionism'." },
  { cat: "During", title: "Pause before answering", text: "A two-second pause makes your answer sharper and calmer. Silence feels much longer to you than to the interviewer." },
  { cat: "Preparation", title: "Test your setup for online interviews", text: "Check camera, microphone, light and the meeting link 15 minutes early. Keep a phone hotspot ready as a backup." },
  { cat: "During", title: "Quantify your impact", text: "Replace 'improved performance' with 'cut page load from 4s to 1.2s'. Numbers make achievements believable and memorable." },
  { cat: "Questions", title: "Prepare 3 questions to ask them", text: "Ask about success in the first 90 days, how the team gives feedback, and the biggest challenge ahead. Avoid asking about salary first." },
  { cat: "Salary", title: "Know your salary range before the call", text: "Research market rates for the role and city. Give a range based on data, and say you are flexible for the right scope." },
  { cat: "After", title: "Send a thank-you note within 24 hours", text: "Keep it to four lines: thanks, one specific thing you enjoyed discussing, your enthusiasm, and a warm close." },
  { cat: "During", title: "Mirror the interviewer's energy", text: "Match their pace and tone. Calm and concise with a quiet interviewer, more animated with an energetic one." },
  { cat: "Preparation", title: "Rehearse with a friend or a recording", text: "Record yourself answering 'Tell me about yourself'. Watching it once fixes filler words faster than any advice." },
  { cat: "Behavioral", title: "Show how you handle conflict", text: "Describe a disagreement where you listened first, found shared goals and reached a decision. Never blame a former colleague." },
  { cat: "Technical", title: "Revisit your own projects", text: "Be able to explain every line of your portfolio and CV: why you chose that stack, what went wrong and what you'd improve." },
  { cat: "During", title: "Be specific, not generic", text: "'I enjoy teamwork' is forgettable. 'I paired with a designer to rebuild our checkout and lifted conversion 9%' is not." },
  { cat: "Remote", title: "Make remote interviews personal", text: "Look at the camera when you speak, keep a tidy background and have notes just out of frame, not on a second screen you stare at." },
  { cat: "Preparation", title: "Plan your route and arrival", text: "For in-person interviews, arrive 10 minutes early, not 30. Bring printed CVs, a notebook and the interviewer's name." },
  { cat: "Questions", title: "Turn 'Do you have questions?' into a closer", text: "Ask 'Is there anything about my background that gives you pause?' It lets you address doubts before you leave the room." },
  { cat: "Behavioral", title: "Explain career gaps calmly", text: "Be brief and factual, then pivot to what you learned or built during that time. Confidence matters more than the gap itself." },
  { cat: "Technical", title: "Review fundamentals, not just frameworks", text: "Many technical rounds test basics: data structures, HTTP, databases, async code. Revise the core before the shiny tools." },
  { cat: "During", title: "Listen to the whole question", text: "Don't start answering at the first keyword. Finish listening, then answer exactly what was asked, and check that you did." },
  { cat: "Salary", title: "Don't rush the offer", text: "Thank them, ask for the offer in writing, and take a day to review. Negotiate the whole package, not just the base salary." },
  { cat: "After", title: "Track every application", text: "Note the date, contact and next step for each job. A polite follow-up after a week keeps you on their radar." },
  { cat: "Preparation", title: "Prepare your 'why us' answer", text: "Connect something real about the company's mission or product to your own goals. Generic flattery is easy to spot." },
  { cat: "During", title: "Own your body language", text: "Sit upright, keep a relaxed smile, and use open hands. Nerves are normal; slow breathing before you start really helps." },
  { cat: "Behavioral", title: "Prepare a leadership example", text: "Even without a title, show when you took initiative, unblocked others or taught a teammate. Leadership is behavior, not rank." },
  { cat: "Remote", title: "Close the loop on next steps", text: "End by asking about the timeline and what happens next. It shows interest and removes weeks of anxious waiting." },
];

const dayOfYear = (d) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);

/** offset = extra days (0 = today). Wraps around the list. */
export const tipForDay = (offset = 0, date = new Date()) => {
  const i = (((dayOfYear(date) + offset) % TIPS.length) + TIPS.length) % TIPS.length;
  return { ...TIPS[i], index: i + 1, total: TIPS.length };
};
