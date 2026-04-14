import { buildSummary, buildStepList } from '../summarizer';
import { NodeKind, CodeNode } from '../model';

function stubNode(summary: string): CodeNode {
  return {
    kind: NodeKind.Other,
    name: 'n',
    summary,
    detail: '',
    children: [],
    startLine: 1,
    endLine: 1,
  };
}

describe('buildSummary', () => {
  it('formats a plain function', () => {
    expect(buildSummary(NodeKind.Function, 'greet', { params: 'name: string', returnType: 'void' }))
      .toBe('fn greet(name: string): void');
  });

  it('formats a function with no return type', () => {
    expect(buildSummary(NodeKind.Function, 'noop', { params: '' }))
      .toBe('fn noop()');
  });

  it('formats an arrow function', () => {
    expect(buildSummary(NodeKind.ArrowFunction, 'add', { params: 'a: number, b: number', returnType: 'number' }))
      .toBe('fn add(a: number, b: number): number');
  });

  it('formats a method', () => {
    expect(buildSummary(NodeKind.Method, 'toString', { params: '' }))
      .toBe('method toString()');
  });

  it('formats a class with extends', () => {
    expect(buildSummary(NodeKind.Class, 'Dog', { extends: 'Animal' }))
      .toBe('class Dog extends Animal');
  });

  it('formats a class without extends', () => {
    expect(buildSummary(NodeKind.Class, 'Point', {}))
      .toBe('class Point');
  });

  it('formats an interface', () => {
    expect(buildSummary(NodeKind.Interface, 'Drawable', {}))
      .toBe('interface Drawable');
  });

  it('formats an if branch', () => {
    expect(buildSummary(NodeKind.If, 'if', { condition: 'x > 0' }))
      .toBe('Branch on x > 0');
  });

  it('formats a for loop', () => {
    expect(buildSummary(NodeKind.For, 'for', { init: 'let i = 0', condition: 'i < n', incrementor: 'i++' }))
      .toBe('Loop [let i = 0; i < n; i++]');
  });

  it('formats a for-of loop', () => {
    expect(buildSummary(NodeKind.ForOf, 'for-of', { expression: 'items' }))
      .toBe('Loop over items');
  });

  it('formats a for-in loop', () => {
    expect(buildSummary(NodeKind.ForIn, 'for-in', { expression: 'obj' }))
      .toBe('Loop keys of obj');
  });

  it('formats a while loop', () => {
    expect(buildSummary(NodeKind.While, 'while', { condition: 'queue.length > 0' }))
      .toBe('Loop while queue.length > 0');
  });

  it('formats a do-while loop', () => {
    expect(buildSummary(NodeKind.DoWhile, 'do-while', { condition: 'done' }))
      .toBe('Do-while done');
  });

  it('formats a switch statement', () => {
    expect(buildSummary(NodeKind.Switch, 'switch', { expression: 'action.type' }))
      .toBe('Switch on action.type');
  });

  it('formats a try/catch', () => {
    expect(buildSummary(NodeKind.Try, 'try', { hasFinallyBlock: 'false' }))
      .toBe('Try / catch');
  });

  it('formats a try/catch/finally', () => {
    expect(buildSummary(NodeKind.Try, 'try', { hasFinallyBlock: 'true' }))
      .toBe('Try / catch / finally');
  });

  it('formats a variable', () => {
    expect(buildSummary(NodeKind.Variable, 'count', { keyword: 'const', init: '0' }))
      .toBe('const count = 0');
  });

  it('formats a return statement', () => {
    expect(buildSummary(NodeKind.Return, 'return', { expression: 'result' }))
      .toBe('Return result');
  });

  it('formats a bare return', () => {
    expect(buildSummary(NodeKind.Return, 'return', {}))
      .toBe('Return');
  });

  it('formats an expression statement', () => {
    expect(buildSummary(NodeKind.Expression, 'console.log(x)', { text: 'console.log(x)' }))
      .toBe('console.log(x)');
  });
});

describe('buildStepList', () => {
  it('returns empty string for no children', () => {
    expect(buildStepList([])).toBe('');
  });

  it('numbers each step', () => {
    const children = [
      stubNode('const x = 1'),
      stubNode('Branch on x > 0'),
      stubNode('Return x'),
    ];
    expect(buildStepList(children)).toBe(
      '1. const x = 1\n2. Branch on x > 0\n3. Return x',
    );
  });
});
