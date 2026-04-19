/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Specialty, Doctor } from '../types';

export const SPECIALTIES: Specialty[] = [
  { id: '1', name: 'Cardiology', icon: 'HeartPulse', description: 'Heart and blood vessel specialists' },
  { id: '2', name: 'Dermatology', icon: 'Dna', description: 'Skin, hair, and nail experts' },
  { id: '3', name: 'Pediatrics', icon: 'Baby', description: 'Care for infants, children, and adolescents' },
  { id: '4', name: 'Neurology', icon: 'Activity', description: 'Brain and nervous system specialists' },
  { id: '5', name: 'Orthopedics', icon: 'Bones', description: 'Bone and joint specialists' },
  { id: '6', name: 'Psychiatry', icon: 'Brain', description: 'Mental health and emotional well-being' },
  { id: '7', name: 'Ophthalmology', icon: 'Eye', description: 'Eye and vision care' },
  { id: '8', name: 'Dentistry', icon: 'Stethoscope', description: 'Oral health and dental care' },
];

export const DOCTORS: Doctor[] = [
  {
    id: 'd1',
    name: 'Dr. Sarah Mitchell',
    specialtyId: '1',
    rating: 4.9,
    reviews: 124,
    experience: 12,
    price: 150,
    image: 'https://picsum.photos/seed/doc1/400/400',
    availability: ['9:00 AM', '11:00 AM', '2:00 PM'],
    gender: 'female',
    travelTime: '12 min',
    skills: ['Interventional Cardiology', 'Cardiac Imaging', 'Hypertension Management'],
    bio: 'Board-certified cardiologist with over 12 years of experience in interventional cardiology. Passionate about preventative heart health and patient education.',
    reviewsDetailed: [
      { id: 'r1', patientName: 'John D.', rating: 5, comment: 'Dr. Mitchell was incredibly thorough and explained everything clearly.', date: '2026-04-10' },
      { id: 'r2', patientName: 'Amy L.', rating: 4, comment: 'Very professional, though the wait was a bit long.', date: '2026-03-25' }
    ],
    isOnline: true
  },
  {
    id: 'd2',
    name: 'Dr. James Wilson',
    specialtyId: '1',
    rating: 4.8,
    reviews: 89,
    experience: 15,
    price: 180,
    image: 'https://picsum.photos/seed/doc2/400/400',
    availability: ['10:00 AM', '1:00 PM', '4:00 PM'],
    gender: 'male',
    travelTime: '18 min',
    skills: ['Preventative Cardiology', 'Advanced Imaging', 'Heart Failure'],
    bio: 'Specializing in preventative heart care and advanced cardiac imaging. Dedicated to providing personalized care plans for heart wellness.',
    reviewsDetailed: [
      { id: 'r3', patientName: 'Robert K.', rating: 5, comment: 'Highly recommend for heart checkups.', date: '2026-04-15' }
    ],
    isOnline: true
  },
  {
    id: 'd3',
    name: 'Dr. Elena Rodriguez',
    specialtyId: '2',
    rating: 4.9,
    reviews: 210,
    experience: 8,
    price: 120,
    image: 'https://picsum.photos/seed/doc3/400/400',
    availability: ['9:30 AM', '12:00 PM', '3:30 PM'],
    gender: 'female',
    travelTime: '15 min',
    skills: ['Clinical Dermatology', 'Aesthetic Skin', 'Dermatopathology'],
    bio: 'Expert in clinical dermatology and aesthetic skin treatments. Focused on evidence-based skin care and patient comfort.',
    reviewsDetailed: [
      { id: 'r4', patientName: 'Sophie T.', rating: 5, comment: 'My skin has never looked better. Great advice!', date: '2026-04-12' },
      { id: 'r5', patientName: 'Mark R.', rating: 5, comment: 'Very helpful and friendly staff as well.', date: '2026-04-01' }
    ],
    isOnline: true
  },
  {
    id: 'd_dm_male',
    name: 'Dr. David Miller',
    specialtyId: '2',
    rating: 4.7,
    reviews: 145,
    experience: 11,
    price: 135,
    image: 'https://picsum.photos/seed/doc_dm/400/400',
    availability: ['10:00 AM', '2:00 PM', '4:30 PM'],
    gender: 'male',
    travelTime: '22 min',
    skills: ['Mohs Surgery', 'Skin Cancer Screening', 'Acne Treatment'],
    bio: 'Renowned dermatologist specializing in skin cancer detection and surgical dermatology. Over a decade of excellence in dermatological care.',
    reviewsDetailed: [
      { id: 'r_dm1', patientName: 'Chris P.', rating: 5, comment: 'Very professional and knowledgeable.', date: '2026-04-05' }
    ],
    isOnline: true
  },
  {
    id: 'd4',
    name: 'Dr. Michael Chen',
    specialtyId: '3',
    rating: 5.0,
    reviews: 342,
    experience: 20,
    price: 100,
    image: 'https://picsum.photos/seed/doc4/400/400',
    availability: ['8:00 AM', '10:30 AM', '1:30 PM'],
    gender: 'male',
    travelTime: '10 min',
    skills: ['Holistic Care', 'Wellness', 'Vaccinations'],
    bio: 'Dedicated pediatrician focused on holistic child development and wellness. Committed to the highest standards of pediatric excellence.',
    reviewsDetailed: [
      { id: 'r6', patientName: 'Laura B.', rating: 5, comment: 'The best pediatrician we have ever had.', date: '2026-04-18' }
    ],
    isOnline: true
  },
  {
    id: 'd_pb_female',
    name: 'Dr. Patricia Banks',
    specialtyId: '3',
    rating: 4.8,
    reviews: 156,
    experience: 14,
    price: 110,
    image: 'https://picsum.photos/seed/doc_pb/400/400',
    availability: ['9:00 AM', '1:00 PM', '3:00 PM'],
    gender: 'female',
    travelTime: '14 min',
    skills: ['Newborn Care', 'Adolescent Medicine', 'Allergy'],
    bio: 'Experienced pediatrician with a focus on newborn health and adolescent medicine. Building strong relationships with families since 2012.',
    reviewsDetailed: [
      { id: 'r_pb1', patientName: 'Sarah J.', rating: 5, comment: 'Great with kids!', date: '2026-04-10' }
    ],
    isOnline: true
  },
  {
    id: 'd5',
    name: 'Dr. Emily Brooks',
    specialtyId: '4',
    rating: 4.7,
    reviews: 75,
    experience: 10,
    price: 200,
    image: 'https://picsum.photos/seed/doc5/400/400',
    availability: ['11:00 AM', '2:00 PM', '5:00 PM'],
    gender: 'female',
    travelTime: '25 min',
    skills: ['Sleep Disorders', 'Migraine', 'Epilepsy'],
    bio: 'Neurologist specialized in sleep disorders and migraine management. Focused on improving quality of life through advanced neurological solutions.',
    reviewsDetailed: [
      { id: 'r7', patientName: 'Gary N.', rating: 4, comment: 'Helped me get my sleep back on track.', date: '2026-03-30' }
    ],
    isOnline: true
  },
];
