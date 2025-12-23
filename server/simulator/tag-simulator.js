const EPCDuplicator = require('./epc-duplicator');
const RSSICalculator = require('./rssi-calculator');

class TagSimulator {
  constructor(inventoryManager) {
    this.inventoryManager = inventoryManager;
    this.epcDuplicator = new EPCDuplicator();
    this.rssiCalculator = new RSSICalculator();
  }

  generatePollEvents() {
    const selectedEPCs = this.inventoryManager.getSelection();
    console.log(`[TagSimulator] Generating poll events for ${selectedEPCs.length} selected EPCs`);
    const events = [];

    for (const epcData of selectedEPCs) {
      if (Math.random() > epcData.read_probability) {
        continue;
      }

      const dupCount = this.epcDuplicator.getDuplicationCount();

      for (let i = 0; i < dupCount; i++) {
        events.push({
          epc: epcData.epc_code,
          antenna: `ant${epcData.antenna}`,
          rssi: this.rssiCalculator.calculateRSSI(epcData.rssi_baseline),
          timestamp: new Date().toISOString()
        });
      }
    }

    return events;
  }
}

module.exports = TagSimulator;
