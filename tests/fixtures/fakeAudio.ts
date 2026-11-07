/**
 * A minimal stand-in for a Web Audio context that records what gets
 * scheduled, so the engine's timing can be tested without sound.
 */
export type Call = {
  method: string;
  value: number;
  at: number;
  extra?: number;
};

export class FakeParam {
  value: number;
  calls: Call[] = [];
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, at: number) {
    this.calls.push({ method: "set", value, at });
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.calls.push({ method: "linear", value, at });
    this.value = value;
    return this;
  }
  exponentialRampToValueAtTime(value: number, at: number) {
    this.calls.push({ method: "exp", value, at });
    this.value = value;
    return this;
  }
  setTargetAtTime(value: number, at: number, extra: number) {
    this.calls.push({ method: "target", value, at, extra });
    return this;
  }
  cancelScheduledValues(at: number) {
    this.calls.push({ method: "cancel", value: 0, at });
    return this;
  }
}

export class FakeNode {
  kind: string;
  gain = new FakeParam(1);
  frequency = new FakeParam(440);
  detune = new FakeParam(0);
  Q = new FakeParam(1);
  pan = new FakeParam(0);
  threshold = new FakeParam(-24);
  knee = new FakeParam(30);
  ratio = new FakeParam(12);
  attack = new FakeParam(0.003);
  release = new FakeParam(0.25);
  type = "";
  buffer: unknown = null;
  curve: Float32Array | null = null;
  loop = false;
  outputs: unknown[] = [];
  starts: number[] = [];
  stops: number[] = [];
  onended: (() => void) | null = null;
  constructor(
    kind: string,
    private ctx: FakeContext,
  ) {
    this.kind = kind;
    ctx.nodes.push(this);
  }
  connect<T>(target: T) {
    this.outputs.push(target);
    return target;
  }
  disconnect() {}
  start(at = 0) {
    this.starts.push(at);
  }
  stop(at = 0) {
    this.stops.push(at);
  }
}

export class FakeContext {
  currentTime = 0;
  sampleRate = 8000;
  nodes: FakeNode[] = [];
  destination = { kind: "destination" };
  private make = (kind: string) => () => new FakeNode(kind, this);
  createGain = this.make("gain");
  createOscillator = this.make("oscillator");
  createBiquadFilter = this.make("filter");
  createDynamicsCompressor = this.make("compressor");
  createWaveShaper = this.make("shaper");
  createConvolver = this.make("convolver");
  createBufferSource = this.make("bufferSource");
  createStereoPanner = this.make("panner");
  createBuffer(channels: number, length: number, sampleRate: number) {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (i: number) => data[i],
    };
  }
  of(kind: string) {
    return this.nodes.filter((n) => n.kind === kind);
  }
}
