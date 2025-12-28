const logger = require('../utils/logger');
const { handleAntennaConfigs, handleInventoryTag, handleEventPoll, handleEventClear } = require('./commands');

class MessageHandler {
  constructor(appState) {
    this.appState = appState;

    this.commandHandlers = {
      antennaConfigs: handleAntennaConfigs,
      inventoryTag: handleInventoryTag,
      eventPoll: handleEventPoll,
      eventClear: handleEventClear
    };
  }

  handle(message) {
    try {
      const commandName = Object.keys(message)[0];
      const params = message[commandName];

      logger.debug('PROTOCOL', `Received command: ${commandName}`);

      const handler = this.commandHandlers[commandName];

      if (!handler) {
        logger.warn('PROTOCOL', `Unknown command: ${commandName}`);
        return {
          error: {
            message: `Unknown command: ${commandName}`
          }
        };
      }

      const response = handler(params, this.appState);
      logger.debug('PROTOCOL', `Response sent for: ${commandName}`);

      return response;
    } catch (error) {
      logger.error('PROTOCOL', `Error handling message: ${error.message}`);
      return {
        error: {
          message: error.message
        }
      };
    }
  }
}

module.exports = MessageHandler;
