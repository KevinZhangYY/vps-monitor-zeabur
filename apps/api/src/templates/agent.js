const si = require('systeminformation');
const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000';
const SERVER_TOKEN = process.env.SERVER_TOKEN;
const INTERVAL = 2000; // 2 seconds

if (!SERVER_TOKEN) {
  console.error('SERVER_TOKEN is required');
  process.exit(1);
}

async function collectAndSend() {
  try {
    const cpuLoad = await si.currentLoad();
    const mem = await si.mem();
    const fsSize = await si.fsSize();
    const networkStats = await si.networkStats();

    // Aggregate disk usage (root volume or total)
    const rootDisk = fsSize.find(d => d.mount === '/') || fsSize[0];
    const totalDisk = fsSize.reduce((acc, d) => acc + d.size, 0);
    const usedDisk = fsSize.reduce((acc, d) => acc + d.used, 0);

    // Aggregate network (sum of all interfaces)
    const rx = networkStats.reduce((acc, n) => acc + n.rx_sec, 0); // bytes/sec
    const tx = networkStats.reduce((acc, n) => acc + n.tx_sec, 0);

    const payload = {
      cpuUsage: cpuLoad.currentLoad,
      ramUsage: mem.active,
      ramTotal: mem.total,
      diskUsage: usedDisk,
      diskTotal: totalDisk,
      netIn: rx,
      netOut: tx,
    };

    await axios.post(`${API_URL}/api/report`, payload, {
      headers: {
        'Authorization': `Bearer ${SERVER_TOKEN}`
      }
    });

    // console.log('Sent metrics', payload);
  } catch (error) {
    console.error('Error sending metrics:', error.message);
  }
}

setInterval(collectAndSend, INTERVAL);
console.log(`Agent started. Reporting to ${API_URL}`);
