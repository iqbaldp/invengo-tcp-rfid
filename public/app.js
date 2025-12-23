const socket = io();

const connectionStatus = document.getElementById('connection-status');
const tcpClients = document.getElementById('tcp-clients');
const scanningMode = document.getElementById('scanning-mode');
const activeScenario = document.getElementById('active-scenario');
const itemsInScanner = document.getElementById('items-in-scanner');
const statPolls = document.getElementById('stat-polls');
const statEvents = document.getElementById('stat-events');
const statUptime = document.getElementById('stat-uptime');
const logContainer = document.getElementById('log-container');
const clearLogButton = document.getElementById('clear-log');
const autoScrollCheckbox = document.getElementById('auto-scroll');
const skuItems = document.getElementById('sku-items');
const selectedCount = document.getElementById('selected-count');
const applySelectionButton = document.getElementById('apply-selection');
const clearAllSelectionButton = document.getElementById('clear-all-selection');
const scenarioSelect = document.getElementById('scenario-select');
const loadScenarioButton = document.getElementById('load-scenario-btn');

let inventory = { skus: [], epcs: [] };
let scenarios = new Map();
let selectedEPCs = new Set();
let expandedSKUs = new Set();

socket.on('connect', () => {
  connectionStatus.textContent = 'Connected';
  connectionStatus.classList.add('connected');
  addLogEntry('info', 'Connected to server');
});

socket.on('disconnect', () => {
  connectionStatus.textContent = 'Disconnected';
  connectionStatus.classList.remove('connected');
  addLogEntry('error', 'Disconnected from server');
});

socket.on('initialState', (state) => {
  console.log('Initial state received:', state);

  inventory.skus = state.skus || [];
  inventory.epcs = state.epcs || [];

  if (state.scenarios && Array.isArray(state.scenarios)) {
    scenarios = new Map(state.scenarios.map(s => [s.key, s]));
    populateScenarios();
  }

  activeScenario.textContent = state.currentScenario || 'Custom Selection';

  scanningMode.textContent = state.scanningMode.toUpperCase();
  scanningMode.className = 'badge';
  if (state.scanningMode === 'continuous') {
    scanningMode.classList.add('active');
  }

  updateStats(state.stats);

  populateSKUs();

  tcpClients.textContent = `TCP: ${state.stats.connectedClients || 0}`;
});

socket.on('customSelectionApplied', (data) => {
  addLogEntry('info', `Custom selection applied: ${data.selectionCount} items`);
  itemsInScanner.textContent = data.selectionCount;
  activeScenario.textContent = 'Custom Selection';
  scenarioSelect.value = '';
});

socket.on('scenarioChanged', (data) => {
  addLogEntry('info', `Scenario loaded: ${data.scenario.name} (${data.selectionCount} items)`);
  itemsInScanner.textContent = data.selectionCount;
  activeScenario.textContent = data.scenario.name;

  selectedEPCs = new Set(data.scenario.selected_epcs);
  updateCheckboxes();
  updateTotalCount();
});

socket.on('scanningModeChanged', (data) => {
  scanningMode.textContent = data.mode.toUpperCase();
  scanningMode.className = 'badge';
  if (data.mode === 'continuous') {
    scanningMode.classList.add('active');
  }
  addLogEntry('info', `Scanning mode: ${data.mode}`);
});

socket.on('pollExecuted', (data) => {
  statPolls.textContent = data.pollCount;

  data.events.forEach(event => {
    addLogEntry('event', `EPC: ${event.epc} | RSSI: ${event.rssi} dBm | Antenna: ${event.antenna}`);
  });
});

socket.on('tcpClientCountChanged', (data) => {
  tcpClients.textContent = `TCP: ${data.count}`;
});

socket.on('error', (data) => {
  addLogEntry('error', data.message);
});

applySelectionButton.addEventListener('click', () => {
  const epcCodes = Array.from(selectedEPCs);
  socket.emit('applyCustomSelection', epcCodes);
});

clearAllSelectionButton.addEventListener('click', () => {
  console.log('Clear All clicked - clearing selection and applying empty array');
  selectedEPCs.clear();
  updateCheckboxes();
  updateTotalCount();
  socket.emit('applyCustomSelection', []);
  console.log('Sent empty array to server');
});

clearLogButton.addEventListener('click', () => {
  logContainer.innerHTML = '';
});

scenarioSelect.addEventListener('change', () => {
  loadScenarioButton.disabled = !scenarioSelect.value;
});

loadScenarioButton.addEventListener('click', () => {
  const scenarioKey = scenarioSelect.value;
  if (scenarioKey) {
    socket.emit('switchScenario', scenarioKey);
  }
});

function populateScenarios() {
  scenarioSelect.innerHTML = '<option value="">-- Select Preset --</option>';

  scenarios.forEach((scenario, key) => {
    const option = document.createElement('option');
    option.value = key;
    const itemCount = scenario.item_count || (scenario.selected_epcs ? scenario.selected_epcs.length : 0);
    option.textContent = `${scenario.name} (${itemCount} items)`;
    scenarioSelect.appendChild(option);
  });
}

function populateSKUs() {
  skuItems.innerHTML = '';
  console.log('Populating SKUs, inventory:', inventory);

  inventory.skus.forEach(sku => {
    console.log('Processing SKU:', sku.sku_code, 'EPCs:', sku.epcs ? sku.epcs.length : 0);

    const skuCard = document.createElement('div');
    skuCard.className = 'sku-card';
    skuCard.dataset.sku = sku.sku_code;

    const badgeClass = sku.item_type === 'SENSITIVE' ? 'sensitive' : (sku.item_type === 'NON_SENSITIVE' ? 'non-sensitive' : 'other');
    const maxEpcs = sku.epc_codes ? sku.epc_codes.length : 0;

    const skuHeader = document.createElement('div');
    skuHeader.className = 'sku-header';
    skuHeader.innerHTML = `
      <div class="sku-info">
        <div class="sku-title">
          <strong>${sku.item_name}</strong>
          <span class="item-badge ${badgeClass}">${sku.item_type}</span>
        </div>
        <div class="sku-desc">${sku.sku_code}</div>
      </div>
      <div class="sku-controls">
        <button class="btn-select-all">All</button>
        <button class="btn-select-scanned">Scanned Only</button>
        <button class="btn-deselect">Clear</button>
        <span class="expand-icon">▼</span>
      </div>
    `;

    const epcContainer = document.createElement('div');
    epcContainer.className = 'epc-container';
    epcContainer.style.display = 'none';

    if (sku.epcs && sku.epcs.length > 0) {
      console.log('Adding EPCs for', sku.sku_code);
      sku.epcs.forEach(epc => {
        const epcItem = document.createElement('div');
        epcItem.className = 'epc-item';

        const statusClass = epc.status === 'Scanned' ? 'scanned' : 'unscanned';

        epcItem.innerHTML = `
          <input type="checkbox" data-epc="${epc.epc_code}" data-sku="${sku.sku_code}">
          <div class="epc-info">
            <span class="epc-code">${epc.epc_code}</span>
            <span class="status-badge ${statusClass}">${epc.status}</span>
          </div>
        `;

        const checkbox = epcItem.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', handleEPCChange);

        epcContainer.appendChild(epcItem);
      });
    } else {
      console.warn('No EPCs found for SKU:', sku.sku_code);
    }

    skuHeader.addEventListener('click', (e) => {
      if (!e.target.closest('button')) {
        toggleExpand(sku.sku_code);
      }
    });

    const btnSelectAll = skuHeader.querySelector('.btn-select-all');
    btnSelectAll.addEventListener('click', (e) => {
      e.stopPropagation();
      selectAllEPCsForSKU(sku.sku_code);
    });

    const btnSelectScanned = skuHeader.querySelector('.btn-select-scanned');
    btnSelectScanned.addEventListener('click', (e) => {
      e.stopPropagation();
      selectScannedEPCsForSKU(sku.sku_code);
    });

    const btnDeselect = skuHeader.querySelector('.btn-deselect');
    btnDeselect.addEventListener('click', (e) => {
      e.stopPropagation();
      deselectAllEPCsForSKU(sku.sku_code);
    });

    skuCard.appendChild(skuHeader);
    skuCard.appendChild(epcContainer);
    skuItems.appendChild(skuCard);
  });

  updateTotalCount();
}

function toggleExpand(skuCode) {
  console.log('Toggle expand for:', skuCode);
  const skuCard = document.querySelector(`.sku-card[data-sku="${skuCode}"]`);
  if (!skuCard) {
    console.error('SKU card not found:', skuCode);
    return;
  }

  const epcContainer = skuCard.querySelector('.epc-container');
  const expandIcon = skuCard.querySelector('.expand-icon');

  console.log('EPC Container:', epcContainer, 'Children:', epcContainer.children.length);

  if (expandedSKUs.has(skuCode)) {
    expandedSKUs.delete(skuCode);
    epcContainer.style.display = 'none';
    expandIcon.textContent = '▼';
    console.log('Collapsed');
  } else {
    expandedSKUs.add(skuCode);
    epcContainer.style.display = 'block';
    expandIcon.textContent = '▲';
    console.log('Expanded');
  }
}

function handleEPCChange(e) {
  const epcCode = e.target.dataset.epc;

  if (e.target.checked) {
    selectedEPCs.add(epcCode);
  } else {
    selectedEPCs.delete(epcCode);
  }

  updateTotalCount();
}

function selectAllEPCsForSKU(skuCode) {
  const sku = inventory.skus.find(s => s.sku_code === skuCode);
  if (!sku || !sku.epcs) return;

  sku.epcs.forEach(epc => selectedEPCs.add(epc.epc_code));
  updateCheckboxes();
  updateTotalCount();
}

function selectScannedEPCsForSKU(skuCode) {
  const sku = inventory.skus.find(s => s.sku_code === skuCode);
  if (!sku || !sku.epcs) return;

  sku.epcs.forEach(epc => {
    if (epc.status === 'Scanned') {
      selectedEPCs.add(epc.epc_code);
    }
  });

  updateCheckboxes();
  updateTotalCount();
}

function deselectAllEPCsForSKU(skuCode) {
  const sku = inventory.skus.find(s => s.sku_code === skuCode);
  if (!sku || !sku.epcs) return;

  sku.epcs.forEach(epc => selectedEPCs.delete(epc.epc_code));
  updateCheckboxes();
  updateTotalCount();
}

function updateCheckboxes() {
  document.querySelectorAll('input[type="checkbox"][data-epc]').forEach(checkbox => {
    checkbox.checked = selectedEPCs.has(checkbox.dataset.epc);
  });
}

function updateTotalCount() {
  selectedCount.textContent = `${selectedEPCs.size} EPCs`;
  itemsInScanner.textContent = selectedEPCs.size;
}

function addLogEntry(type, message) {
  const entry = document.createElement('div');
  entry.className = `log-entry log-${type}`;

  const timestamp = document.createElement('span');
  timestamp.className = 'log-timestamp';
  timestamp.textContent = new Date().toLocaleTimeString();

  const content = document.createElement('span');
  content.className = 'log-content';
  content.textContent = message;

  entry.appendChild(timestamp);
  entry.appendChild(content);
  logContainer.appendChild(entry);

  if (autoScrollCheckbox.checked) {
    logContainer.scrollTop = logContainer.scrollHeight;
  }

  while (logContainer.children.length > 500) {
    logContainer.removeChild(logContainer.firstChild);
  }
}

function updateStats(stats) {
  statPolls.textContent = stats.totalPolls || 0;
  statEvents.textContent = stats.totalEvents || 0;
  statUptime.textContent = formatUptime(stats.uptime || 0);
}

function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
}

setInterval(() => {
  const uptimeEl = document.getElementById('stat-uptime');
  if (uptimeEl && uptimeEl.textContent !== '0s') {
    const currentText = uptimeEl.textContent;
    const parts = currentText.match(/(\d+)([hms])/g);
    if (parts) {
      let totalSeconds = 0;
      parts.forEach(part => {
        const value = parseInt(part);
        if (part.endsWith('h')) totalSeconds += value * 3600;
        if (part.endsWith('m')) totalSeconds += value * 60;
        if (part.endsWith('s')) totalSeconds += value;
      });
      totalSeconds++;
      uptimeEl.textContent = formatUptime(totalSeconds);
    }
  }
}, 1000);
