import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password@123", 10);

  // Attach seeded properties to an existing real Owner if present, else create demo owner
  let owner = await prisma.user.findUnique({
    where: { email: "gajrao123@gmail.com" },
  });

  if (!owner) {
    owner = await prisma.user.findFirst({
      where: { role: "OWNER" },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!owner) {
    owner = await prisma.user.upsert({
      where: { email: "owner.demo@sidestreet.local" },
      update: {},
      create: {
        name: "Raghavendra Rao",
        email: "owner.demo@sidestreet.local",
        passwordHash,
        role: "OWNER",
        phone: "+91 9849011223",
        whatsapp: "+91 9849011223",
        emailVerified: true,
      },
    });
  }

  const now = new Date();
  const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const listings = [
    // 3 Houses
    {
      id: "seed_house_kurnool_venkataramana",
      title: "Independent House in Venkataramana Colony, Kurnool",
      description:
        "₹8,000 per month including ₹2,000 monthly maintenance cost. Clean residential neighborhood with reliable water supply.",
      listingType: "WHOLE_HOUSE",
      houseCategory: "ONE_BHK",
      gender: null,
      city: "Kurnool",
      locality: "Venkataramana Colony",
      monthlyRent: 8000,
      securityDeposit: 16000,
      maintenance: 0,
      furnishing: "SEMI_FURNISHED",
      bedrooms: 1,
      bathrooms: 1,
      floorInfo: "Ground floor",
      bedCount: 1,
      photos: [
        "https://images.pexels.com/photos/38229395/pexels-photo-38229395.jpeg",
        "https://images.pexels.com/photos/40335271/pexels-photo-40335271.jpeg",
        "https://images.pexels.com/photos/4916192/pexels-photo-4916192.jpeg",
        "https://images.pexels.com/photos/4917118/pexels-photo-4917118.jpeg",
        "https://images.pexels.com/photos/2255424/pexels-photo-2255424.jpeg",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(1),
    },
    {
      id: "seed_house_hyderabad_hitec",
      title: "Spacious House in Hitec City, Hyderabad",
      description:
        "₹15,000 per month including ₹3,000 monthly maintenance cost. Close to IT corridor, metro, and grocery stores.",
      listingType: "WHOLE_HOUSE",
      houseCategory: "TWO_BHK",
      gender: null,
      city: "Hyderabad",
      locality: "Hitec City",
      monthlyRent: 15000,
      securityDeposit: 30000,
      maintenance: 0,
      furnishing: "SEMI_FURNISHED",
      bedrooms: 2,
      bathrooms: 2,
      floorInfo: "First floor",
      bedCount: 1,
      photos: [
        "https://images.pexels.com/photos/41389907/pexels-photo-41389907.jpeg",
        "https://images.pexels.com/photos/41389810/pexels-photo-41389810.jpeg",
        "https://images.pexels.com/photos/6957092/pexels-photo-6957092.jpeg",
        "https://images.pexels.com/photos/6444968/pexels-photo-6444968.jpeg",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(2),
    },
    {
      id: "seed_house_hyderabad_banjara",
      title: "2 BHK House in Banjara Hills, Hyderabad",
      description:
        "₹20,000 monthly rent plus ₹4,000 extra maintenance cost (₹24,000 total/month). Peaceful residential street with parking.",
      listingType: "WHOLE_HOUSE",
      houseCategory: "TWO_BHK",
      gender: "GIRLS",
      city: "Hyderabad",
      locality: "Banjara Hills",
      monthlyRent: 20000,
      securityDeposit: 40000,
      maintenance: 4000,
      furnishing: "FURNISHED",
      bedrooms: 2,
      bathrooms: 2,
      floorInfo: "Second floor",
      bedCount: 1,
      photos: [
        "https://images.pexels.com/photos/31737860/pexels-photo-31737860.jpeg",
        "https://images.pexels.com/photos/31737859/pexels-photo-31737859.jpeg",
        "https://images.pexels.com/photos/17947890/pexels-photo-17947890.jpeg",
        "https://images.pexels.com/photos/18254579/pexels-photo-18254579.jpeg",
        "https://images.pexels.com/photos/32177980/pexels-photo-32177980.png",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(1),
    },

    // 3 Hostels
    {
      id: "seed_hostel_hyderabad_madhapur",
      title: "Boys Hostel in Madhapur, Hyderabad",
      description:
        "₹5,000 per month. Provides homestyle food, washing machine facilities, and high-speed internet.",
      listingType: "HOSTEL_BED",
      houseCategory: "PG_HOSTEL",
      gender: "BOYS",
      city: "Hyderabad",
      locality: "Madhapur",
      monthlyRent: 5000,
      securityDeposit: 5000,
      maintenance: 0,
      furnishing: "FURNISHED",
      bedrooms: 1,
      bathrooms: 1,
      floorInfo: "Second floor",
      bedCount: 5,
      photos: [
        "https://images.pexels.com/photos/30096344/pexels-photo-30096344.jpeg",
        "https://images.pexels.com/photos/7216018/pexels-photo-7216018.jpeg",
        "https://images.pexels.com/photos/2375033/pexels-photo-2375033.jpeg",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(0),
    },
    {
      id: "seed_hostel_hyderabad_ameerpet",
      title: "Girls Hostel in Ameerpet, Hyderabad",
      description:
        "₹6,000 per month. Provides high-speed internet facilities. No food facilities.",
      listingType: "HOSTEL_BED",
      houseCategory: "PG_HOSTEL",
      gender: "GIRLS",
      city: "Hyderabad",
      locality: "Ameerpet",
      monthlyRent: 6000,
      securityDeposit: 6000,
      maintenance: 0,
      furnishing: "FURNISHED",
      bedrooms: 1,
      bathrooms: 1,
      floorInfo: "First floor",
      bedCount: 4,
      photos: [
        "https://images.pexels.com/photos/5137986/pexels-photo-5137986.jpeg",
        "https://images.pexels.com/photos/5137980/pexels-photo-5137980.jpeg",
        "https://images.pexels.com/photos/5137981/pexels-photo-5137981.jpeg",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(2),
    },
    {
      id: "seed_hostel_bengaluru_btm",
      title: "Boys Hostel in NS Palya, BTM 2nd Stage, Bengaluru",
      description:
        "₹7,000 per month. Provides high-speed internet facilities and clean shared rooms.",
      listingType: "HOSTEL_BED",
      houseCategory: "PG_HOSTEL",
      gender: "BOYS",
      city: "Bengaluru",
      locality: "NS Palya, BTM 2nd Stage",
      monthlyRent: 7000,
      securityDeposit: 7000,
      maintenance: 0,
      furnishing: "FURNISHED",
      bedrooms: 1,
      bathrooms: 1,
      floorInfo: "Third floor",
      bedCount: 6,
      photos: [
        "https://images.pexels.com/photos/8021952/pexels-photo-8021952.jpeg",
        "https://images.pexels.com/photos/9139182/pexels-photo-9139182.jpeg",
        "https://images.pexels.com/photos/7746071/pexels-photo-7746071.jpeg",
        "https://images.pexels.com/photos/5137789/pexels-photo-5137789.jpeg",
      ],
      status: "AVAILABLE",
      lastConfirmedAt: daysAgo(1),
    },
  ];

  for (const item of listings) {
    await prisma.listing.upsert({
      where: { id: item.id },
      update: {
        ...item,
        ownerId: owner.id,
      },
      create: {
        ...item,
        ownerId: owner.id,
      },
    });
  }

  console.log(`Seeded 3 houses and 3 hostels under owner: ${owner.email}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
