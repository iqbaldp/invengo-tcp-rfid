const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG'
};

class Logger {
  constructor(level = 'INFO') {
    this.level = level;
    this.levels = ['ERROR', 'WARN', 'INFO', 'DEBUG'];
  }

  shouldLog(level) {
    const currentLevelIndex = this.levels.indexOf(this.level);
    const messageLevelIndex = this.levels.indexOf(level);
    return messageLevelIndex <= currentLevelIndex;
  }

  formatMessage(level, category, message) {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] [${category}] ${message}`;
  }

  error(category, message, ...args) {
    if (this.shouldLog('ERROR')) {
      console.error(this.formatMessage('ERROR', category, message), ...args);
    }
  }

  warn(category, message, ...args) {
    if (this.shouldLog('WARN')) {
      console.warn(this.formatMessage('WARN', category, message), ...args);
    }
  }

  info(category, message, ...args) {
    if (this.shouldLog('INFO')) {
      console.log(this.formatMessage('INFO', category, message), ...args);
    }
  }

  debug(category, message, ...args) {
    if (this.shouldLog('DEBUG')) {
      console.log(this.formatMessage('DEBUG', category, message), ...args);
    }
  }
}

const logger = new Logger(process.env.LOG_LEVEL || 'INFO');

module.exports = logger;
