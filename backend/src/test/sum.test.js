
import { sum } from '../demo/sum';
import {  expect, test } from '@jest/globals';


test('addition of two', () => {
  expect(sum(1, 0)).toBe(1);
});

test('adds 1 + 2 to equal 3', () => {
  expect(sum(1, 5)).toBe(6);
});

test('adds 1 + 2 to equal 3', () => {
  expect(sum(1, 8)).toBe(9);
});

test('adds 1 + 2 to equal 3', () => {
  expect(sum(1, -8)).toBe(-7);
});