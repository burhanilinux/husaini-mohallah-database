type ProfileDataKey = Exclude<keyof MuminExtendedProfile, "hasSourceData" | "isDataVerified" | "isPhotoVerified">;
type ProfileFieldMapEntry = readonly [ProfileDataKey, string | null, string];

export interface MuminExtendedProfile {
  occupation: unknown;
  subOccupation: unknown;
  qualification: unknown;
  languages: unknown;
  hunars: unknown;
  maritalStatus: unknown;
  bloodGroup: unknown;
  misaq: unknown;
  city: unknown;
  vatan: unknown;
  nationality: unknown;
  whatsapp: unknown;
  housing: unknown;
  typeOfHouse: unknown;
  dataVerificationStatus: unknown;
  photoVerificationStatus: unknown;
  quranSanad: unknown;
  qadambosiSharaf: unknown;
  raudatTaheraZiyarat: unknown;
  karbalaZiyarat: unknown;
  asharaMubaraka: unknown;
  warakatulTarkhis: unknown;
  lastScannedEvent: unknown;
  lastScannedPlace: unknown;
  organisation: unknown;
  organisationCsv: unknown;
  hasSourceData: boolean;
  isDataVerified: boolean;
  isPhotoVerified: boolean;
}

type ProfileRecord = Record<string, unknown> & {
  source_data?: Record<string, unknown> | null;
};

const FIELD_MAP: readonly ProfileFieldMapEntry[] = [
  ["occupation", "occupation", "Occupation"],
  ["subOccupation", "sub_occupation", "Sub_Occupation"],
  ["qualification", "qualification", "Qualification"],
  ["languages", "languages", "Languages"],
  ["hunars", "hunars", "Hunars"],
  ["maritalStatus", "marital_status", "Marital_Status"],
  ["bloodGroup", "blood_group", "Blood_Group"],
  ["misaq", "misaq", "Misaq"],
  ["city", "city", "City"],
  ["vatan", "vatan", "Vatan"],
  ["nationality", "nationality", "Nationality"],
  ["whatsapp", "whatsapp_no", "WhatsApp_No"],
  ["housing", "housing", "Housing"],
  ["typeOfHouse", "type_of_house", "Type_of_House"],
  ["dataVerificationStatus", "data_verification_status", "Data_Verifcation_Status"],
  ["photoVerificationStatus", "photo_verification_status", "Photo_Verifcation_Status"],
  ["quranSanad", "quran_sanad", "Quran_Sanad"],
  ["qadambosiSharaf", "qadambosi_sharaf", "Qadambosi_Sharaf"],
  ["raudatTaheraZiyarat", "raudat_tahera_ziyarat", "Raudat_Tahera_Ziyarat"],
  ["karbalaZiyarat", "karbala_ziyarat", "Karbala_Ziyarat"],
  ["asharaMubaraka", "ashara_mubaraka", "Ashara_Mubaraka"],
  ["warakatulTarkhis", "warakatul_tarkhis", "Warakatul_Tarkhis"],
  ["lastScannedEvent", "last_scanned_event", "Last_Scanned_Event"],
  ["lastScannedPlace", "last_scanned_place", "Last_Scanned_Place"],
  ["organisation", null, "Organisation"],
  ["organisationCsv", null, "Organisation_CSV"],
];

function clean(value: unknown): unknown {
  return value === null || value === undefined || value === "" ? null : value;
}

// Reads dedicated columns first, then falls back to the legacy source_data JSON.
export function getExtendedProfile(
  member: ProfileRecord | null | undefined,
): MuminExtendedProfile | null {
  if (!member) return null;

  const source = member.source_data || {};
  const output = {} as MuminExtendedProfile;

  FIELD_MAP.forEach(([key, column, sourceKey]) => {
    const columnValue = column ? clean(member[column]) : null;
    output[key] = columnValue !== null ? columnValue : clean(source[sourceKey]);
  });

  output.hasSourceData = !!member.source_data;
  output.isDataVerified = !!(
    output.dataVerificationStatus &&
    String(output.dataVerificationStatus).toLowerCase().indexOf("not") !== 0
  );
  output.isPhotoVerified = !!(
    output.photoVerificationStatus &&
    String(output.photoVerificationStatus).toLowerCase().indexOf("not") !== 0
  );

  return output;
}

// Distinct, sorted values for an extended profile field across Mumin records.
export function distinctExtendedValues(
  muminData: readonly (ProfileRecord | null | undefined)[] | null | undefined,
  field: keyof MuminExtendedProfile,
): string[] {
  const values: Record<string, true> = {};

  (muminData || []).forEach((member) => {
    const profile = getExtendedProfile(member);
    const value = profile?.[field];
    if (value) values[String(value).trim()] = true;
  });

  return Object.keys(values).sort();
}
