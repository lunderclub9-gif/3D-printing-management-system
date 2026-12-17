import { extname } from 'node:path'

export const MAX_3D_FILE_BYTES = 25 * 1024 * 1024 // 25 MB
export const ALLOWED_3D_EXTENSIONS = ['.stl', '.obj', '.3mf'] as const
export type Allowed3DFormat = 'STL' | 'OBJ' | '3MF'

export interface Validated3DFile {
  ok: true
  format: Allowed3DFormat
  extension: string
  mimeType: string
  sizeBytes: number
}

export interface Rejected3DFile {
  ok: false
  error: string
}

/**
 * Validates extension, size (<= 25 MB), and binary/text signature for .stl, .obj, and .3mf.
 */
export function validate3DModelBuffer(
  fileName: string,
  bytes: Buffer
): Validated3DFile | Rejected3DFile {
  const ext = extname(fileName || '').toLowerCase()
  if (!ALLOWED_3D_EXTENSIONS.includes(ext as (typeof ALLOWED_3D_EXTENSIONS)[number])) {
    return {
      ok: false,
      error: 'Format non supporté. Seuls les fichiers .STL, .OBJ et .3MF sont acceptés.',
    }
  }

  if (bytes.length === 0) {
    return { ok: false, error: 'Le fichier 3D est vide.' }
  }

  if (bytes.length > MAX_3D_FILE_BYTES) {
    return {
      ok: false,
      error: 'Le fichier dépasse la taille maximale autorisée de 25 Mo.',
    }
  }

  if (ext === '.3mf') {
    // 3MF is an OPC ZIP package starting with PK\x03\x04 (or empty/spanned PK\x05\x06)
    const isZip =
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      (bytes[2] === 0x03 || bytes[2] === 0x05)
    if (!isZip) {
      return { ok: false, error: 'Fichier .3MF invalide (signature ZIP manquante).' }
    }
    return {
      ok: true,
      format: '3MF',
      extension: '.3mf',
      mimeType: 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml',
      sizeBytes: bytes.length,
    }
  }

  if (ext === '.stl') {
    // Check binary STL first: 80-byte header + uint32 triangle count + 50 bytes per triangle
    if (bytes.length >= 84) {
      const triCount = bytes.readUInt32LE(80)
      const expectedLength = 84 + triCount * 50
      if (triCount > 0 && Math.abs(bytes.length - expectedLength) <= 2) {
        return {
          ok: true,
          format: 'STL',
          extension: '.stl',
          mimeType: 'model/stl',
          sizeBytes: bytes.length,
        }
      }
    }

    // Fallback: ASCII STL check (starts with "solid", no NUL bytes in head, has facet/vertex/endsolid)
    const sample = bytes.subarray(0, Math.min(bytes.length, 8192))
    if (!sample.includes(0)) {
      const headText = sample.toString('utf8').trimStart().toLowerCase()
      if (
        headText.startsWith('solid') &&
        (headText.includes('facet') || headText.includes('vertex') || headText.includes('endsolid'))
      ) {
        return {
          ok: true,
          format: 'STL',
          extension: '.stl',
          mimeType: 'model/stl',
          sizeBytes: bytes.length,
        }
      }
    }

    return { ok: false, error: 'Fichier .STL corrompu ou structure invalide.' }
  }

  // .obj validation: plain text without NUL bytes and containing OBJ vertex/face directives
  const headSample = bytes.subarray(0, Math.min(bytes.length, 32768))
  if (headSample.includes(0)) {
    return { ok: false, error: 'Fichier .OBJ invalide (contenu binaire détecté).' }
  }
  const objText = headSample.toString('utf8')
  const hasObjTokens = /(?:^|\r?\n)\s*(?:v|vn|vt|f|o|g|mtllib|usemtl|#)\s+/m.test(objText)
  if (!hasObjTokens) {
    return { ok: false, error: 'Fichier .OBJ invalide (aucune géométrie détectée).' }
  }

  return {
    ok: true,
    format: 'OBJ',
    extension: '.obj',
    mimeType: 'text/plain',
    sizeBytes: bytes.length,
  }
}
