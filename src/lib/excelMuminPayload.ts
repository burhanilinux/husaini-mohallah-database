import { intOrNull, intOrNullAllowZero, text } from "./excelMuminRow";

export type ExcelMuminPayloadRow = Record<string, unknown>;

export function buildMuminPayload(
  row: ExcelMuminPayloadRow,
  subSectorIdByKey: Record<string, number | undefined>,
  existingDobByIts: Record<string, string | undefined>,
): Record<string, unknown> {
  const its = intOrNull(row.ITS_ID);
  const sector = text(row.Sector);
  const sub = text(row.Sub_Sector);
  const subKey = sector + "\u0000" + sub;
  // A blank DOB in an Excel export must not erase a DOB already stored in the app.
  // Always include the dob key so every row in a bulk upsert has the same shape.
  const dob = text(row.Date_Of_Birth) || (existingDobByIts && existingDobByIts[its as unknown as string]) || null;
  return {
    its_id: its, its_number: its === null ? "" : String(its), name: text(row.Full_Name),
    gender: text(row.Gender) || "Male", phone: text(row.Mobile), email: text(row.Email),
    address: text(row.Address), area_sector: sector, sub_sector_id: subSectorIdByKey[subKey] || null,
    status: text(row.Inactive_Status) ? "Inactive" : "Active", source_data: row,
    age: intOrNullAllowZero(row.Age),
    dob: dob,
    family_id: intOrNull(row.Family_ID),
    ashara_mubaraka: intOrNullAllowZero(row.Ashara_Mubaraka),
    occupation: text(row.Occupation) || null,
    sub_occupation: text(row.Sub_Occupation) || null,
    qualification: text(row.Qualification) || null,
    languages: text(row.Languages) || null,
    hunars: text(row.Hunars) || null,
    marital_status: text(row.Marital_Status) || null,
    blood_group: text(row.Blood_Group) || null,
    misaq: text(row.Misaq) || null,
    city: text(row.City) || null,
    vatan: text(row.Vatan) || null,
    nationality: text(row.Nationality) || null,
    whatsapp_no: text(row.WhatsApp_No) || null,
    housing: text(row.Housing) || null,
    type_of_house: text(row.Type_of_House) || null,
    data_verification_status: text(row.Data_Verifcation_Status) || null,
    photo_verification_status: text(row.Photo_Verifcation_Status) || null,
    quran_sanad: text(row.Quran_Sanad) || null,
    qadambosi_sharaf: text(row.Qadambosi_Sharaf) || null,
    raudat_tahera_ziyarat: text(row.Raudat_Tahera_Ziyarat) || null,
    karbala_ziyarat: text(row.Karbala_Ziyarat) || null,
    warakatul_tarkhis: text(row.Warakatul_Tarkhis) || null,
    last_scanned_event: text(row.Last_Scanned_Event) || null,
    last_scanned_place: text(row.Last_Scanned_Place) || null,
    // Upserting a trashed ITS restores the existing row instead of leaving it hidden.
    deleted_at: null,
  };
}
