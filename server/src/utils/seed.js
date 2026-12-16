// Usage: npm run seed   (creates/reset the demo account: demo@timecapsule.app / Demo12345)
const env = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const KnowledgeItem = require('../models/KnowledgeItem');
const Tag = require('../models/Tag');
const ActivityLog = require('../models/ActivityLog');

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);

const ITEMS = [
  { title: 'The Forgetting Curve explained', type: 'article', cat: 'Learning', tags: ['memory', 'learning'], priority: 'high', url: 'https://en.wikipedia.org/wiki/Forgetting_curve', description: 'Why we forget and how spaced repetition counters it.', age: 40 },
  { title: 'Spaced repetition: intervals that work', type: 'note', cat: 'Learning', tags: ['memory'], priority: 'medium', content: '<p>Start at 1 day, then 3, 7, 14 and 30 days.</p>', age: 32 },
  { title: 'MongoDB indexing cheat sheet', type: 'document', cat: 'Work', tags: ['mongodb', 'backend'], priority: 'high', content: '<p>Compound indexes follow the ESR rule: Equality, Sort, Range.</p>', age: 21 },
  { title: 'JWT best practices', type: 'article', cat: 'Work', tags: ['security', 'backend'], priority: 'medium', url: 'https://jwt.io/introduction', age: 18 },
  { title: 'Idea: weekly knowledge digest email', type: 'idea', cat: 'Ideas', tags: ['product'], priority: 'low', personalContext: 'Came up while reviewing old notes on a Sunday.', age: 12 },
  { title: 'Book: Make It Stick', type: 'note', cat: 'Personal', tags: ['books', 'learning'], priority: 'medium', content: '<p>Retrieval practice beats re-reading.</p>', age: 9 },
  { title: 'React Flow docs', type: 'link', cat: 'Work', tags: ['react', 'frontend'], priority: 'medium', url: 'https://reactflow.dev', age: 5 },
  { title: 'Interview prep: system design basics', type: 'note', cat: 'Learning', tags: ['interview'], priority: 'high', age: 2 },
];

(async () => {
  await connectDB();
  let user = await User.findOne({ email: 'demo@timecapsule.app' });
  if (user) {
    await Promise.all([KnowledgeItem, Category, Tag, ActivityLog].map((M) => M.deleteMany({ owner: user._id })));
  } else {
    user = await User.create({ name: 'Demo User', email: 'demo@timecapsule.app', password: 'Demo12345' });
  }
  const cats = await Category.insertMany(
    [['Learning', '#8174D9'], ['Work', '#4F8EF7'], ['Ideas', '#E0A03A'], ['Personal', '#4CAF86']].map(([name, color]) => ({ owner: user._id, name, color }))
  );
  const byName = Object.fromEntries(cats.map((c) => [c.name, c._id]));

  for (const { age, cat, ...data } of ITEMS) {
    const createdAt = daysAgo(age);
    const item = await KnowledgeItem.create({ ...data, owner: user._id, category: byName[cat], nextReviewAt: createdAt, createdAt, updatedAt: createdAt });
    await ActivityLog.create({ owner: user._id, action: 'created', item: item._id, itemTitle: item.title, category: item.category, createdAt });
  }
  const tags = [...new Set(ITEMS.flatMap((i) => i.tags))];
  await Tag.insertMany(tags.map((name) => ({ owner: user._id, name })));

  console.log(`Seeded ${ITEMS.length} items for demo@timecapsule.app (password: Demo12345) in ${env.mongoUri}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
