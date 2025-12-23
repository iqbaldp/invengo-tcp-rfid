const http = require('http');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');
const logger = require('./utils/logger');

class WebServer {
  constructor(port, appState, inventoryManager, scenarioManager) {
    this.port = port;
    this.appState = appState;
    this.inventoryManager = inventoryManager;
    this.scenarioManager = scenarioManager;
    this.server = null;
    this.io = null;
  }

  start() {
    this.server = http.createServer((req, res) => {
      this.handleStaticFile(req, res);
    });

    this.io = new Server(this.server);
    this.appState.setSocketIO(this.io);

    this.setupSocketIO();

    this.server.listen(this.port, () => {
      logger.info('WEB', `Web Dashboard: http://localhost:${this.port}`);
    });
  }

  handleStaticFile(req, res) {
    let filePath = req.url === '/' ? '/index.html' : req.url;
    filePath = path.join(__dirname, '..', 'public', filePath);

    const extname = path.extname(filePath);
    const contentTypeMap = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.json': 'application/json'
    };

    const contentType = contentTypeMap[extname] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  }

  setupSocketIO() {
    this.io.on('connection', (socket) => {
      logger.info('WEB', 'Dashboard client connected');

      socket.emit('initialState', {
        antennaConfig: this.appState.getAntennaConfig(),
        scanningMode: this.appState.getScanningMode(),
        currentScenario: this.scenarioManager.getCurrentScenarioKey(),
        scenarios: this.scenarioManager.getScenarios(),
        skus: this.inventoryManager.getSKUs(),
        epcs: this.inventoryManager.getEPCs(),
        stats: this.appState.getStats()
      });

      socket.on('switchScenario', (scenarioKey) => {
        try {
          this.appState.clearEventQueue();
          this.scenarioManager.switchScenario(scenarioKey);
          this.io.emit('scenarioChanged', {
            scenarioKey,
            scenario: this.scenarioManager.getCurrentScenario(),
            selectionCount: this.inventoryManager.getSelectionCount()
          });
        } catch (error) {
          logger.error('WEB', `Error switching scenario: ${error.message}`);
          socket.emit('error', { message: error.message });
        }
      });

      socket.on('applyCustomSelection', (epcCodes) => {
        try {
          this.appState.clearEventQueue();
          this.inventoryManager.setSelection(epcCodes);
          this.io.emit('customSelectionApplied', {
            selectionCount: epcCodes.length,
            epcCodes
          });
          logger.info('WEB', `Custom selection applied: ${epcCodes.length} items`);
        } catch (error) {
          logger.error('WEB', `Error applying custom selection: ${error.message}`);
          socket.emit('error', { message: error.message });
        }
      });

      socket.on('getInventory', () => {
        socket.emit('inventoryLoaded', {
          skus: this.inventoryManager.getSKUs(),
          epcs: this.inventoryManager.getEPCs()
        });
      });

      socket.on('disconnect', () => {
        logger.info('WEB', 'Dashboard client disconnected');
      });
    });
  }

  stop() {
    if (this.server) {
      this.server.close(() => {
        logger.info('WEB', 'Web server stopped');
      });
    }
  }
}

module.exports = WebServer;
