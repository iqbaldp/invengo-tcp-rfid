class RSSICalculator {
  calculateRSSI(baselineRSSI) {
    const variation = (Math.random() * 10) - 5;
    const rssi = baselineRSSI + variation;
    return Math.round(rssi * 10) / 10;
  }
}

module.exports = RSSICalculator;
