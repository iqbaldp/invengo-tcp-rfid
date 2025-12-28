const EPCDuplicator = require('./epc-duplicator');
const RSSICalculator = require('./rssi-calculator');

class TagSimulator {
  constructor(inventoryManager) {
    this.inventoryManager = inventoryManager;
    this.epcDuplicator = new EPCDuplicator();
    this.rssiCalculator = new RSSICalculator();
  }

  generatePollEvents(activeAntennas = ['ant1', 'ant2', 'ant3', 'ant4']) {
    const selectedEPCs = this.inventoryManager.getSelection();

    const filteredEPCs = selectedEPCs.filter(epc =>
      activeAntennas.includes(`ant${epc.antenna}`)
    );

    console.log(`[TagSimulator] Active antennas: ${activeAntennas.join(', ')} | EPCs: ${selectedEPCs.length} total, ${filteredEPCs.length} in range`);
    const events = [];

    for (const epcData of filteredEPCs) {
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
