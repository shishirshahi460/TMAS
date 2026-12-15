import RateLimit from "@/models/RateLimit";

const WINDOW_MS = 15 * 60_000;
const LOCK_MS = 15 * 60_000;

const RULES = {
  accountIp: { max: 5 },
  account: { max: 15 },
  ip: { max: 30 },
};

export function getIp(request) {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

// scope: "staff" or "student". ident: email or LCID.
export function loginGuard(scope, ident, request) {
  const id = String(ident || "").toLowerCase().trim().slice(0, 100);
  const ip = getIp(request);
  return {
    items: [
      { key: `${scope}:acct-ip:${id}:${ip}`, rule: RULES.accountIp },
      { key: `${scope}:acct:${id}`, rule: RULES.account },
      { key: `${scope}:ip:${ip}`, rule: RULES.ip },
    ],
    clearKeys: [`${scope}:acct-ip:${id}:${ip}`, `${scope}:acct:${id}`],
  };
}

// Returns null if allowed, or the number of seconds to wait.
export async function retryAfter(guard) {
  const docs = await RateLimit.find({
    key: { $in: guard.items.map((i) => i.key) },
    lockedUntil: { $gt: new Date() },
  }).lean();
  if (docs.length === 0) return null;
  const until = Math.max(...docs.map((d) => d.lockedUntil.getTime()));
  return Math.max(1, Math.ceil((until - Date.now()) / 1000));
}

async function bump(key, rule) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const now = Date.now();
      const windowEnds = new Date(now + WINDOW_MS);

      let doc = await RateLimit.findOneAndUpdate(
        { key },
        { $inc: { count: 1 }, $setOnInsert: { windowEnds, expiresAt: windowEnds } },
        { upsert: true, new: true }
      );

      // Old window: start counting again from 1
      if (doc.windowEnds.getTime() < now) {
        doc = await RateLimit.findOneAndUpdate(
          { key },
          { $set: { count: 1, windowEnds, lockedUntil: null, expiresAt: windowEnds } },
          { new: true }
        );
      }

      const alreadyLocked = doc.lockedUntil && doc.lockedUntil.getTime() > now;
      if (doc.count >= rule.max && !alreadyLocked) {
        const lockedUntil = new Date(now + LOCK_MS);
        await RateLimit.updateOne({ key }, { $set: { lockedUntil, expiresAt: lockedUntil } });
      }
      return;
    } catch (e) {
      if (e.code !== 11000) throw e; // two requests created the same key at once: retry
    }
  }
}

export async function recordFailure(guard) {
  await Promise.all(guard.items.map((i) => bump(i.key, i.rule)));
}

// A correct password clears the account counters (the IP counter stays)
export async function clearFailures(guard) {
  await RateLimit.deleteMany({ key: { $in: guard.clearKeys } });
}

export function waitText(seconds) {
  const min = Math.ceil(seconds / 60);
  return `Too many failed attempts. Try again in ${min} minute${min === 1 ? "" : "s"}.`;
}