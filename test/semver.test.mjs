import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseSemver, compareSemver } from '../src/semver.mjs';

describe('parseSemver', () => {
  it('parses standard major.minor.patch versions', () => {
    assert.deepEqual(parseSemver('1.2.3'), {
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: [],
    });
  });

  it('parses prerelease identifiers and ignores build metadata', () => {
    assert.deepEqual(parseSemver('1.0.0-alpha.1'), {
      major: 1,
      minor: 0,
      patch: 0,
      prerelease: ['alpha', '1'],
    });
    assert.deepEqual(parseSemver('2.1.0-rc.2+build.45'), {
      major: 2,
      minor: 1,
      patch: 0,
      prerelease: ['rc', '2'],
    });
  });

  it('rejects invalid semver strings', () => {
    for (const bad of ['', '1.2', 'v1.2.3', '01.2.3', '1.2.3.4', 'abc', null, 123]) {
      assert.throws(() => parseSemver(bad), Error);
    }
  });
});

describe('compareSemver', () => {
  it('orders major, minor, and patch versions', () => {
    assert.ok(compareSemver('0.1.0', '0.2.0') < 0);
    assert.ok(compareSemver('0.2.0', '0.1.9') > 0);
    assert.equal(compareSemver('0.1.0', '0.1.0'), 0);
    assert.ok(compareSemver('1.2.10', '1.2.2') > 0);
  });

  it('orders prereleases lower than normal versions and handles numeric identifiers', () => {
    assert.ok(compareSemver('1.0.0-alpha.1', '1.0.0') < 0);
    assert.ok(compareSemver('1.0.0-alpha.2', '1.0.0-alpha.10') < 0);
    assert.ok(compareSemver('1.0.0-alpha.1', '1.0.0-beta.1') < 0);
    assert.ok(compareSemver('1.0.0-alpha', '1.0.0-alpha.1') < 0);
    assert.ok(compareSemver('1.0.0-1', '1.0.0-alpha') < 0);
  });

  it('ignores build metadata when comparing precedence', () => {
    assert.equal(compareSemver('1.0.0+build.1', '1.0.0+build.2'), 0);
  });
});
