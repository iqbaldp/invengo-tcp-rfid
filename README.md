# Mock RFID Scanner TCP Server

Simulates the Invengo XC-RF862 UHF RFID Reader for rapid development without physical hardware access.

## 🎯 Features

- **100% Protocol Compatible** - Zero code changes required in React Native app
- **TCP Server** on port 5000 implementing Invengo protocol
- **Web Dashboard** on port 3000 for monitoring and control
- **Master Inventory System** - Manage 10 SKUs with 34+ EPCs
- **Intuitive Item Selection** - Browse SKUs and EPCs with checkboxes
- **Realistic Simulation**:
  - EPC duplication (60% once, 30% twice, 10% 3+ times)
  - RSSI variation (±5 dBm)
  - Read probability (70-95% per tag)
  - 50ms poll interval matching real device
- **Preset Scenarios** - Empty, Single Tag, Multiple Tags
- **Custom Selection Mode** - Select specific EPCs via web UI
- **Real-time Event Logging** - Monitor all tag events live

---

## 🚀 Quick Start

### Prerequisites

- Node.js v18.0.0 or higher
- npm or yarn

### Installation

```bash
# Clone or navigate to project directory
cd rfid-scanner-device-mock

# Install dependencies
npm install

# Start server
npm start
```

Server will start on:
- **TCP**: `localhost:5000`
- **Web Dashboard**: `http://localhost:3000`

---

## 📡 TCP Protocol

### Message Format

All messages are JSON terminated with null byte (`\0`).

### Commands

#### 1. antennaConfigs

Configure antenna settings.

**Request:**
```json
{"antennaConfigs":{"antennaPorts":[{"antenna":"ant1","power":"30dBm"}]}}
```

**Response:**
```json
{"antennaConfigs":{"success":{}}}
```

#### 2. inventoryTag (start scanning)

Start continuous scanning mode.

**Request:**
```json
{"inventoryTag":{"continuous":{}}}
```

**Response:**
```json
{"inventoryTag":{"success":{}}}
```

**Side Effect:** Server starts 50ms polling interval and generates tag events.

#### 3. inventoryTag (stop scanning)

Stop scanning mode.

**Request:**
```json
{"inventoryTag":{"off":{}}}
```

**Response:**
```json
{"inventoryTag":{"success":{}}}
```

**Side Effect:** Server stops polling.

#### 4. eventPoll

Retrieve accumulated tag events.

**Request:**
```json
{"eventPoll":{}}
```

**Response:**
```json
{
  "eventMsg": {
    "event": [
      {
        "tagMsg": {
          "tag": [
            {
              "epc": "E280699500004011E8A3662C",
              "antenna": "ant1",
              "rssi": 55,
              "timestamp": "2025-11-27T08:06:14.302Z"
            }
          ]
        }
      }
    ]
  }
}
```

**Note:** Events are cleared after each poll.

---

## 🎮 Web Dashboard Usage

### Preset Mode (Quick Testing)

1. Open `http://localhost:3000`
2. Select "Preset Scenario" radio button (default)
3. Choose from dropdown:
   - Empty Scan (0 items)
   - Single Tag (1 item)
   - Multiple Tags (5 items)
4. Connect TCP client and start scanning

### Custom Selection Mode (Granular Control)

1. Select "Custom Selection" radio button
2. **Left Panel - SKU Browser:**
   - Checkbox each SKU to auto-select all its EPCs
   - See item type badges (SENSITIVE, NON_SENSITIVE, OTHER)
   - See EPC count per SKU
3. **Right Panel - EPC Browser:**
   - Manually select/deselect individual EPCs
   - See EPC code, parent SKU, and RSSI baseline
4. **Bulk Actions:**
   - "Select All SKUs" - Select all SKUs and their EPCs
   - "Select All EPCs" - Select all individual EPCs
   - "Deselect All" - Clear all selections
5. Click "Apply Selection"
6. Connect TCP client and scan - only selected items will appear

### Real-time Monitoring

- **Status Panel:** Scanning mode, active scenario, item count
- **Statistics:** Total polls, total events, uptime
- **Event Log:** Live stream of all tag reads with timestamps
- **TCP Clients:** Count of connected TCP clients

---

## 🧪 Testing with netcat

```bash
# Start server first
npm start

# In another terminal, connect via netcat
nc localhost 5000

# Configure antenna
{"antennaConfigs":{"antennaPorts":[{"antenna":"ant1","power":"30dBm"}]}}^@

# Start scanning (^@ is Ctrl+@ for null byte)
{"inventoryTag":{"continuous":{}}}^@

# Poll events (run multiple times)
{"eventPoll":{}}^@
{"eventPoll":{}}^@
{"eventPoll":{}}^@

# Stop scanning
{"inventoryTag":{"off":{}}}^@
```

**Alternative using echo:**
```bash
echo -ne '{"antennaConfigs":{"antennaPorts":[{"antenna":"ant1","power":"30dBm"}]}}\0' | nc localhost 5000

echo -ne '{"inventoryTag":{"continuous":{}}}\0' | nc localhost 5000

echo -ne '{"eventPoll":{}}\0' | nc localhost 5000

echo -ne '{"inventoryTag":{"off":{}}}\0' | nc localhost 5000
```

---

## 📂 Project Structure

```
rfid-scanner-device-mock/
├── server/
│   ├── index.js                    # Main entry point
│   ├── tcp-server.js               # TCP server implementation
│   ├── web-server.js               # HTTP + Socket.IO server
│   ├── protocol/
│   │   ├── message-handler.js      # Command routing
│   │   └── commands.js             # Command implementations
│   ├── simulator/
│   │   ├── inventory-manager.js    # Master inventory management
│   │   ├── scenario-manager.js     # Preset scenarios
│   │   ├── tag-simulator.js        # Tag event generation
│   │   ├── epc-duplicator.js       # EPC duplication algorithm
│   │   └── rssi-calculator.js      # RSSI variation logic
│   ├── state/
│   │   └── app-state.js            # Centralized state
│   └── utils/
│       ├── null-byte-parser.js     # TCP message parsing
│       └── logger.js               # Structured logging
├── data/
│   ├── inventory.json              # Master inventory (10 SKUs, 34 EPCs)
│   └── scenarios/
│       ├── empty.json              # Empty scenario
│       ├── single-tag.json         # Single tag
│       └── multiple-tags.json      # Multiple tags
└── public/
    ├── index.html                  # Dashboard UI
    ├── styles.css                  # Styling
    └── app.js                      # Dashboard client logic
```

---

## 🗂️ Master Inventory

The inventory system contains:

- **10 SKUs** spanning realistic police equipment:
  - GUN-REV-001: Revolver Model X (SENSITIVE, 3 EPCs)
  - RADIO-UHF-001: UHF Radio Transceiver (SENSITIVE, 4 EPCs)
  - BATON-EXT-001: Extendable Baton (NON_SENSITIVE, 3 EPCs)
  - FLASH-LED-001: LED Flashlight (NON_SENSITIVE, 4 EPCs)
  - VEST-BAL-001: Ballistic Vest (SENSITIVE, 3 EPCs)
  - CUFFS-STL-001: Steel Handcuffs (SENSITIVE, 4 EPCs)
  - HELMET-TAC-001: Tactical Helmet (NON_SENSITIVE, 3 EPCs)
  - GPS-TRK-001: GPS Tracker (NON_SENSITIVE, 2 EPCs)
  - CAMERA-BDY-001: Body Camera (SENSITIVE, 5 EPCs)
  - WHISTLE-SIG-001: Signal Whistle (OTHER, 3 EPCs)

- **34 Total EPCs** with unique identifiers
- Each EPC has configurable:
  - RSSI baseline (-38 to -56 dBm)
  - Antenna (1-4)
  - Read probability (0.81-0.99)

---

## ⚙️ Configuration

### Environment Variables

```bash
TCP_PORT=5000          # TCP server port (default: 5000)
WEB_PORT=3000          # Web dashboard port (default: 3000)
LOG_LEVEL=INFO         # Logging level: ERROR, WARN, INFO, DEBUG
```

### Modifying Inventory

Edit `data/inventory.json` to add/modify SKUs and EPCs:

```json
{
  "skus": [
    {
      "sku_code": "NEW-SKU-001",
      "item_name": "New Item",
      "item_type": "SENSITIVE",
      "description": "Description",
      "epcs": [
        {
          "epc_code": "E280...",
          "rssi_baseline": -45,
          "antenna": 1,
          "read_probability": 0.90
        }
      ]
    }
  ]
}
```

### Creating Preset Scenarios

Add JSON files to `data/scenarios/`:

```json
{
  "name": "My Scenario",
  "description": "Description",
  "selected_epcs": [
    "E280699500004011E8A3662C",
    "E280699500005011E8A31A2C"
  ]
}
```

---

## 🐛 Troubleshooting

### Port Already in Use

```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Restart server
npm start
```

### TCP Connection Issues

1. Verify server is running (check logs)
2. Check firewall settings
3. Ensure correct IP/port in React Native app
4. Test with netcat first

### Dashboard Not Loading

1. Navigate to `http://localhost:3000` (not https)
2. Check browser console for errors
3. Verify Socket.IO connection in DevTools

### No Events Appearing

1. Ensure scenario is selected (check dashboard)
2. Verify scanning mode is "continuous"
3. Check if items are selected in custom mode
4. Look at server logs for errors

---

## 📊 Performance

- **Poll Interval:** 50ms (matches real device)
- **Max Event Queue:** 10,000 events (auto-drops oldest)
- **Max Log Entries:** 500 (dashboard auto-truncates)
- **Memory Usage:** < 100MB typical
- **CPU Usage:** < 5% idle, < 20% during heavy scanning

---

## 🔧 Development

### Run in Development Mode

```bash
npm run dev  # Auto-restart on file changes (requires nodemon)
```

### Logging Levels

Set `LOG_LEVEL=DEBUG` for verbose output:

```bash
LOG_LEVEL=DEBUG npm start
```

---

## 📝 License

MIT

---

## 🤝 Contributing

This is a development tool for internal use. For issues or enhancements, contact the project lead.

---

## 📞 Support

For questions or issues:
1. Check server logs for error messages
2. Review this README
3. Test with netcat to isolate issues
4. Contact development team

---

**Version:** 1.0.0
**Last Updated:** November 27, 2025
