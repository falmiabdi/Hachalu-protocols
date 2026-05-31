export const registerFormControls = [
  {
    name: "userName",
    label: "User Name",
    placeholder: "Enter your user name",
    componentType: "input",
    type: "text",
  },
  {
    name: "email",
    label: "Email",
    placeholder: "Enter your email",
    componentType: "input",
    type: "email",
  },
  {
    name: "password",
    label: "Password",
    placeholder: "Enter your password",
    componentType: "input",
    type: "password",
  },
];

export const sellerRegistrationFormControls = [
  {
    name: "userName",
    label: "User Name",
    placeholder: "Enter your user name",
    componentType: "input",
    type: "text",
  },
  {
    name: "email",
    label: "Email",
    placeholder: "Enter your email",
    componentType: "input",
    type: "email",
  },
  {
    name: "password",
    label: "Password",
    placeholder: "Enter your password",
    componentType: "input",
    type: "password",
  },
  {
    name: "businessName",
    label: "Business Name",
    placeholder: "Enter your business/shop name",
    componentType: "input",
    type: "text",
  },
  {
    name: "phone",
    label: "Phone Number",
    placeholder: "Enter your phone number",
    componentType: "input",
    type: "tel",
  },
  {
    name: "sellerCategory",
    label: "Category",
    placeholder: "Select your business category",
    componentType: "select",
    options: [
      { id: "fashion", label: "Fashion & Clothing" },
      { id: "electronics", label: "Electronics" },
      { id: "food", label: "Food & Beverages" },
      { id: "beauty", label: "Beauty & Personal Care" },
      { id: "home", label: "Home & Garden" },
      { id: "books", label: "Books & Media" },
      { id: "sports", label: "Sports & Outdoors" },
      { id: "other", label: "Other" },
    ],
  },
  {
    name: "region",
    label: "Region",
    placeholder: "Enter your region",
    componentType: "input",
    type: "text",
  },
  {
    name: "city",
    label: "City",
    placeholder: "Enter your city",
    componentType: "input",
    type: "text",
  },
];

export const deliveryAgentRegistrationFormControls = [
  {
    name: "userName",
    label: "User Name",
    placeholder: "Enter your user name",
    componentType: "input",
    type: "text",
  },
  {
    name: "email",
    label: "Email",
    placeholder: "Enter your email",
    componentType: "input",
    type: "email",
  },
  {
    name: "password",
    label: "Password",
    placeholder: "Enter your password",
    componentType: "input",
    type: "password",
  },
  {
    name: "vehicleType",
    label: "Vehicle Type",
    placeholder: "Select vehicle type",
    componentType: "select",
    options: [
      { id: "bicycle", label: "Bicycle" },
      { id: "motorcycle", label: "Motorcycle" },
      { id: "car", label: "Car" },
      { id: "truck", label: "Truck" },
    ],
  },
  {
    name: "licenseNumber",
    label: "License/Registration Number",
    placeholder: "Enter your vehicle license number",
    componentType: "input",
    type: "text",
  },
  {
    name: "phone",
    label: "Phone Number",
    placeholder: "Enter your phone number",
    componentType: "input",
    type: "tel",
  },
];

export const sellerFormElements = [
  {
    label: "Full Name",
    name: "fullName",
    componentType: "input",
    type: "text",
  },
  {
    label: "Shop Name",
    name: "businessName",
    componentType: "input",
    type: "text",
  },
  {
    label: "Phone",
    name: "phone",
    componentType: "input",
    type: "text",
  },
  {
    label: "Email",
    name: "email",
    componentType: "input",
    type: "email",
  },
  {
    label: "Region",
    name: "region",
    componentType: "input",
    type: "text",
  },
  {
    label: "City",
    name: "city",
    componentType: "input",
    type: "text",
  },
  {
    label: "Sub City / Woreda",
    name: "subCity",
    componentType: "input",
    type: "text",
  },
  {
    label: "Password",
    name: "password",
    componentType: "input",
    type: "password",
  },
];

export const loginFormControls = [
  {
    name: "email",
    label: "Email",
    placeholder: "Enter your email",
    componentType: "input",
    type: "email",
  },
  {
    name: "password",
    label: "Password",
    placeholder: "Enter your password",
    componentType: "input",
    type: "password",
  },
];

export const addProductFormElements = [
  {
    label: "Title",
    name: "title",
    componentType: "input",
    type: "text",
    placeholder: "Enter product title",
  },
  {
    label: "Description",
    name: "description",
    componentType: "textarea",
    placeholder: "Enter product description",
  },
  {
    label: "Category",
    name: "category",
    componentType: "select",
    options: [], // populated dynamically from categoryHierarchy below
  },
  {
    label: "Brand / Tailor",
    name: "brand",
    componentType: "select",
    options: [
      { id: "etsuit", label: "EtSuit (Local)" },
      { id: "addis_tailors", label: "Addis Tailors" },
      { id: "habesha_fashion", label: "Habesha Fashion" },
      { id: "yared_suits", label: "Yared Suits" },
      { id: "abyssinia_style", label: "Abyssinia Style" },
      { id: "lagos_imports", label: "Lagos Imports" },
      { id: "turkish_fabric", label: "Turkish Fabric Co." },
      { id: "italian_classics", label: "Italian Classics" },
      { id: "chinese_export", label: "China Export Suits" },
      { id: "other", label: "Other / Custom Tailor" },
    ],
  },
  {
    label: "Price (ETB)",
    name: "price",
    componentType: "input",
    type: "number",
    placeholder: "Enter price in Ethiopian Birr",
  },
  {
    label: "Sale Price (ETB)",
    name: "salePrice",
    componentType: "input",
    type: "number",
    placeholder: "Enter sale price (optional)",
  },
  {
    label: "Total Stock",
    name: "totalStock",
    componentType: "input",
    type: "number",
    placeholder: "Enter total stock quantity",
  },
];

export const shoppingViewHeaderMenuItems = [
  {
    id: "home",
    label: "Home",
    path: "/shop/home",
  },
  {
    id: "products",
    label: "All Suits",
    path: "/shop/listing",
  },
  {
    id: "graduation_suits",
    label: "Graduation Suits",
    path: "/shop/listing",
  },
  {
    id: "mens_suits",
    label: "Men's Suits",
    path: "/shop/listing",
  },
  {
    id: "womens_suits",
    label: "Women's Suits",
    path: "/shop/listing",
  },
  {
    id: "traditional_formal",
    label: "Traditional",
    path: "/shop/listing",
  },
  {
    id: "suit_accessories",
    label: "Accessories",
    path: "/shop/listing",
  },
  {
    id: "search",
    label: "Search",
    path: "/shop/search",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SuitGebeya Category Hierarchy — Graduation Suit Marketplace (Ethiopia)
// Supports English (en), Amharic (am), Afaan Oromo (om)
// ─────────────────────────────────────────────────────────────────────────────
export const categoryHierarchy = [
  {
    id: "graduation_suits",
    label: {
      en: "Graduation Suits",
      am: "የምርቃት ልብሶች",
      om: "Uffata Eebba",
    },
    subcategories: [
      { id: "mens_grad_suit", label: { en: "Men's Graduation Suit", am: "የወንዶች የምርቃት ኮት", om: "Koodhii Eebba Dhiiraa" } },
      { id: "womens_grad_suit", label: { en: "Women's Graduation Suit", am: "የሴቶች የምርቃት ኮት", om: "Koodhii Eebba Dubartii" } },
      { id: "unisex_grad_suit", label: { en: "Unisex Graduation Suit", am: "ለሁለቱም የምርቃት ኮት", om: "Koodhii Eebba Hundaaf" } },
      { id: "academic_robe", label: { en: "Academic Robe & Gown", am: "የምረቃ ካባ", om: "Gabaabii Barnootaa" } },
      { id: "graduation_cap", label: { en: "Graduation Cap (Mortarboard)", am: "የምርቃት ቆብ", om: "Gaafii Eebba" } },
    ],
  },
  {
    id: "mens_suits",
    label: {
      en: "Men's Formal Suits",
      am: "የወንዶች ኮት",
      om: "Koodhii Dhiiraa",
    },
    subcategories: [
      { id: "mens_two_piece", label: { en: "Two-Piece Suit", am: "ሁለት ቁርጥ ኮት", om: "Koodhii Lakkoofsa Lama" } },
      { id: "mens_three_piece", label: { en: "Three-Piece Suit", am: "ሦስት ቁርጥ ኮት", om: "Koodhii Lakkoofsa Sadii" } },
      { id: "mens_blazer", label: { en: "Blazer & Sports Coat", am: "ብሌዘርና ስፖርት ኮት", om: "Bileezerii" } },
      { id: "mens_trousers", label: { en: "Formal Trousers", am: "ፎርማል ሱሪ", om: "Suraa Foormaalii" } },
      { id: "mens_waistcoat", label: { en: "Waistcoat / Vest", am: "ቬስት", om: "Vestii" } },
    ],
  },
  {
    id: "womens_suits",
    label: {
      en: "Women's Formal Wear",
      am: "የሴቶች ፎርማል ልብስ",
      om: "Uffata Foormaalii Dubartii",
    },
    subcategories: [
      { id: "womens_pant_suit", label: { en: "Women's Pant Suit", am: "የሴቶች ሱሪ ኮት", om: "Koodhii Suraa Dubartii" } },
      { id: "womens_skirt_suit", label: { en: "Skirt Suit", am: "ቀሚስ ኮት", om: "Koodhii Qanniinsaa" } },
      { id: "womens_blazer", label: { en: "Women's Blazer", am: "የሴቶች ብሌዘር", om: "Bileezarii Dubartii" } },
      { id: "formal_dress", label: { en: "Formal Dress", am: "ፎርማል ቀሚስ", om: "Uffata Foormaalii" } },
      { id: "womens_gown", label: { en: "Formal Gown", am: "ልዩ ቀሚስ", om: "Gabaabii Dubartii" } },
    ],
  },
  {
    id: "traditional_formal",
    label: {
      en: "Traditional Ethiopian Formal Wear",
      am: "ባህላዊ የኢትዮጵያ ፎርማል ልብስ",
      om: "Uffata Aadaa Itoophiyaa",
    },
    subcategories: [
      { id: "habesha_kemis", label: { en: "Habesha Kemis", am: "ሐበሻ ቀሚስ", om: "Habasaa Kemis" } },
      { id: "gabi_suit", label: { en: "Gabi / Netela Suit", am: "ጋቢ ወይም ነጠላ ኮት", om: "Gaabii Suit" } },
      { id: "kuta_suit", label: { en: "Kuta Formal", am: "ኩታ ፎርማል", om: "Kutaa Foormaalii" } },
      { id: "shama_wear", label: { en: "Shama Wrap Wear", am: "ሻማ ልብስ", om: "Uffata Shaamaa" } },
      { id: "oromo_traditional", label: { en: "Oromo Traditional Formal", am: "የኦሮሞ ባህላዊ ልብስ", om: "Uffata Aadaa Oromoo" } },
    ],
  },
  {
    id: "suit_accessories",
    label: {
      en: "Suit Accessories",
      am: "የኮት ተጨማሪ እቃዎች",
      om: "Meeshaalee Koodhii",
    },
    subcategories: [
      { id: "neckties", label: { en: "Neckties & Bow Ties", am: "ክራቫት እና ቦ ታይ", om: "Taayii" } },
      { id: "cufflinks", label: { en: "Cufflinks", am: "ካፍሊንክ", om: "Kaafiliinkii" } },
      { id: "dress_shirts", label: { en: "Formal Dress Shirts", am: "ፎርማል ሸሚዝ", om: "Shimitii Foormaalii" } },
      { id: "dress_shoes", label: { en: "Formal Dress Shoes", am: "ፎርማል ጫማ", om: "Kophee Foormaalii" } },
      { id: "belts_formal", label: { en: "Formal Belts", am: "ፎርማል ቀበቶ", om: "Garbuu Foormaalii" } },
      { id: "pocket_squares", label: { en: "Pocket Squares", am: "የኪስ ጨርቅ", om: "Sireen Harkaa" } },
    ],
  },
  {
    id: "tailoring_services",
    label: {
      en: "Tailoring & Custom Suits",
      am: "ልዩ ስፌት አገልግሎት",
      om: "Taayiloraa fi Koodhii Addaa",
    },
    subcategories: [
      { id: "custom_tailoring", label: { en: "Custom Tailoring (Made-to-Measure)", am: "ልዩ ሙሉ ስፌት", om: "Taayilorii Addaa" } },
      { id: "suit_alteration", label: { en: "Suit Alterations", am: "ኮት ማስተካከያ", om: "Fooyya'iinsa Koodhii" } },
      { id: "fabric_only", label: { en: "Suit Fabric / Material Only", am: "ጨርቅ ብቻ", om: "Suphee Koodhii Qofa" } },
      { id: "embroidery", label: { en: "Embroidery & Embellishment", am: "ጥበብ ስፌት", om: "Qaccee fi Miidhagii" } },
    ],
  },
  {
    id: "imported_suits",
    label: {
      en: "International & Imported Suits",
      am: "ዓለም አቀፍ ወደ ኢትዮጵያ የገቡ ልብሶች",
      om: "Koodhii Biyya Alaa",
    },
    subcategories: [
      { id: "italian_suits", label: { en: "Italian Suits", am: "ጣሊያን ኮት", om: "Koodhii Xaaliyaanii" } },
      { id: "turkish_suits", label: { en: "Turkish Suits", am: "ቱርክ ኮት", om: "Koodhii Turkii" } },
      { id: "chinese_suits", label: { en: "Chinese Export Suits", am: "ቻይና ኮት", om: "Koodhii Chaayinaa" } },
      { id: "uk_suits", label: { en: "British / UK Suits", am: "ብሪታኒያ ኮት", om: "Koodhii UK" } },
      { id: "dubai_imports", label: { en: "Dubai Import Suits", am: "ዱባይ ኮት", om: "Koodhii Dubay" } },
    ],
  },
  {
    id: "kids_formal",
    label: {
      en: "Kids & Youth Formal Wear",
      am: "ለህፃናትና ወጣቶች ፎርማል ልብስ",
      om: "Uffata Foormaalii Daa'immanii fi Dargaggootaa",
    },
    subcategories: [
      { id: "boys_suit", label: { en: "Boys' Suit", am: "የወንዶች ልጆች ኮት", om: "Koodhii Ijoollee Dhiiraa" } },
      { id: "girls_formal", label: { en: "Girls' Formal Dress", am: "የሴቶች ልጆች ፎርማል ቀሚስ", om: "Uffata Ijoollee Dubartii" } },
      { id: "youth_graduation", label: { en: "Youth Graduation Suit", am: "ለወጣት የምርቃት ኮት", om: "Koodhii Eebba Dargaggeessaa" } },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Auto-generate categoryOptionsMap and filterOptions from categoryHierarchy
// ─────────────────────────────────────────────────────────────────────────────
export const categoryOptionsMap = {};
export const filterOptions = {
  category: [],
  brand: [
    { id: "etsuit", label: "EtSuit (Local)" },
    { id: "addis_tailors", label: "Addis Tailors" },
    { id: "habesha_fashion", label: "Habesha Fashion" },
    { id: "yared_suits", label: "Yared Suits" },
    { id: "abyssinia_style", label: "Abyssinia Style" },
    { id: "lagos_imports", label: "Lagos Imports" },
    { id: "turkish_fabric", label: "Turkish Fabric Co." },
    { id: "italian_classics", label: "Italian Classics" },
    { id: "chinese_export", label: "China Export Suits" },
    { id: "other", label: "Other / Custom Tailor" },
  ],
};

export const brandOptionsMap = {};
filterOptions.brand.forEach((item) => {
  brandOptionsMap[item.id] = item.label;
});

categoryHierarchy.forEach((section) => {
  section.subcategories.forEach((sub) => {
    categoryOptionsMap[sub.id] = sub.label.en;
    filterOptions.category.push({ id: sub.id, label: sub.label.en });
  });
});

// Populate addProductFormElements category dropdown
const categoryFormElement = addProductFormElements.find(
  (elem) => elem.name === "category"
);
if (categoryFormElement) {
  categoryFormElement.options = [];
  categoryHierarchy.forEach((section) => {
    section.subcategories.forEach((sub) => {
      categoryFormElement.options.push({ id: sub.id, label: sub.label.en });
    });
  });
}

export const sortOptions = [
  { id: "price-lowtohigh", label: "Price: Low to High" },
  { id: "price-hightolow", label: "Price: High to Low" },
  { id: "title-atoz", label: "Title: A to Z" },
  { id: "title-ztoa", label: "Title: Z to A" },
];

export const addressFormControls = [
  {
    label: "Address",
    name: "address",
    componentType: "input",
    type: "text",
    placeholder: "Enter your address",
  },
  {
    label: "City",
    name: "city",
    componentType: "input",
    type: "text",
    placeholder: "Enter your city",
  },
  {
    label: "Pincode",
    name: "pincode",
    componentType: "input",
    type: "text",
    placeholder: "Enter your postal/pincode",
  },
  {
    label: "Phone",
    name: "phone",
    componentType: "input",
    type: "text",
    placeholder: "Enter your phone number",
  },
  {
    label: "Notes",
    name: "notes",
    componentType: "textarea",
    placeholder: "Enter any additional delivery notes",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Seller Registration Form (used by Admin to create seller accounts)
// ─────────────────────────────────────────────────────────────────────────────
export const registerSellerFormControls = [
  {
    name: "userName",
    label: "Seller / Business Name",
    placeholder: "Enter business or seller name",
    componentType: "input",
    type: "text",
  },
  {
    name: "email",
    label: "Email Address",
    placeholder: "Enter seller email",
    componentType: "input",
    type: "email",
  },
  {
    name: "phone",
    label: "Phone Number",
    placeholder: "Enter Ethiopian phone (+251...)",
    componentType: "input",
    type: "text",
  },
  {
    name: "shopName",
    label: "Shop / Store Name",
    placeholder: "Enter the shop name",
    componentType: "input",
    type: "text",
  },
  {
    name: "shopCategory",
    label: "Primary Category",
    componentType: "select",
    options: [
      { id: "graduation_suits", label: "Graduation Suits" },
      { id: "mens_suits", label: "Men's Formal Suits" },
      { id: "womens_suits", label: "Women's Formal Wear" },
      { id: "traditional_formal", label: "Traditional Ethiopian Formal" },
      { id: "suit_accessories", label: "Suit Accessories" },
      { id: "tailoring_services", label: "Tailoring & Custom Suits" },
      { id: "imported_suits", label: "International & Imported Suits" },
      { id: "kids_formal", label: "Kids & Youth Formal Wear" },
    ],
  },
  {
    name: "city",
    label: "City / Region",
    placeholder: "e.g. Addis Ababa, Dire Dawa...",
    componentType: "input",
    type: "text",
  },
  {
    name: "password",
    label: "Initial Password",
    placeholder: "Set initial login password",
    componentType: "input",
    type: "password",
  },
];
