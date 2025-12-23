const path = require('path');
const TCPServer = require('./tcp-server');
const WebServer = require('./web-server');
const MessageHandler = require('./protocol/message-handler');
const InventoryManager = require('./simulator/inventory-manager');
const ScenarioManager = require('./simulator/scenario-manager');
const TagSimulator = require('./simulator/tag-simulator');
const AppState = require('./state/app-state');
const logger = require('./utils/logger');

const TCP_PORT = process.env.TCP_PORT || 5005;
const WEB_PORT = process.env.WEB_PORT || 3005;
const INVENTORY_PATH = path.join(__dirname, '../data/inventory.json');
const SCENARIOS_PATH = path.join(__dirname, '../data/scenarios');

console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║     Mock RFID Scanner TCP Server                          ║');
console.log('║     Simulating Invengo XC-RF862 UHF RFID Reader           ║');
console.log('╚═══════════════════════════════════════════════════════════╝');
console.log('');

logger.info('INIT', 'Initializing components...');

const inventoryManager = new InventoryManager(INVENTORY_PATH);

const scenarioManager = new ScenarioManager(SCENARIOS_PATH, inventoryManager);
scenarioManager.switchScenario('empty');

const tagSimulator = new TagSimulator(inventoryManager);

const appState = new AppState(tagSimulator);

const messageHandler = new MessageHandler(appState);

const webServer = new WebServer(WEB_PORT, appState, inventoryManager, scenarioManager);
webServer.start();

const tcpServer = new TCPServer(TCP_PORT, messageHandler, appState);
tcpServer.start();

console.log('');
logger.info('INIT', '✓ All systems ready!');
console.log('');
console.log('─────────────────────────────────────────────────────────────');
console.log(`  TCP Server:       localhost:${TCP_PORT}`);
console.log(`  Web Dashboard:    http://localhost:${WEB_PORT}`);
console.log('─────────────────────────────────────────────────────────────');
console.log('');

process.on('SIGINT', () => {
  console.log('');
  logger.info('SHUTDOWN', 'Shutting down gracefully...');

  appState.stopPolling();
  tcpServer.stop();
  webServer.stop();

  setTimeout(() => {
    process.exit(0);
  }, 500);
});

process.on('uncaughtException', (err) => {
  logger.error('FATAL', `Uncaught exception: ${err.message}`);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('FATAL', `Unhandled rejection: ${reason}`);
  process.exit(1);
});
