export type GlobeEntry = {
  id: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  dealership: string | null;
  created_at: string;
};

export type EntryInput = {
  name: string;
  location: string;
  dealership: string | null;
};

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
};
