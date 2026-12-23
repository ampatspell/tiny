// Throws if imported on the client
import '$app/server';
import type ts from 'typescript';

/** An export of a module. */
export type Declaration = {
  /** What it's imported by; a component's own name, though it's the module's `default`. */
  name: string;
  /** A component, a value (a function, a class, an object, …) or a type. */
  kind: 'component' | 'value' | 'type';
  /** What its comment says, in markdown; empty without one. */
  doc: string;
  /** Its declaration, with its members' comments; a component's is its props' type. */
  code: string;
};

/** Imports a package only the build needs, by a name Vite doesn't see: the server would have a copy of it otherwise. */
const importTool = async <T>(name: string): Promise<T> => {
  return await import(/* @vite-ignore */ name);
};

/** The languages of the code in comments, by what it starts with; TypeScript otherwise. */
const languageOf = (code: string) => {
  if (code.startsWith('<')) {
    return 'svelte';
  }
  return /^(npx|npm|tiny) /.test(code) ? 'sh' : 'ts';
};

/** A comment as markdown: its code, which is indented after an empty line, between fences. */
const asMarkdown = (comment: string) => {
  return comment.replace(/(?<=^|\n\n) {2,}\S.*(?:\n+ {2,}.*)*/g, (block) => {
    const lines = block.split('\n');
    const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)));
    const code = lines.map((line) => line.slice(indent)).join('\n');
    return `\`\`\`${languageOf(code)}\n${code}\n\`\`\``;
  });
};

/** The package `file` is installed with, if it isn't one of tiny's: such as `kysely`, some of whose types tiny exports. */
const otherPackageOf = (file: string) => {
  const name = /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1];
  return name?.startsWith('@ampatspell/') ? undefined : name;
};

/** Undoes what TypeScript spells out as it writes a declaration. */
const shorten = (code: string) => {
  return (
    code
      // `import('./define').Resource`
      .replace(/\bimport\((["'])[^"']+\1\)\./g, '')
      // SvelteKit's `ResolvedPathname`, as each of tiny's own routes
      .replace(/"\/" \| `\/\$\{string\}\/`(?: \| (?:"[^"]*"|`(?:\$\{`[^`]*`[^}]*\}|[^`])*`))+/g, 'ResolvedPathname')
  );
};

/** Reads what `file`, a `.d.ts`, exports, but for what's `@internal`: components first, then values and types, each as they're written. */
export const readDeclarations = async (file: string) => {
  const { default: ts } = await importTool<{ default: typeof import('typescript') }>('typescript');
  const { format } = await importTool<typeof import('prettier')>('prettier');

  // Nothing is checked, so it goes without the types of JavaScript itself
  const program = ts.createProgram([file], {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noLib: true,
    types: [],
  });
  const checker = program.getTypeChecker();

  const formatCode = async (code: string) => {
    const formatted = await format(shorten(code), { parser: 'typescript', printWidth: 80, singleQuote: true });
    return formatted.trim().replace(/^(export )?(declare )?/gm, '');
  };

  /** Whether its comment says it's `@internal`: exported, but only for tiny itself. */
  const isInternal = (exported: ts.Symbol) => {
    const isAlias = exported.flags & ts.SymbolFlags.Alias;
    const symbol = isAlias ? checker.getAliasedSymbol(exported) : exported;
    return symbol.getJsDocTags(checker).some(({ name }) => name === 'internal');
  };

  const isPrivate = (member: ts.ClassElement) => {
    const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) : undefined;
    const isKeyword = modifiers?.some(({ kind }) => kind === ts.SyntaxKind.PrivateKeyword);
    return isKeyword || (!!member.name && ts.isPrivateIdentifier(member.name));
  };

  /** `node`'s text, with each of `edits`' nodes replaced by its text. */
  const textOf = (node: ts.Node, edits: (readonly [node: ts.Node, text: string])[] = []) => {
    const source = node.getSourceFile().text;
    let text = '';
    let from = node.getStart();
    for (const [edited, replacement] of edits) {
      // A removed one goes with its comment
      text += source.slice(from, replacement ? edited.getStart() : edited.getFullStart()) + replacement;
      from = edited.end;
    }
    return text + source.slice(from, node.end);
  };

  /** A declaration as it's written, exported as `name`, without its comment, or a class's private members. */
  const declarationOf = (declaration: ts.Declaration, name: string) => {
    if (ts.isVariableDeclaration(declaration)) {
      return `declare const ${textOf(declaration, [[declaration.name, name]])};`;
    }
    const declared = ts.getNameOfDeclaration(declaration);
    const removed = ts.isClassDeclaration(declaration) ? declaration.members.filter(isPrivate) : [];
    return textOf(declaration, [
      ...(declared ? [[declared, name] as const] : []),
      ...removed.map((member) => [member, ''] as const),
    ]);
  };

  /** The type of a component's props, as `svelte-package` writes it. */
  const propsOf = (component: ts.VariableDeclaration) => {
    const { statements } = component.getSourceFile();
    // One with generics: `declare function $$render<T>(): { props: … }`
    const render = statements.filter(ts.isFunctionDeclaration).find(({ name }) => name?.text === '$$render');
    if (render?.type && ts.isTypeLiteralNode(render.type)) {
      const props = render.type.members.filter(ts.isPropertySignature).find(({ name }) => name.getText() === 'props');
      const generics = render.typeParameters?.map((parameter) => parameter.getText()).join(', ');
      return `type Props${generics ? `<${generics}>` : ''} = ${props?.type?.getText()};`;
    }
    // The others: `declare const Form: Component<$$ComponentProps, …>`, or `import('svelte').Component<…>`
    const { type: declared } = component;
    const isGeneric = declared && (ts.isImportTypeNode(declared) || ts.isTypeReferenceNode(declared));
    const type = isGeneric ? declared.typeArguments?.[0] : undefined;
    if (!type) {
      throw new Error(`No props found in ${component.getSourceFile().fileName}`);
    }
    const alias = statements.filter(ts.isTypeAliasDeclaration).find(({ name }) => name.text === type.getText());
    const isExported = alias?.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);
    return alias && !isExported ? declarationOf(alias, 'Props') : `type Props = ${type.getText()};`;
  };

  const readExport = async (exported: ts.Symbol): Promise<Declaration> => {
    const isAlias = exported.flags & ts.SymbolFlags.Alias;
    const symbol = isAlias ? checker.getAliasedSymbol(exported) : exported;
    const declarations = symbol.declarations ?? [];
    const component = declarations.find(ts.isVariableDeclaration);
    if (exported.name === 'default' && component) {
      return { name: symbol.name, kind: 'component', doc: '', code: await formatCode(propsOf(component)) };
    }
    const kind = symbol.flags & ts.SymbolFlags.Value ? 'value' : 'type';
    const other = otherPackageOf(declarations[0]?.getSourceFile().fileName ?? '');
    if (other) {
      const code = `import ${kind === 'type' ? 'type ' : ''}{ ${symbol.name} } from '${other}';`;
      return { name: exported.name, kind, doc: `As \`${other}\` exports it.`, code };
    }
    const code = declarations.map((declaration) => declarationOf(declaration, exported.name)).join('\n\n');
    return {
      name: exported.name,
      kind,
      doc: asMarkdown(ts.displayPartsToString(symbol.getDocumentationComment(checker))),
      code: await formatCode(code),
    };
  };

  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  if (!module) {
    throw new Error(`${file} exports nothing`);
  }
  const exported = checker.getExportsOfModule(module).filter((symbol) => !isInternal(symbol));
  const declarations = await Promise.all(exported.map(readExport));
  return (['component', 'value', 'type'] as const).flatMap((kind) => {
    return declarations.filter((declaration) => declaration.kind === kind);
  });
};
