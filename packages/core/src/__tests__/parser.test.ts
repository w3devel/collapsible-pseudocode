import { parseTypeScript } from '../parser';
import { NodeKind } from '../model';

describe('parseTypeScript – function declarations', () => {
  it('parses a simple function', () => {
    const nodes = parseTypeScript(`function greet(name: string): void {}`);
    expect(nodes).toHaveLength(1);
    const [fn] = nodes;
    expect(fn.kind).toBe(NodeKind.Function);
    expect(fn.name).toBe('greet');
    expect(fn.summary).toBe('fn greet(name: string): void');
  });

  it('parses a function with a body step', () => {
    const code = `
function add(a: number, b: number): number {
  return a + b;
}`;
    const [fn] = parseTypeScript(code);
    expect(fn.kind).toBe(NodeKind.Function);
    expect(fn.children).toHaveLength(1);
    expect(fn.children[0].kind).toBe(NodeKind.Return);
    expect(fn.detail).toContain('Return');
  });

  it('parses an arrow function assigned to a const', () => {
    const code = `const double = (x: number): number => x * 2;`;
    const [fn] = parseTypeScript(code);
    expect(fn.kind).toBe(NodeKind.ArrowFunction);
    expect(fn.name).toBe('double');
    expect(fn.summary).toContain('fn double');
  });

  it('parses a function expression assigned to a variable', () => {
    const code = `const fn = function inner(x: number) { return x; };`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.Function);
    expect(node.name).toBe('fn');
  });
});

describe('parseTypeScript – classes', () => {
  it('parses a class with methods', () => {
    const code = `
class Animal {
  constructor(name: string) {}
  speak(): void {}
}`;
    const [cls] = parseTypeScript(code);
    expect(cls.kind).toBe(NodeKind.Class);
    expect(cls.name).toBe('Animal');
    expect(cls.children).toHaveLength(2);
    expect(cls.children[0].kind).toBe(NodeKind.Method);
    expect(cls.children[0].name).toBe('constructor');
    expect(cls.children[1].name).toBe('speak');
  });

  it('parses extends clause', () => {
    const code = `class Dog extends Animal {}`;
    const [cls] = parseTypeScript(code);
    expect(cls.summary).toContain('extends Animal');
  });
});

describe('parseTypeScript – interfaces', () => {
  it('parses an interface', () => {
    const code = `interface Drawable { draw(): void; }`;
    const [iface] = parseTypeScript(code);
    expect(iface.kind).toBe(NodeKind.Interface);
    expect(iface.name).toBe('Drawable');
  });
});

describe('parseTypeScript – control flow', () => {
  it('parses an if statement', () => {
    const code = `if (x > 0) { console.log(x); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.If);
    expect(node.summary).toContain('Branch on x > 0');
    expect(node.children).toHaveLength(1);
  });

  it('parses if/else', () => {
    const code = `if (a) { foo(); } else { bar(); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.If);
    expect(node.children).toHaveLength(2);
  });

  it('parses a for loop', () => {
    const code = `for (let i = 0; i < 10; i++) { work(); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.For);
    expect(node.summary).toMatch(/Loop \[/);
  });

  it('parses a for-of loop', () => {
    const code = `for (const item of items) { process(item); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.ForOf);
    expect(node.summary).toContain('Loop over items');
  });

  it('parses a for-in loop', () => {
    const code = `for (const key in obj) { use(key); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.ForIn);
    expect(node.summary).toContain('Loop keys of obj');
  });

  it('parses a while loop', () => {
    const code = `while (running) { tick(); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.While);
    expect(node.summary).toContain('Loop while running');
  });

  it('parses a do-while loop', () => {
    const code = `do { tick(); } while (running);`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.DoWhile);
    expect(node.summary).toContain('Do-while running');
  });

  it('parses a switch statement', () => {
    const code = `
switch (action) {
  case 'run': run(); break;
  case 'stop': stop(); break;
}`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.Switch);
    expect(node.summary).toContain('Switch on action');
  });

  it('parses a try/catch', () => {
    const code = `try { risky(); } catch (e) { handle(e); }`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.Try);
    expect(node.summary).toBe('Try / catch');
  });

  it('parses a try/catch/finally', () => {
    const code = `try { risky(); } catch (e) {} finally { cleanup(); }`;
    const [node] = parseTypeScript(code);
    expect(node.summary).toBe('Try / catch / finally');
  });
});

describe('parseTypeScript – variables', () => {
  it('parses a const declaration', () => {
    const code = `const PI = 3.14;`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.Variable);
    expect(node.summary).toContain('const PI');
  });

  it('parses a let declaration', () => {
    const code = `let count = 0;`;
    const [node] = parseTypeScript(code);
    expect(node.kind).toBe(NodeKind.Variable);
    expect(node.summary).toContain('let count');
  });
});

describe('parseTypeScript – nesting', () => {
  it('builds nested nodes inside a function', () => {
    const code = `
function process(items: string[]): void {
  for (const item of items) {
    if (item.length > 0) {
      console.log(item);
    }
  }
}`;
    const [fn] = parseTypeScript(code);
    expect(fn.kind).toBe(NodeKind.Function);
    expect(fn.children).toHaveLength(1);

    const forOf = fn.children[0];
    expect(forOf.kind).toBe(NodeKind.ForOf);
    expect(forOf.children).toHaveLength(1);

    const ifNode = forOf.children[0];
    expect(ifNode.kind).toBe(NodeKind.If);
  });

  it('produces a step-list detail for a function', () => {
    const code = `
function demo(): void {
  const x = 1;
  if (x) {}
  return;
}`;
    const [fn] = parseTypeScript(code);
    expect(fn.detail).toContain('1.');
    expect(fn.detail).toContain('2.');
    expect(fn.detail).toContain('3.');
  });

  it('sets correct start/end lines', () => {
    const code = `function foo() {\n  return 1;\n}`;
    const [fn] = parseTypeScript(code);
    expect(fn.startLine).toBe(1);
    expect(fn.endLine).toBe(3);
  });
});
