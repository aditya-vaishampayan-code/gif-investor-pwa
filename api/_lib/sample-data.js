// SAMPLE DATA ONLY: fictional ministers, countries and attendees for the demo.
// Rows use exactly the shape of the Google Sheet tabs (see DAVOS.md), so this
// goes through the same parsing as the real sheet.
//
// Demo sign-in:  demo@apglobale.test  /  DAVOS-2027

const MINISTERS = [
  ['MIN01', 'H.E. Amara Okonkwo-Vale', 'Minister of Finance', 'Republic of Veloria', 'Ministry of Finance & Economic Planning'],
  ['MIN02', 'H.E. Lukas Brennhaug', 'Minister of Trade', 'Kingdom of Nordhavn', 'Ministry of Trade & Industry'],
  ['MIN03', 'H.E. Priya Raman-Sethi', 'Minister of Digital Economy', 'Federation of Sarnath', 'Ministry of Electronics & Digital Affairs'],
  ['MIN04', 'H.E. Mateo Calderón Ruiz', 'Minister of Energy', 'Republic of Costa Brava', 'Ministry of Energy & Mines'],
  ['MIN05', 'H.E. Yusuf Al-Mansouri', 'Minister of Investment', 'State of Qadira', 'Ministry of Investment'],
  ['MIN06', 'H.E. Hana Takeda', 'Minister of Economy', 'Republic of Kaiyo', 'Ministry of Economy, Trade & Industry'],
  ['MIN07', 'H.E. Chidi Mbeki-Adeyemi', 'Minister of Agriculture', 'Republic of Zanteru', 'Ministry of Agriculture & Food Security'],
  ['MIN08', 'H.E. Sofia Lindqvist', 'Minister of Climate', 'Kingdom of Nordhavn', 'Ministry of Climate & Environment'],
  ['MIN09', 'H.E. Rafael Moreira', 'Minister of Infrastructure', 'Federative Republic of Altamar', 'Ministry of Infrastructure'],
  ['MIN10', 'H.E. Leila Haddad', 'Minister of Tourism', 'Republic of Merzana', 'Ministry of Tourism & Antiquities'],
  ['MIN11', 'H.E. Daniel Osei-Bonsu', 'Minister of Health', 'Republic of Zanteru', 'Ministry of Health'],
  ['MIN12', 'H.E. Mei-Lin Park', 'Minister of Science & ICT', 'Republic of Hanseo', 'Ministry of Science & ICT'],
  ['MIN13', 'H.E. Viktor Andersen', 'Minister of Industry', 'Republic of Estmark', 'Ministry of Industry & Innovation'],
  ['MIN14', 'H.E. Nadia Benali', 'Minister of Education', 'Kingdom of Atlasia', 'Ministry of National Education'],
];

const FIRST = ['Aditi', 'Ben', 'Carla', 'Dev', 'Elena', 'Farid', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kavya', 'Liam', 'Maya', 'Nikhil', 'Olivia', 'Pablo', 'Quinn', 'Rhea', 'Samir', 'Tara'];
const LAST = ['Kapoor', 'Hartmann', 'Silva', 'Mehta', 'Rossi', 'Haidari', 'Okafor', 'Sato', 'Murray', 'Weber', 'Iyer', 'Brennan', 'Cohen', 'Rao', 'Dubois', 'Navarro', 'Fischer', 'Shah', 'Yilmaz', 'Lund'];
const ORGS = ['Northbridge Capital', 'Helios Infrastructure Fund', 'Sundar Family Office', 'Arcadia Ventures', 'Meridian Sovereign Partners', 'Bluepeak Energy', 'Kestrel Health Group', 'Lumen AgriTech', 'Orbis Logistics', 'Vantage Digital', 'Crescent Holdings', 'Tidewater Asset Mgmt'];

const VENUES = [
  ['Congress Centre', 'Bilateral Room B4', 'Talstrasse 49A, 7270 Davos Platz'],
  ['Steigenberger Grandhotel Belvedere', 'Salon Jakobshorn', 'Promenade 89, 7270 Davos Platz'],
  ['AP Globale House', 'Lounge 1', 'Promenade 67, 7270 Davos Platz'],
  ['Hotel Seehof', 'Seehof Library', 'Promenade 159, 7260 Davos Dorf'],
  ['Morosani Schweizerhof', 'Private Dining Room', 'Promenade 50, 7270 Davos Platz'],
];

const TOPICS = [
  ['Green hydrogen corridors', 'Export-oriented green hydrogen hubs and offtake guarantees.'],
  ['Sovereign fund co-investment', 'Co-investment platform with the national sovereign fund in priority sectors.'],
  ['Digital public infrastructure', 'Payments rails, digital ID and the data-exchange roadmap for 2027–2030.'],
  ['Critical minerals supply chains', 'Downstream processing incentives and responsible-sourcing standards.'],
  ['Climate adaptation finance', 'Blended-finance vehicles for coastal and water resilience projects.'],
  ['AI governance & skills', 'National AI strategy, compute access and workforce reskilling partnerships.'],
  ['Trade facilitation', 'Special economic zones, customs digitisation and the new bilateral trade agreement.'],
  ['Healthcare manufacturing', 'Local vaccine and medical-device manufacturing with regional export.'],
  ['Food security & agri-tech', 'Irrigation, cold-chain and smallholder financing programmes.'],
  ['Tourism & infrastructure PPPs', 'Public-private partnerships for airports, rail and heritage tourism.'],
];

const CONTACTS = [
  ['Sara Klein', '+41 79 555 01 12', 'sara.klein@apglobale.test'],
  ['Arjun Malhotra', '+41 79 555 01 34', 'arjun.malhotra@apglobale.test'],
  ['Elif Demir', '+41 79 555 01 56', 'elif.demir@apglobale.test'],
];

// Mon 18 – Fri 22 January 2027 (Davos local time, CET).
const DAYS = ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22'];
const SLOTS = [['09:00', 40], ['09:45', 30], ['10:30', 45], ['11:30', 40], ['12:15', 30], ['14:00', 45], ['15:00', 30], ['15:45', 40], ['16:45', 30]];

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const addMinutes = (hhmm, mins) => {
  const [h, m] = hhmm.split(':').map(Number);
  const t = h * 60 + m + mins;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

let built = null;

export function sampleData() {
  if (built) return built;
  const rand = seeded(2027);

  const ministers = MINISTERS.map(([id, name, title, country, ministry]) => ({ id, name, title, country, ministry, photoUrl: '' }));

  const requesters = [
    { id: 'REQ001', name: 'Demo Delegate', email: 'demo@apglobale.test', organisation: 'AP Globale Demo Account', accessCode: 'DAVOS-2027' },
  ];
  for (let i = 1; i < 100; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 7) % LAST.length];
    requesters.push({
      id: `REQ${String(i + 1).padStart(3, '0')}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${i}@example.test`.toLowerCase(),
      organisation: ORGS[(i * 5) % ORGS.length],
      accessCode: `AP-${Math.floor(rand() * 36 ** 6).toString(36).toUpperCase().padStart(6, '0')}`,
    });
  }

  // Meetings the demo account is invited to (by running index).
  const demoIn = new Set([1, 5, 11, 15, 20, 24, 29, 33, 40]);
  const meetings = [];
  let n = 0;
  DAYS.forEach((day, d) => {
    SLOTS.forEach(([time, mins], s) => {
      const minister = ministers[(d * 3 + s) % ministers.length];
      const [venue, room, address] = VENUES[(d + s) % VENUES.length];
      const [topic, agenda] = TOPICS[(d * 2 + s) % TOPICS.length];
      const [contactName, contactPhone, contactEmail] = CONTACTS[n % CONTACTS.length];

      const others = new Set();
      const size = 5 + Math.floor(rand() * 5); // 5–9 others, plus the demo user = max 10
      while (others.size < size) others.add(requesters[1 + Math.floor(rand() * 99)].id);
      const ids = demoIn.has(n) ? ['REQ001', ...others] : [...others];

      let status = 'confirmed';
      if (n % 7 === 3 || n === 20) status = 'pending';
      if (n === 33 || n === 12) status = 'cancelled';

      const ministerIds = [minister.id];
      if (n === 24) ministerIds.push(ministers[(d * 3 + s + 5) % ministers.length].id); // joint meeting

      meetings.push({
        id: `MTG${String(n + 1).padStart(3, '0')}`,
        ministerIds: ministerIds.join(', '),
        requesterIds: ids.join(', '),
        start: `${day} ${time}`,
        end: `${day} ${addMinutes(time, mins)}`,
        venue,
        room,
        address,
        mapUrl: '',
        topic,
        agenda,
        briefing: `Keep remarks to 2 minutes per delegate. Bring a one-page summary of your proposal on ${topic.toLowerCase()}. Arrive 10 minutes early; security screening at the venue entrance.`,
        contactName,
        contactPhone,
        contactEmail,
        status,
        updatedAt: '2026-11-20 12:00',
      });
      n++;
    });
  });

  // One deliberate double booking so the admin conflict check has something to show.
  meetings.push({
    ...meetings[21], // Wed 20 Jan 11:30–12:10, same minister
    id: 'MTG046',
    start: '2027-01-20 11:45',
    end: '2027-01-20 12:15',
    room: 'Bilateral Room B6',
    requesterIds: requesters.slice(60, 66).map((r) => r.id).join(', '),
    status: 'pending',
  });

  built = { ministers, requesters, meetings };
  return built;
}
