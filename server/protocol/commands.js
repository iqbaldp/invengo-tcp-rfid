const logger = require('../utils/logger');

function handleAntennaConfigs(params, appState) {
  appState.setAntennaConfig(params);

  return {
    antennaConfigs: {
      success: {}
    }
  };
}

function handleInventoryTag(params, appState) {
  if (params.continuous !== undefined) {
    appState.startPolling();

    return {
      inventoryTag: {
        success: {}
      }
    };
  } else if (params.off !== undefined) {
    appState.stopPolling();

    return {
      inventoryTag: {
        success: {}
      }
    };
  } else {
    return {
      inventoryTag: {
        error: {
          message: 'Invalid inventoryTag mode (use continuous or off)'
        }
      }
    };
  }
}

function handleEventPoll(params, appState) {
  const events = appState.getAndClearEvents();

  const eventMessages = events.map(event => ({
    tagMsg: {
      tag: [event]
    }
  }));

  return {
    eventMsg: {
      event: eventMessages
    }
  };
}

/**
 * Clears all pending events from the event buffer.
 * This command should be called before changing antenna configuration
 * to ensure clean results, matching the behavior of the physical Invengo device.
 */
function handleEventClear(params, appState) {
  appState.clearEventQueue();

  return {
    eventClear: {
      success: {}
    }
  };
}

module.exports = {
  handleAntennaConfigs,
  handleInventoryTag,
  handleEventPoll,
  handleEventClear
};
