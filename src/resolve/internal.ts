import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolveModulePath } from "exsolve";
import { dirname, extname, isAbsolute, normalize, resolve } from "pathe";
import type { ResolveOptions } from "./types";

export function _resolveBaseDir(opts: ResolveOptions = {}): string {
  const rawFrom = Array.isArray(opts.from) ? opts.from[0] : opts.from || opts.parent || opts.url;
  if (!rawFrom) {
    return resolve(".");
  }
  const fromPath =
    rawFrom instanceof URL || rawFrom.startsWith("file://") ? fileURLToPath(rawFrom) : rawFrom;
  const full = resolve(fromPath);
  const stat = statSync(full, { throwIfNoEntry: false });
  if (stat?.isFile()) {
    return dirname(full);
  }
  if (stat?.isDirectory()) {
    return full;
  }
  return extname(full) ? dirname(full) : full;
}

export function _resolvePath(id: URL | string, opts: ResolveOptions = {}) {
  if (id instanceof URL || id.startsWith("file://")) {
    return normalize(fileURLToPath(id));
  }

  if (isAbsolute(id)) {
    return normalize(id);
  }

  if (id === "." || id === ".." || /^\.\.?[\\/]/.test(id)) {
    const relPath = resolve(_resolveBaseDir(opts), id);
    if (statSync(relPath, { throwIfNoEntry: false })?.isDirectory()) {
      return relPath;
    }
    const resolved = resolveModulePath(id, {
      ...opts,
      from: opts.from || opts.parent || opts.url /* default is cwd */,
      try: true,
    });
    return resolved || relPath;
  }

  return resolveModulePath(id, {
    ...opts,
    from: opts.from || opts.parent || opts.url /* default is cwd */,
  });
}
