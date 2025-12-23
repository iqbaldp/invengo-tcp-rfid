const net = require('net');
const NullByteParser = require('./utils/null-byte-parser');
const logger = require('./utils/logger');

class TCPServer {
  constructor(port, messageHandler, appState) {
    this.port = port;
    this.messageHandler = messageHandler;
    this.appState = appState;
    this.server = null;
    this.clients = new Map();
    this.clientCounter = 0;
  }

  start() {
    this.server = net.createServer((socket) => {
      this.handleConnection(socket);
    });

    this.server.on('error', (err) => {
      logger.error('TCP', `Server error: ${err.message}`);
    });

    this.server.listen(this.port, () => {
      logger.info('TCP', `TCP Server listening on port ${this.port}`);
    });
  }

  handleConnection(socket) {
    const clientId = `client-${++this.clientCounter}`;
    const parser = new NullByteParser();

    const clientInfo = {
      id: clientId,
      address: `${socket.remoteAddress}:${socket.remotePort}`,
      connectedAt: new Date()
    };

    this.clients.set(clientId, clientInfo);
    this.appState.incrementTCPClients();

    logger.info('TCP', `Client connected: ${clientInfo.address}`);

    socket.on('data', (chunk) => {
      try {
        const messages = parser.feed(chunk);

        for (const message of messages) {
          const response = this.messageHandler.handle(message);
          this.sendResponse(socket, response);
        }
      } catch (error) {
        logger.error('TCP', `Error processing data from ${clientInfo.address}: ${error.message}`);
      }
    });

    socket.on('end', () => {
      logger.info('TCP', `Client disconnected: ${clientInfo.address}`);
      this.clients.delete(clientId);
      this.appState.decrementTCPClients();
      parser.reset();
    });

    socket.on('error', (err) => {
      logger.error('TCP', `Socket error from ${clientInfo.address}: ${err.message}`);
      this.clients.delete(clientId);
      this.appState.decrementTCPClients();
    });
  }

  sendResponse(socket, responseObj) {
    try {
      const responseStr = JSON.stringify(responseObj);
      const responseBuffer = Buffer.concat([
        Buffer.from(responseStr, 'utf8'),
        Buffer.from([0x00])
      ]);

      socket.write(responseBuffer);
    } catch (error) {
      logger.error('TCP', `Error sending response: ${error.message}`);
    }
  }

  stop() {
    if (this.server) {
      this.server.close(() => {
        logger.info('TCP', 'TCP Server stopped');
      });

      this.clients.forEach((clientInfo, clientId) => {
        logger.info('TCP', `Closing connection: ${clientInfo.address}`);
      });

      this.clients.clear();
    }
  }

  getConnectedClients() {
    return Array.from(this.clients.values());
  }
}

module.exports = TCPServer;
