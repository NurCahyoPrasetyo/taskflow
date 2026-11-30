/** Versi aplikasi dalam format SemVer `MAJOR.MINOR.PATCH`, misal `0.5.0`. */
const APP_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function isAppVersion(value: string): boolean {
  return APP_VERSION_PATTERN.test(value);
}

function parts(version: string): [number, number, number] {
  const match = APP_VERSION_PATTERN.exec(version);
  if (!match) throw new TypeError(`invalid app version: ${version}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Negatif bila `a` lebih lama dari `b`, positif bila lebih baru, 0 bila sama. */
export function compareVersions(a: string, b: string): number {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i]! - y[i]!;
  }
  return 0;
}

/**
 * Apakah ada versi What's New yang belum dibuka user. Belum pernah membuka
 * (`lastSeen` kosong) atau nilai tersimpan tidak valid dianggap belum membaca.
 */
export function hasUnseenVersion(
  latest: string,
  lastSeen: string | null,
): boolean {
  if (lastSeen === null || !isAppVersion(lastSeen)) return true;
  return compareVersions(latest, lastSeen) > 0;
}
