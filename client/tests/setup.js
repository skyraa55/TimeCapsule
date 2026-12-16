import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Recharts needs ResizeObserver, which jsdom lacks.
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

afterEach(() => { cleanup(); localStorage.clear(); });

// Recharts warns that jsdom has no layout (0x0 container). Harmless in tests.
const realError = console.error;
const realWarn = console.warn;
const isChartNoise = (args) => String(args[0]).includes('of chart should be greater than 0');
console.error = (...a) => { if (!isChartNoise(a)) realError(...a); };
console.warn = (...a) => { if (!isChartNoise(a)) realWarn(...a); };
