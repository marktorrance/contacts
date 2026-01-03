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
 * This code runs differently depending on whether it's the main thread or worker
 */
if (isMainThread) {
  // =========== MAIN THREAD CODE ===========
  console.log('🚀 Main thread starting...\n');
  console.log('=' .repeat(60));
  console.log('EXAMPLE 1: Basic Worker Thread');
  console.log('=' .repeat(60));

  // Create a worker that runs THIS SAME FILE (but will execute the else branch)
  const worker = new Worker(__filename, {
    workerData: { n: 40, taskName: 'Fibonacci Calculator' }
  });

  console.log(`📤 Main: Created worker for Fibonacci(40)`);
  const startTime = Date.now();

  // Listen for messages from the worker
  worker.on('message', (result: FibonacciResult) => {
    console.log(`📥 Main: Received result from worker thread ${result.threadId}`);
    console.log(`   Fibonacci(${result.n}) = ${result.result}`);
    console.log(`   Worker computation time: ${result.duration}ms`);
    console.log(`   Total round-trip time: ${Date.now() - startTime}ms\n`);
  });

  // Handle worker errors
  worker.on('error', (error) => {
    console.error('❌ Worker error:', error);
  });

  // Handle worker exit
  worker.on('exit', (code) => {
    if (code !== 0) {
      console.error(`❌ Worker stopped with exit code ${code}`);
    } else {
      console.log('✅ Worker completed successfully\n');

      // Continue with Example 2
      runMultipleWorkersExample();
    }
  });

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
// EXAMPLE 2: Multiple Workers - Parallel Processing
// ============================================================================

function runMultipleWorkersExample() {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 2: Multiple Workers - Parallel Processing');
  console.log('=' .repeat(60));

  const numbers = [35, 36, 37, 38, 39];
  const results: FibonacciResult[] = [];
  let completedWorkers = 0;

  const overallStart = Date.now();

  console.log(`📤 Main: Starting ${numbers.length} workers in parallel`);
  console.log(`   Computing Fibonacci for: [${numbers.join(', ')}]\n`);

  numbers.forEach((n, index) => {
    // Create inline worker using eval-style worker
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
      results.push(result);
      completedWorkers++;
      console.log(`   📥 Worker ${result.threadId}: Fib(${result.n}) = ${result.result} (${result.duration}ms)`);

      if (completedWorkers === numbers.length) {
        const totalTime = Date.now() - overallStart;
        console.log(`\n✅ All ${numbers.length} workers completed in ${totalTime}ms total`);
        console.log(`   (Sequential would take: ${results.reduce((sum, r) => sum + r.duration, 0)}ms)\n`);

        // Continue with Example 3
        runBidirectionalCommunicationExample();
      }
    });

    worker.on('error', (error) => {
      console.error(`❌ Worker ${index} error:`, error);
    });
  });
}

// ============================================================================
// EXAMPLE 3: Bidirectional Communication
// ============================================================================

function runBidirectionalCommunicationExample() {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 3: Bidirectional Communication');
  console.log('=' .repeat(60));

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

  worker.on('message', (msg) => {
    console.log(`📥 Main: Received:`, msg);

    if (msg.type === 'READY') {
      // Send a series of messages to the worker
      console.log(`\n📤 Main: Sending PING...`);
      worker.postMessage({ type: 'PING' });
    } else if (msg.type === 'PONG') {
      console.log(`📤 Main: Sending COMPUTE task...`);
      worker.postMessage({ type: 'COMPUTE', numbers: [1, 2, 3, 4, 5] });
    } else if (msg.type === 'RESULT') {
      console.log(`📤 Main: Sending SHUTDOWN...`);
      worker.postMessage({ type: 'SHUTDOWN' });
    } else if (msg.type === 'GOODBYE') {
      console.log('\n✅ Bidirectional communication example completed\n');
    }
  });

  worker.on('exit', () => {
    console.log('🎉 All Worker Thread examples completed!\n');
    console.log('TIP: Run "npm run start:worker-pool" to see the Worker Pool pattern');
  });
}
