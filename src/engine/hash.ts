// Deterministic fake SHA generation using a simple string hash
function djb2(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    hash = hash >>> 0; // keep as unsigned 32-bit
  }
  return hash;
}

export function generateSHA(input: string): string {
  const h1 = djb2(input);
  const h2 = djb2(input + 'salt2');
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 40);
}

export function shortSHA(sha: string): string {
  return sha.slice(0, 7);
}
