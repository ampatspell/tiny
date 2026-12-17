// Limits how often someone may try to sign in or up. Counted in memory: the app is one process, as its events rely on.
import { isIPv6 } from 'node:net';

/** Thrown when signing in or up is tried too often: it may be again in `seconds`. */
export class TooManyAttemptsError extends Error {
  constructor(readonly seconds: number) {
    super(`[tiny] Too many attempts, try again in ${seconds} second(s)`);
    this.name = 'TooManyAttemptsError';
  }
}

type LimitOptions = {
  /** How many attempts may be made with no wait between them. */
  free: number;
  /** How long to wait after the last of those: twice as long after each one that follows. */
  seconds: number;
  /** The longest wait. */
  maxSeconds: number;
};

type Entry = {
  count: number;
  /** When the next attempt may be made. */
  until: number;
  /** When the attempts made no longer count. */
  forgetAt: number;
};

/** How long after the last attempt, and the wait for the next, they no longer count. */
const FORGET_AFTER_MS = 60 * 60 * 1000;

/** How often the entries that no longer count are deleted. */
const SWEEP_EVERY_MS = 60 * 1000;

/** Counts attempts by key, each making the next one wait once there are too many. */
const createLimit = ({ free, seconds, maxSeconds }: LimitOptions) => {
  const entries = new Map<string, Entry>();
  let sweepAt = 0;

  const sweep = (now: number) => {
    if (now < sweepAt) {
      return;
    }
    sweepAt = now + SWEEP_EVERY_MS;
    for (const [key, entry] of entries) {
      if (entry.forgetAt <= now) {
        entries.delete(key);
      }
    }
  };

  const get = (key: string, now: number) => {
    const entry = entries.get(key);
    return entry && entry.forgetAt > now ? entry : undefined;
  };

  /** How many milliseconds `key` has to wait for its next attempt. */
  const waitFor = (key: string, now: number) => {
    return Math.max((get(key, now)?.until ?? 0) - now, 0);
  };

  /** Counts an attempt. Returns a function that takes it back. */
  const add = (key: string, now: number) => {
    sweep(now);
    const count = (get(key, now)?.count ?? 0) + 1;
    const wait = count < free ? 0 : Math.min(seconds * 2 ** (count - free), maxSeconds) * 1000;
    const until = now + wait;
    const entry: Entry = { count, until, forgetAt: until + FORGET_AFTER_MS };
    entries.set(key, entry);
    return () => {
      const current = entries.get(key);
      if (current) {
        const { count, forgetAt } = current;
        // A wait that another attempt, made meanwhile, has set stays
        entries.set(key, { count: count - 1, until: current === entry ? 0 : current.until, forgetAt });
      }
    };
  };

  const reset = (key: string) => {
    entries.delete(key);
  };

  return { waitFor, add, reset };
};

/** Throws if any of `waits`, in milliseconds, isn't over. */
const assertNoWait = (waits: number[]) => {
  const wait = Math.max(...waits);
  if (wait > 0) {
    throw new TooManyAttemptsError(Math.ceil(wait / 1000));
  }
};

/**
 * What an address is counted by: an IPv6 one by its first 64 bits, as whoever has one has all those that share them,
 * and an IPv4 one written as IPv6 (`::ffff:192.0.2.1`) as IPv4.
 */
const networkOf = (address: string) => {
  const mapped = /^::ffff:(?<ipv4>\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.groups?.ipv4;
  if (mapped) {
    return mapped;
  }
  if (!isIPv6(address)) {
    return address;
  }
  const [start = '', end] = address.split('%')[0]!.split('::');
  const groups = start.split(':').filter(Boolean);
  if (end !== undefined) {
    // `::` stands for as many zeros as are missing
    const rest = end.split(':').filter(Boolean);
    groups.push(...Array.from({ length: Math.max(8 - groups.length - rest.length, 0) }, () => '0'), ...rest);
  }
  const network = groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16));
  return `${network.join(':')}::/64`;
};

/** Limits attempts at signing in and up: for the auth service. */
export const createAttempts = () => {
  // Someone guessing one user's password
  const byBoth = createLimit({ free: 5, seconds: 5, maxSeconds: 15 * 60 });
  // Someone guessing many users'. Many people may share an address, so the wait stays short
  const byAddress = createLimit({ free: 30, seconds: 5, maxSeconds: 60 });
  // Many addresses guessing one user's. It slows them down, and the user themselves only by a few seconds: locked,
  // anyone could keep them out
  const byEmail = createLimit({ free: 20, seconds: 1, maxSeconds: 10 });
  const signUps = createLimit({ free: 10, seconds: 60, maxSeconds: 60 * 60 });

  const signIn = ({ email: _email, address: _address }: { email: string; address: string | undefined }) => {
    const now = Date.now();
    // As the users service finds users: regardless of case
    const email = _email.trim().toLowerCase();
    const address = _address === undefined ? undefined : networkOf(_address);
    const both = `${address ?? ''} ${email}`;
    assertNoWait([
      byBoth.waitFor(both, now),
      byEmail.waitFor(email, now),
      address === undefined ? 0 : byAddress.waitFor(address, now),
    ]);
    byBoth.add(both, now);
    byEmail.add(email, now);
    const undoAddress = address === undefined ? undefined : byAddress.add(address, now);
    return () => {
      byBoth.reset(both);
      byEmail.reset(email);
      // Not all the address's: someone with an account of their own could sign in between guesses
      undoAddress?.();
    };
  };

  const signUp = ({ address: _address }: { address: string | undefined }) => {
    if (_address === undefined) {
      return;
    }
    const now = Date.now();
    const address = networkOf(_address);
    assertNoWait([signUps.waitFor(address, now)]);
    signUps.add(address, now);
  };

  return {
    /**
     * Counts an attempt to sign in, before its password is checked, so that many at once count too. Throws
     * `TooManyAttemptsError` if it has to wait. Returns a function to call if it succeeds: then it doesn't count.
     */
    signIn,

    /** Counts an attempt to sign up, by address. Throws `TooManyAttemptsError` if it has to wait. */
    signUp,
  };
};
