import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolveModulePath } from "exsolve";
import { dirname, extname, isAbsolute, normalize, resolve } from "pathe";
import type { ResolveOptions } from "./types";

function _tryIsFile(path: string): boolean {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch {
    return false;
  }
}

function _tryIsDirectory(path: string): boolean {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
  } catch {
    return false;
  }
}

export function _tryExists(path: string): boolean {
  try {
    return existsSync(path);
  } catch {
    return false;
  }
}

function _toBaseDir(rawFrom: URL | string | undefined): string {
  if (!rawFrom) {
    return resolve(".");
  }
  const isFileUrl = rawFrom instanceof URL || rawFrom.startsWith("file://");
  const fromPath = isFileUrl ? fileURLToPath(rawFrom) : rawFrom;
  const full = resolve(fromPath);
  if (_tryIsFile(full)) {
    return dirname(full);
  }
  if (_tryIsDirectory(full)) {
    return full;
  }
  if (isFileUrl) {
    const rawHref = rawFrom instanceof URL ? rawFrom.href : rawFrom;
    return rawHref.endsWith("/") ? full : dirname(full);
  }
  return extname(full) ? dirname(full) : full;
}

export function _resolveBaseDirs(opts: ResolveOptions = {}): string[] {
  const fromOpt = opts.from ?? opts.parent ?? opts.url;
  if (Array.isArray(fromOpt)) {
    return fromOpt.length > 0 ? fromOpt.map((item) => _toBaseDir(item)) : [resolve(".")];
  }
  return [_toBaseDir(fromOpt)];
}

export function _resolveBaseDir(opts: ResolveOptions = {}): string {
  return _resolveBaseDirs(opts)[0] ?? resolve(".");
}

export function _resolvePath(id: URL | string, opts: ResolveOptions = {}) {
  if (id instanceof URL || id.startsWith("file://")) {
    return normalize(fileURLToPath(id));
  }

  if (isAbsolute(id)) {
    return normalize(id);
  }

  if (id === "." || id === ".." || /^\.\.?[\\/]/.test(id)) {
    const resolved = resolveModulePath(id, {
      ...opts,
      from: opts.from || opts.parent || opts.url /* default is cwd */,
      try: true,
    });
    if (resolved) {
      return resolved;
    }
    const baseDirs = _resolveBaseDirs(opts);
    for (const base of baseDirs) {
      const relPath = resolve(base, id);
      if (_tryIsDirectory(relPath)) {
        return relPath;
      }
    }
    return resolve(baseDirs[0]!, id);
  }

  return resolveModulePath(id, {
    ...opts,
    from: opts.from || opts.parent || opts.url /* default is cwd */,
  });
}
