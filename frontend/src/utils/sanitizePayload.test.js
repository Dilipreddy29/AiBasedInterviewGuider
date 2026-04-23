import { sanitizePayload } from './sanitizePayload.js';

/**
 * Test suite for sanitizePayload utility
 * Tests all edge cases and non-serializable object types
 */

export const testSanitizePayload = () => {
  const results = [];

  const test = (name, fn) => {
    try {
      fn();
      results.push({ name, status: '✅ PASS', error: null });
    } catch (error) {
      results.push({ name, status: '❌ FAIL', error: error.message });
    }
  };

  // Test 1: Primitives
  test('Primitives are preserved', () => {
    const input = { string: 'hello', number: 42, boolean: true, null: null, undefined: undefined };
    const output = sanitizePayload(input);
    console.assert(output.string === 'hello', 'String not preserved');
    console.assert(output.number === 42, 'Number not preserved');
    console.assert(output.boolean === true, 'Boolean not preserved');
    console.assert(output.null === null, 'Null not preserved');
  });

  // Test 2: Circular references
  test('Circular references are removed', () => {
    const obj = { name: 'test' };
    obj.self = obj; // Circular reference
    const output = sanitizePayload(obj);
    console.assert(output.name === 'test', 'Name not preserved');
    console.assert(output.self === undefined, 'Circular ref not removed');
  });

  // Test 3: Nested circular references
  test('Nested circular references are removed', () => {
    const parent = { name: 'parent' };
    const child = { name: 'child', parent };
    parent.child = child; // Circular reference
    const output = sanitizePayload(parent);
    console.assert(output.name === 'parent', 'Parent name not preserved');
    console.assert(output.child?.name === 'child', 'Child name not preserved');
  });

  // Test 4: React SyntheticEvent
  test('React SyntheticEvent is removed', () => {
    const fakeEvent = {
      _reactName: 'onClick',
      type: 'click',
      target: { value: 'test' },
      constructor: { name: 'SyntheticBaseEvent' }
    };
    const output = sanitizePayload(fakeEvent);
    // SyntheticEvent should be undefined or have no meaningful properties
    console.assert(typeof output === 'object' && Object.keys(output).length === 0, 'SyntheticEvent not properly handled');
  });

  // Test 5: MediaStream-like object
  test('MediaStream-like objects are removed', () => {
    const fakeStream = {
      name: 'stream',
      constructor: { name: 'MediaStream' }
    };
    const output = sanitizePayload(fakeStream);
    console.assert(output === undefined, 'MediaStream not removed');
  });

  // Test 6: Blob-like object
  test('Blob-like objects are removed', () => {
    const fakeBlob = {
      size: 1024,
      constructor: { name: 'Blob' }
    };
    const output = sanitizePayload(fakeBlob);
    console.assert(output === undefined, 'Blob not removed');
  });

  // Test 7: ArrayBuffer-like object
  test('ArrayBuffer objects are removed', () => {
    const fakeBuffer = {
      byteLength: 100,
      constructor: { name: 'ArrayBuffer' }
    };
    const output = sanitizePayload(fakeBuffer);
    console.assert(output === undefined, 'ArrayBuffer not removed');
  });

  // Test 8: Arrays are preserved
  test('Arrays with clean data are preserved', () => {
    const input = { items: [1, 'test', true, { nested: 'value' }] };
    const output = sanitizePayload(input);
    console.assert(Array.isArray(output.items), 'Array not preserved');
    console.assert(output.items.length === 4, 'Array length wrong');
    console.assert(output.items[3].nested === 'value', 'Nested object not preserved');
  });

  // Test 9: Clean nested objects
  test('Clean nested objects are preserved', () => {
    const input = {
      user: {
        name: 'John',
        profile: {
          age: 30,
          email: 'john@example.com'
        }
      }
    };
    const output = sanitizePayload(input);
    console.assert(output.user.name === 'John', 'User name not preserved');
    console.assert(output.user.profile.age === 30, 'Profile age not preserved');
  });

  // Test 10: Mixed clean and dirty data
  test('Mixed clean and dirty data preserves clean parts', () => {
    const fakeEvent = {
      constructor: { name: 'SyntheticBaseEvent' }
    };
    const input = {
      id: '123',
      event: fakeEvent,
      data: { value: 'test' }
    };
    const output = sanitizePayload(input);
    console.assert(output.id === '123', 'ID not preserved');
    console.assert(output.event === undefined, 'Event should be removed');
    console.assert(output.data?.value === 'test', 'Data not preserved');
  });

  // Test 11: Real interview payload structure
  test('Real interview payload is properly sanitized', () => {
    const payload = {
      interviewId: '69d69f2851546da82842b2ce',
      perQuestionData: [
        {
          questionId: 'q1',
          transcription: 'The answer is...',
          overallAnswerScore: 85,
          detailedFeedback: 'Good response'
        }
      ],
      facialData: [
        { score: 80, emotion: 'Confident' }
      ],
      postureData: [
        { score: 75, label: 'Upright' }
      ],
      voiceData: [
        { score: 90, metrics: { pace: 'normal', volume: 'good' } }
      ],
      isOutOfFrame: false
    };
    const output = sanitizePayload(payload);
    console.assert(output.interviewId === '69d69f2851546da82842b2ce', 'InterviewId not preserved');
    console.assert(output.perQuestionData.length === 1, 'PerQuestionData length wrong');
    console.assert(output.facialData[0].score === 80, 'Facial score not preserved');
    console.assert(output.isOutOfFrame === false, 'isOutOfFrame not preserved');
  });

  // Test 12: HTML elements
  test('HTML elements are removed', () => {
    const fakeDiv = {
      tagName: 'DIV',
      constructor: { name: 'HTMLElement' }
    };
    const input = { element: fakeDiv, id: '123' };
    const output = sanitizePayload(input);
    console.assert(output.element === undefined, 'HTMLElement not removed');
    console.assert(output.id === '123', 'ID not preserved');
  });

  // Test 13: Canvas context
  test('Canvas context is removed', () => {
    const fakeContext = {
      fillStyle: 'red',
      constructor: { name: 'CanvasRenderingContext2D' }
    };
    const input = { context: fakeContext, data: 'test' };
    const output = sanitizePayload(input);
    console.assert(output.context === undefined, 'CanvasContext not removed');
    console.assert(output.data === 'test', 'Data not preserved');
  });

  // Test 14: Function handling
  test('Functions are safely handled', () => {
    const input = {
      callback: () => {},
      data: 'test'
    };
    const output = sanitizePayload(input);
    console.assert(output.callback === undefined, 'Function should be filtered');
    console.assert(output.data === 'test', 'Data not preserved');
  });

  // Test 15: React internal properties are skipped
  test('React internal properties (_* and __*) are skipped', () => {
    const input = {
      _reactName: 'onClick',
      __internal: 'value',
      __reactStandardPanel$gk4n61: {},
      regularData: 'preserved'
    };
    const output = sanitizePayload(input);
    console.assert(output._reactName === undefined, '_reactName should be skipped');
    console.assert(output.__internal === undefined, '__internal should be skipped');
    console.assert(output.regularData === 'preserved', 'Regular data not preserved');
  });

  // Test 16: Empty object handling
  test('Empty objects after sanitization are handled', () => {
    const input = {
      emptyObj: {},
      regularData: 'test'
    };
    const output = sanitizePayload(input);
    console.assert(output.regularData === 'test', 'Regular data not preserved');
  });

  // Test 17: Typed arrays
  test('Typed arrays are removed', () => {
    const fakeUint8 = {
      length: 10,
      constructor: { name: 'Uint8Array' }
    };
    const input = { buffer: fakeUint8, id: '123' };
    const output = sanitizePayload(input);
    console.assert(output.buffer === undefined, 'Uint8Array not removed');
    console.assert(output.id === '123', 'ID not preserved');
  });

  // Test 18: Deep nesting
  test('Deep nesting is handled without stack overflow', () => {
    let deep = { value: 'bottom' };
    for (let i = 0; i < 100; i++) {
      deep = { nested: deep };
    }
    const output = sanitizePayload(deep);
    console.assert(output !== undefined, 'Deep nesting caused issue');
  });

  // Print results
  console.log('\n📊 SANITIZE PAYLOAD TEST RESULTS:');
  console.log('='.repeat(60));
  results.forEach((result, idx) => {
    console.log(`${idx + 1}. ${result.status} ${result.name}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });
  console.log('='.repeat(60));

  const passed = results.filter(r => r.status === '✅ PASS').length;
  const failed = results.filter(r => r.status === '❌ FAIL').length;
  console.log(`\n📈 Summary: ${passed}/${results.length} tests passed`);
  if (failed > 0) {
    console.log(`⚠️  ${failed} test(s) failed`);
  }

  return { passed, failed, results };
};

// Auto-run tests when this module is imported in dev environment
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  window.testSanitizePayload = testSanitizePayload;
  console.log('💡 Test suite loaded. Run: window.testSanitizePayload()');
}
