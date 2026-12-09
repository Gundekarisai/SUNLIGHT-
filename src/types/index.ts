export type UserRole = 'public' | 'volunteer' | 'responder' | 'admin';
export type Language = 'en' | 'te' | 'hi';

export type CaseStatus =
  | 'Missing'
  | 'Potential match'
  | 'Under verification'
  | 'Located'
  | 'Reunited'
  | 'Closed';

export type AssetCategory =
  | 'Motorcycles'
  | 'Cars'
  | 'Bicycles'
  | 'Pets'
  | 'Documents'
  | 'Bags'
  | 'Electronics'
  | 'Jewellery'
  | 'Other belongings';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  verified: boolean;
  organization?: string;
  phone?: string;
  location?: string;
  language?: Language;
  createdAt: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface DisasterEvent {
  id: string;
  name: string;
  category:
    | 'Flood'
    | 'Earthquake'
    | 'Cyclone'
    | 'Landslide'
    | 'Tsunami'
    | 'Building Collapse'
    | 'Fire'
    | 'Major Accident'
    | 'Other';
  description: string;
  affectedLocations: string[];
  startDate: string;
  status: 'Active' | 'Monitoring' | 'Contained';
  emergencyInstructions: string;
  organization: string;
  coordinates: { x: number; y: number };
  isDemo?: boolean;
}

export interface MissingPersonReport {
  id: string;
  caseId: string;
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  height: string;
  weight?: string;
  photos: string[];
  lastKnownLocation: string;
  dateLastSeen: string;
  clothingDescription: string;
  hairDescription: string;
  eyeDescription: string;
  tattoos: string;
  scars: string;
  birthmarks: string;
  distinguishingMarks: string;
  reporterName: string;
  reporterPhone?: string;
  reporterEmail?: string;
  disasterId: string;
  additionalInfo: string;
  status: CaseStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  coordinates?: { x: number; y: number };
  isDemo?: boolean;
}

export interface FoundPersonReport {
  id: string;
  caseId: string;
  approximateName: string;
  unidentified: boolean;
  approximateAge: number;
  gender: 'Male' | 'Female' | 'Other' | 'Unknown';
  photo: string;
  photoConsent: boolean;
  currentLocation: string;
  rescueLocation: string;
  foundDateTime: string;
  clothing: string;
  distinguishingMarks: string;
  condition: 'Stable' | 'Injured - Minor' | 'Critical Care' | 'Shock / Disoriented';
  hospitalOrShelter: string;
  responderInfo: string;
  disasterId: string;
  status: 'Pending verification' | 'Verified rescued' | 'Potential match' | 'Reunited';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  coordinates?: { x: number; y: number };
  isDemo?: boolean;
}

export interface RestrictedRecoveryCase {
  id: string;
  caseId: string;
  approximateAgeRange: string;
  approximateHeight: string;
  gender: 'Male' | 'Female' | 'Unknown';
  clothing: string;
  tattoos: string;
  scars: string;
  birthmarks: string;
  distinguishingCharacteristics: string;
  locationDiscovered: string;
  dateDiscovered: string;
  privatePhotoRef: string;
  authorityHandling: string;
  verificationStatus:
    | 'Pending Forensic Review'
    | 'Confidential Match Flagged'
    | 'Official Notification Initiated'
    | 'Closed';
  disasterId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface AssetReport {
  id: string;
  caseId: string;
  direction: 'lost' | 'found';
  category: AssetCategory;
  title: string;
  registrationNumber?: string;
  manufacturer?: string;
  model?: string;
  color?: string;
  vehicleType?: string;
  photos: string[];
  location: string;
  dateEvent: string;
  description: string;
  disasterId: string;
  privateContact?: string;
  status: 'Open' | 'Potential match' | 'Recovered' | 'Returned';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  coordinates?: { x: number; y: number };
  isDemo?: boolean;
}

export interface MatchCandidate {
  id: string;
  matchType: 'missing-found' | 'missing-restricted' | 'asset-asset';
  sourceId: string;
  sourceCaseId: string;
  sourceLabel: string;
  targetId: string;
  targetCaseId: string;
  targetLabel: string;
  score: number;
  band: 'Very strong candidate' | 'Strong candidate' | 'Possible candidate' | 'Low similarity';
  matchingCharacteristics: string[];
  differences: string[];
  restricted: boolean;
  status: 'Pending Review' | 'Under verification' | 'Confirmed Reunification' | 'Dismissed';
  createdAt: string;
  isDemo?: boolean;
}

export interface VolunteerProfile {
  uid: string;
  name: string;
  skills: string[];
  location: string;
  availability: 'Immediate' | 'Weekends' | 'On-Call';
  verified: boolean;
  isDemo?: boolean;
}

export interface ResponseTask {
  id: string;
  title: string;
  type: 'Verify report' | 'Visit shelter' | 'Check rescue center' | 'Update case' | 'Assist reunification';
  location: string;
  relatedCaseId?: string;
  assignedTo: string;
  assignedName: string;
  priority: 'Critical' | 'High' | 'Normal';
  status: 'Assigned' | 'In Progress' | 'Completed';
  createdAt: string;
  isDemo?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  caseId?: string;
  route: string;
  type: 'match' | 'status' | 'emergency' | 'restricted' | 'task';
  read: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetId: string;
  timestamp: string;
  isDemo?: boolean;
}
