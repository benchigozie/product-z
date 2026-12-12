export type UserPropertyRelationshipResult = {
    id: string;
  
    userId: string;
    propertyId: string;
  
    relationshipType: string;
  
    startedAt: string;
    startedAtPrecision: string;
  
    endsAt: string | null;
    endsAtPrecision: string | null;
  
    createdAt: Date;
    updatedAt: Date;
  };
  
  export type UserPropertyRelationshipListResult =
    UserPropertyRelationshipResult[];