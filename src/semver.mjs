const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

const NUMERIC_RE = /^(0|[1-9]\d*)$/;

/**
 * Parse a strict SemVer 2.0.0 string.
 * @param {string} version
 * @returns {{ major: number, minor: number, patch: number, prerelease: string[] }}
 */
export function parseSemver(version) {
  if (typeof version !== 'string') {
    throw new Error(`Invalid semver: expected string, got ${typeof version}`);
  }
  const match = SEMVER_RE.exec(version.trim());
  if (!match) {
    throw new Error(`Invalid semver string: "${version}"`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

/**
 * Compare two SemVer 2.0.0 strings per SemVer §11 precedence rules.
 * @param {string} a
 * @param {string} b
 * @returns {-1 | 0 | 1}
 */
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);

  for (const key of ['major', 'minor', 'patch']) {
    if (pa[key] !== pb[key]) {
      return pa[key] < pb[key] ? -1 : 1;
    }
  }

  const preA = pa.prerelease;
  const preB = pb.prerelease;
  if (preA.length === 0 && preB.length === 0) return 0;
  if (preA.length === 0) return 1;
  if (preB.length === 0) return -1;

  const len = Math.min(preA.length, preB.length);
  for (let i = 0; i < len; i += 1) {
    const idA = preA[i];
    const idB = preB[i];
    if (idA === idB) continue;

    const numA = NUMERIC_RE.test(idA);
    const numB = NUMERIC_RE.test(idB);
    if (numA && numB) {
      return Number(idA) < Number(idB) ? -1 : 1;
    }
    if (numA !== numB) {
      return numA ? -1 : 1;
    }
    return idA < idB ? -1 : 1;
  }

  if (preA.length === preB.length) return 0;
  return preA.length < preB.length ? -1 : 1;
}
