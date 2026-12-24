// Lit les marques d'origine qu'un fichier transporte : la fiche signée C2PA, et le champ IPTC « Digital Source Type ».
// Présence seulement : la signature se contrôle dans verification.js.

export function lireMarques(octets) {
  const format = formatDe(octets);
  const morceaux = DECOUPES[format]?.(octets) ?? [];
  const xmp = morceaux.filter((m) => m.type === 'xmp').map((m) => m.contenu.toString('utf8')).join('\n');
  return {
    format,
    ficheC2pa: morceaux.some((m) => m.type === 'c2pa'),
    sourceNumerique: xmp.match(/digitalsourcetype\/([A-Za-z]+)/)?.[1] ?? null,
  };
}

export function formatDe(o) {
  if (o[0] === 0xff && o[1] === 0xd8) return 'JPEG';
  if (o.subarray(1, 4).toString('latin1') === 'PNG') return 'PNG';
  if (o.subarray(0, 4).toString('latin1') === 'RIFF' && o.subarray(8, 12).toString('latin1') === 'WEBP') return 'WebP';
  if (o.subarray(0, 5).toString('latin1') === '%PDF-') return 'PDF';
  if (o.subarray(0, 3).toString('latin1') === 'ID3' || (o[0] === 0xff && (o[1] & 0xe6) === 0xe2)) return 'MP3';
  return null;
}

const DECOUPES = {
  // Un JPEG est une suite de segments : la fiche est en APP11, le bloc XMP en APP1.
  JPEG(o) {
    const trouves = [];
    for (let i = 2; i + 4 <= o.length && o[i] === 0xff && o[i + 1] !== 0xda;) {
      const contenu = o.subarray(i + 4, i + 2 + o.readUInt16BE(i + 2));
      if (o[i + 1] === 0xeb && contenu.includes('jumb') && contenu.includes('c2pa')) trouves.push({ type: 'c2pa', contenu });
      if (o[i + 1] === 0xe1 && contenu.includes('ns.adobe.com/xap')) trouves.push({ type: 'xmp', contenu });
      i += 2 + o.readUInt16BE(i + 2);
    }
    return trouves;
  },
  // Un PNG est une suite de blocs : la fiche est dans « caBX », le bloc XMP dans « iTXt ».
  PNG(o) {
    const trouves = [];
    for (let i = 8; i + 8 <= o.length;) {
      const taille = o.readUInt32BE(i);
      const nom = o.subarray(i + 4, i + 8).toString('latin1');
      const contenu = o.subarray(i + 8, i + 8 + taille);
      if (nom === 'caBX') trouves.push({ type: 'c2pa', contenu });
      if (nom === 'iTXt' && contenu.includes('com.adobe.xmp')) trouves.push({ type: 'xmp', contenu });
      i += 12 + taille;
    }
    return trouves;
  },
  WebP(o) {
    const trouves = [];
    for (let i = 12; i + 8 <= o.length;) {
      const nom = o.subarray(i, i + 4).toString('latin1');
      const taille = o.readUInt32LE(i + 4);
      const contenu = o.subarray(i + 8, i + 8 + taille);
      if (nom === 'C2PA') trouves.push({ type: 'c2pa', contenu });
      if (nom === 'XMP ') trouves.push({ type: 'xmp', contenu });
      i += 8 + taille + (taille % 2);
    }
    return trouves;
  },
  // Un MP3 range la fiche dans son en-tête ID3, dans un objet « application/c2pa ».
  MP3(o) {
    return o.subarray(0, 200000).includes('application/c2pa') ? [{ type: 'c2pa', contenu: o }] : [];
  },
  PDF(o) {
    return [
      ...(o.includes('C2PA_Manifest') ? [{ type: 'c2pa', contenu: o }] : []),
      ...(o.includes('<x:xmpmeta') ? [{ type: 'xmp', contenu: o }] : []),
    ];
  },
};
