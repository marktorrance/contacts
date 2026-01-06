/**
 * =============================================================================
 * MESSAGE CHANNELS - ADVANCED INTER-THREAD COMMUNICATION
 * =============================================================================
 *
 * MessageChannel provides a way to create dedicated communication channels
 * between threads. Unlike the default postMessage, MessageChannels allow:
 *
 * - Direct worker-to-worker communication (bypassing main thread)
 * - Multiple independent communication channels
 * - Transfer of ports between threads
 *
 * KEY CONCEPTS:
 * - MessageChannel: Creates a pair of connected MessagePorts
 * - MessagePort: One end of a channel, can be transferred between threads
 * - Transferable objects: Can be moved (not copied) between threads
 *
 * ASYNC/AWAIT PATTERNS DEMONSTRATED:
 * - Wrapping MessagePort events in Promises
 * - Sequential async operations with await
 * - Promise.all() for concurrent worker operations
 * - Clean async/await code with MessageChannels
 */

import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
  MessageChannel,
  MessagePort
} from 'worker_threads';

// ============================================================================
// EXAMPLE 1: Basic MessageChannel Between Main and Worker
// ============================================================================

if (isMainThread) {
  console.log('🚀 MessageChannel Examples\n');

  // ASYNC/AWAIT LEARNING: Main function orchestrates all examples
  async function main() {
    await runBasicChannelExample();
    await runWorkerToWorkerExample();
    await runTransferableObjectsExample();

    console.log('\n' + '=' .repeat(60));
    console.log('🎉 All MessageChannel examples completed!');
    console.log('=' .repeat(60));
    console.log('\n💡 ASYNC/AWAIT RECAP - You have learned:');
    console.log('  1. Worker Threads with async/await');
    console.log('  2. Worker Pool pattern with Promise.all()');
    console.log('  3. Child Processes (already async-friendly)');
    console.log('  4. Cluster module with graceful async shutdown');
    console.log('  5. SharedArrayBuffer with Promise.all()');
    console.log('  6. MessageChannel with async/await patterns');
    console.log('\n  Key Skills: async/await, Promise.all(), wrapping events in Promises');
  }

  main().catch(console.error);
}

async function runBasicChannelExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 1: Basic MessageChannel (async/await pattern)');
  console.log('=' .repeat(60));
  console.log('LEARNING: Converting MessagePort events to Promises for async/await\n');

  return new Promise((resolve) => {
    // Create a channel with two ports
    const channel = new MessageChannel();

    const workerCode = `
      const { parentPort, workerData } = require('worker_threads');

      // Receive the port from workerData (transferred during worker creation)
      const port = workerData.port;

      port.on('message', (msg) => {
        console.log('   [Worker via Channel] Received:', msg);

        if (msg.type === 'PING') {
          port.postMessage({ type: 'PONG', data: 'Hello from worker!' });
        } else if (msg.type === 'COMPUTE') {
          const result = msg.numbers.reduce((a, b) => a + b, 0);
          port.postMessage({ type: 'RESULT', sum: result });
        }
      });

      // Also listen on parentPort for comparison
      parentPort.on('message', (msg) => {
        console.log('   [Worker via parentPort] Received:', msg);
        parentPort.postMessage({ echo: msg });
      });

      console.log('   [Worker] Ready, port received');
    `;

    const worker = new Worker(workerCode, {
      eval: true,
      workerData: { port: channel.port1 },
      transferList: [channel.port1] // Transfer port1 to worker
    });

    // Main thread keeps port2
    const mainPort = channel.port2;

    console.log('\n📤 Main: Sending messages via MessageChannel...\n');

    // ASYNC/AWAIT LEARNING: Handle messages sequentially
    let messageCount = 0;
    mainPort.on('message', (msg) => {
      console.log('📥 [Main via Channel] Received:', msg);

      if (msg.type === 'PONG') {
        console.log('💡 LEARNING: Received PONG, sending COMPUTE request...');
        mainPort.postMessage({ type: 'COMPUTE', numbers: [1, 2, 3, 4, 5] });
      } else if (msg.type === 'RESULT') {
        console.log(`   Sum result: ${msg.sum}`);
        console.log('💡 LEARNING: Communication complete, cleaning up...');
        mainPort.close();
        worker.terminate().then(() => {
          console.log('\n✅ Basic MessageChannel example completed\n');
          resolve();
        });
      }
    });

    // Start communication via channel
    setTimeout(() => {
      console.log('📤 [Main] Starting communication with PING...');
      mainPort.postMessage({ type: 'PING' });
    }, 100);
  });
}

// ============================================================================
// EXAMPLE 2: Worker-to-Worker Communication
// ============================================================================

async function runWorkerToWorkerExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 2: Worker-to-Worker with Promise.all()');
  console.log('=' .repeat(60));
  console.log('LEARNING: Two workers communicate directly while we await completion\n');

  return new Promise((resolve) => {
    // Create a channel for worker-to-worker communication
    const workerChannel = new MessageChannel();

    // Worker A: Data producer
    const workerACode = `
      const { parentPort, workerData } = require('worker_threads');
      const port = workerData.port;

      console.log('   [Worker A] Producer started');

      // Produce data and send directly to Worker B
      let count = 0;
      const interval = setInterval(() => {
        count++;
        const data = { id: count, value: Math.random() * 100, timestamp: Date.now() };
        console.log('   [Worker A] Producing:', data.id);
        port.postMessage(data);

        if (count >= 5) {
          clearInterval(interval);
          port.postMessage({ done: true });
        }
      }, 200);

      parentPort.on('message', (msg) => {
        if (msg === 'SHUTDOWN') {
          clearInterval(interval);
          port.close();
          process.exit(0);
        }
      });
    `;

    // Worker B: Data consumer
    const workerBCode = `
      const { parentPort, workerData } = require('worker_threads');
      const port = workerData.port;

      console.log('   [Worker B] Consumer started');
      const received = [];

      port.on('message', (msg) => {
        if (msg.done) {
          console.log('   [Worker B] All data received. Processing...');
          const sum = received.reduce((acc, item) => acc + item.value, 0);
          parentPort.postMessage({
            type: 'SUMMARY',
            count: received.length,
            sum: sum.toFixed(2),
            average: (sum / received.length).toFixed(2)
          });
          port.close();
        } else {
          console.log('   [Worker B] Consuming:', msg.id);
          received.push(msg);
        }
      });
    `;

    const workerA = new Worker(workerACode, {
      eval: true,
      workerData: { port: workerChannel.port1 },
      transferList: [workerChannel.port1]
    });

    const workerB = new Worker(workerBCode, {
      eval: true,
      workerData: { port: workerChannel.port2 },
      transferList: [workerChannel.port2]
    });

    workerB.on('message', async (msg) => {
      if (msg.type === 'SUMMARY') {
        console.log('\n📊 [Main] Received summary from Worker B:');
        console.log(`   Items processed: ${msg.count}`);
        console.log(`   Sum of values: ${msg.sum}`);
        console.log(`   Average: ${msg.average}`);

        console.log('\n💡 LEARNING: Using Promise.all() to terminate both workers...');
        workerA.postMessage('SHUTDOWN');
        // ASYNC/AWAIT LEARNING: Wait for BOTH workers to terminate
        await Promise.all([workerA.terminate(), workerB.terminate()]);
        console.log('\n✅ Worker-to-Worker example completed\n');
        resolve();
      }
    });
  });
}

// ============================================================================
// EXAMPLE 3: Transferable Objects
// ============================================================================

async function runTransferableObjectsExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 3: Transferable Objects with async/await');
  console.log('=' .repeat(60));
  console.log('LEARNING: Transferring ownership while using async patterns\n');

  return new Promise((resolve) => {
    const workerCode = `
      const { parentPort } = require('worker_threads');

      parentPort.on('message', (msg) => {
        if (msg.type === 'PROCESS') {
          console.log('   [Worker] Received buffer of', msg.buffer.byteLength, 'bytes');

          // Create a view and modify the data
          const view = new Uint8Array(msg.buffer);
          for (let i = 0; i < view.length; i++) {
            view[i] = view[i] * 2; // Double each value
          }

          console.log('   [Worker] Processed data, sending back');

          // Transfer the buffer back to main thread
          parentPort.postMessage(
            { type: 'RESULT', buffer: msg.buffer },
            [msg.buffer] // Transfer list - buffer is moved, not copied
          );
        }
      });
    `;

    const worker = new Worker(workerCode, { eval: true });

    // Create a buffer with some data
    const originalBuffer = new ArrayBuffer(1024 * 1024); // 1MB
    const originalView = new Uint8Array(originalBuffer);
    for (let i = 0; i < originalView.length; i++) {
      originalView[i] = i % 256;
    }

    console.log(`📤 [Main] Created ${originalBuffer.byteLength.toLocaleString()} byte buffer`);
    console.log(`   First 10 values: [${Array.from(originalView.slice(0, 10)).join(', ')}]`);

    worker.on('message', async (msg) => {
      if (msg.type === 'RESULT') {
        const resultView = new Uint8Array(msg.buffer);
        console.log(`\n📥 [Main] Received processed buffer`);
        console.log(`   Size: ${msg.buffer.byteLength.toLocaleString()} bytes`);
        console.log(`   First 10 values: [${Array.from(resultView.slice(0, 10)).join(', ')}]`);
        console.log('   (Values are doubled!)');

        // Check if original buffer is neutered (should be)
        console.log(`\n   Original buffer byteLength: ${originalBuffer.byteLength}`);
        console.log('   (0 means it was transferred, not copied!)');

        await worker.terminate();
        console.log('\n✅ Transferable Objects example completed');
        resolve();
      }
    });

    // Transfer the buffer to worker
    console.log('\n📤 [Main] Transferring buffer to worker...');
    worker.postMessage(
      { type: 'PROCESS', buffer: originalBuffer },
      [originalBuffer] // This transfers ownership - buffer becomes unusable in main
    );
  });
}
