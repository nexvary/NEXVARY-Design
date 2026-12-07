import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import ts from 'typescript';

const issues = [];
let maps = 0;
let entries = 0;

function propertyName(property) {
  return property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? property.name.text : undefined;
}

function unwrap(node, definitions, trail = new Set()) {
  if (!node || trail.has(node)) return undefined;
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
    return unwrap(node.expression, definitions, trail);
  }
  if (ts.isIdentifier(node)) {
    const target = definitions.get(node.text);
    return target ? unwrap(target, definitions, new Set([...trail, node])) : node;
  }
  return node;
}

function properties(node) {
  return new Map(node.properties.flatMap((property) => {
    const key = propertyName(property);
    if (key === undefined) return [];
    if (ts.isPropertyAssignment(property)) return [[key, property.initializer]];
    if (ts.isShorthandPropertyAssignment(property)) return [[key, property.name]];
    return [];
  }));
}

function scan(path, contents) {
  const source = ts.createSourceFile(path, contents, ts.ScriptTarget.Latest, true);
  const definitions = new Map();

  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) definitions.set(declaration.name.text, declaration.initializer);
    }
  }

  function issue(node, message) {
    const where = source.getLineAndCharacterOfPosition(node.getStart(source));
    issues.push(`${path}:${where.line + 1} ${message}`);
  }

  function compare(en, ar, node, label = '') {
    const left = unwrap(en, definitions);
    const right = unwrap(ar, definitions);
    if (left && right && ts.isObjectLiteralExpression(left) && ts.isObjectLiteralExpression(right)) {
      const leftKeys = properties(left);
      const rightKeys = properties(right);
      for (const key of new Set([...leftKeys.keys(), ...rightKeys.keys()])) {
        if (!leftKeys.has(key)) issue(node, `missing English key ${label}${key}`);
        else if (!rightKeys.has(key)) issue(node, `missing Arabic key ${label}${key}`);
        else compare(leftKeys.get(key), rightKeys.get(key), node, `${label}${key}.`);
      }
      return;
    }
    entries += 1;
    if (left && ts.isStringLiteralLike(left) && !left.text.trim()) issue(node, `empty English value at ${label || 'entry'}`);
    if (right && ts.isStringLiteralLike(right) && !right.text.trim()) issue(node, `empty Arabic value at ${label || 'entry'}`);
  }

  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const obj = properties(node);
      if (obj.has('en') && obj.has('ar')) {
        maps += 1;
        compare(obj.get('en'), obj.get('ar'), node);
      } else if (obj.size === 1 && (obj.has('en') || obj.has('ar'))) {
        issue(node, obj.has('en') ? 'missing Arabic entry' : 'missing English entry');
      }
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['l', 'localize'].includes(node.expression.text)) {
      if (node.arguments.length === 2) compare(node.arguments[0], node.arguments[1], node);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

async function walk(path) {
  if ((await stat(path)).isDirectory()) {
    for (const entry of await readdir(path)) {
      if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue;
      await walk(join(path, entry));
    }
  } else if (['.ts', '.tsx'].includes(extname(path))) {
    scan(path, await readFile(path, 'utf8'));
  }
}

for (const root of process.argv.length > 2 ? process.argv.slice(2) : ['apps', 'packages']) await walk(root);
for (const finding of issues) process.stderr.write(`${finding}\n`);
process.stdout.write(`Checked ${maps} bilingual literals and ${entries} translation value pairs.\n`);
if (issues.length) process.exitCode = 1;
