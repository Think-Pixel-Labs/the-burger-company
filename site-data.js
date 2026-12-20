(function (root) {
  'use strict';

  // Every entry cites the public page it came from (`url`). Outlet lists change often: re-verify before real-world use.
  const outlets = [
    { city: 'Gurugram', area: 'Palam Vihar', address: 'GF 11, Global Foyer Mall, Palam Vihar', note: 'Where it all began, 2018', rating: 4.3, ratingSrc: '256 reviews', url: 'https://www.zomato.com/ncr/the-burger-company-palam-vihar', via: 'Zomato' },
    { city: 'Gurugram', area: 'Sector 31', address: '15, 1st Floor, Huda Market, Sector 31', note: 'Open 11 AM – 12 AM', rating: 4.2, ratingSrc: '458 reviews', url: 'https://www.zomato.com/ncr/the-burger-company-sector-31/reviews', via: 'Zomato' },
    { city: 'Gurugram', area: 'Sector 50', address: 'G-47, Ground Floor, Baani Square, Sector 50', url: 'https://www.zomato.com/ncr/the-burger-company-sector-50-gurgaon/order', via: 'Zomato' },
    { city: 'Delhi', area: 'Janakpuri', address: 'A-5B-A5C/107A, Janakpuri', url: 'https://www.zomato.com/ncr/the-burger-company-janakpuri-new-delhi/order', via: 'Zomato' },
    { city: 'Delhi', area: 'Vijay Nagar', address: 'Shop 2 H-15B, Hudson Lane, Vijay Nagar', url: 'https://www.zomato.com/ncr/the-burger-company-vijay-nagar-new-delhi/order', via: 'Zomato' },
    { city: 'Delhi', area: 'Dwarka, Sector 8', address: 'RZ F-770/32, Palam Colony, Gali 12, Sector 8, Dwarka', url: 'https://www.zomato.com/ncr/the-burger-company-sector-8-dwarka-new-delhi/order', via: 'Zomato' },
    { city: 'Delhi', area: 'Rohini', address: 'Shop 52, Ground Floor, Sector 2, Pocket 6, Rohini', url: 'https://www.zomato.com/ncr/the-burger-company-rohini-new-delhi', via: 'Zomato' },
    { city: 'Delhi', area: 'Vikaspuri', address: '1/3A, Corner Shop, Vikaspuri', url: 'https://www.zomato.com/ncr/the-burger-company-vikaspuri-new-delhi', via: 'Zomato' },
    { city: 'Faridabad', area: 'Sector 79 / 81', address: 'Shop 7, Royal Residency, Omaxe World Street', url: 'https://www.zomato.com/ncr/the-burger-company-sector-81-faridabad', via: 'Zomato' },
    { city: 'Noida', area: 'Greater Noida · Alpha II', address: 'Alpha II Commercial Belt, Greater Noida', rating: 4.1, ratingSrc: '143 reviews', url: 'https://www.swiggy.com/city/noida-1/the-burger-company-alpha-ii-commercial-belt-greater-noida-rest660790', via: 'Swiggy' },
    { city: 'Chandigarh', area: 'Sector 36', address: 'Booth No 158, Sector 36-D', rating: 4.5, ratingSrc: '50 reviews', url: 'https://www.swiggy.com/restaurants/chandigarh/sector-36/the-burger-company-514819/dineout', via: 'Swiggy' },
    { city: 'Pune', area: 'Hinjewadi Phase 3', address: 'Hinjewadi Phase 3', rating: 4.4, ratingSrc: '526 reviews', url: 'https://www.swiggy.com/city/pune/the-burger-company-hinjewadi-phase-3-rest1018819', via: 'Swiggy' },
    { city: 'Prayagraj', area: 'Rajapur, Civil Lines', address: 'Rajapur, Civil Lines (listed as Allahabad)', rating: 4.1, ratingSrc: '978 reviews', url: 'https://www.swiggy.com/city/allahabad/the-burger-company-rajapur-civil-lines-rest670549', via: 'Swiggy' },
    { city: 'Chennai', area: 'T. Nagar', address: 'Thyagaraya Nagar', url: 'https://www.swiggy.com/city/chennai/the-burger-company-thyagaraya-nagar-rest611639', via: 'Swiggy' },
    { city: 'Ujjain', area: 'Freeganj & Nanakheda', address: 'Freeganj and Nanakheda area', url: 'https://www.swiggy.com/city/ujjain/the-burger-company-freeganj-and-nanakheda-rest1067208', via: 'Swiggy' },
    { city: 'Katihar', area: 'Tiarpara', address: 'Opposite V-Mart, Mirchibari, Achran', url: 'https://www.swiggy.com/city/katihar/the-burger-company-v-mart-mirchibari-tiarpara-rest1459008', via: 'Swiggy' },
    { city: 'Chaibasa', area: 'Masoodpur', address: 'Masoodpur area', url: 'https://www.swiggy.com/city/chaibasa/the-burger-company-masoodpur-chai-basa-rest802187', via: 'Swiggy' },
    { city: 'Amroha', area: 'Guzri Mohalla', address: 'Guzri Mohalla', url: 'https://www.swiggy.com/city/amroha/the-burger-company-guzri-mohalla-rest791372', via: 'Swiggy' },
  ];

  const franchise = [
    {
      id: 'pico', label: 'TBC PICO', tag: 'Micro-QSR · launched Aug 2025',
      blurb: 'A compact grab-and-go outlet for malls, food courts, transit hubs, corporate parks and street fronts. The menu is trimmed for 4–5 minute orders and delivery runs through Swiggy and Zomato.',
      stats: [['All-in investment', '₹7.89 L + tax'], ['Space', '80–100 sq ft'], ['Break-even', '8–12 months'], ['Projected sales', '₹3–4 L / month']],
      includes: 'Includes franchise fee, kitchen machinery, billing system and software, branding and fit-out, launch marketing, training and opening-day stock.',
      src: 'ET Retail, 27 Aug 2025', srcUrl: 'https://retail.economictimes.indiatimes.com/news/food-entertainment/food-services/the-burger-company-launches-micro-qsr-format-pico-targets-500-outlets-in-3-years/123540971',
    },
    {
      id: 'takeaway', label: 'Takeaway', tag: 'Takeaway outlet',
      blurb: 'The full TBC menu in a small footprint, built around delivery and grab-and-go.',
      stats: [['Capex', '₹20–40 L'], ['Space', '150–200 sq ft'], ['Break-even', 'within 2 years'], ['Format', 'Takeaway + delivery']],
      includes: 'ET Retail quotes one capex range of ₹20–40 lakh across takeaway and dine-in outlets. Confirm your exact format with the franchise team.',
      src: 'ET Retail, 27 Aug 2025', srcUrl: 'https://retail.economictimes.indiatimes.com/news/food-entertainment/food-services/the-burger-company-launches-micro-qsr-format-pico-targets-500-outlets-in-3-years/123540971',
    },
    {
      id: 'signature', label: 'Signature', tag: 'Signature outlet',
      blurb: 'Near schools, colleges, crowded tourist spots, high streets and busy markets. The format that carried TBC into tier-2 and tier-3 cities.',
      stats: [['Investment', 'from ₹20 L + taxes'], ['Carpet area', '200–600 sq ft'], ['Franchise fee', '₹7,00,000'], ['Tenure', '5 years']],
      includes: 'Investment excludes the franchise fee. Royalty is 5% plus taxes on gross sale.',
      src: 'Official franchise page', srcUrl: 'https://theburgercompany.co/franchise/',
    },
    {
      id: 'premium', label: 'Premium', tag: 'Premium outlet',
      blurb: 'Malls, high streets and stand-alone prime sites, with full casual-dining ambience. Premium outlets come with a gaming zone: PlayStations, foosball and table games.',
      stats: [['Investment', 'from ₹31 L + taxes'], ['Carpet area', '700 sq ft +'], ['Franchise fee', '₹9,00,000'], ['Tenure', '5 years']],
      includes: 'Investment excludes the franchise fee. Royalty is 5% plus taxes on gross sale.',
      src: 'Official franchise page', srcUrl: 'https://theburgercompany.co/franchise/',
    },
  ];

  const data = { outlets, franchise };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  root.TBC_SITE = data;
})(typeof window !== 'undefined' ? window : globalThis);
