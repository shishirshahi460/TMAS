import Session from "@/models/Session";
import { DEFAULT_SESSIONS } from "@/lib/schedule";

// Returns all sessions; creates the default ones if the collection is empty.
export async function getSessions() {
  const sort = { order: 1, createdAt: 1 };
  let list = await Session.find().sort(sort).lean();

  if (list.length === 0) {
    try {
      await Session.insertMany(DEFAULT_SESSIONS.map((s, i) => ({ ...s, order: i })));
    } catch {
      // another request seeded at the same time; ignore
    }
    list = await Session.find().sort(sort).lean();
  }

  return list.map((s) => ({
    _id: String(s._id),
    name: s.name,
    time: s.time,
    shift: s.shift,
    order: s.order,
  }));
}