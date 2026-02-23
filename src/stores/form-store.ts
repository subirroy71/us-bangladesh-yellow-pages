import { create } from "zustand";

export interface FormData {
  // Step 1: Business Info
  businessName: string;
  categoryId: string;
  description: string;
  website: string;
  yearEstablished: number | null;

  // Step 2: Contact
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  contactWhatsApp: string;

  // Step 3: Address
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;

  // Step 4: Logo & Details
  logoUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedInUrl: string;
  youtubeUrl: string;
  languages: string;
  services: string;
  businessHours: string;
}

interface FormStore {
  step: number;
  data: FormData;
  setStep: (step: number) => void;
  updateData: (partial: Partial<FormData>) => void;
  reset: () => void;
}

const initialData: FormData = {
  businessName: "",
  categoryId: "",
  description: "",
  website: "",
  yearEstablished: null,
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  contactWhatsApp: "",
  streetAddress: "",
  city: "",
  state: "",
  zipCode: "",
  country: "United States",
  logoUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  linkedInUrl: "",
  youtubeUrl: "",
  languages: "",
  services: "",
  businessHours: "",
};

export const useFormStore = create<FormStore>((set) => ({
  step: 1,
  data: { ...initialData },
  setStep: (step) => set({ step }),
  updateData: (partial) =>
    set((state) => ({ data: { ...state.data, ...partial } })),
  reset: () => set({ step: 1, data: { ...initialData } }),
}));
