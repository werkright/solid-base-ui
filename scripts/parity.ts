/**
 * API parity check against Base UI (React). Compares parts, Props and State members,
 * callbacks with eventDetails, data attributes and CSS variables per module.
 *
 * Base UI source comes from BASE_UI_DIR (a checkout of github.com/mui/base-ui at the
 * tag we port), default ../backup/base-ui next to this repo.
 * Exits 1 when something is missing on our side that scripts/parity-allow.json does not list.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import {
  API,
  SignatureKind,
  SymbolFlags,
  type Checker,
  type Project,
  type Symbol as TsSymbol,
} from "typescript/unstable/async";

const ROOT = resolve(import.meta.dir, "..");
const OURS = join(ROOT, "src");
const BASE = resolve(
  process.env.BASE_UI_DIR ?? join(ROOT, "../backup/base-ui"),
);
const BASE_SRC = join(BASE, "packages/react/src");
const ALLOW_FILE = join(import.meta.dir, "parity-allow.json");
const CACHE = join(ROOT, "node_modules/.cache/parity");

/** Base UI prop name to ours, for props that exist under another name in Solid. */
const RENAMED_PROPS: Record<string, string> = {
  // Solid uses the plain DOM attribute name.
  className: "class",
};

type Kind =
  | "module"
  | "part"
  | "type"
  | "prop"
  | "state"
  | "callback"
  | "data-attribute"
  | "css-variable";

interface Finding {
  module: string;
  part: string;
  kind: Kind;
  name: string;
  detail?: string;
}

interface AllowEntry {
  module: string;
  part: string;
  kind: Kind;
  name: string;
  reason: string;
}

interface Side {
  project: Project;
  checker: Checker;
}

interface PartInfo {
  props?: Map<string, TsSymbol>;
  state?: Map<string, TsSymbol>;
}

const pascal = (name: string) =>
  name.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());

const missing: Finding[] = [];
const extra: Finding[] = [];
const warnings: string[] = [];
const checkedCallbacks: string[] = [];

function publicModules() {
  const index = readFileSync(join(BASE_SRC, "index.ts"), "utf8");
  return [...index.matchAll(/^export \* from '\.\/([\w-]+)';$/gm)].map(
    (match) => match[1],
  );
}

/**
 * Installs Base UI's type dependencies (React types, Floating UI) into a cache folder, so this
 * repo never depends on React. Without them `Omit<React...>` props collapse and lose members.
 */
function baseDependencies() {
  const manifest: unknown = JSON.parse(
    readFileSync(join(BASE, "packages/react/package.json"), "utf8"),
  );
  const field = (key: string): Record<string, string> => {
    if (typeof manifest !== "object" || manifest === null || !(key in manifest))
      return {};
    const value: unknown = Reflect.get(manifest, key);
    if (typeof value !== "object" || value === null) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  };
  const devDependencies = field("devDependencies");
  const dependencies = {
    ...Object.fromEntries(
      Object.entries(field("dependencies")).filter(
        (entry) => !entry[1].startsWith("workspace:"),
      ),
    ),
    "@types/react": devDependencies["@types/react"] ?? "19",
    "@types/react-dom": devDependencies["@types/react-dom"] ?? "19",
  };
  const wanted = JSON.stringify({ private: true, dependencies }, null, 2);
  const manifestPath = join(CACHE, "package.json");
  const current = existsSync(manifestPath)
    ? readFileSync(manifestPath, "utf8")
    : "";
  if (
    current !== wanted ||
    !existsSync(join(CACHE, "node_modules/@types/react"))
  ) {
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(manifestPath, wanted);
    const install = Bun.spawnSync(["bun", "install", "--silent"], {
      cwd: CACHE,
      stdout: "inherit",
      stderr: "inherit",
    });
    if (install.exitCode !== 0)
      throw new Error(`bun install failed in ${CACHE}`);
  }
}

async function openProjects() {
  baseDependencies();
  const modules = join(CACHE, "node_modules");
  // Base UI's own tsconfig needs its installed workspace, so a minimal one is served from memory.
  const baseConfig = join(BASE, "packages/react/tsconfig.parity.json");
  const baseConfigText = JSON.stringify({
    extends: "../../tsconfig.base.json",
    compilerOptions: {
      noEmit: true,
      types: [],
      typeRoots: [join(modules, "@types")],
      paths: {
        "@base-ui/react": [join(BASE, "packages/react/src")],
        "@base-ui/react/*": [join(BASE, "packages/react/src/*")],
        "@base-ui/utils/*": [join(BASE, "packages/utils/src/*")],
        react: [join(modules, "@types/react")],
        "react/*": [join(modules, "@types/react/*")],
        "react-dom": [join(modules, "@types/react-dom")],
        "react-dom/*": [join(modules, "@types/react-dom/*")],
        "*": [join(modules, "*"), join(modules, "@types/*")],
      },
    },
    include: [
      "src/*/index.ts",
      "src/*/index.parts.ts",
      "src/**/*DataAttributes.ts",
      "src/**/*CssVars.ts",
    ],
  });
  const ourConfig = join(ROOT, "tsconfig.json");
  const api = new API({
    cwd: ROOT,
    fs: {
      readFile: (file) => (file === baseConfig ? baseConfigText : undefined),
      fileExists: (file) => (file === baseConfig ? true : undefined),
    },
  });
  const snapshot = await api.updateSnapshot({
    openProjects: [baseConfig, ourConfig],
  });
  const side = (config: string): Side => {
    const project = snapshot.getProject(config);
    if (!project) throw new Error(`could not open ${config}`);
    return { project, checker: project.checker };
  };
  return { api, base: side(baseConfig), ours: side(ourConfig) };
}

async function moduleSymbol(side: Side, file: string) {
  const sourceFile = await side.project.program.getSourceFile(file);
  if (!sourceFile) return undefined;
  return side.checker.getSymbolAtLocation(sourceFile);
}

async function resolveAlias(side: Side, symbol: TsSymbol) {
  return symbol.flags & SymbolFlags.Alias
    ? side.checker.getAliasedSymbol(symbol)
    : symbol;
}

function resolveImport(from: string, specifier: string) {
  const path = resolve(from, "..", specifier);
  return [".ts", ".tsx", "/index.ts", "/index.tsx"]
    .map((extension) => path + extension)
    .find((candidate) => existsSync(candidate));
}

/**
 * Names a module index exports as values. `export type *` also re-exports components as
 * types, and the checker cannot tell them apart, so the statements are read as text.
 */
async function valueExportNames(side: Side, file: string) {
  const source = stripComments(readFileSync(file, "utf8"));
  const names = new Set<string>();
  for (const match of source.matchAll(/export\s*\{([^}]*)\}/g))
    for (const specifier of match[1].split(","))
      if (specifier.trim() && !/^\s*type\s/.test(specifier))
        names.add(
          specifier
            .trim()
            .split(/\s+as\s+/)
            .at(-1) ?? "",
        );
  for (const match of source.matchAll(
    /export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/g,
  ))
    names.add(match[1]);
  for (const match of source.matchAll(
    /export\s*\*\s*from\s*["']([^"']+)["']/g,
  )) {
    const target = resolveImport(file, match[1]);
    const module = target ? await moduleSymbol(side, target) : undefined;
    if (!module) continue;
    for (const exported of await side.checker.getExportsOfModule(module))
      names.add(exported.name);
  }
  return names;
}

/** Value exports of a module index, the members of its `export * as Name` namespace when it has one. */
async function partsOf(side: Side, file: string, namespace: string) {
  const parts = new Map<string, TsSymbol>();
  const module = await moduleSymbol(side, file);
  if (!module) return parts;
  const exports = await side.checker.getExportsOfModule(module);
  const named = exports.find((exported) => exported.name === namespace);
  const target = named ? await resolveAlias(side, named) : undefined;
  if (
    target &&
    target.flags & SymbolFlags.ValueModule &&
    !(target.flags & (SymbolFlags.Function | SymbolFlags.Class))
  ) {
    for (const member of await side.checker.getExportsOfModule(target)) {
      const resolved = await resolveAlias(side, member);
      if (resolved.flags & SymbolFlags.Value) parts.set(member.name, resolved);
    }
    return parts;
  }
  const values = await valueExportNames(side, file);
  for (const exported of exports) {
    if (!values.has(exported.name)) continue;
    const resolved = await resolveAlias(side, exported);
    if (resolved.flags & SymbolFlags.Value) parts.set(exported.name, resolved);
  }
  return parts;
}

async function membersOf(side: Side, part: TsSymbol, typeName: string) {
  const type = [...(await part.getExports()).values()].find(
    (exported) => exported.name === typeName,
  );
  if (!type) return undefined;
  const declared = await side.checker.getDeclaredTypeOfSymbol(type);
  const members = new Map<string, TsSymbol>();
  for (const member of await side.checker.getPropertiesOfType(declared))
    members.set(member.name, member);
  return members;
}

async function partInfo(side: Side, part: TsSymbol): Promise<PartInfo> {
  return {
    props: await membersOf(side, part, "Props"),
    state: await membersOf(side, part, "State"),
  };
}

const declaredInBase = (path: string) =>
  path.startsWith(join(BASE, "packages")) && !path.includes("/node_modules/");

const declaredInOurs = (member: TsSymbol) =>
  member.declarations.some((declaration) => declaration.path.startsWith(OURS));

/** Parameter names of a callback prop, undefined when the prop is not a function. */
async function callbackParams(side: Side, member: TsSymbol) {
  const type = await side.checker.getTypeOfSymbol(member);
  if (!type) return undefined;
  const callable = await side.checker.getNonNullableType(type);
  if (!callable) return undefined;
  const signatures = await side.checker.getSignaturesOfType(
    callable,
    SignatureKind.Call,
  );
  if (signatures.length === 0) return undefined;
  return (await signatures[0].getParameters()).map((param) => param.name);
}

async function compareParts(
  module: string,
  partName: string,
  base: { side: Side; info: PartInfo },
  ours: { side: Side; info: PartInfo },
) {
  const at = { module, part: partName };
  if (base.info.props && !ours.info.props)
    missing.push({ ...at, kind: "type", name: "Props" });
  if (base.info.state && !ours.info.state)
    missing.push({ ...at, kind: "type", name: "State" });

  const baseProps = base.info.props;
  const ourProps = ours.info.props;
  if (baseProps && ourProps) {
    const expected = new Set<string>();
    for (const [name, member] of baseProps) {
      // Solid spells DOM attributes in lowercase (tabIndex is tabindex).
      const candidates = [RENAMED_PROPS[name] ?? name, name.toLowerCase()];
      for (const candidate of candidates) expected.add(candidate);
      // React's own DOM attributes are only checked when Base UI redeclares them.
      if (
        !member.declarations.some((declaration) =>
          declaredInBase(declaration.path),
        )
      )
        continue;
      const ourName = candidates.find((candidate) => ourProps.has(candidate));
      const ourMember = ourName ? ourProps.get(ourName) : undefined;
      if (!ourMember) {
        missing.push({ ...at, kind: "prop", name });
        continue;
      }
      if (!/^on[A-Z]/.test(name)) continue;
      const baseParams = await callbackParams(base.side, member);
      const detailsIndex = baseParams?.indexOf("eventDetails") ?? -1;
      if (detailsIndex < 0) continue;
      checkedCallbacks.push(`${module}.${partName}.${name}`);
      const ourParams = await callbackParams(ours.side, ourMember);
      if (!ourParams || ourParams.length <= detailsIndex)
        missing.push({
          ...at,
          kind: "callback",
          name,
          detail: `eventDetails as argument ${detailsIndex + 1}, ours takes (${ourParams?.join(", ") ?? "not a function"})`,
        });
    }
    for (const [name, member] of ourProps)
      if (!expected.has(name) && declaredInOurs(member))
        extra.push({ ...at, kind: "prop", name });
  }

  const baseState = base.info.state;
  const ourState = ours.info.state;
  if (baseState && ourState) {
    for (const name of baseState.keys())
      if (!ourState.has(name)) missing.push({ ...at, kind: "state", name });
    for (const name of ourState.keys())
      if (!baseState.has(name)) extra.push({ ...at, kind: "state", name });
  }
}

function walk(dir: string, match: (file: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return walk(path, match);
    return match(path) ? [path] : [];
  });
}

/** Attribute names Base UI documents, from every `*DataAttributes.ts` and `*CssVars.ts` of a module. */
async function baseAttributes(side: Side, module: string) {
  const found: { part: string; kind: Kind; name: string }[] = [];
  const files = walk(join(BASE_SRC, module), (file) =>
    /(DataAttributes|CssVars)\.ts$/.test(file),
  );
  for (const file of files) {
    const kind = file.endsWith("CssVars.ts")
      ? "css-variable"
      : "data-attribute";
    const stem = basename(file).replace(/(DataAttributes|CssVars)\.ts$/, "");
    const prefix = pascal(module);
    const part =
      stem === prefix ? prefix : stem.replace(new RegExp(`^${prefix}`), "");
    const symbol = await moduleSymbol(side, file);
    if (!symbol) {
      warnings.push(`not in the Base UI program: ${file}`);
      continue;
    }
    for (const exported of await side.checker.getExportsOfModule(symbol)) {
      const type = await side.checker.getTypeOfSymbol(exported);
      if (type?.isStringLiteralType())
        found.push({ part, kind, name: type.value });
      else
        warnings.push(
          `${module}: ${basename(file)} ${exported.name} is not a string literal`,
        );
    }
  }
  return found;
}

const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

/** Our source files a module index reaches through relative imports. */
function importClosure(entry: string) {
  const seen = new Set<string>();
  const queue = [entry];
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(
      /(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g,
    )) {
      const target = resolveImport(file, match[1]);
      if (target) queue.push(target);
    }
  }
  return [...seen];
}

/**
 * Parts whose attributes another part sets, like in Base UI: the Viewport sizes its Popup
 * (usePopupViewport), the VirtualKeyboardProvider insets the Drawer Viewport. The Root is
 * always included, it builds the store whose measure pass writes on the positioned parts.
 */
const WRITTEN_BY: Record<string, string[]> = {
  "*/Popup": ["Viewport"],
  "drawer/Viewport": ["VirtualKeyboardProvider"],
};

type ParsedFile = {
  /** Top level declaration name to its source text. */
  declarations: Map<string, string>;
  /** Local name to the file and exported name it comes from. */
  imports: Map<string, { file: string; name: string }>;
};

const parsedFiles = new Map<string, ParsedFile>();

const DECLARATION =
  /^(?:export\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|namespace|type|interface|enum)\s+([A-Za-z_$][\w$]*)/;

/**
 * Splits a formatted source file into its top level declarations (every one starts in column 0)
 * and maps imported and re-exported names to their source file.
 */
function parseFile(file: string): ParsedFile {
  const cached = parsedFiles.get(file);
  if (cached) return cached;
  const source = stripComments(readFileSync(file, "utf8"));
  const imports = new Map<string, { file: string; name: string }>();
  for (const match of source.matchAll(
    /^(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["'](\.{1,2}\/[^"']+)["']/gm,
  )) {
    const target = resolveImport(file, match[2]);
    if (!target) continue;
    for (const specifier of match[1].split(",")) {
      const [name, local] = specifier
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/);
      if (name) imports.set(local ?? name, { file: target, name });
    }
  }
  for (const match of source.matchAll(
    /^(?:import|export)\s*\*\s*as\s+(\w+)\s+from\s*["'](\.{1,2}\/[^"']+)["']/gm,
  )) {
    const target = resolveImport(file, match[2]);
    if (target) imports.set(match[1], { file: target, name: "*" });
  }
  const declarations = new Map<string, string>();
  let current: string | undefined;
  let lines: string[] = [];
  const close = () => {
    if (current)
      declarations.set(
        current,
        (declarations.get(current) ?? "") + lines.join("\n"),
      );
  };
  for (const line of source.split("\n")) {
    const start = DECLARATION.exec(line);
    if (start || /^(import|export\s*\{|export\s*\*)/.test(line)) {
      close();
      current = start?.[1];
      lines = [];
    }
    lines.push(line);
  }
  close();
  const parsed = { declarations, imports };
  parsedFiles.set(file, parsed);
  return parsed;
}

/** The file that declares a module's parts: `parts.tsx` behind `export * as Name`, else the index. */
function partsEntry(index: string) {
  const source = readFileSync(index, "utf8");
  const match =
    /export\s*\*\s*as\s+\w+\s+from\s*["'](\.{1,2}\/[^"']+)["']/.exec(source);
  return (match && resolveImport(index, match[1])) ?? index;
}

const declares = (file: string, name: string) => {
  const parsed = parseFile(file);
  return parsed.declarations.has(name) || parsed.imports.has(name);
};

/** Follows imports and re-exports of a local name to where it is declared or namespaced. */
function namespaceOf(file: string, name: string) {
  let found = parseFile(file).imports.get(name);
  for (let hops = 0; found && found.name !== "*" && hops < 10; hops++) {
    if (parseFile(found.file).declarations.has(found.name)) return found;
    const next: { file: string; name: string } | undefined = parseFile(
      found.file,
    ).imports.get(found.name);
    if (!next) return found;
    found = next;
  }
  return found;
}

/** Source text of a declaration and of every top level declaration it references, across our files. */
function reach(file: string, name: string) {
  const texts: string[] = [];
  const seen = new Set<string>();
  const queue: [string, string][] = [[file, name]];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const [at, wanted] = next;
    const key = `${at}#${wanted}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const parsed = parseFile(at);
    const text = parsed.declarations.get(wanted);
    if (text === undefined) {
      const imported = parsed.imports.get(wanted);
      if (imported) queue.push([imported.file, imported.name]);
      continue;
    }
    texts.push(text);
    for (const match of text.matchAll(/([A-Za-z_$][\w$]*)(?:\.(\w+))?/g)) {
      const word = match[1];
      if (word === wanted) continue;
      if (parsed.declarations.has(word)) queue.push([at, word]);
      else {
        const imported = namespaceOf(at, word);
        if (imported?.name === "*") {
          if (match[2]) queue.push([imported.file, match[2]]);
        } else if (imported) queue.push([imported.file, imported.name]);
      }
    }
  }
  return texts;
}

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A name built at runtime (`--${prefix}-width`, `"--active-tab-" + key`) as a pattern, when it has a fixed word in it. */
function runtimePattern(pieces: string[]) {
  const fixed = pieces.join("").replace(/^(--|data-)/, "");
  if (!/[a-z]{2}/.test(fixed)) return undefined;
  return new RegExp(`^${pieces.map(escapeRegExp).join("[a-z0-9-]+")}$`);
}

type Emitted = { names: Set<string>; patterns: RegExp[] };

/** Literal attribute and variable names in our sources, plus patterns for names built at runtime. */
function emittedNames(sources: string[]): Emitted {
  const names = new Set<string>();
  const patterns: RegExp[] = [];
  for (const source of sources) {
    for (const match of source.matchAll(
      /(?<![\w-])data-[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g,
    ))
      names.add(match[0]);
    for (const match of source.matchAll(
      /(?<=["'`(\s])--[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g,
    ))
      names.add(match[0]);
    // dataAttributes(["open"]) derives data-open at runtime.
    for (const match of source.matchAll(
      /dataAttributes(?:<[^>]*>)?\(\s*\[([^\]]*)\]/g,
    ))
      for (const key of match[1].matchAll(/["'](\w+)["']/g))
        names.add(`data-${key[1].toLowerCase()}`);
    for (const match of source.matchAll(
      /`((?:--|data-)[a-z0-9-]*\$\{[^`]*)`/g,
    )) {
      const pattern = runtimePattern(match[1].split(/\$\{[^}]*\}/));
      if (pattern) patterns.push(pattern);
    }
    for (const match of source.matchAll(
      /["']((?:--|data-)[a-z0-9-]*-)["']\s*\+/g,
    )) {
      const pattern = runtimePattern([match[1], ""]);
      if (pattern) patterns.push(pattern);
    }
  }
  return { names, patterns };
}

function loadAllowlist(): AllowEntry[] {
  if (!existsSync(ALLOW_FILE)) return [];
  const parsed: unknown = JSON.parse(readFileSync(ALLOW_FILE, "utf8"));
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("entries" in parsed) ||
    !Array.isArray(parsed.entries)
  )
    throw new Error(`${ALLOW_FILE} needs an "entries" array`);
  return parsed.entries.filter(
    (entry: unknown): entry is AllowEntry =>
      typeof entry === "object" &&
      entry !== null &&
      "module" in entry &&
      "part" in entry &&
      "kind" in entry &&
      "name" in entry &&
      "reason" in entry,
  );
}

const allowedBy = (finding: Finding, entry: AllowEntry) =>
  (entry.module === "*" || entry.module === finding.module) &&
  (entry.part === "*" || entry.part === finding.part) &&
  entry.kind === finding.kind &&
  (entry.name === "*" || entry.name === finding.name);

async function main() {
  if (!existsSync(join(BASE_SRC, "index.ts"))) {
    console.error(
      `Base UI source not found at ${BASE_SRC}. Set BASE_UI_DIR to a checkout of github.com/mui/base-ui.`,
    );
    process.exit(2);
  }
  const { api, base, ours } = await openProjects();
  const modules = publicModules();

  for (const module of modules) {
    const ourIndex = join(OURS, module, "index.tsx");
    if (!existsSync(ourIndex)) {
      missing.push({ module, part: "", kind: "module", name: module });
      continue;
    }
    const namespace = pascal(module);
    const baseParts = await partsOf(
      base,
      join(BASE_SRC, module, "index.ts"),
      namespace,
    );
    const ourParts = await partsOf(ours, ourIndex, namespace);
    for (const [name, symbol] of baseParts) {
      const ourSymbol = ourParts.get(name);
      if (!ourSymbol) {
        missing.push({ module, part: name, kind: "part", name });
        continue;
      }
      await compareParts(
        module,
        name,
        { side: base, info: await partInfo(base, symbol) },
        { side: ours, info: await partInfo(ours, ourSymbol) },
      );
    }
    for (const name of ourParts.keys())
      if (!baseParts.has(name))
        extra.push({ module, part: name, kind: "part", name });

    const entry = partsEntry(ourIndex);
    const writers = (part: string) => [
      part,
      "Root",
      ...(WRITTEN_BY[`${module}/${part}`] ?? WRITTEN_BY[`*/${part}`] ?? []),
    ];
    const byPart = new Map<string, Emitted>();
    const emittedBy = (part: string) => {
      const cached = byPart.get(part);
      if (cached) return cached;
      // The Root builds the shared store, whose measure pass sets attributes on other parts.
      const reached = declares(entry, part)
        ? writers(part).flatMap((writer) => reach(entry, writer))
        : importClosure(ourIndex).map((file) =>
            stripComments(readFileSync(file, "utf8")),
          );
      const result = emittedNames(reached);
      byPart.set(part, result);
      return result;
    };
    for (const attribute of await baseAttributes(base, module)) {
      const emitted = emittedBy(attribute.part);
      const found =
        emitted.names.has(attribute.name) ||
        emitted.patterns.some((pattern) => pattern.test(attribute.name));
      if (!found) missing.push({ module, ...attribute });
    }
  }
  await api.close();

  const allowlist = loadAllowlist();
  const used = new Set<AllowEntry>();
  const real: Finding[] = [];
  const allowed: Finding[] = [];
  for (const finding of missing) {
    const entry = allowlist.find((candidate) => allowedBy(finding, candidate));
    if (entry) {
      used.add(entry);
      allowed.push(finding);
    } else real.push(finding);
  }

  report(real, allowed);
  const stale = allowlist.filter((entry) => !used.has(entry));
  for (const entry of stale)
    console.log(
      `stale allowlist entry (nothing missing matches it): ${entry.module} ${entry.part} ${entry.kind} ${entry.name}`,
    );
  for (const warning of warnings) console.log(`warning: ${warning}`);

  const count = (list: Finding[], kind: Kind) =>
    list.filter((finding) => finding.kind === kind).length;
  const kinds: Kind[] = [
    "module",
    "part",
    "type",
    "prop",
    "state",
    "callback",
    "data-attribute",
    "css-variable",
  ];
  console.log("\nSummary");
  console.log(`  modules checked   ${modules.length}`);
  console.log(
    `  callbacks with eventDetails checked   ${checkedCallbacks.length}`,
  );
  for (const kind of kinds)
    console.log(
      `  ${kind.padEnd(16)}  missing ${String(count(real, kind)).padStart(3)}   allowed ${String(count(allowed, kind)).padStart(3)}   extra ${String(count(extra, kind)).padStart(3)}`,
    );
  console.log(
    `  total             missing ${real.length}, allowed ${allowed.length}, extra ${extra.length}, stale allowlist ${stale.length}`,
  );
  process.exit(real.length > 0 ? 1 : 0);
}

function report(real: Finding[], allowed: Finding[]) {
  const label = (finding: Finding) =>
    `${finding.kind} ${finding.name}${finding.detail ? ` (${finding.detail})` : ""}`;
  const modules = [
    ...new Set(
      [...real, ...allowed, ...extra].map((finding) => finding.module),
    ),
  ].toSorted();
  for (const module of modules) {
    console.log(`\n${module}`);
    const rows = [
      ...real.map((finding) => ({ finding, tag: "missing" })),
      ...allowed.map((finding) => ({ finding, tag: "allowed" })),
      ...extra.map((finding) => ({ finding, tag: "extra  " })),
    ].filter((row) => row.finding.module === module);
    const parts = [...new Set(rows.map((row) => row.finding.part))].toSorted();
    for (const part of parts) {
      console.log(`  ${part || "(module)"}`);
      for (const row of rows.filter(
        (candidate) => candidate.finding.part === part,
      ))
        console.log(`    ${row.tag}  ${label(row.finding)}`);
    }
  }
}

await main();
