const logger = require('../utils/logger');

class AppState {
  constructor(tagSimulator) {
    this.tagSimulator = tagSimulator;
    this.io = null;

    this.antennaConfig = {
      antennaPorts: [{ antenna: 'ant1', power: '30dBm' }]
    };

    this.scanningMode = 'off';
    this.pollTimer = null;
    this.eventQueue = [];

    this.connectedTCPClients = 0;

    this.stats = {
      totalPolls: 0,
      totalEvents: 0,
      startTime: Date.now()
    };
  }

  setSocketIO(io) {
    this.io = io;
  }

  setAntennaConfig(config) {
    this.antennaConfig = config;
    logger.info('STATE', `Antenna config updated`);
    this.broadcast('antennaConfigChanged', config);
  }

  getAntennaConfig() {
    return this.antennaConfig;
  }

  setScanningMode(mode) {
    this.scanningMode = mode;
    logger.info('STATE', `Scanning mode: ${mode}`);
    this.broadcast('scanningModeChanged', { mode });
  }

  getScanningMode() {
    return this.scanningMode;
  }

  startPolling() {
    if (this.pollTimer) {
      logger.warn('STATE', 'Polling already started');
      return;
    }

    logger.info('STATE', 'Starting polling (50ms interval)');
    this.pollTimer = setInterval(() => {
      this.executePoll();
    }, 50);

    this.setScanningMode('continuous');
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
      logger.info('STATE', 'Polling stopped');
    }

    this.setScanningMode('off');
  }

  getActiveAntennas() {
    if (!this.antennaConfig?.antennaPorts) {
      return ['ant1'];
    }
    return this.antennaConfig.antennaPorts.map(port => port.antenna);
  }

  executePoll() {
    const activeAntennas = this.getActiveAntennas();
    const events = this.tagSimulator.generatePollEvents(activeAntennas);

    this.eventQueue.push(...events);
    this.stats.totalPolls++;
    this.stats.totalEvents += events.length;

    if (events.length > 0) {
      logger.debug('POLL', `Generated ${events.length} events`);
    }

    this.broadcast('pollExecuted', {
      pollCount: this.stats.totalPolls,
      eventCount: events.length,
      events: events
    });

    const MAX_QUEUE_SIZE = 10000;
    if (this.eventQueue.length > MAX_QUEUE_SIZE) {
      const dropped = this.eventQueue.length - MAX_QUEUE_SIZE;
      this.eventQueue = this.eventQueue.slice(-MAX_QUEUE_SIZE);
      logger.warn('POLL', `Event queue full. Dropped ${dropped} oldest events.`);
    }
  }

  getAndClearEvents() {
    const events = [...this.eventQueue];
    this.eventQueue = [];
    return events;
  }

  clearEventQueue() {
    const clearedCount = this.eventQueue.length;
    this.eventQueue = [];
    if (clearedCount > 0) {
      logger.info('STATE', `Cleared ${clearedCount} queued events`);
    }
  }

  incrementTCPClients() {
    this.connectedTCPClients++;
    this.broadcast('tcpClientCountChanged', { count: this.connectedTCPClients });
    logger.info('TCP', `TCP clients: ${this.connectedTCPClients}`);
  }

  decrementTCPClients() {
    this.connectedTCPClients = Math.max(0, this.connectedTCPClients - 1);
    this.broadcast('tcpClientCountChanged', { count: this.connectedTCPClients });
    logger.info('TCP', `TCP clients: ${this.connectedTCPClients}`);
  }

  getTCPClientCount() {
    return this.connectedTCPClients;
  }

  getStats() {
    return {
      ...this.stats,
      connectedClients: this.connectedTCPClients,
      uptime: Math.floor((Date.now() - this.stats.startTime) / 1000)
    };
  }

  broadcast(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }
}

module.exports = AppState;
