export function startPoll(fn: () => void | Promise<void>, interval = 2000) {
  const timer = setInterval(fn, interval);
  return () => clearInterval(timer);
}
