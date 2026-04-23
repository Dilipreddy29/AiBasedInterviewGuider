/**
 * Sanitize payload to remove circular references and non-serializable objects
 * Prevents "Converting circular structure to JSON" errors from axios
 * 
 * This function:
 * - Removes circular references
 * - Filters out DOM elements, MediaStreams, and other non-JSON-serializable objects
 * - Converts React SyntheticEvent to simple objects
 * - Preserves primitives and clean data structures
 */
export const sanitizePayload = (obj, visited = new WeakSet()) => {
  // Handle null explicitly
  if (obj === null) {
    return null;
  }

  // Handle primitives - return as-is
  if (typeof obj !== 'object') {
    return obj;
  }

  // Prevent circular references using WeakSet
  if (visited.has(obj)) {
    return undefined;
  }

  // Check for non-serializable browser/React objects using try-catch and constructor name
  const objType = obj?.constructor?.name || '';
  const isNonSerializable = 
    // Browser APIs
    objType === 'Window' ||
    objType === 'Document' ||
    objType === 'HTMLDocument' ||
    objType === 'HTMLElement' ||
    objType === 'SVGElement' ||
    objType === 'Node' ||
    objType === 'NodeList' ||
    objType === 'HTMLCollection' ||
    // Events
    objType === 'Event' ||
    objType === 'SyntheticBaseEvent' ||
    objType === 'SyntheticEvent' ||
    objType === 'PointerEvent' ||
    objType === 'MouseEvent' ||
    objType === 'KeyboardEvent' ||
    objType === 'TouchEvent' ||
    // Media/Audio
    objType === 'MediaStream' ||
    objType === 'AudioContext' ||
    objType === 'OfflineAudioContext' ||
    objType === 'AudioBuffer' ||
    objType === 'AudioNode' ||
    objType === 'OscillatorNode' ||
    objType === 'GainNode' ||
    // Binary/Complex Data
    objType === 'Blob' ||
    objType === 'File' ||
    objType === 'FileList' ||
    objType === 'FormData' ||
    objType === 'ArrayBuffer' ||
    objType === 'DataView' ||
    objType === 'Uint8Array' ||
    objType === 'Int8Array' ||
    objType === 'Uint16Array' ||
    objType === 'Int16Array' ||
    objType === 'Uint32Array' ||
    objType === 'Int32Array' ||
    objType === 'Float32Array' ||
    objType === 'Float64Array' ||
    // Canvas/Rendering
    objType === 'CanvasRenderingContext2D' ||
    objType === 'WebGLRenderingContext' ||
    objType === 'WebGL2RenderingContext' ||
    objType === 'HTMLCanvasElement' ||
    // DOM refs
    objType === 'HTMLVideoElement' ||
    objType === 'HTMLAudioElement' ||
    objType === 'HTMLImageElement' ||
    // React refs
    objType === 'RefObject' ||
    // Streams
    objType === 'ReadableStream' ||
    objType === 'WritableStream' ||
    objType === 'TransformStream';

  if (isNonSerializable) {
    return undefined;
  }

  // Add to visited set
  visited.add(obj);

  // Handle arrays
  if (Array.isArray(obj)) {
    const result = [];
    for (let i = 0; i < obj.length; i++) {
      try {
        const item = obj[i];
        const cleanItem = sanitizePayload(item, visited);
        if (cleanItem !== undefined) {
          result.push(cleanItem);
        }
      } catch (e) {
        console.warn(`[sanitizePayload] Could not process array item at index ${i}:`, e.message);
      }
    }
    visited.delete(obj);
    return result;
  }

  // Handle objects
  const sanitized = {};
  let hasAnyKey = false;

  try {
    for (const key in obj) {
      // Skip inherited properties and React internal properties
      if (
        !Object.prototype.hasOwnProperty.call(obj, key) ||
        key.startsWith('_') ||
        key.startsWith('__') ||
        key === 'constructor'
      ) {
        continue;
      }

      try {
        const value = obj[key];
        const cleanValue = sanitizePayload(value, visited);
        
        // Only include if the value is not undefined
        if (cleanValue !== undefined) {
          sanitized[key] = cleanValue;
          hasAnyKey = true;
        }
      } catch (e) {
        // Skip properties that throw errors on access
        console.debug(`[sanitizePayload] Could not access property "${key}":`, e.message);
      }
    }
  } catch (e) {
    console.warn(`[sanitizePayload] Error iterating object properties:`, e.message);
  }

  visited.delete(obj);
  
  // Return the sanitized object or undefined if empty
  return hasAnyKey ? sanitized : undefined;
};
