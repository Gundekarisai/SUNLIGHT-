import type {
  AppNotification,
  AssetReport,
  AuditLog,
  DisasterEvent,
  FoundPersonReport,
  MatchCandidate,
  MissingPersonReport,
  ResponseTask,
  RestrictedRecoveryCase,
  UserProfile,
  VolunteerProfile
} from '../types';

export const DEMO_ACCOUNTS: UserProfile[] = [
  {
    uid: 'demo-public-1',
    name: 'Suresh Rao (Family Member)',
    email: 'family.demo@resqnet.org',
    role: 'public',
    verified: false,
    location: 'Rajahmundry, AP',
    phone: '+91-90000-11111',
    createdAt: '2026-12-01T08:00:00Z',
    isDemo: true
  },
  {
    uid: 'demo-volunteer-1',
    name: 'Ananya Reddy (Volunteer)',
    email: 'volunteer.demo@resqnet.org',
    role: 'volunteer',
    verified: true,
    location: 'Kovvur Relief Sector',
    phone: '+91-90000-22222',
    createdAt: '2026-12-01T08:00:00Z',
    isDemo: true
  },
  {
    uid: 'demo-responder-1',
    name: 'Capt. Vikram Nair (NDRF Responder)',
    email: 'responder.demo@resqnet.org',
    role: 'responder',
    verified: true,
    organization: 'NDRF Battalion 10',
    location: 'Godavari Command Post',
    phone: '+91-90000-33333',
    createdAt: '2026-12-01T08:00:00Z',
    isDemo: true
  },
  {
    uid: 'demo-admin-1',
    name: 'Dr. Kavitha Sharma (Command Admin)',
    email: 'admin.demo@resqnet.org',
    role: 'admin',
    verified: true,
    organization: 'State Emergency Operations Centre',
    location: 'Vijayawada HQ',
    phone: '+91-90000-44444',
    createdAt: '2026-12-01T08:00:00Z',
    isDemo: true
  },
  {
    uid: 'demo-responder-pending',
    name: 'Dr. Pranav Verma (Pending Verification)',
    email: 'pending.responder@resqnet.org',
    role: 'responder',
    verified: false,
    organization: 'District Civil Hospital',
    location: 'Eluru',
    createdAt: '2026-12-05T10:30:00Z',
    isDemo: true
  }
];

export const DEMO_DISASTERS: DisasterEvent[] = [
  {
    id: 'dis-godavari-flood',
    name: 'Godavari Basin Flash Floods (SIMULATED)',
    category: 'Flood',
    description: 'Simulated severe monsoon flood across Rajahmundry, Kovvur, and Dowleswaram embankments.',
    affectedLocations: ['Rajahmundry Old Town', 'Kovvur Ferry Point', 'Dowleswaram Barrage', 'Polavaram Camp'],
    startDate: '2026-12-04',
    status: 'Active',
    emergencyInstructions:
      'Move to elevated relief camps at Govt Arts College & Kovvur High School. Do not cross flooded causeways.',
    organization: 'State Disaster Response Force & NDRF',
    coordinates: { x: 56, y: 48 },
    isDemo: true
  },
  {
    id: 'dis-coastal-cyclone',
    name: 'Bay Coast Cyclone Shelter Ops (SIMULATED)',
    category: 'Cyclone',
    description: 'Simulated coastal surge response and transit evacuation tracking.',
    affectedLocations: ['Kakinada Port', 'Yanam Bridge', 'Uppada Coast'],
    startDate: '2026-12-02',
    status: 'Monitoring',
    emergencyInstructions: 'Register rescued transit passengers at Kakinada Municipal Shelter.',
    organization: 'Coastal Rescue Command',
    coordinates: { x: 78, y: 38 },
    isDemo: true
  }
];

export const DEMO_MISSING: MissingPersonReport[] = [
  {
    id: 'mp-1',
    caseId: 'CASE-MP-2026-1041',
    fullName: 'Arjun Rao',
    age: 34,
    gender: 'Male',
    height: '5 ft 9 in (175 cm)',
    weight: '72 kg',
    photos: [],
    lastKnownLocation: 'Kovvur Ferry Point, near Old Bridge',
    dateLastSeen: '2026-12-05',
    clothingDescription: 'Blue checked shirt, dark grey trousers, black waterproof watch',
    hairDescription: 'Short black hair, slight receding hairline',
    eyeDescription: 'Dark brown',
    tattoos: 'Small trident tattoo on right forearm',
    scars: '2cm scar above left eyebrow',
    birthmarks: 'None reported',
    distinguishingMarks: 'Wears silver ring on left hand; slight limp on right leg',
    reporterName: 'Suresh Rao',
    reporterPhone: '+91-90000-11111',
    reporterEmail: 'family.demo@resqnet.org',
    disasterId: 'dis-godavari-flood',
    additionalInfo: 'Was helping elderly neighbours board rescue boat when water surged.',
    status: 'Potential match',
    createdBy: 'demo-public-1',
    createdAt: '2026-12-05T11:00:00Z',
    updatedAt: '2026-12-06T09:00:00Z',
    coordinates: { x: 52, y: 46 },
    isDemo: true
  },
  {
    id: 'mp-2',
    caseId: 'CASE-MP-2026-1042',
    fullName: 'Lakshmi Devi',
    age: 68,
    gender: 'Female',
    height: '5 ft 1 in (155 cm)',
    photos: [],
    lastKnownLocation: 'Dowleswaram Market Street',
    dateLastSeen: '2026-12-05',
    clothingDescription: 'Maroon cotton saree with gold border, white shawl',
    hairDescription: 'Grey hair tied in a bun',
    eyeDescription: 'Brown, wears thick reading glasses',
    tattoos: 'None',
    scars: 'Cataract surgery note; small scar on left wrist',
    birthmarks: 'Mole on right cheek',
    distinguishingMarks: 'Speaks Telugu only; diabetic',
    reporterName: 'Meena Kumari',
    reporterPhone: '+91-90000-55555',
    reporterEmail: 'meena.demo@resqnet.org',
    disasterId: 'dis-godavari-flood',
    additionalInfo: 'Separated during market evacuation.',
    status: 'Missing',
    createdBy: 'demo-public-1',
    createdAt: '2026-12-05T14:20:00Z',
    updatedAt: '2026-12-05T14:20:00Z',
    coordinates: { x: 61, y: 54 },
    isDemo: true
  },
  {
    id: 'mp-3',
    caseId: 'CASE-MP-2026-1043',
    fullName: 'Rohan Naidu',
    age: 11,
    gender: 'Male',
    height: '4 ft 6 in (137 cm)',
    photos: [],
    lastKnownLocation: 'Rajahmundry Railway Colony Gate 2',
    dateLastSeen: '2026-12-06',
    clothingDescription: 'Yellow school t-shirt, navy shorts, red backpack',
    hairDescription: 'Short wavy black hair',
    eyeDescription: 'Dark brown',
    tattoos: 'None',
    scars: 'None',
    birthmarks: 'Small brown birthmark on neck',
    distinguishingMarks: 'Carries blue asthma inhaler',
    reporterName: 'Padma Naidu',
    reporterPhone: '+91-90000-66666',
    reporterEmail: 'padma.demo@resqnet.org',
    disasterId: 'dis-godavari-flood',
    additionalInfo: 'Last seen near community bus stop.',
    status: 'Under verification',
    createdBy: 'demo-volunteer-1',
    createdAt: '2026-12-06T07:45:00Z',
    updatedAt: '2026-12-06T12:15:00Z',
    coordinates: { x: 58, y: 42 },
    isDemo: true
  }
];

export const DEMO_FOUND: FoundPersonReport[] = [
  {
    id: 'fp-1',
    caseId: 'CASE-FP-2026-2011',
    approximateName: 'Unidentified Adult Male',
    unidentified: true,
    approximateAge: 35,
    gender: 'Male',
    photo: '',
    photoConsent: false,
    currentLocation: 'Govt Arts College Relief Camp B, Rajahmundry',
    rescueLocation: 'Kovvur Ferry Embankment',
    foundDateTime: '2026-12-05T16:30',
    clothing: 'Blue checked shirt, dark trousers, black watch',
    distinguishingMarks: 'Trident tattoo on right forearm, eyebrow scar above left eye',
    condition: 'Shock / Disoriented',
    hospitalOrShelter: 'Relief Camp B — Medical Tent 2',
    responderInfo: 'NDRF Team Bravo / Volunteer Ananya',
    disasterId: 'dis-godavari-flood',
    status: 'Potential match',
    createdBy: 'demo-volunteer-1',
    createdAt: '2026-12-05T17:10:00Z',
    updatedAt: '2026-12-06T09:05:00Z',
    coordinates: { x: 55, y: 47 },
    isDemo: true
  },
  {
    id: 'fp-2',
    caseId: 'CASE-FP-2026-2012',
    approximateName: 'Rohan',
    unidentified: false,
    approximateAge: 11,
    gender: 'Male',
    photo: '',
    photoConsent: true,
    currentLocation: 'Rajahmundry Railway Relief Desk',
    rescueLocation: 'Rajahmundry Railway Colony',
    foundDateTime: '2026-12-06T10:00',
    clothing: 'Yellow t-shirt, navy shorts',
    distinguishingMarks: 'Has blue inhaler, small neck birthmark',
    condition: 'Stable',
    hospitalOrShelter: 'Child Welfare Desk — Camp A',
    responderInfo: 'Station Master & Volunteer Team',
    disasterId: 'dis-godavari-flood',
    status: 'Verified rescued',
    createdBy: 'demo-responder-1',
    createdAt: '2026-12-06T10:30:00Z',
    updatedAt: '2026-12-06T12:15:00Z',
    coordinates: { x: 59, y: 43 },
    isDemo: true
  }
];

export const DEMO_RESTRICTED: RestrictedRecoveryCase[] = [
  {
    id: 'rc-1',
    caseId: 'CASE-RC-2026-9001',
    approximateAgeRange: '65-72',
    approximateHeight: '153 cm',
    gender: 'Female',
    clothing: 'Maroon cotton saree with gold border',
    tattoos: 'None',
    scars: 'Small healed scar on left wrist',
    birthmarks: 'Mole on right cheek',
    distinguishingCharacteristics: 'Thick reading glasses recovered nearby; Telugu-speaking region',
    locationDiscovered: 'Dowleswaram Lower Canal Bank (Restricted Coordinates)',
    dateDiscovered: '2026-12-06',
    privatePhotoRef: 'restricted-recovery/demo-case-9001-encrypted.jpg',
    authorityHandling: 'District Forensic Medical Unit — Case Officer #14',
    verificationStatus: 'Confidential Match Flagged',
    disasterId: 'dis-godavari-flood',
    createdBy: 'demo-responder-1',
    createdAt: '2026-12-06T14:00:00Z',
    updatedAt: '2026-12-06T14:00:00Z',
    isDemo: true
  }
];

export const DEMO_LOST_ASSETS: AssetReport[] = [
  {
    id: 'la-1',
    caseId: 'CASE-LA-2026-3001',
    direction: 'lost',
    category: 'Motorcycles',
    title: 'Honda Shine 125cc — Black/Red',
    registrationNumber: 'AP09XY4821',
    manufacturer: 'Honda',
    model: 'CB Shine 125',
    color: 'Black with red stripes',
    vehicleType: 'Two-Wheeler Motorcycle',
    photos: [],
    location: 'Kovvur Ferry Parking Shed',
    dateEvent: '2026-12-05',
    description: 'Left parked before flood surge. Has RESQ sticker on front mudguard.',
    disasterId: 'dis-godavari-flood',
    privateContact: '+91-90000-11111',
    status: 'Potential match',
    createdBy: 'demo-public-1',
    createdAt: '2026-12-05T13:00:00Z',
    updatedAt: '2026-12-06T08:00:00Z',
    coordinates: { x: 51, y: 48 },
    isDemo: true
  },
  {
    id: 'la-2',
    caseId: 'CASE-LA-2026-3002',
    direction: 'lost',
    category: 'Documents',
    title: 'Waterproof Folder with Passports & Land Deeds',
    photos: [],
    location: 'Dowleswaram Bus Stand',
    dateEvent: '2026-12-05',
    description: 'Blue zip pouch containing family ID folder and property papers.',
    disasterId: 'dis-godavari-flood',
    status: 'Open',
    createdBy: 'demo-public-1',
    createdAt: '2026-12-05T15:00:00Z',
    updatedAt: '2026-12-05T15:00:00Z',
    coordinates: { x: 63, y: 55 },
    isDemo: true
  }
];

export const DEMO_FOUND_ASSETS: AssetReport[] = [
  {
    id: 'fa-1',
    caseId: 'CASE-FA-2026-4001',
    direction: 'found',
    category: 'Motorcycles',
    title: 'Recovered Black Honda Motorcycle',
    registrationNumber: 'AP09 XY 4821',
    manufacturer: 'Honda',
    model: 'Shine 125',
    color: 'Black/Red',
    vehicleType: 'Two-Wheeler Motorcycle',
    photos: [],
    location: 'Kovvur Checkpost Recovery Yard',
    dateEvent: '2026-12-06',
    description: 'Recovered from flood silt near ferry road; front mudguard has sticker; key missing.',
    disasterId: 'dis-godavari-flood',
    status: 'Potential match',
    createdBy: 'demo-volunteer-1',
    createdAt: '2026-12-06T08:00:00Z',
    updatedAt: '2026-12-06T08:00:00Z',
    coordinates: { x: 53, y: 49 },
    isDemo: true
  }
];

export const DEMO_MATCHES: MatchCandidate[] = [
  {
    id: 'm-1',
    matchType: 'missing-found',
    sourceId: 'mp-1',
    sourceCaseId: 'CASE-MP-2026-1041',
    sourceLabel: 'Arjun Rao',
    targetId: 'fp-1',
    targetCaseId: 'CASE-FP-2026-2011',
    targetLabel: 'Unidentified (Relief Camp B — Medical Tent 2)',
    score: 88,
    band: 'Strong candidate',
    matchingCharacteristics: [
      'Approximate age (34 vs ~35)',
      'Gender (Male)',
      'Same disaster zone & location proximity',
      'Clothing description overlap',
      'Distinguishing physical marks'
    ],
    differences: [],
    restricted: false,
    status: 'Pending Review',
    createdAt: '2026-12-06T09:10:00Z',
    isDemo: true
  },
  {
    id: 'm-2',
    matchType: 'asset-asset',
    sourceId: 'la-1',
    sourceCaseId: 'CASE-LA-2026-3001',
    sourceLabel: 'Honda Shine 125cc — Black/Red (AP09XY4821)',
    targetId: 'fa-1',
    targetCaseId: 'CASE-FA-2026-4001',
    targetLabel: 'Recovered Black Honda Motorcycle (AP09 XY 4821)',
    score: 96,
    band: 'Very strong candidate',
    matchingCharacteristics: [
      'Category (Motorcycles)',
      'Exact registration number (AP09XY4821)',
      'Make, model, colour & identifying details',
      'Location proximity'
    ],
    differences: [],
    restricted: false,
    status: 'Pending Review',
    createdAt: '2026-12-06T08:15:00Z',
    isDemo: true
  },
  {
    id: 'm-3',
    matchType: 'missing-restricted',
    sourceId: 'mp-2',
    sourceCaseId: 'CASE-MP-2026-1042',
    sourceLabel: 'Lakshmi Devi',
    targetId: 'rc-1',
    targetCaseId: 'CASE-RC-2026-9001',
    targetLabel: 'Restricted Recovery (District Forensic Medical Unit — Case Officer #14)',
    score: 86,
    band: 'Strong candidate',
    matchingCharacteristics: [
      'Age range (65-72)',
      'Gender (Female)',
      'Disaster & discovery corridor',
      'Clothing descriptors',
      'Physical marks (non-biometric text match)'
    ],
    differences: [],
    restricted: true,
    status: 'Pending Review',
    createdAt: '2026-12-06T14:15:00Z',
    isDemo: true
  }
];

export const DEMO_VOLUNTEERS: VolunteerProfile[] = [
  {
    uid: 'demo-volunteer-1',
    name: 'Ananya Reddy',
    skills: ['First Aid', 'Telugu & Hindi Translation', 'Shelter Intake'],
    location: 'Kovvur Relief Sector',
    availability: 'Immediate',
    verified: true,
    isDemo: true
  },
  {
    uid: 'demo-vol-2',
    name: 'Karthikeya Varma',
    skills: ['Boat Logistics', 'Vehicle Recovery Tagging'],
    location: 'Rajahmundry Camp B',
    availability: 'On-Call',
    verified: true,
    isDemo: true
  }
];

export const DEMO_TASKS: ResponseTask[] = [
  {
    id: 'task-1',
    title: 'Verify identity of Unidentified Adult Male at Relief Camp B against CASE-MP-2026-1041',
    type: 'Visit shelter',
    location: 'Govt Arts College Relief Camp B',
    relatedCaseId: 'CASE-MP-2026-1041',
    assignedTo: 'demo-volunteer-1',
    assignedName: 'Ananya Reddy (Volunteer)',
    priority: 'Critical',
    status: 'In Progress',
    createdAt: '2026-12-06T09:20:00Z',
    isDemo: true
  },
  {
    id: 'task-2',
    title: 'Assist child reunification verification for CASE-MP-2026-1043',
    type: 'Assist reunification',
    location: 'Rajahmundry Railway Relief Desk',
    relatedCaseId: 'CASE-MP-2026-1043',
    assignedTo: 'demo-responder-1',
    assignedName: 'Capt. Vikram Nair (NDRF Responder)',
    priority: 'High',
    status: 'Assigned',
    createdAt: '2026-12-06T11:00:00Z',
    isDemo: true
  }
];

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    userId: 'demo-public-1',
    title: 'Potential Match Found (88%)',
    message:
      'A rescued individual at Relief Camp B matches attributes in Missing Report CASE-MP-2026-1041. Pending responder verification.',
    caseId: 'CASE-MP-2026-1041',
    route: '/matching',
    type: 'match',
    read: false,
    createdAt: '2026-12-06T09:12:00Z',
    isDemo: true
  },
  {
    id: 'notif-2',
    userId: 'demo-public-1',
    title: 'Possible Vehicle Match (96%)',
    message: 'Recovered motorcycle in Kovvur matches registration AP09XY4821 (CASE-LA-2026-3001).',
    caseId: 'CASE-LA-2026-3001',
    route: '/assets',
    type: 'match',
    read: false,
    createdAt: '2026-12-06T08:16:00Z',
    isDemo: true
  },
  {
    id: 'notif-3',
    userId: 'RESPONDERS',
    title: 'Confidential Restricted Match Alert',
    message:
      'Authorized review required between CASE-MP-2026-1042 and restricted recovery record CASE-RC-2026-9001.',
    caseId: 'CASE-RC-2026-9001',
    route: '/restricted-recovery',
    type: 'restricted',
    read: false,
    createdAt: '2026-12-06T14:16:00Z',
    isDemo: true
  },
  {
    id: 'notif-4',
    userId: 'ALL',
    title: 'Emergency Advisory: Godavari Basin',
    message: 'DEMO ADVISORY: Relief Camps A & B are fully operational with medical intake desks.',
    route: '/disasters',
    type: 'emergency',
    read: true,
    createdAt: '2026-12-05T18:00:00Z',
    isDemo: true
  }
];

export const DEMO_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    actorId: 'demo-responder-1',
    actorEmail: 'responder.demo@resqnet.org',
    action: 'CREATE_RESTRICTED_CASE',
    targetId: 'CASE-RC-2026-9001',
    timestamp: '2026-12-06T14:00:00Z',
    isDemo: true
  }
];
