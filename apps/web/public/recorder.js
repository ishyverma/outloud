// Passes 32 ms frames of microphone sound back to the page. Served as a file because
// the security policy does not allow scripts from blob: addresses.
registerProcessor(
  'tap',
  class extends AudioWorkletProcessor {
    frame = new Float32Array(512);
    at = 0;
    process([input]) {
      if (input[0]) {
        this.frame.set(input[0], this.at);
        this.at += input[0].length;
        if (this.at >= this.frame.length) {
          this.port.postMessage(this.frame, [this.frame.buffer]);
          this.frame = new Float32Array(512);
          this.at = 0;
        }
      }
      return true;
    }
  },
);
