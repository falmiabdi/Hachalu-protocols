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
    options: [
      { id: "men", label: "Men" },
      { id: "women", label: "Women" },
      { id: "kids", label: "Kids" },
      { id: "accessories", label: "Accessories" },
      { id: "footwear", label: "Footwear" },
    ],
  },
  {
    label: "Brand",
    name: "brand",
    componentType: "select",
    options: [
      { id: "nike", label: "Nike" },
      { id: "adidas", label: "Adidas" },
      { id: "puma", label: "Puma" },
      { id: "levi", label: "Levi's" },
      { id: "zara", label: "Zara" },
      { id: "h&m", label: "H&M" },
    ],
  },
  {
    label: "Price",
    name: "price",
    componentType: "input",
    type: "number",
    placeholder: "Enter product price",
  },
  {
    label: "Sale Price",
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
    placeholder: "Enter total stock",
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
    label: "Products",
    path: "/shop/listing",
  },
  {
    id: "men",
    label: "Men",
    path: "/shop/listing",
  },
  {
    id: "women",
    label: "Women",
    path: "/shop/listing",
  },
  {
    id: "kids",
    label: "Kids",
    path: "/shop/listing",
  },
  {
    id: "footwear",
    label: "Footwear",
    path: "/shop/listing",
  },
  {
    id: "accessories",
    label: "Accessories",
    path: "/shop/listing",
  },
  {
    id: "search",
    label: "Search",
    path: "/shop/search",
  },
];

export const categoryHierarchy = [
  {
    id: "fashion",
    label: { en: "Fashion & Apparel", am: "ፋሽን እና አልባሳት", om: "Faashinii fi Uffata" },
    subcategories: [
      { id: "men", label: { en: "Men's Clothing", am: "የወንዶች ልብስ", om: "Uffata Dhiiraa" } },
      { id: "women", label: { en: "Women's Clothing", am: "የሴቶች ልብስ", om: "Uffata Dubartii" } },
      { id: "kids", label: { en: "Kids' Clothing", am: "የልጆች ልብስ", om: "Uffata Daaimmanii" } },
      { id: "accessories", label: { en: "Fashion Accessories", am: "የፋሽን ጌጣጌጥ", om: "Meeshaalee Faashinii" } },
      { id: "footwear", label: { en: "Footwear & Shoes", am: "ጫማዎች", om: "Kophee" } },
      { id: "watches", label: { en: "Watches", am: "ሰዓቶች", om: "Sa'aatii" } },
      { id: "jewelry", label: { en: "Jewelry", am: "ጌጣጌጥ", om: "Nikaa" } },
      { id: "handbags", label: { en: "Handbags & Bags", am: "የሴቶች ቦርሳ", om: "Shantii Dubartii" } },
      { id: "activewear", label: { en: "Activewear", am: "የስፖርት አልባሳት", om: "Uffata Ispoortii" } },
      { id: "traditional", label: { en: "Traditional Wear", am: "ባህላዊ አልባሳት", om: "Uffata Aadaa" } },
    ]
  },
  {
    id: "electronics",
    label: { en: "Electronics & Gadgets", am: "ኤሌክትሮኒክስ እና መሣሪያዎች", om: "Elektirooniksii fi Meeshaalee" },
    subcategories: [
      { id: "smartphones", label: { en: "Smartphones", am: "ስማርት ስልኮች", om: "Bilbila Harka" } },
      { id: "laptops", label: { en: "Laptops", am: "ላፕቶፖች", om: "Kompitaroota Harka" } },
      { id: "tablets", label: { en: "Tablets", am: "ታብሌቶች", om: "Tableetota" } },
      { id: "smartwatches", label: { en: "Smartwatches", am: "ስማርት ሰዓቶች", om: "Sa'aatii Ammayya" } },
      { id: "headphones", label: { en: "Headphones", am: "ጆሮ ማዳመጫዎች", om: "Meeshaa Gurraa" } },
      { id: "cameras", label: { en: "Cameras", am: "ካሜራዎች", om: "Kaameeraa" } },
      { id: "televisions", label: { en: "Televisions", am: "ቴሌቪዥኖች", om: "Tiiviirra" } },
      { id: "videogames", label: { en: "Video Games", am: "ቪዲዮ ጌሞች", om: "Tapha Viidiyoo" } },
      { id: "powerbanks", label: { en: "Power Banks", am: "ፓወር ባንኮች", om: "Paawer Baankii" } },
      { id: "chargers", label: { en: "Chargers", am: "ቻርጀሮች", om: "Chaarjerii" } },
    ]
  },
  {
    id: "home",
    label: { en: "Home & Living", am: "ቤት እና መኖርያ", om: "Manaa fi Jireenya" },
    subcategories: [
      { id: "furniture", label: { en: "Furniture", am: "የቤት እቃዎች", om: "Meeshaalee Manaa" } },
      { id: "bedding", label: { en: "Bedding", am: "አልጋና ፍራሽ", om: "Meeshaa Afataa" } },
      { id: "decor", label: { en: "Home Decor", am: "የቤት ጌጣጌጥ", om: "Midhagsuu Manaa" } },
      { id: "kitchen_appliances", label: { en: "Kitchen Appliances", am: "የኩሽና እቃዎች", om: "Meeshaalee Kushiinaa" } },
      { id: "cookware", label: { en: "Cookware", am: "የማብሰያ እቃዎች", om: "Meeshaalee Nyaata Bilcheessan" } },
      { id: "lighting", label: { en: "Lighting", am: "መብራቶች", om: "Ibsaa" } },
      { id: "storage", label: { en: "Storage & Organizers", am: "ማከማቻ እቃዎች", om: "Meeshaalee Kuusaa" } },
      { id: "gardening", label: { en: "Gardening Tools", am: "የጓሮ አትክልት እቃዎች", om: "Meeshaalee Boojjii" } },
      { id: "rugs", label: { en: "Rugs & Carpets", am: "ምንጣፎች", om: "Kaarpeetii" } },
      { id: "smarthome", label: { en: "Smart Home Devices", am: "ስማርት የቤት መሳሪያዎች", om: "Meeshaa Mana Ammayyaa" } },
    ]
  },
  {
    id: "beauty",
    label: { en: "Beauty & Cosmetics", am: "ውበት እና ኮስሞቲክስ", om: "Bareedina fi Kosmeotiksii" },
    subcategories: [
      { id: "skincare", label: { en: "Skincare", am: "የቆዳ እንክብካቤ", om: "Kunuunsa Gogaa" } },
      { id: "makeup", label: { en: "ሜካፕ", am: "ሜካፕ", om: "Meecheekappii" } },
      { id: "haircare", label: { en: "የፀጉር እንክብካቤ", am: "የፀጉር እንክብካቤ", om: "Kunuunsa Rifeensaa" } },
      { id: "perfumes", label: { en: "ሽቶዎች", am: "ሽቶዎች", om: "Urgooftuu" } },
      { id: "grooming", label: { en: "የወንዶች መዋቢያ", am: "የወንዶች መዋቢያ", om: "Bareedina Dhiiraa" } },
      { id: "nailcare", label: { en: "የጥፍር እንክብካቤ", am: "የጥፍር እንክብካቤ", om: "Kunuunsa Qeensaa" } },
      { id: "bath_body", label: { en: "የገላ ሳሙናዎች", am: "የገላ ሳሙናዎች", om: "Sammunaa Qaamaa" } },
      { id: "beauty_tools", label: { en: "የመዋቢያ መሳሪያዎች", am: "የመዋቢያ መሳሪያዎች", om: "Meeshaalee Bareedinaa" } },
      { id: "organic_beauty", label: { en: "ተፈጥሯዊ መዋቢያዎች", am: "ተፈጥሯዊ መዋቢያዎች", om: "Midhagsituu Uumamaa" } },
      { id: "sunscreen", label: { en: "የፀሐይ መከላከያ", am: "የፀሐይ መከላከያ", om: "Kunuunsa Aduu" } },
    ]
  },
  {
    id: "sports",
    label: { en: "Sports & Fitness", am: "ስፖርት እና አካል ብቃት", om: "Ispoortii fi Fayyummaa" },
    subcategories: [
      { id: "gym_equipment", label: { en: "Gym Equipment", am: "የጂም እቃዎች", om: "Meeshaa J gym" } },
      { id: "sportswear", label: { en: "የስፖርት ልብሶች", am: "የስፖርት ልብሶች", om: "Uffata Ispoortii" } },
      { id: "cycling", label: { en: "ብስክሌት", am: "ብስክሌት", om: "Biskileetii" } },
      { id: "camping", label: { en: "ካምፒንግ እና ጉዞ", am: "ካምፒንግ እና ጉዞ", om: "Meeshaa Kaampii" } },
      { id: "watersports", label: { en: "የውሃ ላይ ስፖርቶች", am: "የውሃ ላይ ስፖርቶች", om: "Ispoortii Bishaanirraa" } },
      { id: "teamsports", label: { en: "የቡድን ስፖርቶች", am: "የቡድን ስፖርቶች", om: "Tapha Garee" } },
      { id: "yoga", label: { en: "ዮጋ", am: "ዮጋ", om: "Yoogaa" } },
      { id: "supplements", label: { en: "የስፖርት ተጨማሪዎች", am: "የስፖርት ተጨማሪዎች", om: "Nirra Ispoortii" } },
      { id: "sportsbags", label: { en: "የስፖርት ቦርሳዎች", am: "የስፖርት ቦርሳዎች", om: "Shantii Ispoortii" } },
      { id: "trackers", label: { en: "የስፖርት ሰዓቶች", am: "የስፖርት ሰዓቶች", om: "Meeshaa Hordoffii" } },
    ]
  },
  {
    id: "books",
    label: { en: "Books & Stationery", am: "መጻሕፍት እና ደብተሮች", om: "Kitaaba fi Meeshaalee Barreeffamaa" },
    subcategories: [
      { id: "fiction", label: { en: "Fiction Books", am: "ልብ ወለድ መጻሕፍት", om: "Kitaaba Fikshinii" } },
      { id: "academic", label: { en: "ትምህርታዊ መጻሕፍት", am: "ትምህርታዊ መጻሕፍት", om: "Kitaaba Barnootaa" } },
      { id: "notebooks", label: { en: "ደብተሮች", am: "ደብተሮች", om: "Daftara" } },
      { id: "pens", label: { en: "እስክሪብቶዎችና እርሳሶች", am: "እስክሪብቶዎችና እርሳሶች", om: "Bireessituu" } },
      { id: "office_supplies", label: { en: "የቢሮ እቃዎች", am: "የቢሮ እቃዎች", om: "Meeshaalee Waajiraa" } },
      { id: "art_supplies", label: { en: "የስዕል እቃዎች", am: "የስዕል እቃዎች", om: "Meeshaa Fakkii" } },
      { id: "kids_books", label: { en: "የልጆች መጻሕፍት", am: "የልጆች መጻሕፍት", om: "Kitaaba Ijoollee" } },
      { id: "biography", label: { en: "የህይወት ታሪክ", am: "የህይወት ታሪክ", om: "Seenaa Jireenyaa" } },
      { id: "self_help", label: { en: "እራስን ማሻሻል", am: "እራስን ማሻሻል", om: "Of-fooyyessuu" } },
      { id: "planners", label: { en: "የቀን መቁጠሪያዎች", am: "የቀን መቁጠሪያዎች", om: "Kalandarii" } },
    ]
  },
  {
    id: "toys",
    label: { en: "Toys & Games", am: "አሻንጉሊቶች እና ጨዋታዎች", om: "Tapha fi Meeshaalee Taphannoo" },
    subcategories: [
      { id: "action_figures", label: { en: "Action Figures", am: "አክሽን ፊገሮች", om: "Fakkii Socho'u" } },
      { id: "board_games", label: { en: "የሰሌዳ ጨዋታዎች", am: "የሰሌዳ ጨዋታዎች", om: "Tapha Gabatee" } },
      { id: "dolls", label: { en: "አሻንጉሊቶች", am: "አሻንጉሊቶች", om: "Doollii" } },
      { id: "educational_toys", label: { en: "ትምህርታዊ አሻንጉሊቶች", am: "ትምህርታዊ አሻንጉሊቶች", om: "Meeshaa Barnoota Ijoollee" } },
      { id: "puzzles", label: { en: "እንቆቅልሾች", am: "እንቆቅልሾች", om: "Inqoqilshii" } },
      { id: "rc_toys", label: { en: "የርቀት መቆጣጠሪያዎች", am: "የርቀት መቆጣጠሪያዎች", om: "Meeshaa Rimootii" } },
      { id: "outdoor_games", label: { en: "የውጪ ጨዋታዎች", am: "የውጪ ጨዋታዎች", om: "Tapha Alaa" } },
      { id: "baby_toys", label: { en: "የህፃናት አሻንጉሊቶች", am: "የህፃናት አሻንጉሊቶች", om: "Meeshaa Daaimmanii" } },
      { id: "blocks", label: { en: "የእንጨት መገጣጠሚያዎች", am: "የእንጨት መገጣጠሚያዎች", om: "Kubbaawwan" } },
      { id: "card_games", label: { en: "የካርታ ጨዋታዎች", am: "የካርታ ጨዋታዎች", om: "Tapha Kaartaa" } },
    ]
  },
  {
    id: "groceries",
    label: { en: "Groceries & Food", am: "ግሮሰሪና ምግብ", om: "Nyaata fi Meeshaalee Nyaataa" },
    subcategories: [
      { id: "coffee_tea", label: { en: "Coffee & Tea", am: "ቡና እና ሻይ", om: "Buna fi Shaayee" } },
      { id: "grains", label: { en: "እህልና ጥራጥሬ", am: "እህልና ጥራጥሬ", om: "Midhaan" } },
      { id: "spices", label: { en: "ቅመማ ቅመሞች", am: "ቅመማ ቅመሞች", om: "Qamaadii" } },
      { id: "oils", label: { en: "የምግብ ዘይቶች", am: "የምግብ ዘይቶች", om: "Zayita Nyaataa" } },
      { id: "snacks", label: { en: "ቁርስና መክሰስ", am: "ቁርስና መክሰስ", om: "Nirra Salphaa" } },
      { id: "honey", label: { en: "ማርና ጣፋጮች", am: "ማርና ጣፋጮች", om: "Damma" } },
      { id: "beverages", label: { en: "ለስላሳ መጠጦች", am: "ለስላሳ መጠጦች", om: "Dhugaatii" } },
      { id: "dairy", label: { en: "የወተት ተዋጽኦ", am: "የወተት ተዋጽኦ", om: "Dhaaba Anana" } },
      { id: "canned_food", label: { en: "የታሸጉ ምግቦች", am: "የታሸጉ ምግቦች", om: "Nyaata Saanduqaa" } },
      { id: "pasta", label: { en: "ፓስታና መኮሮኒ", am: "ፓስታና መኮሮኒ", om: "Paastaa" } },
    ]
  },
  {
    id: "health",
    label: { en: "Health & Wellness", am: "ጤና እና ደህንነት", om: "Fayyaa fi Nageenya" },
    subcategories: [
      { id: "vitamins", label: { en: "Vitamins & Minerals", am: "ቪታሚኖች", om: "Vitaamiinota" } },
      { id: "first_aid", label: { en: "የመጀመሪያ እርዳታ", am: "የመጀመሪያ እርዳታ", om: "Gargaarsa Jalqabaa" } },
      { id: "hygiene", label: { en: "የግል ንፅህና", am: "የግል ንፅህና", om: "Qulqullina Qaamaa" } },
      { id: "wellness_devices", label: { en: "የጤና መሣሪያዎች", am: "የጤና መሣሪያዎች", om: "Meeshaalee Fayyaa" } },
      { id: "herbal", label: { en: "ባህላዊ መድኃኒቶች", am: "ባህላዊ መድኃኒቶች", om: "Qoricha Aadaa" } },
      { id: "masks", label: { en: "የፊት ማስኮች", am: "የፊት ማስኮች", om: "Maaskii Fuulaa" } },
      { id: "sanitizers", label: { en: "ሳኒታይዘሮች", am: "ሳኒታይዘሮች", om: "Saanyitaayizerii" } },
      { id: "protein_powders", label: { en: "ፕሮቲን ፓውደሮች", am: "ፕሮቲን ፓውደሮች", om: "Pirootiinii" } },
      { id: "essential_oils", label: { en: "የእንጨት ዘይቶች", am: "የእንጨት ዘይቶች", om: "Urgooftuu Uumamaa" } },
      { id: "eyecare", label: { en: "የዓይን እንክብካቤ", am: "የዓይን እንክብካቤ", om: "Kunuunsa Ijaaraa" } },
    ]
  },
  {
    id: "automotive",
    label: { en: "Automotive & Hardware", am: "አውቶሞቲቭ እና ሃርድዌር", om: "Konkolaataa fi Hyaardweerii" },
    subcategories: [
      { id: "car_accessories", label: { en: "Car Accessories", am: "የመኪና እቃዎች", om: "Meeshaa Konkolaataa" } },
      { id: "hand_tools", label: { en: "የእጅ መሳሪያዎች", am: "የእጅ መሳሪያዎች", om: "Meeshaa Harka" } },
      { id: "power_tools", label: { en: "የኤሌክትሪክ መሳሪያዎች", am: "የኤሌክትሪክ መሳሪያዎች", om: "Meeshaa Elektiriikii" } },
      { id: "car_care", label: { en: "የመኪና መዋቢያዎች", am: "የመኪና መዋቢያዎች", om: "Kunuunsa Konkolaataa" } },
      { id: "bike_accessories", label: { en: "የሞተር እቃዎች", am: "የሞተር እቃዎች", om: "Meeshaa Mootoraa" } },
      { id: "safety_gear", label: { en: "የደህንነት እቃዎች", am: "የደህንነት እቃዎች", om: "Meeshaa Nageenyaa" } },
      { id: "flashlights", label: { en: "ባትሪዎች", am: "ባትሪዎች", om: "Bataroota" } },
      { id: "screws_nails", label: { en: "ሚስማሮችና ዊንጮች", am: "ሚስማሮችና ዊንጮች", om: "Mismaara" } },
      { id: "storage_boxes", label: { en: "የሳጥን መደርደሪያዎች", am: "የሳጥን መደርደሪያዎች", om: "Saanduqa Kuusaa" } },
      { id: "car_electronics", label: { en: "የመኪና ስፒከሮች", am: "የመኪና ስፒከሮች", om: "Sagalee Konkolaataa" } },
    ]
  }
];

export const categoryOptionsMap = {};
export const filterOptions = {
  category: [],
  brand: [
    { id: "nike", label: "Nike" },
    { id: "adidas", label: "Adidas" },
    { id: "puma", label: "Puma" },
    { id: "levi", label: "Levi's" },
    { id: "zara", label: "Zara" },
    { id: "h&m", label: "H&M" },
  ],
};

export const brandOptionsMap = {};
filterOptions.brand.forEach(item => {
  brandOptionsMap[item.id] = item.label;
});


// Generate options maps dynamically to ensure 100% integration and clean code
categoryHierarchy.forEach(section => {
  section.subcategories.forEach(sub => {
    categoryOptionsMap[sub.id] = sub.label.en;
    filterOptions.category.push({ id: sub.id, label: sub.label.en });
  });
});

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
    placeholder: "Enter your pincode",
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
    placeholder: "Enter any additional notes",
  },
];

// Dynamically populate addProductFormElements category dropdown options with all 100 subcategories
const categoryFormElement = addProductFormElements.find(elem => elem.name === "category");
if (categoryFormElement) {
  categoryFormElement.options = [];
  categoryHierarchy.forEach(section => {
    section.subcategories.forEach(sub => {
      categoryFormElement.options.push({ id: sub.id, label: sub.label.en });
    });
  });
}
