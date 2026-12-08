import 'temporal-polyfill/full/global';
import dotenv from 'dotenv';

const envFile =
  process.env.NODE_ENV === 'production'
    ? '.env.production'
    : '.env.development';

dotenv.config({ path: envFile });

const { db } = await import('../src/prisma/db.js');

console.log('Product Z demo seed started');
console.log(`Environment: ${process.env.NODE_ENV}`);

await db.connect({ url: process.env['DATABASE_URL']! });
console.log('Database connected');

// ---------- Helpers ----------

async function getStateByCode(countryCode: string, stateCode: string) {
  const country = (await db.orm.public.Country
    .where({ code: countryCode })
    .first()) as { id: string } | null;
  if (!country) throw new Error(`Country ${countryCode} not found`);

  const state = (await db.orm.public.State
    .where({ countryId: country.id, code: stateCode })
    .first()) as { id: string } | null;
  if (!state) throw new Error(`State ${stateCode} not found in ${countryCode}`);

  return { countryId: country.id, stateId: state.id };
}

async function ensurePlace(params: {
  name: string;
  stateId: string;
  type: 'DISTRICT' | 'SUBDISTRICT' | 'AREA';
}) {
  const existing = (await db.orm.public.Place
    .where({ name: params.name, stateId: params.stateId })
    .first()) as { id: string } | null;
  if (existing) return existing.id;

  const created = (await db.orm.public.Place.create({
    name: params.name,
    type: params.type,
    stateId: params.stateId,
  })) as { id: string };
  return created.id;
}

async function ensureUser(email: string, displayName: string) {
  const existing = (await db.orm.public.User
    .where({ email })
    .first()) as { id: string } | null;
  if (existing) return existing.id;

  const created = (await db.orm.public.User.create({
    email,
    emailVerified: true,
    profile: (p: any) => p.create({ displayName }),
  })) as { id: string };
  return created.id;
}

// ---------- Data ----------

type SeedListing = {
  title: string;
  description: string;
  kind: 'RENT' | 'SALE';
  propertyType:
    | 'ESTATE' | 'COMPOUND' | 'BUILDING' | 'HOUSE' | 'APARTMENT'
    | 'HOSTEL' | 'UNIT' | 'SHOP' | 'OFFICE' | 'WAREHOUSE' | 'LAND';
  stateCode: 'NG-LA' | 'NG-FC';
  placeName: string;
  address: string;
  displayLocation: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number;
  features: string[];
  price: { amountNaira: number; period: 'MONTHLY' | 'YEARLY' | 'TOTAL'; years?: number };
  hasIntelligence: boolean;
  auditScore?: number;
  auditCategories?: {
    power: { score: number; label: string };
    water: { score: number; label: string };
    floodRisk: { score: number; label: string };
  };
  isVerified: boolean;
  hasWalkthrough: boolean;
  residentAuditCount: number;
  photoSeed: string;
};

const SEED_LISTINGS: SeedListing[] = [
  {
    title: '3-bed flat in Lekki Phase 1',
    description: 'Spacious 3-bedroom apartment with 24/7 power, treated water, and good drainage. Walking distance to Admiralty Way. Features a large balcony with a view of the estate. Secure parking for 2 cars.',
    kind: 'RENT',
    propertyType: 'APARTMENT',
    stateCode: 'NG-LA',
    placeName: 'Lekki Phase 1',
    address: '12 Admiralty Way, Lekki Phase 1, Lagos',
    displayLocation: 'Lekki Phase 1, Lagos',
    bedrooms: 3, bathrooms: 3, sizeSqm: 180,
    features: ['24/7 Power', 'Treated Water', 'Secure Parking', 'Balcony'],
    price: { amountNaira: 4_500_000, period: 'YEARLY' },
    hasIntelligence: true,
    auditScore: 7.9,
    auditCategories: {
      power: { score: 4.2, label: '11.5h daily grid' },
      water: { score: 8.5, label: 'Central RO' },
      floodRisk: { score: 8.8, label: 'Dual drainage' },
    },
    isVerified: true, hasWalkthrough: true, residentAuditCount: 14,
    photoSeed: 'lekki1',
  },
  {
    title: '4-bed duplex in Ikeja GRA',
    description: 'Detached duplex with large compound, backup generator, and borehole. Quiet street, close to Ikeja GRA. Recently renovated kitchen. Staff quarters included.',
    kind: 'RENT',
    propertyType: 'HOUSE',
    stateCode: 'NG-LA',
    placeName: 'Ikeja GRA',
    address: '5 Oduduwa Crescent, Ikeja GRA, Lagos',
    displayLocation: 'Ikeja GRA, Lagos',
    bedrooms: 4, bathrooms: 4, sizeSqm: 320,
    features: ['Generator', 'Borehole', 'Staff Quarters', 'Renovated Kitchen'],
    price: { amountNaira: 8_500_000, period: 'YEARLY' },
    hasIntelligence: true,
    auditScore: 6.4,
    auditCategories: {
      power: { score: 6.5, label: '16h daily grid' },
      water: { score: 5.0, label: 'Borehole' },
      floodRisk: { score: 7.8, label: 'Good drainage' },
    },
    isVerified: false, hasWalkthrough: false, residentAuditCount: 3,
    photoSeed: 'ikeja1',
  },
  {
    title: '2-bed apartment in Yaba',
    description: 'Comfortable 2-bed apartment near University of Lagos. Good road access, metered electricity. Ideal for young professionals or students. Tiled floors throughout.',
    kind: 'RENT',
    propertyType: 'APARTMENT',
    stateCode: 'NG-LA',
    placeName: 'Yaba',
    address: '18 Herbert Macaulay Way, Yaba, Lagos',
    displayLocation: 'Yaba, Lagos',
    bedrooms: 2, bathrooms: 1, sizeSqm: 95,
    features: ['Metered Electricity', 'Tiled Floors', 'Near Campus'],
    price: { amountNaira: 1_500_000, period: 'YEARLY' },
    hasIntelligence: true,
    auditScore: 6.1,
    auditCategories: {
      power: { score: 5.5, label: '10h daily grid' },
      water: { score: 6.0, label: 'Shared borehole' },
      floodRisk: { score: 6.8, label: 'Street drains ok' },
    },
    isVerified: false, hasWalkthrough: false, residentAuditCount: 6,
    photoSeed: 'yaba1',
  },
  {
    title: 'Studio apartment in Surulere',
    description: 'Compact studio ideal for young professionals. Clean compound, secure gate, prepaid meter. Recently repainted. Quiet neighborhood with easy access to public transport.',
    kind: 'RENT',
    propertyType: 'APARTMENT',
    stateCode: 'NG-LA',
    placeName: 'Surulere',
    address: '22 Bode Thomas Street, Surulere, Lagos',
    displayLocation: 'Surulere, Lagos',
    bedrooms: 1, bathrooms: 1, sizeSqm: 45,
    features: ['Prepaid Meter', 'Secure Gate', 'Fresh Paint'],
    price: { amountNaira: 800_000, period: 'YEARLY' },
    hasIntelligence: false,
    isVerified: false, hasWalkthrough: false, residentAuditCount: 1,
    photoSeed: 'surulere1',
  },
  {
    title: '5-bed detached house in Maitama',
    description: 'Luxury detached house in the heart of Maitama. Fully fitted kitchen, solar backup, and staff quarters. Expansive garden and patio area. Perfect for diplomatic residences.',
    kind: 'SALE',
    propertyType: 'HOUSE',
    stateCode: 'NG-FC',
    placeName: 'Maitama',
    address: '9 Aguiyi Ironsi Street, Maitama, Abuja',
    displayLocation: 'Maitama, Abuja',
    bedrooms: 5, bathrooms: 6, sizeSqm: 550,
    features: ['Solar Backup', 'Fitted Kitchen', 'Garden', 'Patio'],
    price: { amountNaira: 250_000_000, period: 'TOTAL' },
    hasIntelligence: true,
    auditScore: 8.9,
    auditCategories: {
      power: { score: 9.0, label: '22h daily grid' },
      water: { score: 9.2, label: 'Municipal + borehole' },
      floodRisk: { score: 8.5, label: 'Elevated, good drainage' },
    },
    isVerified: true, hasWalkthrough: true, residentAuditCount: 22,
    photoSeed: 'maitama1',
  },
  {
    title: '2-bed apartment in Wuse 2',
    description: 'Modern 2-bed apartment close to restaurants and offices. Secure estate with 24/7 power. Access to shared gym and pool. Great for corporate lets.',
    kind: 'RENT',
    propertyType: 'APARTMENT',
    stateCode: 'NG-FC',
    placeName: 'Wuse 2',
    address: '14 Adetokunbo Ademola Crescent, Wuse 2, Abuja',
    displayLocation: 'Wuse 2, Abuja',
    bedrooms: 2, bathrooms: 2, sizeSqm: 110,
    features: ['Gym', 'Pool', '24/7 Power', 'Estate Security'],
    price: { amountNaira: 2_000_000, period: 'YEARLY' },
    hasIntelligence: true,
    auditScore: 7.2,
    auditCategories: {
      power: { score: 7.0, label: '18h daily grid' },
      water: { score: 6.8, label: 'Estate borehole' },
      floodRisk: { score: 7.8, label: 'City drainage' },
    },
    isVerified: false, hasWalkthrough: false, residentAuditCount: 4,
    photoSeed: 'wuse1',
  },
  {
    title: '3-bed bungalow in Ajah',
    description: 'Detached bungalow with garden, on a quiet street. Close to schools and shopping. Large kitchen with pantry. Fenced compound with gate.',
    kind: 'SALE',
    propertyType: 'HOUSE',
    stateCode: 'NG-LA',
    placeName: 'Ajah',
    address: '7 Abraham Adesanya Estate, Ajah, Lagos',
    displayLocation: 'Ajah, Lagos',
    bedrooms: 3, bathrooms: 2, sizeSqm: 200,
    features: ['Garden', 'Fenced Compound', 'Pantry', 'Close to Schools'],
    price: { amountNaira: 60_000_000, period: 'TOTAL' },
    hasIntelligence: false,
    isVerified: false, hasWalkthrough: false, residentAuditCount: 0,
    photoSeed: 'ajah1',
  },
];

// ---------- Main ----------

try {
  const nigeriaLagos = await getStateByCode('NG', 'NG-LA');
  const nigeriaFct = await getStateByCode('NG', 'NG-FC');

  console.log('States resolved');

  const verifierId = await ensureUser('verifier@productz.local', 'Product Z Verifier');
  console.log(`Verifier: ${verifierId}`);

  for (const seed of SEED_LISTINGS) {
    const location = seed.stateCode === 'NG-LA' ? nigeriaLagos : nigeriaFct;

    const placeId = await ensurePlace({
      name: seed.placeName,
      stateId: location.stateId,
      type: 'AREA',
    });

    let property = (await db.orm.public.Property
      .where({ stateId: location.stateId, address: seed.address })
      .first()) as { id: string } | null;

    if (!property) {
      property = (await db.orm.public.Property.create({
        name: seed.title,
        propertyType: seed.propertyType,
        countryId: location.countryId,
        stateId: location.stateId,
        placeId,
        address: seed.address,
        bedrooms: seed.bedrooms,
        bathrooms: seed.bathrooms,
        sizeSqm: seed.sizeSqm,
      })) as { id: string };
    }

        // Ensure the verifier has a verified LANDLORD relationship so they can publish
        const existingRel = await db.orm.public.UserPropertyRelationship
        .where({ userId: verifierId, propertyId: property.id })
        .first();
  
      if (!existingRel) {
        const rel = (await db.orm.public.UserPropertyRelationship.create({
          userId: verifierId,
          propertyId: property.id,
          relationshipType: 'LANDLORD',
          startedAt: Temporal.Now.instant(),
          startedAtPrecision: 'DAY',
        })) as { id: string };
  
        await db.orm.public.RelationshipVerification.create({
          relationshipId: rel.id,
          status: 'VERIFIED',
          method: 'ADMIN_REVIEW',
          verifiedAt: Temporal.Now.instant(),
        });
      }

    if (seed.hasIntelligence && seed.auditScore != null && seed.auditCategories) {
      const existingIntel = await db.orm.public.Intelligence
        .where({ propertyId: property.id })
        .first();

      const payload = {
        status: 'CURRENT' as const,
        overall: { score: seed.auditScore },
        categories: seed.auditCategories,
        considerations: {},
        computedAt: Temporal.Now.instant(),
      };

      if (existingIntel) {
        await db.orm.public.Intelligence
          .where({ id: (existingIntel as { id: string }).id })
          .update(payload);
      } else {
        await db.orm.public.Intelligence.create({
          propertyId: property.id,
          ...payload,
        });
      }
    }

    if (seed.isVerified) {
      const existingReport = (await db.orm.public.VerificationReport
        .where({ propertyId: property.id, status: 'PUBLISHED' })
        .first()) as { id: string } | null;

      if (!existingReport) {
        await db.orm.public.VerificationReport.create({
          propertyId: property.id,
          verifierId,
          scope: 'PROPERTY',
          status: 'PUBLISHED',
          recordingUrl: seed.hasWalkthrough
            ? `https://example.com/walkthroughs/${property.id}.mp4`
            : null,
          recordingStartedAt: Temporal.Now.instant(),
          recordingEndedAt: Temporal.Now.instant(),
          recordingDurationSeconds: seed.hasWalkthrough ? 180 : null,
          reviewedAt: Temporal.Now.instant(),
          publishedAt: Temporal.Now.instant(),
        });
      }
    }

    const existingObs = (await db.orm.public.Observation
      .where({ propertyId: property.id })
      .all()) as any[];

    const toCreate = seed.residentAuditCount - existingObs.length;
    if (toCreate > 0) {
      for (let i = 0; i < toCreate; i++) {
        await db.orm.public.Observation.create({
          category: 'POWER',
          propertyId: property.id,
          description: `Observation ${i + 1} from a resident.`,
          observedAt: Temporal.Now.instant(),
        });
      }
    }

    const existingListing = (await db.orm.public.Listing
      .where({ propertyId: property.id })
      .first()) as { id: string } | null;

    let listingId: string;
    if (existingListing) {
      listingId = existingListing.id;
    } else {
      const listing = (await db.orm.public.Listing.create({
        propertyId: property.id,
        createdByUserId: verifierId,
        kind: seed.kind,
        status: 'ACTIVE',
        title: seed.title,
        description: seed.description,
        displayLocation: seed.displayLocation,
        bedrooms: seed.bedrooms,
        bathrooms: seed.bathrooms,
        sizeSqm: seed.sizeSqm,
        features: seed.features,
        publishedAt: Temporal.Now.instant(),
        expiresAt: Temporal.Now.instant().add({ hours: 24 * 60 }),
      })) as { id: string };
      listingId = listing.id;
    }

    const existingPrice = await db.orm.public.ListingPrice
      .where({ listingId })
      .first();
    if (existingPrice) {
      await db.orm.public.ListingPrice
        .where({ listingId })
        .update({
          amount: seed.price.amountNaira,
          currency: 'NGN',
          period: seed.price.period,
        });
    } else {
      await db.orm.public.ListingPrice.create({
        listingId,
        amount: seed.price.amountNaira,
        currency: 'NGN',
        period: seed.price.period,
      });
    }

    // CREATE 6 IMAGES PER LISTING
    const existingMediaRows = (await db.orm.public.ListingMedia
      .where({ listingId })
      .all()) as any[];

    if (existingMediaRows.length === 0) {
      for (let i = 1; i <= 6; i++) {
        const media = (await db.orm.public.Media.create({
          storageKey: `demo/${seed.photoSeed}-${i}.jpg`,
          url: `https://picsum.photos/seed/${seed.photoSeed}-${i}/1200/800`,
          mime: 'image/jpeg',
          size: 250_000,
          purpose: 'LISTING_PHOTO',
          status: 'READY',
          createdByUserId: verifierId,
        })) as { id: string };

        await db.orm.public.ListingMedia.create({
          listingId,
          mediaId: media.id,
          sortOrder: i,
        });
      }
    }

    console.log(`Seeded: ${seed.title}`);
  }

  console.log('Product Z demo seed finished');
} finally {
  await db.close();
}