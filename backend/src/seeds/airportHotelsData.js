const CATEGORY_MAP = {
  Luxury: 'luxury',
  Premium: 'premium',
  'Upper Mid-range': 'premium',
  'Mid-range': 'economy',
  Moderate: 'economy',
  Budget: 'budget',
};

const TIER_PRICE = {
  Luxury: 260,
  Premium: 165,
  'Upper Mid-range': 125,
  'Mid-range': 95,
  Moderate: 78,
  Budget: 58,
};

const TIER_FACILITIES = {
  Luxury: ['VIP Airport Transfer', 'Concierge', 'Fine Dining', 'Spa & Pool', 'Wi-Fi'],
  Premium: ['Airport Shuttle', 'All-Day Dining', 'Fitness & Pool', '24h Desk', 'Wi-Fi'],
  'Upper Mid-range': ['Airport Pickup', 'Restaurant', 'Business Lounge', '24h Desk', 'Wi-Fi'],
  'Mid-range': ['Airport Transfer', 'Breakfast Included', '24h Desk', 'Wi-Fi'],
  Moderate: ['Airport Access', '24h Reception', 'AC Rooms', 'Wi-Fi'],
  Budget: ['Airport Access', 'Express Check-in', 'AC Rooms', 'Wi-Fi'],
};

const FALLBACK_PHOTOS = {
  Luxury: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
  Premium: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
  'Upper Mid-range': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
  'Mid-range': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
  Moderate: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80',
  Budget: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
};

const AIRPORT_GROUPS = [
  {
    airportCode: 'DEL',
    airportName: 'Delhi – IGI Airport (DEL)',
    city: 'Delhi',
    coords: { lat: 28.5562, lng: 77.1 },
    hotels: [
      {
        name: 'JW Marriott Hotel New Delhi Aerocity',
        location: 'Aerocity',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/CPPQjECpOWjNjvd3Va5EVoOpxXzU8N1TnG-dOpsoBUQONoobD-fFzMxQvObWQvBnulS22VW48QOYKZDWZA8zF9y-ChaQH3d2l73xwdEeBIVPsAsorINmGyR_pd3HrQjoutk3tlXepC_UBd7qbqfU-m06kS24k1bDXIKit4OhIko?purpose=inline',
      },
      {
        name: 'Roseate House New Delhi',
        location: 'Aerocity',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/ptFapPiPS4nzome-2EhFDfWZxyT9b4dUmtqaoMUKN64uWX7YMHCrS4DDrpsulrOXqSXgOUotCjqKvdi0FfDpfS3gXRKZiWhCFuIidoiOSb9ph6Irmt-fkh0nn_-2xFh5ThN8zahu5jZMQXrOCM9OAve0zqIGSGDsVCmxm_pZ42g?purpose=inline',
      },
      {
        name: 'Pullman New Delhi Aerocity',
        location: 'Aerocity',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/icsiLUTLWl5YwAEHsY0W0h45C-JpD4AeyDnPdzWktQjlwH5KI7ZjMYSWeSChtdezVGigacsPG8BT6DiflY9DTK0ErhNvQJXZttfafRQ4fY2Uv8-XRj3O1URd5yTdybpEdEEcsnFBBJq5FhXs-CEWkl5EX8UtyFDMHWRxXCKNjXQ?purpose=inline',
      },
      { name: 'Andaz Delhi, by Hyatt', location: 'Aerocity', tier: 'Luxury' },
      { name: 'Novotel New Delhi Aerocity', location: 'Aerocity', tier: 'Premium' },
      { name: 'Aloft New Delhi Aerocity', location: 'Aerocity', tier: 'Premium' },
      { name: 'Pride Plaza Hotel Aerocity', location: 'Aerocity', tier: 'Premium' },
      { name: 'Radisson Blu Plaza Delhi Airport', location: 'Mahipalpur', tier: 'Upper Mid-range' },
      { name: 'Lemon Tree Premier Delhi Airport', location: 'Mahipalpur', tier: 'Mid-range' },
      { name: 'Red Fox Hotel Delhi Airport', location: 'Mahipalpur', tier: 'Budget' },
    ],
  },
  {
    airportCode: 'BOM',
    airportName: 'Mumbai – Chhatrapati Shivaji Maharaj Airport (BOM)',
    city: 'Mumbai',
    coords: { lat: 19.0896, lng: 72.8656 },
    hotels: [
      {
        name: 'Fairmont Mumbai',
        location: 'Sahar, Andheri East',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/MHY_RQ7kYbCk6rlHuShtgLuUe65f0SL413KKbpX9801ZA93ZosnIOj2pfAXz0vJve2GT6XsVRzB2mqO3bqVLjSSpBFRtRwCEnDyHn2Bd0U2kaNQYhuKHvE95Ai9XpBb_X7qs-0iKVhqn875LpVsT3z_HA5oAkTJ9HJh3BZ61OWU?purpose=inline',
      },
      {
        name: 'JW Marriott Mumbai Sahar',
        location: 'Sahar, Andheri East',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/ceUy4BaKl90VOyiOPbcNLFz4nt-ZlH7EVzO9_jnwocEfr3sMqYiknkGGxKcPriTA-9ZXKOG02bXgPNbL5Pw1velnw3NW4af8YyIMF-4cCxozws_rYuSbk2plb9w1t6LlUaMoahfr1NzJeuWvgS9WJCfQvf7UPbMf_UVyXOXkZNY?purpose=inline',
      },
      {
        name: 'Taj Santacruz',
        location: 'Santacruz East',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/54vK_glkrf1s2BWonQKAH6F4ff9Em3i2l2mV0jLmWFUibhgEYHl6TaBU0h3kL6hC0fn__eD2W8Xiaj5pj5qnljZRPn6dnwDgwRQCLAccZuuKOR3YNZFh-2Vdzb7l4-Wurc88tubU2eUH38cAdUR9BnKc0vUPvTMFfTYjnkgPNNs?purpose=inline',
      },
      { name: 'Aurika, Mumbai International Airport', location: 'Sahar, Andheri East', tier: 'Luxury' },
      { name: 'Hilton Mumbai International Airport', location: 'Sahar, Andheri East', tier: 'Premium' },
      { name: 'Radisson Blu Mumbai International Airport', location: 'Marol, Andheri East', tier: 'Premium' },
      { name: 'Novotel Mumbai International Airport', location: 'Marol, Andheri East', tier: 'Premium' },
      { name: 'Sahara Star', location: 'Vile Parle East', tier: 'Upper Mid-range' },
      { name: 'Lemon Tree Premier Mumbai International Airport', location: 'Andheri East', tier: 'Mid-range' },
      { name: 'ibis Mumbai Airport', location: 'Vile Parle East', tier: 'Budget' },
    ],
  },
  {
    airportCode: 'MAA',
    airportName: 'Chennai – Chennai International Airport (MAA)',
    city: 'Chennai',
    coords: { lat: 12.9941, lng: 80.1709 },
    hotels: [
      {
        name: 'ITC Grand Chola',
        location: 'Guindy',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/B9d6oFxbLW4BVAibDRjIFpxuwd-YUQOq6jhoFVTMlNSPv7AaidvDvbM2_sQ2z2qFtaM3h_NZa0zkav9iLw6-PIoWZGJ-JGaCvylL-zPJSJBYK120yAUOrl7YtGZNa1KTewLSrU4j2lCHeLeSHs9MSFa30ohWrOTQPrdGbCiZbCo?purpose=inline',
      },
      { name: 'The Leela Palace Chennai', location: 'MRC Nagar', tier: 'Luxury' },
      { name: 'Park Hyatt Chennai', location: 'Guindy', tier: 'Luxury' },
      {
        name: 'Trident Chennai',
        location: 'Meenambakkam',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/oXBiOKP5MWbTZyv8Qfw0KTb-JMH0jKYrAqKzaxPu68KzObFpzJ8rrJeTKi-uhAM39llcSPdzGmsV-p8OXR2sdZ9DngRUDkOfGenzSO-08QS4Gcy1R99tkRWIDLhjaIwgEXBwkkBMXkFppOIF2Jun_r1JLRu8oHgAS1xyeG1NCkk?purpose=inline',
      },
      { name: 'Hilton Chennai', location: 'Guindy', tier: 'Premium' },
      {
        name: 'Radisson Blu Hotel & Suites GRT Chennai',
        location: 'GST Road, St. Thomas Mount',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/Van1uijGsl0D0e4A1ikYBFMzn5kUK3DI3JnsR3-p1mTSHCR_IboiOYb6FjyYbuD3TvMXmOgU5bR1pX9U5fPhffK0kDY3XuisuDpWRKF9VPCMrVinpwo1Vv8eaRM1bbf5rA3EulWTKQ4XV7Pg0uzpCca-JpoGETxvWtPMz5uPYVk?purpose=inline',
      },
      { name: 'Feathers – A Radha Hotel', location: 'Manapakkam', tier: 'Premium' },
      { name: 'Lemon Tree Hotel, Shimona', location: 'Manapakkam', tier: 'Mid-range' },
      { name: 'Hablis Hotel', location: 'Guindy', tier: 'Mid-range' },
      { name: 'Ginger Chennai', location: 'Thoraipakkam', tier: 'Budget' },
    ],
  },
  {
    airportCode: 'BLR',
    airportName: 'Bengaluru – Kempegowda International Airport (BLR)',
    city: 'Bengaluru',
    coords: { lat: 13.1986, lng: 77.7066 },
    hotels: [
      {
        name: 'Taj Bangalore',
        location: 'Devanahalli, opposite airport',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/PSJ3EiFeqrTXGi2v_xNUaYoEgQI2r4Bw5-tVMxk7Td_LrFWaFazhRUA2GeamJ8Xp-pZt2im9nOrFLSZ9uhjq8LgT4AsWrqtC-8xMkaOLybR00EK4x0rS9y2fKtXmEsLdej0fVwrAl0brhhKvNbxzRMFr_SKo6NjubKBYxxBSNsY?purpose=inline',
      },
      {
        name: 'DoubleTree by Hilton Bengaluru Airport',
        location: 'Aerospace Park',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/I0RbJTVtm-mvwxQA4vFNhuShRZzNDDjVqsp2Apd0zMOToXASw4tO1OES7SbJTHCsrYKnM-_zlj9SgUuETzHlYrswRbmNBDbG4V5gxVYkBHkj4fl4924PB2BUchIquq7erbDqYt3uydpte_-SkHibE6RI52Isms5cbVdvux30nU0?purpose=inline',
      },
      {
        name: 'Moxy Bengaluru Airport Prestige Tech Cloud',
        location: 'Airport corridor',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/T_bOcAlwUrN7JBAr75AVSouVahfUDEtp8YstXw3KH_yrq-mt1MEB9iE2hS4acRNYz4kYgdnYPmFwcvb8QkTI30tQ_3Vca0YrasFHkAu1ZwzWMFpmobQS6yyQKiw2-I4l-D98H-ylAuetglJ4PtyJ_LyJBUKhYJa8oqEbLbfyh00?purpose=inline',
      },
      { name: 'Clarks Exotica Convention Resort & Spa', location: 'Devanahalli', tier: 'Premium' },
      { name: 'Signature Club Resort', location: 'Devanahalli', tier: 'Premium' },
      { name: 'Goldfinch Retreat', location: 'Devanahalli', tier: 'Upper Mid-range' },
      { name: 'Spektrum Hotel Bengaluru Airport', location: 'Sadahalli', tier: 'Mid-range' },
      { name: 'Bloom Hotel – Bengaluru Airport', location: 'Airport Road', tier: 'Mid-range' },
      { name: 'Clarks Inn, near Bangalore Airport', location: 'Airport Road', tier: 'Moderate' },
      { name: 'Quality Inn Rockwell Grand', location: 'Airport Road', tier: 'Moderate' },
    ],
  },
  {
    airportCode: 'HYD',
    airportName: 'Hyderabad – Rajiv Gandhi International Airport (HYD)',
    city: 'Hyderabad',
    coords: { lat: 17.2403, lng: 78.4294 },
    hotels: [
      {
        name: 'Novotel Hyderabad Airport',
        location: 'Shamshabad, airport area',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/j_J2_GwYUzRuxrMCnJ65EV5Jq8LTQ-pD_OUVqdUKRv3HANQUH5Ynua97GRpPY94uNz6SygRNrKxu9iRGr3MXbbTBXHxln1C5XYUdAGHROhGJcDa4Nrmu7aY4_gLIz_IaIFsDWsoh7xz9zhunL0quCCD4Vz2lHv-BsGh6snWUHUI?purpose=inline',
      },
      { name: 'Golkonda Resorts & Spa', location: 'Gandipet', tier: 'Luxury' },
      { name: 'Le Meridien Hyderabad', location: 'Gachibowli', tier: 'Luxury' },
      { name: 'Radisson Blu Plaza Hotel Hyderabad Banjara Hills', location: 'Banjara Hills', tier: 'Premium' },
      {
        name: 'Palm Exotica Boutique Resort & Spa',
        location: 'Shankarpally Road',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/PWmV7_O3_67q_ydWP9Ia8t3jeRoVgx9RsEeQ9K-HCTBRbT9psuegsdaCodDm3wMEqoqgELqFDXkesw90Mp27pFnP7_vg94Y9UxJ-gU7VmK6WgAXX95ejcDU04Fy31gS8l0d0tsDkc1JldCV6nEJaYYdOK8IQkpD8TLgas_-gDog?purpose=inline',
      },
      {
        name: 'Hotel Hyderabad Grand',
        location: 'Shamshabad',
        tier: 'Upper Mid-range',
        photo: 'https://images.openai.com/static-rsc-4/0P7j1nCHIqS3OM35f9Ixldfhlas2sbIyawIdMlcRFeSnM3NhJQID_psm5VV4fVsYmHtusda3fwz1Qe-5CzDk_NdJdSW1Dz_ND-BFSVFf9vchnsb9N3Dx5NSIWvd9cLhOIHhrp8-fohfUlxTsTSDrEedsg-84YeYJ6gNa1pg18Qc?purpose=inline',
      },
      { name: 'Hotel Neem Tree', location: 'Shamshabad', tier: 'Mid-range' },
      { name: 'Brown Town Resort & Spa', location: 'Moinabad', tier: 'Mid-range' },
      { name: 'Clarks Inn Suites Hyderabad', location: 'Airport corridor', tier: 'Moderate' },
      { name: 'Hotel Elite by Signature Group', location: 'Shamshabad area', tier: 'Moderate' },
    ],
  },
  {
    airportCode: 'COK',
    airportName: 'Kochi – Cochin International Airport (COK)',
    city: 'Kochi',
    coords: { lat: 10.152, lng: 76.4019 },
    hotels: [
      {
        name: 'Taj Cochin International Airport',
        location: 'Nedumbassery',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/6HrqLgWct01fasSkoK4VOdCIUJ6KvsbylGbqdWTex9ssx_Gc57m8xaV50mQ8a8ZwDPxPnk0k8MI5hQdk-5uxYT6WzwonCQtA-XOFqhS-YyrZGolOrYwZoWF_tgdGe3xLkcOKtZ2LWqhbuSgb4ZW-dC79nAWhfPJNM13vpexq5jE?purpose=inline',
      },
      {
        name: 'Port Muziris, A Tribute Portfolio Hotel',
        location: 'Nedumbassery',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/cnDFD_6DxApsOWRoyKK16AEB3wNI8VF47Z-yQWVCw_aV4bWibS8Ua4YC9U593WeVUgFqOhY2e7EGDYUxO1ezaK3FG2xHzdTR898Gap0HYR_2-vRTyc732hPawYcPOQx62qu-keKgJYbajK0__yvySP15xE9kQJTjOe91ShpoJeY?purpose=inline',
      },
      {
        name: 'Courtyard by Marriott Kochi Airport',
        location: 'Nedumbassery',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/jFngWDcFhhQbhToXwIPdwTGHnzGqv5b53-j0UcIQoqSrw_B98izbbCWvrzTUAFkO4PhdFT6M18gP7c2bkvChlir3QmNFW1PEKU150eR2Co-628_XCZV-Mhvi3mfi0QhoDciPN0W3RT_5oPazxy-BpuWYWwjunUxrSnsfh4_8Z38?purpose=inline',
      },
      { name: 'Flora Airport Hotel & Convention Centre', location: 'Nedumbassery', tier: 'Premium' },
      { name: 'Noah Sky Suites', location: 'Nedumbassery', tier: 'Premium' },
      { name: 'Presidency Airport Hotel', location: 'Airport Terminal Circle', tier: 'Upper Mid-range' },
      { name: 'SAJ Earth Resort', location: 'Nedumbassery', tier: 'Upper Mid-range' },
      { name: 'Diana Heights', location: 'Athani', tier: 'Mid-range' },
      { name: 'Quality Airport Hotel', location: 'Nedumbassery', tier: 'Moderate' },
      { name: 'Base9 Airport Hotel', location: 'Nedumbassery', tier: 'Moderate' },
    ],
  },
  {
    airportCode: 'CCU',
    airportName: 'Kolkata – Netaji Subhas Chandra Bose Airport (CCU)',
    city: 'Kolkata',
    coords: { lat: 22.6547, lng: 88.4467 },
    hotels: [
      {
        name: 'The Westin Kolkata Rajarhat',
        location: 'New Town',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/2EbnaZgVfg9EMD11gzZ7JuMAUNJCi5ixIRP5qNVEF4PyU16PheDloL4-UjfBlCkbaOUoT4UUY4gBD0Nr6qNRwAyziqsbMxOpfDBWIN1-smW5UAVdepV3W6yafY6Re14zzdwyRpHRnzbGwisaeTTL9Iph3ERLbhE-kQlMDdzUB1I?purpose=inline',
      },
      { name: 'Taj City Centre New Town', location: 'New Town', tier: 'Luxury' },
      { name: 'ITC Royal Bengal', location: 'EM Bypass', tier: 'Luxury' },
      { name: 'Hyatt Regency Kolkata', location: 'Salt Lake', tier: 'Luxury' },
      {
        name: 'Novotel Kolkata Hotel & Residences',
        location: 'New Town',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/ux04GAzH3cob72JLP-4SkfjIhYZLgfbH1hZbWvfNEO9RQGDQo6fQSVAj-SoiJaZN4KwX3pN4-uCzizaba2-jeEJFU2Gx0gqyV9qu7gqMwjHJBItc_6ldEU6xBTOgRpG485KeXxi-5NZVaiifsd_88pgQ2I_8g68LzWLpSxnbNJk?purpose=inline',
      },
      { name: 'Swissôtel Kolkata', location: 'New Town', tier: 'Premium' },
      {
        name: 'Holiday Inn Kolkata Airport',
        location: 'Rajarhat',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/7A7is0JmfKWxGpKjxJVndjzorC8QAEt_oyo7a22E11ALYEXSaNsFOBbrql_FMxsF7M-lnFHv7oMJPEAD4tUHxvVGSYAt0x7xBBYkt93SIcE65lhTTitl2eHQh_Nt9ufkYV9oaUgcB7dGRWC-nLboCDlPZR_HcqOq112ZjBY0EcY?purpose=inline',
      },
      { name: 'Holiday Inn Express Kolkata Airport', location: 'Rajarhat', tier: 'Mid-range' },
      { name: 'Ginger Kolkata Airport', location: 'Airport area', tier: 'Moderate' },
      { name: 'Hotel Ra Vista', location: 'Dum Dum, airport area', tier: 'Moderate' },
    ],
  },
  {
    airportCode: 'GOI',
    airportName: 'Goa – Dabolim Airport (GOI)',
    city: 'Goa',
    coords: { lat: 15.3808, lng: 73.8314 },
    hotels: [
      {
        name: 'ITC Grand Goa, a Luxury Collection Resort',
        location: 'Arossim, Cansaulim',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/EEvFW7pRoL1ke4NJHysRmkoyPKLE78-VU-PZn_14-ePXhR3nKmEPHT75ebLALPzTsa2wXTR_5SPqTcthbbRXRriRFL19UYHcxnnisMQSnc6MVAukeu0pLgOOr92_EEIlFrEOO71fAdkTsW2pnUib0euGXtARHs0H6ruw2tIliG0?purpose=inline',
      },
      {
        name: 'Grand Hyatt Goa',
        location: 'Bambolim',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/I3a2LtCuBjN0gF2Fns9hzpAHaosPwHhYi-Z638WtrIuHx5U1sNMIGP8pWdVflAs6hIC4QZpcTzD3PeDoZtohDUwgKNkpF_yfJmY4Yd_jbSwDbn6MWmltCgzJqlX3BTXUEp0hGi7uGrF5jE1Y1PQiYwHCymfZP4tMtZsfQdBN69Y?purpose=inline',
      },
      { name: 'The St. Regis Goa Resort', location: 'Mobor, South Goa', tier: 'Luxury' },
      { name: 'Taj Exotica Resort & Spa', location: 'Benaulim', tier: 'Luxury' },
      {
        name: 'Bogmallo Beach Resort',
        location: 'Bogmalo',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/gKMbMB580361-PxK_y9gcgqGNxM9kEchZ_Dku1dCDpz1tD9aapevCILwQFg576TTCGOYgyVraePvS4ePVhX6dZDvBVw1Q5j0V5MjIb8nvTiAEi7J-Z5OO1-8iES5eHYC13iweeQY5m_uQC7H_yYcpS_w3sdoNAEwEIwiDAThKng?purpose=inline',
      },
      { name: 'Devasthali – The Valley of Gods', location: 'Bogmalo', tier: 'Premium' },
      { name: 'The Fern Kesarval Hotel & Spa', location: 'Verna', tier: 'Upper Mid-range' },
      { name: 'The HQ', location: 'Vasco da Gama', tier: 'Mid-range' },
      { name: 'La-Paz Gardens Beacon', location: 'Vasco da Gama', tier: 'Moderate' },
      { name: 'The Flora Grand', location: 'Vasco da Gama', tier: 'Moderate' },
    ],
  },
  {
    airportCode: 'GOX',
    airportName: 'Goa – Manohar International Airport (GOX)',
    city: 'Goa',
    coords: { lat: 15.7443, lng: 73.8606 },
    hotels: [
      {
        name: 'W Goa',
        location: 'Vagator',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/eSej8By2fTvgsQcW5tJ2p_Ynz9RsKo8PGwFtRF9Xb7DgA_doGas80DvwGMrUu4QrnnIpN03Bsx-M_YpeJuxtc1EpOEYsQ76ZuT1MuS8ssGo8sqglhBDKQE0VhUX4gDQwv2DYszMawrOz-qO0cUvIyDNSRQMHLp6sGVyS3FsWzcc?purpose=inline',
      },
      {
        name: 'Taj Fort Aguada Resort & Spa',
        location: 'Sinquerim',
        tier: 'Luxury',
        photo: 'https://images.openai.com/static-rsc-4/4jtfWYk3erPkBJREo3KCcdUKLHandMHthUAGh7sm4WR6Mo4sHDozBhD8Jt9bnm71hzjaNb8lt1qPzdexpCVI5Fm2faD2HO7bNcjLo5Z4CJZ0h2fzvtDqQAWfzMn-x_2vYkyWhuIId0r4KJlH0wE7tVBjpfjscTG8c318r0Lw22g?purpose=inline',
      },
      { name: 'Taj Holiday Village Resort & Spa', location: 'Sinquerim', tier: 'Luxury' },
      { name: 'Hilton Goa Resort', location: 'Candolim', tier: 'Luxury' },
      {
        name: 'The Westin Goa',
        location: 'Anjuna',
        tier: 'Premium',
        photo: 'https://images.openai.com/static-rsc-4/3jxO5sGxDnJGTpq4IEuKTD3tAzROnAnX17ZN747tz8DcYFIggiNQn7Q9kSOIXkHmJ_5EgVGNTwSuXkDdFDHgav5opIeyvTyq1pzpmawoifok3A_4rwQo4dIPeXM9zgHHVail2DanZXwTTbbBDDe1KQAhKYME5NuPB-xi75SXlWE?purpose=inline',
      },
      { name: 'DoubleTree by Hilton Goa – Arpora – Baga', location: 'Arpora', tier: 'Premium' },
      { name: 'Novotel Goa Resort & Spa', location: 'Candolim', tier: 'Premium' },
      { name: 'Fairfield by Marriott Goa Anjuna', location: 'Anjuna', tier: 'Upper Mid-range' },
      { name: 'The Acacia Morjim', location: 'Morjim', tier: 'Mid-range' },
      { name: 'Larisa Beach Resort', location: 'Morjim', tier: 'Moderate' },
    ],
  },
];

function buildAirportHotels(partnerId) {
  const list = [];
  for (const group of AIRPORT_GROUPS) {
    group.hotels.forEach((item, idx) => {
      const rank = idx + 1;
      const rating = Number((5.0 - idx * 0.1).toFixed(1));
      const basePrice = TIER_PRICE[item.tier] || 120;
      const photoUrl = item.photo || FALLBACK_PHOTOS[item.tier] || FALLBACK_PHOTOS.Premium;

      list.push({
        name: item.name,
        category: CATEGORY_MAP[item.tier] || 'premium',
        city: group.city,
        airportCode: group.airportCode,
        airportName: group.airportName,
        airportRank: rank,
        locationArea: item.location,
        tierLabel: item.tier,
        address: `${item.location}, near ${group.airportName}`,
        coordinates: {
          lat: Number((group.coords.lat + (idx - 4) * 0.004).toFixed(4)),
          lng: Number((group.coords.lng + (idx - 4) * 0.004).toFixed(4)),
        },
        rating,
        reviewCount: Math.max(45, 420 - idx * 35),
        photos: [photoUrl],
        facilities: TIER_FACILITIES[item.tier] || TIER_FACILITIES.Premium,
        roomTypes: [
          {
            name: `${item.tier} Airport Stay Room`,
            pricePerNight: basePrice,
            maxOccupancy: 2,
            availableRooms: 8,
          },
          {
            name: `${item.tier} Executive Suite`,
            pricePerNight: Math.round(basePrice * 1.45),
            maxOccupancy: 3,
            availableRooms: 4,
          },
        ],
        partnerId,
        partnerStatus: 'verified',
        isVerifiedAvailability: true,
        isActive: true,
      });
    });
  }
  return list;
}

module.exports = { AIRPORT_GROUPS, buildAirportHotels };
