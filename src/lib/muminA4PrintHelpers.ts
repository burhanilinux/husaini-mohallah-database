export interface MuminPrintRecord {
  [key: string]: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  gender?: unknown;
  age?: unknown;
  address?: unknown;
  area_sector?: unknown;
  its_number?: unknown;
  family_id?: unknown;
  status?: unknown;
}

export interface ProfileSection {
  title: string;
  fields: [string, string][];
}

export function esc(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const FULL_PROFILE_SECTIONS: ProfileSection[] = [
  {
    title: "Identity & Family Links",
    fields: [
      ["ITS_ID", "ITS Number"], ["HOF_FM_TYPE", "HOF / Family Member"], ["HOF_ID", "HOF ITS"],
      ["Family_ID", "Family ID"], ["Father_ITS_ID", "Father ITS"], ["Mother_ITS_ID", "Mother ITS"],
      ["Spouse_ITS_ID", "Spouse ITS"], ["TanzeemFile_No", "Tanzeem File No."],
    ],
  },
  {
    title: "Name Details",
    fields: [
      ["Full_Name", "Full Name"], ["Full_Name_Arabic", "Full Name (Arabic)"], ["First_Prefix", "First Prefix"],
      ["Prefix_Year", "Prefix Year"], ["First_Name", "First Name"], ["Father_Prefix", "Father's Prefix"],
      ["Father_Name", "Father's Name"], ["Father_Surname", "Father's Surname"], ["Husband_Prefix", "Husband's Prefix"],
      ["Husband_Name", "Husband's Name"], ["Surname", "Surname"],
    ],
  },
  {
    title: "Personal Details",
    fields: [
      ["Age", "Age"], ["Hijri_Age", "Hijri Age"], ["Gender", "Gender"], ["Misaq", "Misaq"],
      ["Marital_Status", "Marital Status"], ["Blood_Group", "Blood Group"], ["Warakatul_Tarkhis", "Warakatul Tarkhis"],
      ["Date_Of_Nikah", "Date of Nikah"], ["Date_Of_Nikah_Hijri", "Date of Nikah (Hijri)"],
    ],
  },
  {
    title: "Contact",
    fields: [["Mobile", "Mobile"], ["Email", "Email"], ["WhatsApp_No", "WhatsApp No."]],
  },
  {
    title: "Community & Organisations",
    fields: [
      ["Title", "Title"], ["Category", "Category"], ["Idara", "Idara"],
      ["Organisation", "Organisation"], ["Organisation_CSV", "All Organisations"],
    ],
  },
  {
    title: "Origin",
    fields: [["Vatan", "Vatan"], ["Nationality", "Nationality"], ["Jamaat", "Jamaat"], ["Jamiaat", "Jamiaat"]],
  },
  {
    title: "Education & Occupation",
    fields: [
      ["School_Institute", "School / Institute"], ["Qualification", "Qualification"], ["Languages", "Languages"], ["Hunars", "Hunars"],
      ["Occupation", "Occupation"], ["Sub_Occupation", "Sub-Occupation"], ["Sub_Occupation2", "Sub-Occupation 2"],
    ],
  },
  {
    title: "Religious Record",
    fields: [
      ["Quran_Sanad", "Quran Sanad"], ["Qadambosi_Sharaf", "Qadambosi Sharaf"],
      ["Raudat_Tahera_Ziyarat", "Raudat Tahera Ziyarat"], ["Karbala_Ziyarat", "Karbala Ziyarat"],
      ["Ashara_Mubaraka", "Ashara Mubaraka (times)"],
    ],
  },
  {
    title: "Housing & Address",
    fields: [
      ["Housing", "Housing"], ["Type_of_House", "Type of House"], ["Address", "Address"],
      ["Building", "Building"], ["Street", "Street"], ["Area", "Area"],
      ["State", "State"], ["City", "City"], ["Pincode", "Pincode"],
    ],
  },
  {
    title: "Sector Assignment",
    fields: [["Sector", "Sector"], ["Sub_Sector", "Sub-Sector"]],
  },
  {
    title: "Status & Verification",
    fields: [
      ["Inactive_Status", "Inactive Status"], ["Data_Verifcation_Status", "Data Verification Status"],
      ["Data_Verification_Date", "Data Verification Date"], ["Photo_Verifcation_Status", "Photo Verification Status"],
      ["Photo_Verification_Date", "Photo Verification Date"], ["Last_Scanned_Event", "Last Scanned Event"],
      ["Last_Scanned_Place", "Last Scanned Place"],
    ],
  },
  {
    title: "Sector & Sub-Sector Incharge (per source export)",
    fields: [
      ["Sector_Incharge_ITSID", "Sector Incharge ITS"], ["Sector_Incharge_Name", "Sector Incharge Name"],
      ["Sector_Incharge_Female_ITSID", "Sector Incharge (Female) ITS"], ["Sector_Incharge_Female_Name", "Sector Incharge (Female) Name"],
      ["Sub_Sector_Incharge_ITSID", "Sub-Sector Incharge ITS"], ["Sub_Sector_Incharge_Name", "Sub-Sector Incharge Name"],
      ["Sub_Sector_Incharge_Female_ITSID", "Sub-Sector Incharge (Female) ITS"], ["Sub_Sector_Incharge_Female_Name", "Sub-Sector Incharge (Female) Name"],
    ],
  },
];

export function manualFallbackValue(m: MuminPrintRecord, sourceKey: string): unknown {
  const map: Record<string, unknown> = {
    Full_Name: m.name, Mobile: m.phone, Email: m.email, Gender: m.gender,
    Age: m.age, Address: m.address, Sector: m.area_sector, ITS_ID: m.its_number,
    Family_ID: m.family_id, Inactive_Status: m.status === "Inactive" ? "Inactive" : "",
  };
  return Object.prototype.hasOwnProperty.call(map, sourceKey) ? map[sourceKey] : "";
}
