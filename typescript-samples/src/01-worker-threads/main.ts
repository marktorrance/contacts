/**
 * =============================================================================
 * WORKER THREADS - TRUE MULTITHREADING IN NODE.JS/TYPESCRIPT
 * =============================================================================
 *
 * Worker Threads allow you to run JavaScript/TypeScript code in parallel threads.
 * Unlike the single-threaded event loop, workers run on separate threads and can
 * perform CPU-intensive operations without blocking the main thread.
 *
 * KEY CONCEPTS:
 * - Each worker has its own V8 instance and event loop
 * - Workers can share memory via SharedArrayBuffer
 * - Communication happens via message passing (postMessage/on('message'))
 * - Workers are ideal for CPU-intensive tasks
 *
 * ASYNC/AWAIT PATTERNS DEMONSTRATED:
 * - Wrapping event-based worker communication in Promises
 * - Using async/await for cleaner asynchronous code
 * - Promise.all() for parallel execution of multiple workers
 * - Error handling with try/catch in async functions
 *
 * WHEN TO USE:
 * - Heavy computations (crypto, image processing, parsing)
 * - Operations that would block the main thread
 * - Parallel processing of data
 */

import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import * as path from 'path';

// ============================================================================
// EXAMPLE 1: Simple Worker - Calculate Fibonacci
// ============================================================================

interface FibonacciResult {
  n: number;
  result: number;
  threadId: number;
  duration: number;
}

/**
 * Helper function to wrap a worker in a Promise (async/await pattern)
 * This converts event-based worker API to Promise-based for cleaner code
 */
function runWorker<T>(workerData: any): Promise<T> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData });

    worker.on('message', (result: T) => {
      resolve(result);
    });

    worker.on('error', (error) => {
      reject(error);
    });

    worker.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}

/**
 * This code runs differently depending on whether it's the main thread or worker
 */
if (isMainThread) {
  // =========== MAIN THREAD CODE ===========

  // Main async function to orchestrate all examples
  async function main() {
    console.log('🚀 Main thread starting...\n');

    await runBasicWorkerExample();
    await runMultipleWorkersExample();
    await runBidirectionalCommunicationExample();

    console.log('🎉 All Worker Thread examples completed!\n');
    console.log('TIP: Run "npm run start:worker-pool" to see the Worker Pool pattern');
  }

  // Run main and handle any errors
  main().catch(console.error);

} else {
  // =========== WORKER THREAD CODE ===========
  const { n, taskName } = workerData;
  const { threadId } = require('worker_threads');

  console.log(`   [Worker ${threadId}] Starting ${taskName} for n=${n}`);

  const startTime = Date.now();

  // CPU-intensive Fibonacci calculation
  function fibonacci(num: number): number {
    if (num <= 1) return num;
    return fibonacci(num - 1) + fibonacci(num - 2);
  }

  const result = fibonacci(n);
  const duration = Date.now() - startTime;

  // Send result back to main thread
  parentPort?.postMessage({
    n,
    result,
    threadId,
    duration
  } as FibonacciResult);
}

// ============================================================================
// EXAMPLE 1: Basic Worker Thread with async/await
// ============================================================================

async function runBasicWorkerExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 1: Basic Worker Thread (async/await pattern)');
  console.log('=' .repeat(60));

  console.log(`📤 Main: Creating worker for Fibonacci(40)`);
  const startTime = Date.now();

  try {
    // Use await to wait for the worker result - much cleaner than callbacks!
    const result = await runWorker<FibonacciResult>({
      n: 40,
      taskName: 'Fibonacci Calculator'
    });

    console.log(`📥 Main: Received result from worker thread ${result.threadId}`);
    console.log(`   Fibonacci(${result.n}) = ${result.result}`);
    console.log(`   Worker computation time: ${result.duration}ms`);
    console.log(`   Total round-trip time: ${Date.now() - startTime}ms`);
    console.log('✅ Worker completed successfully\n');
  } catch (error) {
    console.error('❌ Worker error:', error);
  }
}

// ============================================================================
// EXAMPLE 2: Multiple Workers with Promise.all() - Parallel Processing
// ============================================================================

async function runMultipleWorkersExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 2: Promise.all() - Parallel Processing');
  console.log('=' .repeat(60));
  console.log('LEARNING: Promise.all() runs multiple async operations in parallel\n');

  const numbers = [35, 36, 37, 38, 39];
  const overallStart = Date.now();

  console.log(`📤 Main: Starting ${numbers.length} workers in parallel with Promise.all()`);
  console.log(`   Computing Fibonacci for: [${numbers.join(', ')}]\n`);

  // Create inline worker helper for this example
  const runInlineWorker = (n: number, index: number): Promise<FibonacciResult> => {
    return new Promise((resolve, reject) => {
      const workerCode = `
        const { parentPort, workerData } = require('worker_threads');

        function fibonacci(num) {
          if (num <= 1) return num;
          return fibonacci(num - 1) + fibonacci(num - 2);
        }

        const start = Date.now();
        const result = fibonacci(workerData.n);

        parentPort.postMessage({
          n: workerData.n,
          result,
          threadId: workerData.index,
          duration: Date.now() - start
        });
      `;

      const worker = new Worker(workerCode, {
        eval: true,
        workerData: { n, index }
      });

      worker.on('message', (result: FibonacciResult) => {
        console.log(`   📥 Worker ${result.threadId}: Fib(${result.n}) = ${result.result} (${result.duration}ms)`);
        resolve(result);
      });

      worker.on('error', reject);
    });
  };

  try {
    // ASYNC/AWAIT LEARNING: Promise.all() waits for ALL promises to complete
    // All workers run in parallel, but we wait for the slowest one
    const results = await Promise.all(
      numbers.map((n, index) => runInlineWorker(n, index))
    );

    const totalTime = Date.now() - overallStart;
    const sequentialTime = results.reduce((sum, r) => sum + r.duration, 0);

    console.log(`\n✅ All ${numbers.length} workers completed in ${totalTime}ms (wall clock time)`);
    console.log(`   Sequential would take: ${sequentialTime}ms`);
    console.log(`   Speedup: ${(sequentialTime / totalTime).toFixed(2)}x`);
    console.log(`\n💡 LEARNING: Promise.all() gave us ${(sequentialTime / totalTime).toFixed(2)}x speedup!\n`);
  } catch (error) {
    console.error('❌ Error in parallel workers:', error);
  }
}

// ============================================================================
// EXAMPLE 3: Bidirectional Communication with async/await
// ============================================================================

async function runBidirectionalCommunicationExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 3: Bidirectional Communication (async/await)');
  console.log('=' .repeat(60));
  console.log('LEARNING: Converting event-based code to Promise-based for async/await\n');

  const workerCode = `
    const { parentPort } = require('worker_threads');

    // Worker listens for messages from main thread
    parentPort.on('message', (message) => {
      console.log('   [Worker] Received:', message);

      if (message.type === 'COMPUTE') {
        const result = message.numbers.reduce((a, b) => a + b, 0);
        parentPort.postMessage({ type: 'RESULT', value: result });
      } else if (message.type === 'PING') {
        parentPort.postMessage({ type: 'PONG', timestamp: Date.now() });
      } else if (message.type === 'SHUTDOWN') {
        parentPort.postMessage({ type: 'GOODBYE' });
        process.exit(0);
      }
    });

    // Worker can also send unsolicited messages
    parentPort.postMessage({ type: 'READY', pid: process.pid });
  `;

  const worker = new Worker(workerCode, { eval: true });

  // Helper to wait for specific message type
  const waitForMessage = (type: string): Promise<any> => {
    return new Promise((resolve) => {
      const handler = (msg: any) => {
        if (msg.type === type) {
          worker.off('message', handler);
          resolve(msg);
        }
      };
      worker.on('message', handler);
    });
  };

  try {
    // ASYNC/AWAIT LEARNING: Sequential async operations with await
    console.log('📥 Main: Waiting for worker to be READY...');
    const ready = await waitForMessage('READY');
    console.log(`📥 Main: Worker is ready (PID: ${ready.pid})\n`);

    console.log('📤 Main: Sending PING...');
    worker.postMessage({ type: 'PING' });
    const pong = await waitForMessage('PONG');
    console.log(`📥 Main: Received PONG at ${new Date(pong.timestamp).toISOString()}\n`);

    console.log('📤 Main: Sending COMPUTE task...');
    worker.postMessage({ type: 'COMPUTE', numbers: [1, 2, 3, 4, 5] });
    const result = await waitForMessage('RESULT');
    console.log(`📥 Main: Computation result: ${result.value}\n`);

    console.log('📤 Main: Sending SHUTDOWN...');
    worker.postMessage({ type: 'SHUTDOWN' });
    await waitForMessage('GOODBYE');
    console.log('📥 Main: Worker said goodbye\n');

    console.log('✅ Bidirectional communication example completed');
    console.log('💡 LEARNING: async/await made sequential operations much cleaner!\n');
  } catch (error) {
    console.error('❌ Communication error:', error);
  } finally {
    await worker.terminate();
  }
}
