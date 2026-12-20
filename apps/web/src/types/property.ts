export type UnitSpec = {
  type: string;
  count: number;
  prefix: string;
  startNumber?: number;
};

export type CreatePropertyDto = {
  propertyType: string;
  countryId: string;
  stateId: string;
  name?: string;
  address?: string;
  street?: string;
  houseNumber?: string;
  landmark?: string;
  unitIdentifier?: string;
  placeId?: string;
  completeSetup?: boolean;
  units?: UnitSpec[];
};

export type OwnedProperty = {
  id: string;
  name: string | null;
  propertyType: string;
  address: string | null;
  street: string | null;
  houseNumber: string | null;
  unitIdentifier: string | null;
  landmark: string | null;
  isSetupComplete: boolean;
  pendingUnitSpecs: UnitSpec[] | null;
  unitCount: number;
  occupiedCount: number;
  availableCount: number;
  verificationStatus: string;
  hasUnits: boolean;
  archivedAt: string | null;
};

export type PropertyBuildingChild = {
  id: string;
  name: string | null;
  propertyType: string;
  unitIdentifier: string | null;
  isSetupComplete: boolean;
  childCount: number;
};