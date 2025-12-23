const fs = require('fs');
const path = require('path');

class ScenarioManager {
  constructor(scenariosPath, inventoryManager) {
    this.scenariosPath = scenariosPath;
    this.inventoryManager = inventoryManager;
    this.scenarios = new Map();
    this.currentScenario = null;

    this.loadScenarios();
  }

  loadScenarios() {
    try {
      const files = fs.readdirSync(this.scenariosPath);
      const jsonFiles = files.filter(f => f.endsWith('.json'));

      jsonFiles.forEach(file => {
        const filePath = path.join(this.scenariosPath, file);
        const data = fs.readFileSync(filePath, 'utf8');
        const scenario = JSON.parse(data);

        this.validateScenario(scenario);

        const scenarioKey = path.basename(file, '.json');
        this.scenarios.set(scenarioKey, scenario);
      });

      console.log(`✓ Loaded ${this.scenarios.size} preset scenarios`);
    } catch (error) {
      console.error('Failed to load scenarios:', error.message);
      throw error;
    }
  }

  validateScenario(scenario) {
    if (!scenario.name || !scenario.description) {
      throw new Error('Invalid scenario: missing name or description');
    }

    if (!Array.isArray(scenario.selected_epcs)) {
      throw new Error('Invalid scenario: selected_epcs must be an array');
    }

    scenario.selected_epcs.forEach(epcCode => {
      const epc = this.inventoryManager.getEPC(epcCode);
      if (!epc) {
        throw new Error(`Scenario references invalid EPC: ${epcCode}`);
      }
    });
  }

  getScenarios() {
    const list = [];
    this.scenarios.forEach((scenario, key) => {
      list.push({
        key,
        name: scenario.name,
        description: scenario.description,
        item_count: scenario.selected_epcs.length
      });
    });
    return list;
  }

  switchScenario(scenarioKey) {
    const scenario = this.scenarios.get(scenarioKey);
    if (!scenario) {
      throw new Error(`Scenario not found: ${scenarioKey}`);
    }

    this.currentScenario = scenarioKey;
    this.inventoryManager.setSelection(scenario.selected_epcs);

    console.log(`Switched to scenario: ${scenario.name} (${scenario.selected_epcs.length} items)`);
    return scenario;
  }

  getCurrentScenario() {
    if (!this.currentScenario) return null;
    return this.scenarios.get(this.currentScenario);
  }

  getCurrentScenarioKey() {
    return this.currentScenario;
  }
}

module.exports = ScenarioManager;
