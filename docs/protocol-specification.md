# RFID Scanner TCP Protocol Specification

**Version:** 1.0.0
**Device:** Invengo XC-RF862 UHF RFID Reader (Simulated)
**Date:** November 27, 2025

---

## Overview

This document specifies the TCP protocol for communicating with the mock RFID scanner server. The protocol is designed to be 100% compatible with the Invengo XC-RF862 UHF RFID Reader.

---

## Connection

- **Protocol:** TCP/IP
- **Port:** 5000 (default, configurable via `TCP_PORT`)
- **Host:** `localhost` or LAN IP address
- **Encoding:** UTF-8

---

## Message Format

### Structure

All messages (both requests and responses) follow this structure:

```
[JSON Message]\0
```

Where:
- `[JSON Message]` - Valid JSON object
- `\0` - Null byte terminator (0x00)

### Important Notes

1. **Null Byte Termination is Mandatory** - Every message must end with `\0`
2. **Multiple Messages** - Can be sent in quick succession
3. **Buffering** - Server handles fragmented messages correctly
4. **No Line Breaks** - JSON should be compact (no newlines within message)

---

## Command Reference

### 1. antennaConfigs

Configure RFID antenna settings.

#### Request

```json
{
  "antennaConfigs": {
    "antennaPorts": [
      {
        "antenna": "ant1",
        "power": "30dBm"
      }
    ]
  }
}
```

**Parameters:**
- `antennaPorts` (array) - List of antenna configurations
  - `antenna` (string) - Antenna identifier (`ant1`, `ant2`, `ant3`, `ant4`)
  - `power` (string) - Power level (e.g., `"30dBm"`)

#### Response

```json
{
  "antennaConfigs": {
    "success": {}
  }
}
```

**Success:** Empty success object indicates configuration accepted.

**Error:** Not applicable for this command.

---

### 2. inventoryTag (continuous mode)

Start continuous tag inventory scanning.

#### Request

```json
{
  "inventoryTag": {
    "continuous": {}
  }
}
```

**Parameters:**
- `continuous` (object) - Empty object to indicate continuous mode

#### Response

```json
{
  "inventoryTag": {
    "success": {}
  }
}
```

**Side Effects:**
1. Server enters continuous scanning mode
2. Internal 50ms polling timer starts
3. Tag events accumulate in event queue
4. Events available via `eventPoll` command

**Success:** Empty success object.

---

### 3. inventoryTag (off mode)

Stop tag inventory scanning.

#### Request

```json
{
  "inventoryTag": {
    "off": {}
  }
}
```

**Parameters:**
- `off` (object) - Empty object to stop scanning

#### Response

```json
{
  "inventoryTag": {
    "success": {}
  }
}
```

**Side Effects:**
1. Server stops scanning
2. Polling timer stopped
3. No new events generated
4. Existing events in queue remain available

**Success:** Empty success object.

---

### 4. eventPoll

Retrieve accumulated tag events.

#### Request

```json
{
  "eventPoll": {}
}
```

**Parameters:** None (empty object)

#### Response (With Events)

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
      },
      {
        "tagMsg": {
          "tag": [
            {
              "epc": "E280699500005011E8A31A2C",
              "antenna": "ant1",
              "rssi": 58,
              "timestamp": "2025-11-27T08:06:14.302Z"
            }
          ]
        }
      }
    ]
  }
}
```

#### Response (No Events)

```json
{
  "eventMsg": {
    "event": []
  }
}
```

**Response Structure:**
- `eventMsg` (object) - Event message container
  - `event` (array) - List of event objects
    - `tagMsg` (object) - Tag message container
      - `tag` (array) - List of tag reads (typically 1 item per event)
        - `epc` (string) - Electronic Product Code (24 hex characters)
        - `antenna` (string) - Antenna that detected the tag (`ant1`, `ant2`, etc.)
        - `rssi` (number) - Received Signal Strength Indicator (dBm)
        - `timestamp` (string) - ISO 8601 timestamp

**Important Notes:**
1. **Queue Clearing:** Events are removed from queue after poll
2. **Duplicate EPCs:** Same EPC may appear multiple times (realistic behavior)
3. **Empty Response:** If no scanning or no tags, returns empty event array

---

## Event Generation Behavior

### Realistic Simulation

The mock server simulates realistic RFID reader behavior:

#### EPC Duplication

Each tag read has probabilistic duplication:

- **60% probability** - Tag appears once in poll
- **30% probability** - Tag appears twice in poll
- **10% probability** - Tag appears 3-5 times in poll

**Reason:** Real RFID readers re-read tags multiple times per poll cycle due to continuous radio wave transmission.

#### RSSI Variation

Signal strength varies per read:

- **Baseline RSSI** - Configured in inventory (e.g., -45 dBm)
- **Variation** - ±5 dBm random variation per read
- **Formula:** `actual_rssi = baseline_rssi + random(-5, 5)`

**Reason:** Signal strength fluctuates based on tag orientation, position, and environmental factors.

#### Read Probability

Not all tags are detected in every poll:

- **Default:** 85% probability per tag per poll
- **Configurable:** Set per EPC in inventory (70-99%)
- **Behavior:** If tag not read, may appear in next poll

**Reason:** RF collisions and environmental interference cause occasional missed reads.

#### Poll Timing

- **Interval:** 50ms (matches real device)
- **Accuracy:** JavaScript timer (sufficient for simulation)

---

## Error Handling

### Invalid Command

**Request:**
```json
{
  "unknownCommand": {}
}
```

**Response:**
```json
{
  "error": {
    "message": "Unknown command: unknownCommand"
  }
}
```

### Malformed JSON

If invalid JSON is sent, server logs error but does not crash. No response sent for unparsable messages.

---

## Example Communication Flows

### Flow 1: Simple Scan Session

```
Client → Server: {"antennaConfigs":{"antennaPorts":[{"antenna":"ant1","power":"30dBm"}]}}\0
Server → Client: {"antennaConfigs":{"success":{}}}\0

Client → Server: {"inventoryTag":{"continuous":{}}}\0
Server → Client: {"inventoryTag":{"success":{}}}\0

[Wait 200ms for tags to accumulate]

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[...tags...]}}\0

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[...more tags...]}}\0

Client → Server: {"inventoryTag":{"off":{}}}\0
Server → Client: {"inventoryTag":{"success":{}}}\0

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[]}}\0
```

### Flow 2: Rapid Polling

```
Client → Server: {"inventoryTag":{"continuous":{}}}\0
Server → Client: {"inventoryTag":{"success":{}}}\0

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[...]}}\0

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[...]}}\0

Client → Server: {"eventPoll":{}}\0
Server → Client: {"eventMsg":{"event":[...]}}\0

[Continuous rapid polling is supported]
```

---

## Data Format Specifications

### EPC Format

**Standard EPC-96:**
- **Length:** 24 hexadecimal characters
- **Example:** `E280699500004011E8A3662C`
- **Structure:**
  ```
  E2 80699500 0040 11E8A3662C
  │  │       │    │
  │  │       │    └─ Item Reference (6 hex chars)
  │  │       └────── Serial Number (4 hex chars)
  │  └────────────── Manager Number (7 hex chars)
  └───────────────── Header (2 hex chars)
  ```

### RSSI Range

- **Typical Range:** -30 dBm (strong) to -70 dBm (weak)
- **Server Range:** -38 dBm to -56 dBm (baseline)
- **With Variation:** Can range ±5 dBm from baseline

### Timestamp Format

- **Format:** ISO 8601 with milliseconds
- **Example:** `2025-11-27T08:06:14.302Z`
- **Timezone:** UTC (Z suffix)

---

## Performance Characteristics

### Latency

- **Command Response:** < 10ms
- **Event Generation:** 50ms interval
- **Network Overhead:** Minimal (localhost)

### Throughput

- **Max Events per Poll:** ~500 (theoretical)
- **Typical Events per Poll:** 5-50 (depends on selection)
- **Polls per Second:** ~20

### Queue Management

- **Max Queue Size:** 10,000 events
- **Overflow Behavior:** Drops oldest events
- **Warning Threshold:** 8,000 events (80%)

---

## Best Practices

### Client Implementation

1. **Always Terminate with Null Byte** - Don't forget `\0`
2. **Handle Duplicates** - Deduplicate EPCs on client side
3. **Poll Regularly** - Don't let event queue overflow
4. **Check for Errors** - Handle error responses gracefully
5. **Close Properly** - Stop scanning before disconnecting

### Testing

1. **Use netcat** - Quick testing: `nc localhost 5000`
2. **Echo with null byte** - `echo -ne '{"eventPoll":{}}\0' | nc localhost 5000`
3. **Verify Protocol** - Check responses match spec exactly
4. **Test Edge Cases** - Empty scans, rapid polling, long sessions

---

## Compatibility Notes

### Differences from Real Device

1. **Simplified Response** - Some nested structures simplified
2. **No TID/User Memory** - Only EPC supported
3. **No GPIO Events** - RFID events only
4. **Single Antenna** - Only `ant1` used in responses
5. **Instant Tag Discovery** - Real devices may have delay

### Guaranteed Compatibility

- ✅ Message format (JSON + null byte)
- ✅ Command names and structure
- ✅ Response structure
- ✅ EPC format
- ✅ Event format
- ✅ Error handling

---

## Appendix A: Quick Reference

### All Commands

| Command | Mode | Purpose |
|---------|------|---------|
| `antennaConfigs` | - | Configure antennas |
| `inventoryTag` | `continuous` | Start scanning |
| `inventoryTag` | `off` | Stop scanning |
| `eventPoll` | - | Get events |

### Response Types

| Success | Error |
|---------|-------|
| `{"commandName":{"success":{}}}` | `{"error":{"message":"..."}}` |

### Common EPCs (from inventory)

```
E280699500004011E8A3662C  # GUN-REV-001 (Revolver)
E280699500005011E8A31A2C  # RADIO-UHF-001 (Radio)
E280699500005011E8A3162C  # BATON-EXT-001 (Baton)
E280699500005011E8A3BA2C  # FLASH-LED-001 (Flashlight)
E280699500004011E8A2FE2C  # VEST-BAL-001 (Vest)
```

---

**Document Version:** 1.0.0
**Last Updated:** November 27, 2025
**Maintained By:** Development Team
