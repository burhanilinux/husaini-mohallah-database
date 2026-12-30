export interface MasoolPrintPhotoRecord {
  photo_url?: string | null;
}

export interface MasoolPrintPhotoSubSector {
  musaidPhoto?: string | null;
  hofs?: MasoolPrintPhotoRecord[] | null;
}

export interface MasoolPrintPhotoSector {
  hideMasool?: boolean;
  masoolPhoto?: string | null;
  unassignedHofs?: MasoolPrintPhotoRecord[] | null;
  subs?: MasoolPrintPhotoSubSector[] | null;
}

/**
 * Collect unique photo lookup keys in the same order used by the print flow.
 * This is a pure helper; photo resolution remains in masoolPrint.js.
 */
export function collectMasoolPrintPhotoUrls(
  sectors: MasoolPrintPhotoSector[],
): string[] {
  const urls: Record<string, boolean> = {};
  sectors.forEach((sector) => {
    if (!sector.hideMasool) {
      (sector.unassignedHofs || []).forEach((mumin) => {
        if (mumin.photo_url) urls[mumin.photo_url] = true;
      });
      if (sector.masoolPhoto) urls[sector.masoolPhoto] = true;
    }
    (sector.subs || []).forEach((subSector) => {
      (subSector.hofs || []).forEach((mumin) => {
        if (mumin.photo_url) urls[mumin.photo_url] = true;
      });
      if (subSector.musaidPhoto) urls[subSector.musaidPhoto] = true;
    });
  });
  return Object.keys(urls);
}
