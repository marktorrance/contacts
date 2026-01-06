/**
 * =============================================================================
 * CLUSTER MODULE - SCALING ACROSS CPU CORES
 * =============================================================================
 *
 * The Cluster module allows you to create child processes (workers) that share
 * server ports. This is the standard way to scale Node.js applications across
 * multiple CPU cores.
 *
 * HOW IT WORKS:
 * - Master process spawns worker processes (usually one per CPU core)
 * - All workers share the same server port
 * - OS load-balances incoming connections across workers
 * - If a worker dies, master can spawn a replacement
 *
 * ASYNC/AWAIT PATTERNS DEMONSTRATED:
 * - Converting event-based cluster API to Promise-based
 * - Promise.all() for waiting on multiple worker events
 * - async/await for graceful shutdown
 * - Combining callbacks with modern async patterns
 *
 * USE CASES:
 * - HTTP/HTTPS servers
 * - WebSocket servers
 * - Any network application that needs to scale
 */

import cluster from 'cluster';
import { cpus } from 'os';
import * as http from 'http';

const numCPUs = cpus().length;
const PORT = 3000;

// ============================================================================
// CLUSTER CONFIGURATION
// ============================================================================

if (cluster.isPrimary) {
  // =========== MASTER/PRIMARY PROCESS ===========
  console.log('🚀 Cluster Module Demo\n');
  console.log('=' .repeat(60));
  console.log(`Master process ${process.pid} is running`);
  console.log(`Number of CPUs: ${numCPUs}`);
  console.log('=' .repeat(60) + '\n');

  // Track worker statistics
  interface WorkerStats {
    requests: number;
    startTime: number;
  }
  const workerStats: Map<number, WorkerStats> = new Map();

  // Fork workers (one for each CPU, max 4 for demo)
  const numWorkers = Math.min(numCPUs, 4);
  console.log(`📤 Forking ${numWorkers} workers...\n`);

  for (let i = 0; i < numWorkers; i++) {
    const worker = cluster.fork();
    workerStats.set(worker.process.pid!, { requests: 0, startTime: Date.now() });
  }

  // Handle worker messages (for stats)
  cluster.on('message', (worker, message) => {
    if (message.type === 'REQUEST_HANDLED') {
      const stats = workerStats.get(worker.process.pid!);
      if (stats) {
        stats.requests++;
      }
    }
  });

  // Handle worker online events
  cluster.on('online', (worker) => {
    console.log(`   ✅ Worker ${worker.process.pid} is online`);
  });

  // Handle worker exit (with automatic restart)
  cluster.on('exit', (worker, code, signal) => {
    console.log(`\n⚠️  Worker ${worker.process.pid} died (code: ${code}, signal: ${signal})`);
    workerStats.delete(worker.process.pid!);

    // Restart the worker
    console.log('   🔄 Starting a new worker...');
    const newWorker = cluster.fork();
    workerStats.set(newWorker.process.pid!, { requests: 0, startTime: Date.now() });
  });

  // Print stats every 5 seconds
  setInterval(() => {
    console.log('\n📊 Cluster Statistics:');
    console.log('-'.repeat(40));
    workerStats.forEach((stats, pid) => {
      const uptime = Math.floor((Date.now() - stats.startTime) / 1000);
      console.log(`   Worker ${pid}: ${stats.requests} requests, uptime: ${uptime}s`);
    });
    console.log('-'.repeat(40));
  }, 5000);

  // All workers ready message
  let workersReady = 0;
  cluster.on('listening', () => {
    workersReady++;
    if (workersReady === numWorkers) {
      console.log(`\n🌐 All workers listening on port ${PORT}`);
      console.log('   Test with: curl http://localhost:3000');
      console.log('   Or run: for i in {1..20}; do curl -s http://localhost:3000 & done');
      console.log('\n   Press Ctrl+C to stop the cluster\n');
    }
  });

  // Graceful shutdown with async/await pattern
  process.on('SIGINT', async () => {
    console.log('\n\n🛑 Shutting down cluster gracefully...');

    try {
      // ASYNC/AWAIT LEARNING: Create promises for each worker disconnection
      const disconnectPromises = Object.values(cluster.workers || {})
        .filter((worker): worker is import('cluster').Worker => worker !== undefined)
        .map(worker => {
          return new Promise<void>((resolve) => {
            worker.on('disconnect', () => {
              console.log(`   ✅ Worker ${worker.process.pid} disconnected`);
              resolve();
            });
            worker.disconnect();
          });
        });

      console.log(`   Waiting for ${disconnectPromises.length} workers to disconnect...`);

      // ASYNC/AWAIT LEARNING: Wait for ALL workers to disconnect
      await Promise.all(disconnectPromises);

      console.log('   All workers disconnected successfully');
      process.exit(0);
    } catch (error) {
      console.error('   Error during shutdown:', error);
      process.exit(1);
    }
  });

} else {
  // =========== WORKER PROCESS ===========
  const workerId = process.pid;

  // Create HTTP server
  const server = http.createServer((req, res) => {
    // Simulate some work (random delay 10-50ms)
    const delay = Math.floor(Math.random() * 40) + 10;

    setTimeout(() => {
      // Notify master about the request
      process.send?.({ type: 'REQUEST_HANDLED' });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        message: 'Hello from cluster!',
        worker: workerId,
        requestUrl: req.url,
        timestamp: new Date().toISOString(),
        processingTime: delay
      }, null, 2));
    }, delay);
  });

  server.listen(PORT, () => {
    console.log(`   📡 Worker ${workerId} listening on port ${PORT}`);
  });

  // Handle graceful shutdown
  process.on('disconnect', () => {
    console.log(`   👋 Worker ${workerId} disconnecting...`);
    server.close(() => {
      process.exit(0);
    });
  });
}

// ============================================================================
// BONUS: Load Testing Script (run separately)
// ============================================================================

/*
 * To test the cluster, you can run this load test in another terminal:
 *
 * // load-test.ts
 * import http from 'http';
 *
 * const numRequests = 100;
 * let completed = 0;
 * const workerCounts: Record<number, number> = {};
 *
 * console.log(`Sending ${numRequests} requests...`);
 *
 * for (let i = 0; i < numRequests; i++) {
 *   http.get('http://localhost:3000', (res) => {
 *     let data = '';
 *     res.on('data', chunk => data += chunk);
 *     res.on('end', () => {
 *       const result = JSON.parse(data);
 *       workerCounts[result.worker] = (workerCounts[result.worker] || 0) + 1;
 *       completed++;
 *
 *       if (completed === numRequests) {
 *         console.log('\nResults:');
 *         Object.entries(workerCounts).forEach(([pid, count]) => {
 *           console.log(`  Worker ${pid}: ${count} requests`);
 *         });
 *       }
 *     });
 *   });
 * }
 */
