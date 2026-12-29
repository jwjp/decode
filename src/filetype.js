const signatures = [
  { name: 'PNG', extension: 'png', mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { name: 'JPEG', extension: 'jpg', mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { name: 'GIF', extension: 'gif', mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
  { name: 'WebP', extension: 'webp', mime: 'image/webp', bytes: [0x57, 0x45, 0x42, 0x50], offset: 8 },
  { name: 'PDF', extension: 'pdf', mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { name: 'ZIP', extension: 'zip', mime: 'application/zip', bytes: [0x50, 0x4b, 0x03, 0x04] },
  { name: 'gzip', extension: 'gz', mime: 'application/gzip', bytes: [0x1f, 0x8b], compression: 'gzip' },
  // The second byte of zlib data depends on the compression level.
  ...[0x01, 0x5e, 0x9c, 0xda].map((level) => (
    { name: 'zlib', extension: 'zlib', mime: 'application/zlib', bytes: [0x78, level], compression: 'deflate' }
  )),
];

// Returns the file type that the bytes start with, or null if it is not a known one.
export function detectFileType(bytes) {
  return signatures.find(({ bytes: signature, offset = 0 }) => (
    signature.every((byte, index) => bytes[offset + index] === byte)
  )) ?? null;
}
