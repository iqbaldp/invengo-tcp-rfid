class EPCDuplicator {
  getDuplicationCount() {
    const rand = Math.random();

    if (rand < 0.60) {
      return 1;
    } else if (rand < 0.90) {
      return 2;
    } else {
      return 3 + Math.floor(Math.random() * 3);
    }
  }
}

module.exports = EPCDuplicator;
