class NullByteParser {
  constructor() {
    this.buffer = Buffer.alloc(0);
  }

  feed(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);

    const messages = [];
    let nullByteIndex;

    while ((nullByteIndex = this.buffer.indexOf(0x00)) !== -1) {
      const messageBuffer = this.buffer.slice(0, nullByteIndex);
      const messageStr = messageBuffer.toString('utf8');

      if (messageStr.length > 0) {
        try {
          const messageObj = JSON.parse(messageStr);
          messages.push(messageObj);
        } catch (err) {
          console.error('Invalid JSON message:', messageStr, err.message);
        }
      }

      this.buffer = this.buffer.slice(nullByteIndex + 1);
    }

    return messages;
  }

  reset() {
    this.buffer = Buffer.alloc(0);
  }

  getBufferSize() {
    return this.buffer.length;
  }
}

module.exports = NullByteParser;
