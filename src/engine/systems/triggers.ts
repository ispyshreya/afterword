/**
 * The trigger bus. Store actions emit game events here; the rule engine
 * (./rules.ts) reacts to them and logs every rule that fires, and the visual
 * layers listen for presentation events (LED, set pieces, chat pacing).
 * The debug menu shows the tail of `log`.
 */
export type BusEvent = {
  type: string;
  id?: string;
  value?: string;
  at: number;
};
type Handler = (event: BusEvent) => void;
export const TRIGGER_LOG_SIZE = 200;
class TriggerBus {
  log: BusEvent[] = [];
  listeners = new Set<Handler>();
  emit(type: string, id?: string, value?: string) {
    const event = { type, id, value, at: Date.now() };
    this.log.push(event);
    if (this.log.length > TRIGGER_LOG_SIZE) this.log.shift();
    this.listeners.forEach((fn) => fn(event));
  }
  subscribe(fn: Handler) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  /** Fired rules, newest last. */
  firedRules() {
    return this.log.filter((e) => e.type === "rule");
  }
}
export const triggers = new TriggerBus();
