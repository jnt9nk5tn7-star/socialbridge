/** Choices of the inquiry form (Figma 20 / M08). Values are stored, labels shown. */
export const TEAM_OPTIONS = [
  { value: "1", label: "1 člověk" },
  { value: "2-5", label: "2–5 lidí" },
  { value: "6-15", label: "6–15 lidí" },
  { value: "16+", label: "16 a více lidí" },
] as const;

export const PROFILE_OPTIONS = [
  { value: "1-3", label: "1–3 profily" },
  { value: "4-10", label: "4–10 profilů" },
  { value: "11-30", label: "11–30 profilů" },
  { value: "31+", label: "31 a více profilů" },
] as const;

export type TeamSize = (typeof TEAM_OPTIONS)[number]["value"];
export type ProfileCount = (typeof PROFILE_OPTIONS)[number]["value"];

export type InquiryInput = {
  teamSize: TeamSize | null;
  profiles: ProfileCount | null;
  name: string;
  email: string;
  organization: string;
};

export const teamLabel = (v: TeamSize | null) => TEAM_OPTIONS.find((o) => o.value === v)?.label;
export const profilesLabel = (v: ProfileCount | null) => PROFILE_OPTIONS.find((o) => o.value === v)?.label;
