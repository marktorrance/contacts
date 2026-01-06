/**
 * =============================================================================
 * SHARED MEMORY WITH SharedArrayBuffer AND Atomics
 * =============================================================================
 *
 * SharedArrayBuffer allows multiple threads to share the same memory space.
 * Combined with Atomics, you can build lock-free data structures and
 * synchronization primitives.
 *
 * KEY CONCEPTS:
 * - SharedArrayBuffer: A buffer that can be shared between threads
 * - Atomics: Provides atomic operations on shared memory
 * - TypedArrays: Views into the shared buffer (Int32Array, Float64Array, etc.)
 *
 * ATOMICS OPERATIONS:
 * - Atomics.add/sub: Atomic addition/subtraction
 * - Atomics.load/store: Atomic read/write
 * - Atomics.compareExchange: Compare-and-swap (CAS)
 * - Atomics.wait/notify: Thread synchronization (like mutex)
 *
 * ASYNC/AWAIT PATTERNS DEMONSTRATED:
 * - Promise.all() for waiting on multiple workers
 * - async/await with shared memory workers
 * - Sequential async operations with await
 * - Combining multithreading with modern async patterns
 *
 * CAUTION: Shared memory requires careful synchronization to avoid race conditions!
 */

import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';

// ============================================================================
// EXAMPLE 1: Basic Shared Counter
// ============================================================================

if (isMainThread) {
  console.log('🚀 Shared Memory Examples\n');

  // ASYNC/AWAIT LEARNING: Chaining async operations sequentially
  // Each .then() waits for the previous operation to complete
  async function main() {
    await runSharedCounterExample();
    await runAtomicOperationsExample();
    await runProducerConsumerExample();

    console.log('\n🎉 All Shared Memory examples completed!');
    console.log('💡 LEARNING: Used async/await to run examples sequentially');
    console.log('\nTIP: Run "npm run start:message-channel" to see MessageChannel examples');
  }

  main().catch(console.error);
}

async function runSharedCounterExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 1: Shared Counter (Race Condition Demo)');
  console.log('=' .repeat(60));

  // Create a shared buffer with space for 2 Int32 values:
  // [0] = non-atomic counter (will have race conditions)
  // [1] = atomic counter (will be correct)
  const sharedBuffer = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT * 2);
  const counters = new Int32Array(sharedBuffer);

  const numWorkers = 4;
  const incrementsPerWorker = 10000;

  console.log(`\n📤 Starting ${numWorkers} workers, each incrementing counters ${incrementsPerWorker.toLocaleString()} times`);
  console.log(`   Expected final value: ${(numWorkers * incrementsPerWorker).toLocaleString()}`);
  console.log('💡 LEARNING: Using Promise.all() to wait for all workers to complete\n');

  const workerCode = `
    const { parentPort, workerData } = require('worker_threads');
    const counters = new Int32Array(workerData.sharedBuffer);

    for (let i = 0; i < workerData.increments; i++) {
      // Non-atomic increment (race condition!)
      counters[0] = counters[0] + 1;

      // Atomic increment (thread-safe)
      Atomics.add(counters, 1, 1);
    }

    parentPort.postMessage({ done: true, workerId: workerData.workerId });
  `;

  // ASYNC/AWAIT LEARNING: Create an array of promises for each worker
  const workers: Promise<void>[] = [];

  for (let i = 0; i < numWorkers; i++) {
    workers.push(
      new Promise((resolve) => {
        const worker = new Worker(workerCode, {
          eval: true,
          workerData: {
            sharedBuffer,
            increments: incrementsPerWorker,
            workerId: i
          }
        });

        worker.on('message', (msg) => {
          console.log(`   ✅ Worker ${msg.workerId} finished`);
          resolve();
        });
      })
    );
  }

  // ASYNC/AWAIT LEARNING: Wait for ALL workers to complete before checking results
  await Promise.all(workers);

  console.log('\n📊 Results:');
  console.log(`   Non-atomic counter: ${counters[0].toLocaleString()} (expected ${(numWorkers * incrementsPerWorker).toLocaleString()})`);
  console.log(`   Atomic counter:     ${counters[1].toLocaleString()} (expected ${(numWorkers * incrementsPerWorker).toLocaleString()})`);
  console.log(`   Race condition lost: ${(numWorkers * incrementsPerWorker - counters[0]).toLocaleString()} increments`);
  console.log();
}

// ============================================================================
// EXAMPLE 2: Atomic Operations Demo
// ============================================================================

async function runAtomicOperationsExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 2: Atomic Operations');
  console.log('=' .repeat(60));

  // Create shared buffer for demonstrating various atomic operations
  const sharedBuffer = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT * 4);
  const arr = new Int32Array(sharedBuffer);

  console.log('\n📚 Atomics API Demonstration:\n');

  // Atomics.store and Atomics.load
  console.log('1. Atomics.store() and Atomics.load()');
  Atomics.store(arr, 0, 42);
  const loaded = Atomics.load(arr, 0);
  console.log(`   store(arr, 0, 42) → load(arr, 0) = ${loaded}`);

  // Atomics.add
  console.log('\n2. Atomics.add() - Returns old value, stores sum');
  const oldValue = Atomics.add(arr, 0, 10);
  console.log(`   add(arr, 0, 10) → returned ${oldValue}, new value: ${Atomics.load(arr, 0)}`);

  // Atomics.sub
  console.log('\n3. Atomics.sub() - Returns old value, stores difference');
  const oldSub = Atomics.sub(arr, 0, 5);
  console.log(`   sub(arr, 0, 5) → returned ${oldSub}, new value: ${Atomics.load(arr, 0)}`);

  // Atomics.exchange
  console.log('\n4. Atomics.exchange() - Swap values atomically');
  const swapped = Atomics.exchange(arr, 0, 100);
  console.log(`   exchange(arr, 0, 100) → returned ${swapped}, new value: ${Atomics.load(arr, 0)}`);

  // Atomics.compareExchange (CAS - Compare And Swap)
  console.log('\n5. Atomics.compareExchange() - CAS operation');
  Atomics.store(arr, 1, 50);
  const cas1 = Atomics.compareExchange(arr, 1, 50, 99);
  console.log(`   Initial value: 50`);
  console.log(`   compareExchange(arr, 1, 50, 99) → returned ${cas1}, new value: ${Atomics.load(arr, 1)}`);
  const cas2 = Atomics.compareExchange(arr, 1, 50, 200);
  console.log(`   compareExchange(arr, 1, 50, 200) → returned ${cas2}, value unchanged: ${Atomics.load(arr, 1)}`);
  console.log('   (CAS only swaps if current value matches expected)');

  // Atomics.and, Atomics.or, Atomics.xor
  console.log('\n6. Bitwise atomic operations');
  Atomics.store(arr, 2, 0b1111);
  console.log(`   Initial: ${arr[2].toString(2).padStart(4, '0')} (${arr[2]})`);
  Atomics.and(arr, 2, 0b1010);
  console.log(`   AND 1010: ${arr[2].toString(2).padStart(4, '0')} (${arr[2]})`);
  Atomics.or(arr, 2, 0b0101);
  console.log(`   OR  0101: ${arr[2].toString(2).padStart(4, '0')} (${arr[2]})`);

  console.log();
}

// ============================================================================
// EXAMPLE 3: Producer-Consumer with Atomics.wait/notify
// ============================================================================

async function runProducerConsumerExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 3: Producer-Consumer Pattern');
  console.log('=' .repeat(60));
  console.log('Using Atomics.wait() and Atomics.notify() for synchronization\n');

  // Shared buffer layout:
  // [0] = lock/signal (0 = empty, 1 = data ready)
  // [1-10] = data slots
  const sharedBuffer = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT * 11);
  const shared = new Int32Array(sharedBuffer);

  const consumerCode = `
    const { parentPort, workerData } = require('worker_threads');
    const shared = new Int32Array(workerData.sharedBuffer);

    console.log('   [Consumer] Waiting for data...');

    for (let i = 0; i < 5; i++) {
      // Wait until signal becomes 1 (data ready)
      const result = Atomics.wait(shared, 0, 0, 5000); // Wait up to 5 seconds

      if (result === 'ok') {
        // Read data from slots 1-10
        const data = [];
        for (let j = 1; j <= 10; j++) {
          data.push(Atomics.load(shared, j));
        }
        console.log('   [Consumer] Received batch ' + (i + 1) + ': [' + data.slice(0, 5).join(', ') + ', ...]');

        // Reset signal to 0 (ready for more data)
        Atomics.store(shared, 0, 0);
        Atomics.notify(shared, 0, 1);
      } else {
        console.log('   [Consumer] Wait result:', result);
      }
    }

    parentPort.postMessage({ done: true });
  `;

  const consumer = new Worker(consumerCode, {
    eval: true,
    workerData: { sharedBuffer }
  });

  // Producer (main thread)
  console.log('   [Producer] Starting to produce data...\n');

  for (let batch = 0; batch < 5; batch++) {
    // Wait until consumer is ready (signal = 0)
    while (Atomics.load(shared, 0) !== 0) {
      // Busy wait (in real code, you'd use Atomics.wait in a worker)
      await new Promise(r => setTimeout(r, 10));
    }

    // Produce data
    for (let j = 1; j <= 10; j++) {
      Atomics.store(shared, j, batch * 10 + j);
    }

    console.log(`   [Producer] Produced batch ${batch + 1}`);

    // Signal data ready
    Atomics.store(shared, 0, 1);
    Atomics.notify(shared, 0, 1);

    await new Promise(r => setTimeout(r, 100)); // Small delay between batches
  }

  // Wait for consumer to finish
  await new Promise<void>((resolve) => {
    consumer.on('message', () => {
      console.log('\n✅ Producer-Consumer example completed');
      resolve();
    });
  });
}
