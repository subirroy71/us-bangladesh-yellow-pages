import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categoryData: Record<string, string[]> = {
  "Automotive": [
    "Auto Body & Paint",
    "Auto Dealership",
    "Auto Parts & Accessories",
    "Auto Repair & Maintenance",
    "Car Rental",
    "Car Wash & Detailing",
    "Towing Service",
  ],
  "Education & Training": [
    "Coaching & Tutoring",
    "College & University",
    "Driving School",
    "Language School",
    "Preschool & Daycare",
    "Religious Education",
    "Test Preparation",
    "Vocational Training",
  ],
  "Food & Dining": [
    "Bakery",
    "Catering Service",
    "Food Truck",
    "Grocery Store",
    "Halal Meat & Fish",
    "Restaurant - Bangladeshi",
    "Restaurant - Indian",
    "Restaurant - Other",
    "Sweets & Desserts",
  ],
  "Health & Wellness": [
    "Dental Clinic",
    "Eye Care & Optometry",
    "Gym & Fitness",
    "Home Health Care",
    "Medical Clinic",
    "Mental Health & Counseling",
    "Pharmacy",
    "Physical Therapy",
    "Specialist Doctor",
  ],
  "Home & Living": [
    "Appliance Repair",
    "Carpet & Flooring",
    "Cleaning Service",
    "Electrician",
    "Furniture Store",
    "Handyman Service",
    "HVAC",
    "Interior Design",
    "Landscaping & Lawn Care",
    "Painting",
    "Plumbing",
    "Roofing",
  ],
  "Legal & Financial": [
    "Accountant & CPA",
    "Bank & Credit Union",
    "Financial Advisor",
    "Immigration Attorney",
    "Insurance Agent",
    "Mortgage Broker",
    "Notary Public",
    "Tax Preparation",
    "Lawyer - Other",
  ],
  "Media & Entertainment": [
    "Event DJ & Entertainment",
    "Event Venue",
    "Media & News",
    "Music Lessons",
    "Photographer & Videographer",
    "Printing & Design",
  ],
  "Personal Services": [
    "Barber Shop",
    "Beauty Salon & Spa",
    "Dry Cleaning & Laundry",
    "Henna & Mehendi",
    "Jewelry Store",
    "Tailor & Alteration",
    "Wedding & Event Planning",
  ],
  "Professional Services": [
    "Architect",
    "Computer & IT Services",
    "Consulting",
    "Engineering Firm",
    "Marketing & Advertising",
    "Real Estate Agent",
    "Staffing & Recruitment",
    "Translation Service",
    "Web & App Development",
  ],
  "Religious & Community": [
    "Community Organization",
    "Mosque & Islamic Center",
    "Nonprofit & Charity",
    "Religious Goods",
  ],
  "Retail & Shopping": [
    "Clothing & Fashion",
    "Electronics Store",
    "Gift Shop",
    "Mobile Phone Store",
    "Online Retailer",
    "Supermarket",
  ],
  "Travel & Transportation": [
    "Airline Ticketing",
    "Courier & Shipping",
    "Hajj & Umrah Services",
    "Money Transfer & Remittance",
    "Passport & Visa Services",
    "Travel Agency",
    "Trucking & Logistics",
  ],
};

async function main() {
  console.log("Seeding categories...");

  let groupOrder = 0;
  for (const [groupName, categories] of Object.entries(categoryData)) {
    const group = await prisma.categoryGroup.upsert({
      where: { name: groupName },
      update: { sortOrder: groupOrder },
      create: {
        name: groupName,
        sortOrder: groupOrder,
      },
    });

    let catOrder = 0;
    for (const catName of categories) {
      await prisma.category.upsert({
        where: {
          groupId_name: {
            groupId: group.id,
            name: catName,
          },
        },
        update: { sortOrder: catOrder },
        create: {
          name: catName,
          groupId: group.id,
          sortOrder: catOrder,
        },
      });
      catOrder++;
    }
    groupOrder++;
  }

  console.log("Seeding complete!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
