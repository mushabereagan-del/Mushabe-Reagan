/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Specialty = {
  id: string;
  name: string;
  icon: string;
  description: string;
};

export type Review = {
  id: string;
  patientName: string;
  rating: number;
  comment: string;
  date: string;
};

export type Doctor = {
  id: string;
  name: string;
  specialtyId: string;
  rating: number;
  reviews: number;
  experience: number;
  price: number;
  image: string;
  availability: string[];
  bio: string;
  skills?: string[];
  gender: 'male' | 'female';
  travelTime?: string; // e.g. "15 min"
  reviewsDetailed?: Review[];
  isOnline: boolean;
};

export type AppointmentType = 'online' | 'physical';

export type ChatMessage = {
  id: string;
  sender: 'patient' | 'doctor';
  text: string;
  timestamp: number;
};

export type Clerkship = {
  bioData: {
    name: string;
    age: number;
    gender: string;
    occupation: string;
    address: string;
    contact: string;
  };
  history: {
    pc: string; // Presenting Complaint
    hpc: string; // History of Presenting Complaint
    medicalSurgicalHx: string;
    famSocialHx: string;
  };
  vitals: {
    bp: string;
    spo2: string;
    rr: string;
    pr: string;
    temp: string;
  };
  physicalExamination: string;
};

export type Appointment = {
  id: string;
  doctorId: string;
  specialtyId: string;
  patientLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  consultationTarget: 'self' | 'other';
  symptoms?: string[];
  bodyPart?: string;
  duration?: string;
  type: AppointmentType;
  status: 'pending' | 'confirmed' | 'cancelled';
  detailedStatus?: string;
  trackingHistory?: { status: string; timestamp: number }[];
  paymentStatus: 'unpaid' | 'paid';
  clerkship?: Clerkship;
  timestamp: number;
};

export type UserProfile = {
  id: string;
  name: string;
  mobile: string;
  email: string;
  gender: 'male' | 'female' | 'other';
  nationality: string;
  avatar?: string;
};
