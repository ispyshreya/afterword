type Event = { type: string; id?: string; value?: string; at: number };
type Handler = (event: Event) => void;
class TriggerBus {
  log: Event[] = [];
  listeners = new Set<Handler>();
  emit(type: string, id?: string, value?: string) {
    const event = { type, id, value, at: Date.now() };
    this.log.push(event);
    if (this.log.length > 200) this.log.shift();
    this.listeners.forEach((fn) => fn(event));
  }
  subscribe(fn: Handler) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
}
export const triggers = new TriggerBus();
