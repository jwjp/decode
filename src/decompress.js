// Stops a small file from filling the memory when it is unpacked.
export const MAX_UNPACKED_SIZE = 50_000_000;

// The format is "gzip" or "deflate", which is zlib data.
export async function decompress(bytes, format, limit = MAX_UNPACKED_SIZE) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    let result;
    try {
      result = await reader.read();
    } catch {
      throw Object.assign(new Error('damagedArchive'), { code: 'damagedArchive' });
    }
    if (result.done) break;
    size += result.value.length;
    if (size > limit) {
      reader.cancel().catch(() => { /* The rest is not needed. */ });
      throw Object.assign(new Error('archiveTooLarge'), { code: 'archiveTooLarge' });
    }
    chunks.push(result.value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
