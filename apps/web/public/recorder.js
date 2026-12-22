// Passes small blocks of microphone samples back to the page. Served as a file because
// the security policy does not allow scripts from blob: addresses.
registerProcessor(
  'tap',
  class extends AudioWorkletProcessor {
    process([input]) {
      if (input[0]) this.port.postMessage(input[0].slice());
      return true;
    }
  },
);
