/** Tokens that refill over time. take() is false, and takes nothing, when there are not enough. */
export function bucket(perSecond, burst, now = () => performance.now() / 1000) {
  let tokens = burst;
  let last = now();
  return {
    take(cost = 1) {
      const t = now();
      tokens = Math.min(burst, tokens + (t - last) * perSecond);
      last = t;
      if (tokens < cost) return false;
      tokens -= cost;
      return true;
    },
  };
}
