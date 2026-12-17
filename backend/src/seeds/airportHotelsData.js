const { haversineKm } = require('../utils/geo');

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
        coords: { lat: 28.5529, lng: 77.1213 },
        photo: 'https://images.openai.com/static-rsc-4/CPPQjECpOWjNjvd3Va5EVoOpxXzU8N1TnG-dOpsoBUQONoobD-fFzMxQvObWQvBnulS22VW48QOYKZDWZA8zF9y-ChaQH3d2l73xwdEeBIVPsAsorINmGyR_pd3HrQjoutk3tlXepC_UBd7qbqfU-m06kS24k1bDXIKit4OhIko?purpose=inline',
      },
      {
        name: 'Roseate House New Delhi',
        location: 'Aerocity',
        tier: 'Luxury',
        coords: { lat: 28.5515, lng: 77.1225 },
        photo: 'https://images.openai.com/static-rsc-4/ptFapPiPS4nzome-2EhFDfWZxyT9b4dUmtqaoMUKN64uWX7YMHCrS4DDrpsulrOXqSXgOUotCjqKvdi0FfDpfS3gXRKZiWhCFuIidoiOSb9ph6Irmt-fkh0nn_-2xFh5ThN8zahu5jZMQXrOCM9OAve0zqIGSGDsVCmxm_pZ42g?purpose=inline',
      },
      {
        name: 'Pullman New Delhi Aerocity',
        location: 'Aerocity',
        tier: 'Luxury',
        coords: { lat: 28.5504, lng: 77.1205 },
        photo: 'https://images.openai.com/static-rsc-4/icsiLUTLWl5YwAEHsY0W0h45C-JpD4AeyDnPdzWktQjlwH5KI7ZjMYSWeSChtdezVGigacsPG8BT6DiflY9DTK0ErhNvQJXZttfafRQ4fY2Uv8-XRj3O1URd5yTdybpEdEEcsnFBBJq5FhXs-CEWkl5EX8UtyFDMHWRxXCKNjXQ?purpose=inline',
      },
      { name: 'Andaz Delhi, by Hyatt', location: 'Aerocity', tier: 'Luxury', coords: { lat: 28.5542, lng: 77.1243 } },
      { name: 'Novotel New Delhi Aerocity', location: 'Aerocity', tier: 'Premium', coords: { lat: 28.5501, lng: 77.1211 } },
      { name: 'Aloft New Delhi Aerocity', location: 'Aerocity', tier: 'Premium', coords: { lat: 28.5519, lng: 77.1234 } },
      { name: 'Pride Plaza Hotel Aerocity', location: 'Aerocity', tier: 'Premium', coords: { lat: 28.5522, lng: 77.1251 } },
      { name: 'Radisson Blu Plaza Delhi Airport', location: 'Mahipalpur', tier: 'Upper Mid-range', coords: { lat: 28.5453, lng: 77.1292 } },
      { name: 'Lemon Tree Premier Delhi Airport', location: 'Mahipalpur', tier: 'Mid-range', coords: { lat: 28.5494, lng: 77.1248 } },
      { name: 'Red Fox Hotel Delhi Airport', location: 'Mahipalpur', tier: 'Budget', coords: { lat: 28.5498, lng: 77.1255 } },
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
        coords: { lat: 19.0998, lng: 72.8781 },
        photo: 'https://images.openai.com/static-rsc-4/MHY_RQ7kYbCk6rlHuShtgLuUe65f0SL413KKbpX9801ZA93ZosnIOj2pfAXz0vJve2GT6XsVRzB2mqO3bqVLjSSpBFRtRwCEnDyHn2Bd0U2kaNQYhuKHvE95Ai9XpBb_X7qs-0iKVhqn875LpVsT3z_HA5oAkTJ9HJh3BZ61OWU?purpose=inline',
      },
      {
        name: 'JW Marriott Mumbai Sahar',
        location: 'Sahar, Andheri East',
        tier: 'Luxury',
        coords: { lat: 19.1021, lng: 72.8758 },
        photo: 'https://images.openai.com/static-rsc-4/ceUy4BaKl90VOyiOPbcNLFz4nt-ZlH7EVzO9_jnwocEfr3sMqYiknkGGxKcPriTA-9ZXKOG02bXgPNbL5Pw1velnw3NW4af8YyIMF-4cCxozws_rYuSbk2plb9w1t6LlUaMoahfr1NzJeuWvgS9WJCfQvf7UPbMf_UVyXOXkZNY?purpose=inline',
      },
      {
        name: 'Taj Santacruz',
        location: 'Santacruz East',
        tier: 'Luxury',
        coords: { lat: 19.0931, lng: 72.8548 },
        photo: 'https://images.openai.com/static-rsc-4/54vK_glkrf1s2BWonQKAH6F4ff9Em3i2l2mV0jLmWFUibhgEYHl6TaBU0h3kL6hC0fn__eD2W8Xiaj5pj5qnljZRPn6dnwDgwRQCLAccZuuKOR3YNZFh-2Vdzb7l4-Wurc88tubU2eUH38cAdUR9BnKc0vUPvTMFfTYjnkgPNNs?purpose=inline',
      },
      { name: 'Aurika, Mumbai International Airport', location: 'Sahar, Andheri East', tier: 'Luxury', coords: { lat: 19.1028, lng: 72.8794 } },
      { name: 'Hilton Mumbai International Airport', location: 'Sahar, Andheri East', tier: 'Premium', coords: { lat: 19.1035, lng: 72.8742 } },
      { name: 'Radisson Blu Mumbai International Airport', location: 'Marol, Andheri East', tier: 'Premium', coords: { lat: 19.1098, lng: 72.8825 } },
      { name: 'Novotel Mumbai International Airport', location: 'Marol, Andheri East', tier: 'Premium', coords: { lat: 19.1105, lng: 72.8788 } },
      { name: 'Sahara Star', location: 'Vile Parle East', tier: 'Upper Mid-range', coords: { lat: 19.0947, lng: 72.8535 } },
      { name: 'Lemon Tree Premier Mumbai International Airport', location: 'Andheri East', tier: 'Mid-range', coords: { lat: 19.1072, lng: 72.8812 } },
      { name: 'ibis Mumbai Airport', location: 'Vile Parle East', tier: 'Budget', coords: { lat: 19.0956, lng: 72.8529 } },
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
        coords: { lat: 13.0108, lng: 80.2206 },
        photo: 'https://images.openai.com/static-rsc-4/B9d6oFxbLW4BVAibDRjIFpxuwd-YUQOq6jhoFVTMlNSPv7AaidvDvbM2_sQ2z2qFtaM3h_NZa0zkav9iLw6-PIoWZGJ-JGaCvylL-zPJSJBYK120yAUOrl7YtGZNa1KTewLSrU4j2lCHeLeSHs9MSFa30ohWrOTQPrdGbCiZbCo?purpose=inline',
      },
      { name: 'The Leela Palace Chennai', location: 'MRC Nagar', tier: 'Luxury', coords: { lat: 13.0169, lng: 80.2738 } },
      { name: 'Park Hyatt Chennai', location: 'Guindy', tier: 'Luxury', coords: { lat: 13.0112, lng: 80.2237 } },
      {
        name: 'Trident Chennai',
        location: 'Meenambakkam',
        tier: 'Luxury',
        coords: { lat: 12.9936, lng: 80.1843 },
        photo: 'https://images.openai.com/static-rsc-4/oXBiOKP5MWbTZyv8Qfw0KTb-JMH0jKYrAqKzaxPu68KzObFpzJ8rrJeTKi-uhAM39llcSPdzGmsV-p8OXR2sdZ9DngRUDkOfGenzSO-08QS4Gcy1R99tkRWIDLhjaIwgEXBwkkBMXkFppOIF2Jun_r1JLRu8oHgAS1xyeG1NCkk?purpose=inline',
      },
      { name: 'Hilton Chennai', location: 'Guindy', tier: 'Premium', coords: { lat: 13.0162, lng: 80.2055 } },
      {
        name: 'Radisson Blu Hotel & Suites GRT Chennai',
        location: 'GST Road, St. Thomas Mount',
        tier: 'Premium',
        coords: { lat: 13.0005, lng: 80.1945 },
        photo: 'https://images.openai.com/static-rsc-4/Van1uijGsl0D0e4A1ikYBFMzn5kUK3DI3JnsR3-p1mTSHCR_IboiOYb6FjyYbuD3TvMXmOgU5bR1pX9U5fPhffK0kDY3XuisuDpWRKF9VPCMrVinpwo1Vv8eaRM1bbf5rA3EulWTKQ4XV7Pg0uzpCca-JpoGETxvWtPMz5uPYVk?purpose=inline',
      },
      { name: 'Feathers – A Radha Hotel', location: 'Manapakkam', tier: 'Premium', coords: { lat: 13.0195, lng: 80.1828 } },
      { name: 'Lemon Tree Hotel, Shimona', location: 'Manapakkam', tier: 'Mid-range', coords: { lat: 13.0189, lng: 80.1802 } },
      { name: 'Hablis Hotel', location: 'Guindy', tier: 'Mid-range', coords: { lat: 13.0145, lng: 80.2111 } },
      { name: 'Ginger Chennai', location: 'Thoraipakkam', tier: 'Budget', coords: { lat: 12.9522, lng: 80.2371 } },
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
        coords: { lat: 13.2007, lng: 77.7024 },
        photo: 'https://images.openai.com/static-rsc-4/PSJ3EiFeqrTXGi2v_xNUaYoEgQI2r4Bw5-tVMxk7Td_LrFWaFazhRUA2GeamJ8Xp-pZt2im9nOrFLSZ9uhjq8LgT4AsWrqtC-8xMkaOLybR00EK4x0rS9y2fKtXmEsLdej0fVwrAl0brhhKvNbxzRMFr_SKo6NjubKBYxxBSNsY?purpose=inline',
      },
      {
        name: 'DoubleTree by Hilton Bengaluru Airport',
        location: 'Aerospace Park',
        tier: 'Luxury',
        coords: { lat: 13.1511, lng: 77.6743 },
        photo: 'https://images.openai.com/static-rsc-4/I0RbJTVtm-mvwxQA4vFNhuShRZzNDDjVqsp2Apd0zMOToXASw4tO1OES7SbJTHCsrYKnM-_zlj9SgUuETzHlYrswRbmNBDbG4V5gxVYkBHkj4fl4924PB2BUchIquq7erbDqYt3uydpte_-SkHibE6RI52Isms5cbVdvux30nU0?purpose=inline',
      },
      {
        name: 'Moxy Bengaluru Airport Prestige Tech Cloud',
        location: 'Airport corridor',
        tier: 'Premium',
        coords: { lat: 13.1844, lng: 77.6612 },
        photo: 'https://images.openai.com/static-rsc-4/T_bOcAlwUrN7JBAr75AVSouVahfUDEtp8YstXw3KH_yrq-mt1MEB9iE2hS4acRNYz4kYgdnYPmFwcvb8QkTI30tQ_3Vca0YrasFHkAu1ZwzWMFpmobQS6yyQKiw2-I4l-D98H-ylAuetglJ4PtyJ_LyJBUKhYJa8oqEbLbfyh00?purpose=inline',
      },
      { name: 'Clarks Exotica Convention Resort & Spa', location: 'Devanahalli', tier: 'Premium', coords: { lat: 13.2178, lng: 77.6305 } },
      { name: 'Signature Club Resort', location: 'Devanahalli', tier: 'Premium', coords: { lat: 13.2412, lng: 77.6851 } },
      { name: 'Goldfinch Retreat', location: 'Devanahalli', tier: 'Upper Mid-range', coords: { lat: 13.1951, lng: 77.6243 } },
      { name: 'Spektrum Hotel Bengaluru Airport', location: 'Sadahalli', tier: 'Mid-range', coords: { lat: 13.1932, lng: 77.6431 } },
      { name: 'Bloom Hotel – Bengaluru Airport', location: 'Airport Road', tier: 'Mid-range', coords: { lat: 13.1945, lng: 77.6382 } },
      { name: 'Clarks Inn, near Bangalore Airport', location: 'Airport Road', tier: 'Moderate', coords: { lat: 13.1912, lng: 77.6354 } },
      { name: 'Quality Inn Rockwell Grand', location: 'Airport Road', tier: 'Moderate', coords: { lat: 13.1755, lng: 77.6285 } },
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
        coords: { lat: 17.2495, lng: 78.4384 },
        photo: 'https://images.openai.com/static-rsc-4/j_J2_GwYUzRuxrMCnJ65EV5Jq8LTQ-pD_OUVqdUKRv3HANQUH5Ynua97GRpPY94uNz6SygRNrKxu9iRGr3MXbbTBXHxln1C5XYUdAGHROhGJcDa4Nrmu7aY4_gLIz_IaIFsDWsoh7xz9zhunL0quCCD4Vz2lHv-BsGh6snWUHUI?purpose=inline',
      },
      { name: 'Golkonda Resorts & Spa', location: 'Gandipet', tier: 'Luxury', coords: { lat: 17.3924, lng: 78.3168 } },
      { name: 'Le Meridien Hyderabad', location: 'Gachibowli', tier: 'Luxury', coords: { lat: 17.4435, lng: 78.3592 } },
      { name: 'Radisson Blu Plaza Hotel Hyderabad Banjara Hills', location: 'Banjara Hills', tier: 'Premium', coords: { lat: 17.4239, lng: 78.4326 } },
      {
        name: 'Palm Exotica Boutique Resort & Spa',
        location: 'Shankarpally Road',
        tier: 'Premium',
        coords: { lat: 17.4228, lng: 78.1802 },
        photo: 'https://images.openai.com/static-rsc-4/PWmV7_O3_67q_ydWP9Ia8t3jeRoVgx9RsEeQ9K-HCTBRbT9psuegsdaCodDm3wMEqoqgELqFDXkesw90Mp27pFnP7_vg94Y9UxJ-gU7VmK6WgAXX95ejcDU04Fy31gS8l0d0tsDkc1JldCV6nEJaYYdOK8IQkpD8TLgas_-gDog?purpose=inline',
      },
      {
        name: 'Hotel Hyderabad Grand',
        location: 'Shamshabad',
        tier: 'Upper Mid-range',
        coords: { lat: 17.2602, lng: 78.3951 },
        photo: 'https://images.openai.com/static-rsc-4/0P7j1nCHIqS3OM35f9Ixldfhlas2sbIyawIdMlcRFeSnM3NhJQID_psm5VV4fVsYmHtusda3fwz1Qe-5CzDk_NdJdSW1Dz_ND-BFSVFf9vchnsb9N3Dx5NSIWvd9cLhOIHhrp8-fohfUlxTsTSDrEedsg-84YeYJ6gNa1pg18Qc?purpose=inline',
      },
      { name: 'Hotel Neem Tree', location: 'Shamshabad', tier: 'Mid-range', coords: { lat: 17.2581, lng: 78.3894 } },
      { name: 'Brown Town Resort & Spa', location: 'Moinabad', tier: 'Mid-range', coords: { lat: 17.3198, lng: 78.2684 } },
      { name: 'Clarks Inn Suites Hyderabad', location: 'Airport corridor', tier: 'Moderate', coords: { lat: 17.2645, lng: 78.3941 } },
      { name: 'Hotel Elite by Signature Group', location: 'Shamshabad area', tier: 'Moderate', coords: { lat: 17.2618, lng: 78.3976 } },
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
        coords: { lat: 10.1578, lng: 76.3919 },
        photo: 'https://images.openai.com/static-rsc-4/6HrqLgWct01fasSkoK4VOdCIUJ6KvsbylGbqdWTex9ssx_Gc57m8xaV50mQ8a8ZwDPxPnk0k8MI5hQdk-5uxYT6WzwonCQtA-XOFqhS-YyrZGolOrYwZoWF_tgdGe3xLkcOKtZ2LWqhbuSgb4ZW-dC79nAWhfPJNM13vpexq5jE?purpose=inline',
      },
      {
        name: 'Port Muziris, A Tribute Portfolio Hotel',
        location: 'Nedumbassery',
        tier: 'Luxury',
        coords: { lat: 10.1585, lng: 76.3892 },
        photo: 'https://images.openai.com/static-rsc-4/cnDFD_6DxApsOWRoyKK16AEB3wNI8VF47Z-yQWVCw_aV4bWibS8Ua4YC9U593WeVUgFqOhY2e7EGDYUxO1ezaK3FG2xHzdTR898Gap0HYR_2-vRTyc732hPawYcPOQx62qu-keKgJYbajK0__yvySP15xE9kQJTjOe91ShpoJeY?purpose=inline',
      },
      {
        name: 'Courtyard by Marriott Kochi Airport',
        location: 'Nedumbassery',
        tier: 'Premium',
        coords: { lat: 10.1592, lng: 76.3869 },
        photo: 'https://images.openai.com/static-rsc-4/jFngWDcFhhQbhToXwIPdwTGHnzGqv5b53-j0UcIQoqSrw_B98izbbCWvrzTUAFkO4PhdFT6M18gP7c2bkvChlir3QmNFW1PEKU150eR2Co-628_XCZV-Mhvi3mfi0QhoDciPN0W3RT_5oPazxy-BpuWYWwjunUxrSnsfh4_8Z38?purpose=inline',
      },
      { name: 'Flora Airport Hotel & Convention Centre', location: 'Nedumbassery', tier: 'Premium', coords: { lat: 10.1588, lng: 76.3914 } },
      { name: 'Noah Sky Suites', location: 'Nedumbassery', tier: 'Premium', coords: { lat: 10.1604, lng: 76.3852 } },
      { name: 'Presidency Airport Hotel', location: 'Airport Terminal Circle', tier: 'Upper Mid-range', coords: { lat: 10.1571, lng: 76.3976 } },
      { name: 'SAJ Earth Resort', location: 'Nedumbassery', tier: 'Upper Mid-range', coords: { lat: 10.1619, lng: 76.3818 } },
      { name: 'Diana Heights', location: 'Athani', tier: 'Mid-range', coords: { lat: 10.1489, lng: 76.3745 } },
      { name: 'Quality Airport Hotel', location: 'Nedumbassery', tier: 'Moderate', coords: { lat: 10.1583, lng: 76.3887 } },
      { name: 'Base9 Airport Hotel', location: 'Nedumbassery', tier: 'Moderate', coords: { lat: 10.1595, lng: 76.3921 } },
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
        coords: { lat: 22.5831, lng: 88.4631 },
        photo: 'https://images.openai.com/static-rsc-4/2EbnaZgVfg9EMD11gzZ7JuMAUNJCi5ixIRP5qNVEF4PyU16PheDloL4-UjfBlCkbaOUoT4UUY4gBD0Nr6qNRwAyziqsbMxOpfDBWIN1-smW5UAVdepV3W6yafY6Re14zzdwyRpHRnzbGwisaeTTL9Iph3ERLbhE-kQlMDdzUB1I?purpose=inline',
      },
      { name: 'Taj City Centre New Town', location: 'New Town', tier: 'Luxury', coords: { lat: 22.6215, lng: 88.4582 } },
      { name: 'ITC Royal Bengal', location: 'EM Bypass', tier: 'Luxury', coords: { lat: 22.5469, lng: 88.3997 } },
      { name: 'Hyatt Regency Kolkata', location: 'Salt Lake', tier: 'Luxury', coords: { lat: 22.5702, lng: 88.4048 } },
      {
        name: 'Novotel Kolkata Hotel & Residences',
        location: 'New Town',
        tier: 'Premium',
        coords: { lat: 22.5801, lng: 88.4593 },
        photo: 'https://images.openai.com/static-rsc-4/ux04GAzH3cob72JLP-4SkfjIhYZLgfbH1hZbWvfNEO9RQGDQo6fQSVAj-SoiJaZN4KwX3pN4-uCzizaba2-jeEJFU2Gx0gqyV9qu7gqMwjHJBItc_6ldEU6xBTOgRpG485KeXxi-5NZVaiifsd_88pgQ2I_8g68LzWLpSxnbNJk?purpose=inline',
      },
      { name: 'Swissôtel Kolkata', location: 'New Town', tier: 'Premium', coords: { lat: 22.6224, lng: 88.4519 } },
      {
        name: 'Holiday Inn Kolkata Airport',
        location: 'Rajarhat',
        tier: 'Premium',
        coords: { lat: 22.6288, lng: 88.4368 },
        photo: 'https://images.openai.com/static-rsc-4/7A7is0JmfKWxGpKjxJVndjzorC8QAEt_oyo7a22E11ALYEXSaNsFOBbrql_FMxsF7M-lnFHv7oMJPEAD4tUHxvVGSYAt0x7xBBYkt93SIcE65lhTTitl2eHQh_Nt9ufkYV9oaUgcB7dGRWC-nLboCDlPZR_HcqOq112ZjBY0EcY?purpose=inline',
      },
      { name: 'Holiday Inn Express Kolkata Airport', location: 'Rajarhat', tier: 'Mid-range', coords: { lat: 22.6426, lng: 88.4375 } },
      { name: 'Ginger Kolkata Airport', location: 'Airport area', tier: 'Moderate', coords: { lat: 22.6391, lng: 88.4365 } },
      { name: 'Hotel Ra Vista', location: 'Dum Dum, airport area', tier: 'Moderate', coords: { lat: 22.6442, lng: 88.4352 } },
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
        coords: { lat: 15.3318, lng: 73.8938 },
        photo: 'https://images.openai.com/static-rsc-4/EEvFW7pRoL1ke4NJHysRmkoyPKLE78-VU-PZn_14-ePXhR3nKmEPHT75ebLALPzTsa2wXTR_5SPqTcthbbRXRriRFL19UYHcxnnisMQSnc6MVAukeu0pLgOOr92_EEIlFrEOO71fAdkTsW2pnUib0euGXtARHs0H6ruw2tIliG0?purpose=inline',
      },
      {
        name: 'Grand Hyatt Goa',
        location: 'Bambolim',
        tier: 'Luxury',
        coords: { lat: 15.4519, lng: 73.8548 },
        photo: 'https://images.openai.com/static-rsc-4/I3a2LtCuBjN0gF2Fns9hzpAHaosPwHhYi-Z638WtrIuHx5U1sNMIGP8pWdVflAs6hIC4QZpcTzD3PeDoZtohDUwgKNkpF_yfJmY4Yd_jbSwDbn6MWmltCgzJqlX3BTXUEp0hGi7uGrF5jE1Y1PQiYwHCymfZP4tMtZsfQdBN69Y?purpose=inline',
      },
      { name: 'The St. Regis Goa Resort', location: 'Mobor, South Goa', tier: 'Luxury', coords: { lat: 15.1489, lng: 73.9442 } },
      { name: 'Taj Exotica Resort & Spa', location: 'Benaulim', tier: 'Luxury', coords: { lat: 15.2498, lng: 73.9225 } },
      {
        name: 'Bogmallo Beach Resort',
        location: 'Bogmalo',
        tier: 'Premium',
        coords: { lat: 15.3688, lng: 73.8339 },
        photo: 'https://images.openai.com/static-rsc-4/gKMbMB580361-PxK_y9gcgqGNxM9kEchZ_Dku1dCDpz1tD9aapevCILwQFg576TTCGOYgyVraePvS4ePVhX6dZDvBVw1Q5j0V5MjIb8nvTiAEi7J-Z5OO1-8iES5eHYC13iweeQY5m_uQC7H_yYcpS_w3sdoNAEwEIwiDAThKng?purpose=inline',
      },
      { name: 'Devasthali – The Valley of Gods', location: 'Bogmalo', tier: 'Premium', coords: { lat: 15.3652, lng: 73.8384 } },
      { name: 'The Fern Kesarval Hotel & Spa', location: 'Verna', tier: 'Upper Mid-range', coords: { lat: 15.3694, lng: 73.9145 } },
      { name: 'The HQ', location: 'Vasco da Gama', tier: 'Mid-range', coords: { lat: 15.3982, lng: 73.8115 } },
      { name: 'La-Paz Gardens Beacon', location: 'Vasco da Gama', tier: 'Moderate', coords: { lat: 15.3961, lng: 73.8152 } },
      { name: 'The Flora Grand', location: 'Vasco da Gama', tier: 'Moderate', coords: { lat: 15.3991, lng: 73.8189 } },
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
        coords: { lat: 15.6032, lng: 73.7336 },
        photo: 'https://images.openai.com/static-rsc-4/eSej8By2fTvgsQcW5tJ2p_Ynz9RsKo8PGwFtRF9Xb7DgA_doGas80DvwGMrUu4QrnnIpN03Bsx-M_YpeJuxtc1EpOEYsQ76ZuT1MuS8ssGo8sqglhBDKQE0VhUX4gDQwv2DYszMawrOz-qO0cUvIyDNSRQMHLp6sGVyS3FsWzcc?purpose=inline',
      },
      {
        name: 'Taj Fort Aguada Resort & Spa',
        location: 'Sinquerim',
        tier: 'Luxury',
        coords: { lat: 15.4959, lng: 73.7704 },
        photo: 'https://images.openai.com/static-rsc-4/4jtfWYk3erPkBJREo3KCcdUKLHandMHthUAGh7sm4WR6Mo4sHDozBhD8Jt9bnm71hzjaNb8lt1qPzdexpCVI5Fm2faD2HO7bNcjLo5Z4CJZ0h2fzvtDqQAWfzMn-x_2vYkyWhuIId0r4KJlH0wE7tVBjpfjscTG8c318r0Lw22g?purpose=inline',
      },
      { name: 'Taj Holiday Village Resort & Spa', location: 'Sinquerim', tier: 'Luxury', coords: { lat: 15.4979, lng: 73.7689 } },
      { name: 'Hilton Goa Resort', location: 'Candolim', tier: 'Luxury', coords: { lat: 15.5294, lng: 73.7776 } },
      {
        name: 'The Westin Goa',
        location: 'Anjuna',
        tier: 'Premium',
        coords: { lat: 15.5819, lng: 73.7512 },
        photo: 'https://images.openai.com/static-rsc-4/3jxO5sGxDnJGTpq4IEuKTD3tAzROnAnX17ZN747tz8DcYFIggiNQn7Q9kSOIXkHmJ_5EgVGNTwSuXkDdFDHgav5opIeyvTyq1pzpmawoifok3A_4rwQo4dIPeXM9zgHHVail2DanZXwTTbbBDDe1KQAhKYME5NuPB-xi75SXlWE?purpose=inline',
      },
      { name: 'DoubleTree by Hilton Goa – Arpora – Baga', location: 'Arpora', tier: 'Premium', coords: { lat: 15.5656, lng: 73.7634 } },
      { name: 'Novotel Goa Resort & Spa', location: 'Candolim', tier: 'Premium', coords: { lat: 15.5269, lng: 73.7691 } },
      { name: 'Fairfield by Marriott Goa Anjuna', location: 'Anjuna', tier: 'Upper Mid-range', coords: { lat: 15.5734, lng: 73.7495 } },
      { name: 'The Acacia Morjim', location: 'Morjim', tier: 'Mid-range', coords: { lat: 15.6311, lng: 73.7322 } },
      { name: 'Larisa Beach Resort', location: 'Morjim', tier: 'Moderate', coords: { lat: 15.6368, lng: 73.7315 } },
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
      const coords = item.coords || group.coords;
      const rawDistanceKm = haversineKm(
        group.coords.lat,
        group.coords.lng,
        coords.lat,
        coords.lng
      );
      const distanceFromAirportKm =
        rawDistanceKm !== null ? Number(rawDistanceKm.toFixed(1)) : null;

      list.push({
        name: item.name,
        category: CATEGORY_MAP[item.tier] || 'premium',
        city: group.city,
        airportCode: group.airportCode,
        airportName: group.airportName,
        airportRank: rank,
        locationArea: item.location,
        tierLabel: item.tier,
        distanceFromAirportKm,
        address: `${item.location}, near ${group.airportName}`,
        coordinates: coords,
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
