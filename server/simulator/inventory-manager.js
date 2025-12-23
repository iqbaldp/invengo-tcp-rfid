const fs = require('fs');
const path = require('path');

class InventoryManager {
  constructor(inventoryPath) {
    this.inventoryPath = inventoryPath;
    this.skus = new Map();
    this.epcs = new Map();
    this.currentSelection = new Set();

    this.loadInventory();
  }

  loadInventory() {
    try {
      const data = fs.readFileSync(this.inventoryPath, 'utf8');
      const inventory = JSON.parse(data);

      this.validateInventory(inventory);

      inventory.skus.forEach(sku => {
        this.skus.set(sku.sku_code, {
          sku_code: sku.sku_code,
          item_name: sku.item_name,
          item_type: sku.item_type,
          description: sku.description,
          epc_codes: sku.epcs.map(e => e.epc_code),
          epcs: sku.epcs
        });

        sku.epcs.forEach(epc => {
          this.epcs.set(epc.epc_code, {
            epc_code: epc.epc_code,
            sku_code: sku.sku_code,
            rssi_baseline: epc.rssi_baseline,
            antenna: epc.antenna,
            read_probability: epc.read_probability,
            status: epc.status
          });
        });
      });

      console.log(`✓ Loaded ${this.skus.size} SKUs with ${this.epcs.size} EPCs`);
    } catch (error) {
      console.error('Failed to load inventory:', error.message);
      throw error;
    }
  }

  validateInventory(inventory) {
    if (!inventory || !Array.isArray(inventory.skus)) {
      throw new Error('Invalid inventory format: missing skus array');
    }

    inventory.skus.forEach((sku, index) => {
      if (!sku.sku_code || !sku.item_name || !sku.item_type) {
        throw new Error(`Invalid SKU at index ${index}: missing required fields`);
      }

      if (!Array.isArray(sku.epcs) || sku.epcs.length === 0) {
        throw new Error(`SKU ${sku.sku_code} has no EPCs`);
      }

      sku.epcs.forEach((epc, epcIndex) => {
        if (!epc.epc_code || typeof epc.rssi_baseline !== 'number') {
          throw new Error(`Invalid EPC at SKU ${sku.sku_code}, index ${epcIndex}`);
        }

        epc.antenna = epc.antenna || 1;
        epc.read_probability = epc.read_probability ?? 0.85;
      });
    });
  }

  getSKUs() {
    return Array.from(this.skus.values());
  }

  getEPCs() {
    return Array.from(this.epcs.values());
  }

  getSKU(skuCode) {
    return this.skus.get(skuCode);
  }

  getEPC(epcCode) {
    return this.epcs.get(epcCode);
  }

  getEPCsBySKU(skuCode) {
    const sku = this.skus.get(skuCode);
    if (!sku) return [];

    return sku.epc_codes.map(epcCode => this.epcs.get(epcCode)).filter(Boolean);
  }

  setSelection(epcCodes) {
    this.currentSelection = new Set(epcCodes);
    console.log(`Selection updated: ${this.currentSelection.size} items`);
    if (this.currentSelection.size === 0) {
      console.log('WARNING: Selection is now EMPTY - no EPCs will be scanned');
    } else {
      console.log('Selected EPCs:', Array.from(this.currentSelection).slice(0, 5).join(', '), '...');
    }
  }

  getSelection() {
    return Array.from(this.currentSelection).map(epcCode => this.epcs.get(epcCode)).filter(Boolean);
  }

  clearSelection() {
    this.currentSelection.clear();
    console.log('Selection cleared');
  }

  getSelectionCount() {
    return this.currentSelection.size;
  }

  isEPCSelected(epcCode) {
    return this.currentSelection.has(epcCode);
  }

  addToSelection(epcCodes) {
    if (Array.isArray(epcCodes)) {
      epcCodes.forEach(epc => this.currentSelection.add(epc));
    } else {
      this.currentSelection.add(epcCodes);
    }
  }

  removeFromSelection(epcCodes) {
    if (Array.isArray(epcCodes)) {
      epcCodes.forEach(epc => this.currentSelection.delete(epc));
    } else {
      this.currentSelection.delete(epcCodes);
    }
  }

  selectAllEPCsForSKU(skuCode) {
    const epcs = this.getEPCsBySKU(skuCode);
    epcs.forEach(epc => this.currentSelection.add(epc.epc_code));
  }

  deselectAllEPCsForSKU(skuCode) {
    const epcs = this.getEPCsBySKU(skuCode);
    epcs.forEach(epc => this.currentSelection.delete(epc.epc_code));
  }
}

module.exports = InventoryManager;
