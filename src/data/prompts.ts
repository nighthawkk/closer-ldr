export interface WyrPrompt {
  category: string;
  optionA: string;
  optionB: string;
}

export const WYR_PROMPTS: WyrPrompt[] = [
  { category: 'Cozy Night', optionA: 'Fall asleep on a rainy video call', optionB: 'Watch a sunrise together on FaceTime' },
  { category: 'Next Meetup', optionA: 'Surprise hug at the airport gate', optionB: 'Slow candlelit dinner at home' },
  { category: 'Travel Dream', optionA: 'Stargaze in a wooden mountain cabin', optionB: 'Eat gelato along the Amalfi coast' },
  { category: 'Love Language', optionA: 'Wake up to a handwritten love note', optionB: 'Random 10-second voice note laughing' },
  { category: 'Fun Debate', optionA: 'Matching cozy pajamas forever', optionB: 'Stealing their hoodie every weekend' },
  { category: 'Cute Chaos', optionA: 'Cook the same recipe over video call', optionB: 'Read the same book aloud before bed' },
  { category: 'Future Home', optionA: 'Sunlit apartment with lots of plants', optionB: 'Tiny cottage with a crackling fireplace' },
  { category: 'Late Night', optionA: 'Three-hour deep talk at 2 AM', optionB: 'Silly meme war until we both cry laughing' },
  { category: 'Weekend', optionA: 'Flea market & iced coffee walk', optionB: 'Blanket fort movie marathon all Sunday' },
  { category: 'Sweet Treat', optionA: 'Midnight pancakes made together', optionB: 'Split a giant strawberry crepe' },
  { category: 'Trivia', optionA: 'I usually say "I miss you" first', optionB: 'You usually say "I miss you" first' },
  { category: 'Trivia', optionA: 'I am definitely the sleepier texter', optionB: 'You are definitely the sleepier texter' },
  { category: 'Dates', optionA: 'Sunset picnic with fairy lights', optionB: 'Rainy bookstore date & warm lattes' },
  { category: 'Adventures', optionA: 'Road trip with no map & good playlists', optionB: 'Train ride through snowy mountains' },
  { category: 'Gifts', optionA: 'A box of polaroids & tiny souvenirs', optionB: 'A framed playlist of "our" songs' },
  { category: 'Morning', optionA: 'Breakfast in bed together on Sunday', optionB: 'Quiet balcony coffee watching the world' },
  { category: 'Superpower', optionA: 'Teleport for 15 minutes every evening', optionB: 'Share the exact same dreams every night' },
  { category: 'Photos', optionA: 'Candid blurry laughing photos', optionB: 'Golden-hour aesthetic couple portraits' },
  { category: 'Silly', optionA: 'Adopt a sleepy golden retriever', optionB: 'Adopt two chaotic orange kittens' },
  { category: 'Romance', optionA: 'Slow dance in the kitchen at midnight', optionB: 'Walk barefoot along the beach at dusk' },
  { category: 'Forever', optionA: 'Take a pottery class together', optionB: 'Learn to bake croissants from scratch' },
  { category: 'Long Distance', optionA: 'Countdown widget on my home screen', optionB: 'Doodle notes popping up on my phone' },
];

export const DAILY_PROMPTS: string[] = [
  'What tiny moment today reminded you of me?',
  'If we had 24 hours together right now, what would our first stop be?',
  'What song instantly makes you smile and think of us?',
  'What is one cute habit of mine you secretly love the most?',
  'Describe the exact feeling you imagine for our next reunion hug.',
  'What movie should we watch on our very next virtual date night?',
  'What is a memory of us you replay in your head on hard days?',
  'If you could send me one treat from your city right now, what would it be?',
  'What are three words that capture how we feel this week?',
  'What is something new you want us to try the next time we meet?',
  'Which photo of us is your absolute favorite and why?',
  'When did you first realize I was your favorite person?',
  'What is a silly dream vacation we need to put on our bucket list?',
  'What is one thing I did recently that made you feel deeply loved?',
  'If our love story had a cozy cafe name, what would it be called?',
  'What snack do you want waiting on the kitchen counter when we finally move in?',
  'What sound or smell reminds you of being right next to me?',
  'What is one compliment you never get tired of hearing from me?',
  'Describe our ideal lazy Sunday morning five years from now.',
  'What is a small promise we can keep for each other this week?',
  'Which inside joke of ours still makes you laugh out loud?',
  'What color reminds you of my energy?',
  'If we wrote letters to open in 10 years, what would your first sentence be?',
  'What is one thing you are really proud of me for lately?',
  'What dessert tastes most like our relationship?',
  'What is a place in your hometown you cannot wait to show me?',
  'How do you like to be comforted when you are missing me extra hard?',
  'What was the best call or FaceTime night we have had recently?',
  'If we adopted a pet tomorrow, what adorable name would we pick?',
  'What are you most excited about for our next chapter together?',
];

export const MOOD_OPTIONS = [
  { id: 'Missing you', emoji: '🥺', label: 'Missing you' },
  { id: 'Cozy', emoji: '🧸', label: 'Cozy' },
  { id: 'Happy', emoji: '🌸', label: 'Happy' },
  { id: 'Sleepy', emoji: '🌙', label: 'Sleepy' },
  { id: 'Busy', emoji: '☕', label: 'Busy' },
  { id: 'Dreaming', emoji: '✨', label: 'Dreaming' },
  { id: 'In love', emoji: '💗', label: 'In love' },
];

export const TIMEZONE_OPTIONS = [
  { label: 'India (IST)', tz: 'Asia/Kolkata' },
  { label: 'London (UK)', tz: 'Europe/London' },
  { label: 'New York (EST)', tz: 'America/New_York' },
  { label: 'Los Angeles (PST)', tz: 'America/Los_Angeles' },
  { label: 'Chicago (CST)', tz: 'America/Chicago' },
  { label: 'Toronto (EST)', tz: 'America/Toronto' },
  { label: 'Paris / Berlin (CET)', tz: 'Europe/Paris' },
  { label: 'Dubai (GST)', tz: 'Asia/Dubai' },
  { label: 'Singapore (SGT)', tz: 'Asia/Singapore' },
  { label: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
  { label: 'Seoul (KST)', tz: 'Asia/Seoul' },
  { label: 'Sydney (AEST)', tz: 'Australia/Sydney' },
];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyPromptForDate(dateKey: string): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_PROMPTS[hash % DAILY_PROMPTS.length];
}
