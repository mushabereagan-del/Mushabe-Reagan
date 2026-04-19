export type BodyPart = {
  id: string;
  name: string;
  icon: string;
  symptoms: string[];
};

export const BODY_PARTS: BodyPart[] = [
  {
    id: 'head',
    name: 'Head',
    icon: 'Brain',
    symptoms: ['Headache', 'Dizziness', 'Vision Problems', 'Earache', 'Fever']
  },
  {
    id: 'chest',
    name: 'Chest',
    icon: 'Heart',
    symptoms: ['Chest Pain', 'Shortness of Breath', 'Cough', 'Palpitations']
  },
  {
    id: 'stomach',
    name: 'Stomach',
    icon: 'Activity',
    symptoms: ['Stomach Ache', 'Nausea', 'Bloating', 'Indigestion']
  },
  {
    id: 'back',
    name: 'Back',
    icon: 'Move',
    symptoms: ['Back Pain', 'Stiffness', 'Muscle Spasm']
  },
  {
    id: 'limbs',
    name: 'Limbs',
    icon: 'Hand',
    symptoms: ['Joint Pain', 'Muscle Weakness', 'Numbness', 'Swelling']
  },
  {
    id: 'skin',
    name: 'Skin',
    icon: 'User',
    symptoms: ['Rash', 'Itching', 'Discoloration', 'Lump']
  }
];
