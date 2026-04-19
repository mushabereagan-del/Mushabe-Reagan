/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as Icons from 'lucide-react';
import { 
  Stethoscope,
  ChevronRight,
  ChevronLeft,
  Star,
  MapPin,
  Clock,
  Video,
  User,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Send,
  X,
  Loader2,
  Heart,
  Brain,
  Activity,
  Move,
  Hand,
  Search,
  Sparkles,
  Calendar,
  Home,
  UserRound,
  Users,
  ShieldCheck,
  PenLine,
  Trash2,
  Smartphone,
  Lock,
  Mail,
  ArrowRight,
  LogOut,
  Globe
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { BODY_PARTS, BodyPart } from './data/symptoms';

import { SPECIALTIES, DOCTORS } from './data/mock';
import { Specialty, Doctor, AppointmentType, Appointment, ChatMessage } from './types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Helper to get icon by name
const GetIcon = ({ name, className }: { name: string, className?: string }) => {
  const IconComponent = (Icons as any)[name] || Stethoscope;
  return <IconComponent className={className} />;
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authStep, setAuthStep] = useState<'login' | 'signup' | 'otp'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authData, setAuthData] = useState({ 
    name: '', 
    mobile: '', 
    email: '', 
    gender: 'male' as 'male' | 'female' | 'other',
    nationality: '',
    password: '',
    confirmPassword: ''
  });
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);

  const [step, setStep] = useState(0);
  const [consultationTarget, setConsultationTarget] = useState<'self' | 'other' | null>(null);
  const [selectedBodyPart, setSelectedBodyPart] = useState<BodyPart | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState<string>('');
  const [symptomDuration, setSymptomDuration] = useState<string>('1');
  const [durationUnit, setDurationUnit] = useState<'days' | 'weeks' | 'months'>('days');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<Specialty | null>(null);
  const [selectedSpecialty, setSelectedSpecialty] = useState<Specialty | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [appointmentType, setAppointmentType] = useState<AppointmentType>('online');
  const [location, setLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [viewingDoctor, setViewingDoctor] = useState<Doctor | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'history' | 'profile'>('home');
  const [view, setView] = useState<'booking' | 'appointments' | 'doctor-dashboard'>('booking');
  const [allDoctors, setAllDoctors] = useState<Doctor[]>(DOCTORS);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([
    {
      id: 'past-1',
      doctorId: DOCTORS[0].id,
      specialtyId: SPECIALTIES[0].id,
      type: 'online',
      status: 'confirmed',
      paymentStatus: 'paid',
      timestamp: Date.now() - 86400000 * 2, // 2 days ago
      consultationTarget: 'self',
      clerkship: {
        bioData: {
          name: 'John Doe',
          age: 32,
          gender: 'Male',
          occupation: 'Software Engineer',
          address: '123 Tech Lane, San Francisco, CA',
          contact: '+1 555-0199'
        },
        history: {
          pc: 'Recurrent chest tightness for 2 days',
          hpc: 'Patient reports episodes of sharp chest pain lasting 5-10 minutes, exacerbated by physical exertion.',
          medicalSurgicalHx: 'Appendectomy (2018), Mild Asthma',
          famSocialHx: 'Father has HTN. Non-smoker, occasional alcohol.'
        },
        vitals: {
          bp: '128/84',
          spo2: '98%',
          rr: '18 bpm',
          pr: '76 bpm',
          temp: '36.8°C'
        },
        physicalExamination: 'Clear breath sounds. No cardiac murmurs. Abdomen soft, non-tender.'
      }
    },
    {
      id: 'past-2',
      doctorId: DOCTORS[2].id,
      specialtyId: SPECIALTIES[1].id,
      type: 'physical',
      status: 'confirmed',
      paymentStatus: 'paid',
      timestamp: Date.now() - 86400000 * 5, // 5 days ago
      consultationTarget: 'self',
      clerkship: {
        bioData: {
          name: 'John Doe',
          age: 32,
          gender: 'Male',
          occupation: 'Software Engineer',
          address: '123 Tech Lane, San Francisco, CA',
          contact: '+1 555-0199'
        },
        history: {
          pc: 'Bilateral hand rash and itching',
          hpc: 'Sudden onset of erythematous patches 3 days ago after using a new detergent.',
          medicalSurgicalHx: 'No significant surgical history.',
          famSocialHx: 'No family history of skin disorders.'
        },
        vitals: {
          bp: '120/80',
          spo2: '99%',
          rr: '16 bpm',
          pr: '72 bpm',
          temp: '36.6°C'
        },
        physicalExamination: 'Erythematous scaly patches on volar surfaces of both hands.'
      }
    }
  ]);
  const [selectedHistoryAppointment, setSelectedHistoryAppointment] = useState<Appointment | null>(null);
  const [showClerkship, setShowClerkship] = useState(false);
  const [notifications, setNotifications] = useState<{ id: string; text: string }[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatOpen]);

  const calculatePasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length > 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    setPasswordStrength(score);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedDoctor || isSending) return;

    const userMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender: 'patient',
      text: chatInput,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsSending(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [{ text: `You are ${selectedDoctor.name}, a ${selectedSpecialty?.name || 'medical specialist'}. 
            Bio: ${selectedDoctor.bio}. 
            A patient has booked an appointment with you and is asking a follow-up question. 
            Respond professionally, concisely, and helpfully as the doctor. 
            Keep it medical and empathetic. 
            
            Current chat history:
            ${messages.map(m => `${m.sender === 'patient' ? 'Patient' : 'Doctor'}: ${m.text}`).join('\n')}
            Patient: ${chatInput}` }]
          }
        ],
        config: {
          temperature: 0.7,
        }
      });

      const doctorMessage: ChatMessage = {
        id: Math.random().toString(36).substr(2, 9),
        sender: 'doctor',
        text: response.text || "I'm reviewing your file. Please hang on a moment.",
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, doctorMessage]);
    } catch (error) {
      console.error("Chat Error:", error);
      const errorMessage: ChatMessage = {
        id: 'err',
        sender: 'doctor',
        text: "Communication lines are experiencing high latency. I will get back to you shortly.",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  const filteredDoctors = useMemo(() => {
    if (!selectedSpecialty) return [];
    const base = allDoctors.filter(d => d.specialtyId === selectedSpecialty.id && (view === 'doctor-dashboard' ? true : d.isOnline));
    const males = base.filter(d => d.gender === 'male');
    const females = base.filter(d => d.gender === 'female');
    const final: Doctor[] = [];
    if (males.length > 0) final.push(males[0]);
    if (females.length > 0) final.push(females[0]);
    return final;
  }, [selectedSpecialty, allDoctors, view]);

  const analyzeSymptoms = async () => {
    const symptomText = [
      ...selectedSymptoms,
      customSymptom
    ].filter(Boolean).join(', ');
    
    if (!symptomText) return;

    setIsAnalyzing(true);
    setStep(2); // Move to analysis step

    try {
      const prompt = `Based on the following patient symptoms, suggest the most appropriate medical specialty from this list: ${SPECIALTIES.map(s => s.name).join(', ')}.
      Symptoms: ${symptomText}
      Body Part: ${selectedBodyPart?.name || 'N/A'}
      Duration: ${symptomDuration} ${durationUnit}
      
      Return ONLY the name of the specialty. If unsure, return "General Practitioner".`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      const suggestedName = result.text?.trim() || "General Practitioner";
      const specialty = SPECIALTIES.find(s => s.name.toLowerCase().includes(suggestedName.toLowerCase())) || SPECIALTIES[0];
      
      setAiSuggestion(specialty);
      setSelectedSpecialty(specialty);
      
      // Artificial delay for effect
      setTimeout(() => {
        setIsAnalyzing(false);
      }, 2000);
    } catch (error) {
      console.error("AI Analysis Error:", error);
      setAiSuggestion(SPECIALTIES[0]);
      setSelectedSpecialty(SPECIALTIES[0]);
      setIsAnalyzing(false);
    }
  };

  const handleSelectSpecialty = (s: Specialty) => {
    setSelectedSpecialty(s);
    setStep(2);
  };

  const handleSelectDoctor = (d: Doctor) => {
    setSelectedDoctor(d);
    setStep(4);
  };

  const toggleSymptom = (s: string) => {
    if (selectedSymptoms.includes(s)) {
      setSelectedSymptoms(selectedSymptoms.filter(item => item !== s));
    } else if (selectedSymptoms.length < 3) {
      setSelectedSymptoms([...selectedSymptoms, s]);
    }
  };

  const DurationInput = () => (
    <div className="flex gap-2">
      <div className="flex-1 flex border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
        <input
          type="number"
          min="1"
          value={symptomDuration}
          onChange={(e) => setSymptomDuration(e.target.value)}
          className="w-12 px-2 py-1.5 font-bold text-center outline-none border-r border-zinc-200 text-sm"
        />
        <select
          value={durationUnit}
          onChange={(e) => setDurationUnit(e.target.value as any)}
          className="flex-1 px-2 py-1.5 font-bold bg-white outline-none appearance-none text-xs"
        >
          <option value="days">Days</option>
          <option value="weeks">Weeks</option>
          <option value="months">Months</option>
        </select>
      </div>
    </div>
  );

  const handleGetLocation = () => {
    setIsLocating(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: "Current Location (Detecting address...)"
          });
          setIsLocating(false);
        },
        (error) => {
          console.error("Error getting location", error);
          setIsLocating(false);
        }
      );
    } else {
      setIsLocating(false);
    }
  };

  const handlePayment = () => {
    if (!selectedDoctor || !selectedSpecialty) return;
    
    const newAppointment: Appointment = {
      id: Math.random().toString(36).substr(2, 9),
      doctorId: selectedDoctor.id,
      specialtyId: selectedSpecialty.id,
      patientLocation: location || undefined,
      consultationTarget: consultationTarget || 'self',
      symptoms: [...selectedSymptoms, customSymptom].filter(Boolean) as string[],
      bodyPart: selectedBodyPart?.name,
      duration: `${symptomDuration} ${durationUnit}`,
      type: appointmentType,
      status: 'confirmed',
      detailedStatus: 'Unit Assigned',
      trackingHistory: [{ status: 'Unit Assigned', timestamp: Date.now() }],
      paymentStatus: 'paid',
      timestamp: Date.now()
    };
    
    setAppointment(newAppointment);
    setAllAppointments(prev => [newAppointment, ...prev]);
    setStep(5);

    // Simulate Status Updates
    const statusSequence = appointmentType === 'physical' 
      ? ['Doctor is on the way', 'Doctor has arrived', 'Consultation started']
      : ['Specialist Notified', 'Room Initialized', 'Consultation started'];

    statusSequence.forEach((status, index) => {
      setTimeout(() => {
        setAllAppointments(prev => prev.map(apt => 
          apt.id === newAppointment.id 
          ? { 
              ...apt, 
              detailedStatus: status,
              trackingHistory: [...(apt.trackingHistory || []), { status, timestamp: Date.now() }] 
            } 
          : apt
        ));

        if (status === 'Consultation started') {
          setMessages(prev => [...prev, {
            id: 'start-msg',
            sender: 'doctor',
            text: "I have joined the session. We can begin whenever you are ready.",
            timestamp: Date.now()
          }]);
        }

        // Add Notification
        const notifId = Math.random().toString(36).substr(2, 5);
        setNotifications(prev => [{ id: notifId, text: `Update: ${status}` }, ...prev]);
        setTimeout(() => {
          setNotifications(prev => prev.filter(n => n.id !== notifId));
        }, 5000);

      }, (index + 1) * 15000); // Update every 15 seconds
    });
  };

  const goBack = () => {
    if (activeTab !== 'home') {
      setActiveTab('home');
      return;
    }
    
    if (view === 'doctor-dashboard' || view === 'appointments') {
      setView('booking');
      return;
    }

    if (step > 0) {
      setStep(step - 1);
    }
  };

  const updateAppointmentStatus = (id: string, status: Appointment['status']) => {
    setAllAppointments(prev => prev.map(apt => 
      apt.id === id ? { ...apt, status } : apt
    ));
    
    const statusText = status === 'confirmed' ? 'Consultation Accepted' : 'Session Cancelled';
    const notifId = Math.random().toString(36).substr(2, 9);
    setNotifications(prev => [{ id: notifId, text: `${statusText} for #${id.slice(-4)}` }, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    }, 5000);
  };

  const reset = () => {
    setView('booking');
    setStep(0);
    setConsultationTarget(null);
    setSelectedBodyPart(null);
    setSelectedSymptoms([]);
    setCustomSymptom('');
    setSymptomDuration('1');
    setDurationUnit('days');
    setAiSuggestion(null);
    setSelectedSpecialty(null);
    setSelectedDoctor(null);
    setLocation(null);
    setAppointment(null);
  };

  const currentApt = useMemo(() => {
    if (!appointment) return null;
    return allAppointments.find(a => a.id === appointment.id) || appointment;
  }, [allAppointments, appointment]);

  const toggleDoctorStatus = (doctorId: string) => {
    setAllDoctors(prev => prev.map(d => 
      d.id === doctorId ? { ...d, isOnline: !d.isOnline } : d
    ));
    
    // Notify if status changes
    const doc = allDoctors.find(d => d.id === doctorId);
    if (doc) {
      const notifId = Math.random().toString(36).substr(2, 5);
      setNotifications(prev => [{ id: notifId, text: `${doc.name} is now ${!doc.isOnline ? 'ONLINE' : 'OFFLINE'}` }, ...prev]);
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== notifId));
      }, 5000);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col font-sans">
      <AnimatePresence mode="wait">
        {!isAuthenticated ? (
          <motion.div 
            key="auth-flow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-white flex flex-col items-center justify-center p-6 sm:p-12 overflow-y-auto"
          >
            <div className="w-full max-w-md space-y-8 py-10">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto text-primary mb-6">
                  <Stethoscope className="w-8 h-8" />
                </div>
                <h1 className="text-4xl font-black tracking-tight text-zinc-900">MedPulse</h1>
                <p className="text-zinc-500 font-medium text-xs tracking-widest uppercase">
                  {authStep === 'login' ? 'Secure Clinical Access' : authStep === 'signup' ? 'Join the Network' : 'Verification Required'}
                </p>
              </div>

              <div className="bento-card !p-8 shadow-2xl space-y-6 bg-white border border-zinc-100">
                {authStep === 'otp' ? (
                  <div className="space-y-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-50 text-green-500 rounded-xl flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-bold tracking-tight text-zinc-900">Verify Identity</h2>
                      <p className="text-xs text-zinc-500 mt-1">Enter the code sent to {authData.mobile || 'your mobile'}</p>
                    </div>

                    <div className="flex gap-2 justify-center">
                      {otpValues.map((val, idx) => (
                        <input
                          key={idx}
                          id={`otp-${idx}`}
                          type="text"
                          maxLength={1}
                          value={val}
                          onChange={(e) => {
                            const newVals = [...otpValues];
                            newVals[idx] = e.target.value;
                            setOtpValues(newVals);
                            if (e.target.value && idx < 5) {
                              document.getElementById(`otp-${idx + 1}`)?.focus();
                            }
                          }}
                          className="w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-black border-2 border-zinc-100 rounded-xl focus:border-primary focus:ring-0 transition-all bg-zinc-50"
                        />
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        setAuthLoading(true);
                        setTimeout(() => {
                          setAuthLoading(false);
                          setIsAuthenticated(true);
                        }, 1500);
                      }}
                      disabled={authLoading}
                      className="w-full bento-button-primary flex items-center justify-center gap-2 !py-4 shadow-xl shadow-primary/20"
                    >
                      {authLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Portal Access'}
                    </button>

                    <button 
                      onClick={() => setAuthStep('login')}
                      className="w-full text-xs font-bold text-zinc-400 uppercase tracking-widest hover:text-zinc-900 transition-colors"
                    >
                      Wait, incorrect details?
                    </button>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (authStep === 'signup') {
                        if (authData.password !== authData.confirmPassword) {
                          alert("Passwords do not match");
                          return;
                        }
                        if (passwordStrength < 3) {
                          alert("Please choose a stronger password");
                          return;
                        }
                      }
                      setAuthLoading(true);
                      setTimeout(() => {
                        setAuthLoading(false);
                        setAuthStep('otp');
                      }, 1500);
                    }}
                    className="space-y-4"
                  >
                    {authStep === 'signup' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="micro-label">Full Legal Name</label>
                          <div className="relative">
                            <Icons.User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="text"
                              placeholder="John Smith"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.name}
                              onChange={(e) => setAuthData({...authData, name: e.target.value})}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="micro-label">Gender Orientation</label>
                          <select 
                            className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 px-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer"
                            value={authData.gender}
                            onChange={(e) => setAuthData({...authData, gender: e.target.value as any})}
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <label className="micro-label">Country of Origin</label>
                          <div className="relative">
                            <Icons.Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="text"
                              placeholder="Uganda"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.nationality}
                              onChange={(e) => setAuthData({...authData, nationality: e.target.value})}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="micro-label">Email Address</label>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="email"
                              placeholder="john@example.com"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.email}
                              onChange={(e) => setAuthData({...authData, email: e.target.value})}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="micro-label">Mobile Number</label>
                          <div className="relative">
                            <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="tel"
                              placeholder="+256 000 000000"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.mobile}
                              onChange={(e) => setAuthData({...authData, mobile: e.target.value})}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {authStep === 'login' && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="micro-label">Email / Registered Number</label>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="text"
                              placeholder="john@example.com"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.email}
                              onChange={(e) => setAuthData({...authData, email: e.target.value})}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                       <div className="space-y-2">
                          <label className="micro-label">Access Password</label>
                          <div className="relative">
                            <Icons.Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input 
                              required
                              type="password"
                              placeholder="••••••••"
                              className="w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all"
                              value={authData.password}
                              onChange={(e) => {
                                setAuthData({...authData, password: e.target.value});
                                calculatePasswordStrength(e.target.value);
                              }}
                            />
                          </div>
                          {authStep === 'signup' && authData.password && (
                            <div className="flex gap-1 mt-2">
                              {[1, 2, 3, 4].map((s) => (
                                <div 
                                  key={s} 
                                  className={`h-1 flex-1 rounded-full transition-all ${
                                    s <= passwordStrength 
                                      ? passwordStrength <= 1 ? 'bg-red-400' : passwordStrength <= 2 ? 'bg-yellow-400' : 'bg-green-400'
                                      : 'bg-zinc-100'
                                  }`} 
                                />
                              ))}
                            </div>
                          )}
                       </div>

                       {authStep === 'signup' && (
                         <div className="space-y-2">
                            <label className="micro-label">Confirm Password</label>
                            <div className="relative">
                              <Icons.ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                              <input 
                                required
                                type="password"
                                placeholder="••••••••"
                                className={`w-full bg-zinc-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 transition-all ${
                                  authData.confirmPassword && authData.password !== authData.confirmPassword ? 'ring-2 ring-red-400' : 'focus:ring-primary/20'
                                }`}
                                value={authData.confirmPassword}
                                onChange={(e) => setAuthData({...authData, confirmPassword: e.target.value})}
                              />
                            </div>
                         </div>
                       )}
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full bento-button-primary flex items-center justify-center gap-2 !py-4 shadow-xl shadow-primary/20"
                    >
                      {authLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          {authStep === 'login' ? 'Authorize Link' : 'Generate Token'}
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="text-center pt-2">
                      <button 
                        type="button"
                        onClick={() => setAuthStep(authStep === 'login' ? 'signup' : 'login')}
                        className="text-[10px] font-black tracking-[0.2em] text-zinc-400 uppercase hover:text-primary transition-colors"
                      >
                        {authStep === 'login' ? 'Create New Account' : 'Back to Secure Login'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="text-center">
                <p className="text-[9px] text-zinc-300 font-bold uppercase tracking-[0.3em]">Encrypted End-to-End • MedPulse Protocol</p>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="app-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col flex-1"
          >
      {/* Toast Notifications */}
      <div className="fixed top-24 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map(n => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-primary text-white px-6 py-4 rounded-2xl bento-shadow border border-white/20 flex items-center gap-4 pointer-events-auto"
            >
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <Icons.Bell className="w-4 h-4" />
              </div>
              <p className="font-bold text-sm tracking-tight">{n.text}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {/* Sticky Header */}
      <header className="h-16 px-6 sm:px-12 flex items-center justify-between border-b border-zinc-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-4">
          {(step > 0 || activeTab !== 'home' || view !== 'booking') && (
            <button 
              onClick={goBack}
              className="p-2 hover:bg-zinc-100 rounded-lg transition-all"
            >
              <ChevronLeft className="w-5 h-5 text-zinc-900" />
            </button>
          )}
          <div className="flex items-center gap-3 cursor-pointer" onClick={reset}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-lg transition-colors ${activeTab === 'home' && view === 'booking' ? 'bg-primary shadow-primary/20' : 'bg-zinc-100'}`}>
              <Stethoscope className={`${activeTab === 'home' && view === 'booking' ? 'text-white' : 'text-zinc-400'} w-5 h-5`} />
            </div>
            <span className="font-bold text-xl tracking-tighter text-zinc-900">MedPulse</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           <button 
            onClick={() => setView('doctor-dashboard')}
            className={`hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl border transition-all font-bold text-xs uppercase tracking-widest ${
              view === 'doctor-dashboard' ? 'bg-primary text-white border-primary shadow-lg shadow-primary/10' : 'bg-transparent border-zinc-100 text-zinc-500 hover:border-primary/30'
            }`}
           >
             <Icons.ShieldCheck className="w-4 h-4" />
             Portal
           </button>
           <div className="hidden sm:flex flex-col items-end mr-4">
             <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-1">Network</span>
             <div className="flex items-center gap-1.5">
               <span className="w-2 h-2 rounded-full bg-green-500"></span>
               <span className="text-xs font-bold text-zinc-600">Online</span>
             </div>
           </div>
        </div>
      </header>

      {/* Main Layout Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center pb-24">
        <AnimatePresence mode="wait">
          
          {/* Active Tab Routing */}
          {activeTab === 'profile' ? (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-2xl mx-auto space-y-6"
            >
              <div className="bento-card p-6 text-center flex flex-col items-center">
                <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center border-4 border-white shadow-lg relative mb-3">
                  <User className="w-10 h-10 text-zinc-400" />
                  <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <h2 className="text-xl font-bold tracking-tight text-zinc-900">{authData.name || "Dr. John Doe"} (Patient)</h2>
                <p className="text-zinc-500 font-medium text-xs">{authData.email || "mushabereagan@gmail.com"}</p>
                <div className="mt-4 flex gap-2">
                  <button className="px-5 py-2 bg-primary text-white rounded-xl font-bold text-xs shadow-md shadow-primary/20">Edit</button>
                  <button className="px-5 py-2 bg-zinc-100 text-zinc-600 rounded-xl font-bold text-xs">Security</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bento-card p-4">
                  <h4 className="micro-label mb-3">Identity Scope</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-500">Origin</span>
                      <span className="text-xs font-bold text-zinc-900">{authData.nationality || "Not Set"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-500">Gender</span>
                      <span className="text-xs font-bold text-zinc-900 capitalize">{authData.gender}</span>
                    </div>
                  </div>
                </div>
                <div className="bento-card p-4">
                  <h4 className="micro-label mb-3">Account Stats</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-500">Total Consultations</span>
                      <span className="text-xs font-bold text-zinc-900">{allAppointments.length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-500">Member Since</span>
                      <span className="text-xs font-bold text-zinc-900">April 2026</span>
                    </div>
                  </div>
                </div>
                <div className="bento-card p-4">
                  <h4 className="micro-label mb-3">Quick Settings</h4>
                  <div className="space-y-2">
                    <button className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 text-left text-[10px] font-bold text-zinc-700 hover:bg-zinc-100">Notifications</button>
                    <button className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 text-left text-[10px] font-bold text-zinc-700 hover:bg-zinc-100">Payments</button>
                    <button 
                      onClick={() => {
                        setIsAuthenticated(false);
                        setAuthStep('login');
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-red-50 text-left text-[10px] font-bold text-red-600 hover:bg-red-100 flex items-center gap-2"
                    >
                      <LogOut className="w-3 h-3" />
                      Portal Logout
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'history' || view === 'appointments' ? (
            <motion.div
              key="appointments-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full space-y-4"
            >
              {!selectedHistoryAppointment ? (
                <>
                  <div className="flex justify-between items-end">
                    <div>
                      <h1 className="text-2xl font-black tracking-tighter text-zinc-900 leading-none">Records</h1>
                      <p className="text-zinc-500 font-medium text-[10px] mt-1 italic">Historical session data</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 max-h-[calc(100vh-18rem)] overflow-y-auto pr-2 custom-scrollbar">
                    {allAppointments.length > 0 ? (
                      allAppointments.map((apt) => {
                        const doc = DOCTORS.find(d => d.id === apt.doctorId);
                        const spec = SPECIALTIES.find(s => s.id === apt.specialtyId);
                        const isUpcoming = apt.timestamp > Date.now() - 3600000;
                        
                        return (
                          <div 
                            key={apt.id} 
                            onClick={() => setSelectedHistoryAppointment(apt)}
                            className="bento-card flex flex-col md:flex-row gap-4 hover:shadow-md transition-all bg-white group border border-zinc-100 !p-3 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 md:border-r border-zinc-100 md:pr-4">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${isUpcoming ? 'bg-primary text-white shadow-lg' : 'bg-zinc-100 text-zinc-400'}`}>
                                {apt.type === 'online' ? <Video className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
                              </div>
                              <div>
                                <p className="micro-label mb-0.5 text-[8px]">Vector</p>
                                <p className="font-bold text-[10px] uppercase tracking-wider text-zinc-900">{apt.type}</p>
                              </div>
                            </div>

                            <div className="flex-1 flex flex-col sm:flex-row justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <img 
                                  src={doc?.image} 
                                  alt={doc?.name} 
                                  className="w-10 h-10 rounded-xl object-cover ring-1 ring-zinc-100 shadow-sm" 
                                  referrerPolicy="no-referrer"
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-xs text-zinc-900 tracking-tight">{doc?.name}</h3>
                                  </div>
                                  <p className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest">{spec?.name} Unit</p>
                                </div>
                              </div>

                              <div className="flex flex-col sm:items-end justify-center">
                                <span className="micro-label mb-0.5 text-[8px]">Scheduled</span>
                                <span className="font-bold text-[10px] text-zinc-700">{new Date(apt.timestamp).toLocaleDateString()}</span>
                              </div>

                              <div className="flex items-center sm:justify-end min-w-[80px]">
                                <div className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest ${
                                  apt.status === 'confirmed' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-zinc-50 text-zinc-400 border border-zinc-100'
                                }`}>
                                  {apt.status}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center justify-end md:justify-start">
                              <div className="p-1.5 rounded-lg text-zinc-300">
                                <ChevronRight className="w-4 h-4" />
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="bento-card text-center py-10 bg-white border-dashed border border-zinc-100 shadow-none text-xs">
                        <p className="text-zinc-300 font-medium">No historical records found.</p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 mb-2">
                    <button 
                      onClick={() => setSelectedHistoryAppointment(null)}
                      className="p-2 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4 text-zinc-600" />
                    </button>
                    <div>
                      <h1 className="text-xl font-black tracking-tighter text-zinc-900 leading-none">Session Details</h1>
                      <p className="text-zinc-400 font-bold text-[8px] uppercase tracking-widest mt-1">Ref: {selectedHistoryAppointment.id}</p>
                    </div>
                  </div>

                  <div className="bento-card !p-4 flex items-center gap-4 bg-zinc-900 text-white border-zinc-800">
                     <img 
                       src={DOCTORS.find(d => d.id === selectedHistoryAppointment.doctorId)?.image} 
                       className="w-12 h-12 rounded-xl object-cover border border-white/10" 
                       referrerPolicy="no-referrer"
                     />
                     <div>
                        <p className="text-[8px] text-primary font-bold uppercase tracking-widest mb-0.5">Specialist</p>
                        <h3 className="font-bold text-sm tracking-tight">{DOCTORS.find(d => d.id === selectedHistoryAppointment.doctorId)?.name}</h3>
                        <p className="text-[10px] text-zinc-400">{SPECIALTIES.find(s => s.id === selectedHistoryAppointment.specialtyId)?.name}</p>
                     </div>
                  </div>

                  <button 
                    onClick={() => setShowClerkship(true)}
                    className="w-full bento-card !p-6 flex items-center justify-between group hover:border-primary border-2 border-transparent transition-all shadow-lg hover:shadow-primary/5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                        <Icons.ClipboardList className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-black text-sm tracking-tight text-zinc-900">See Consultation Details</h4>
                        <p className="text-[10px] text-zinc-400 font-medium italic">Summarised clerkship & clinical notes</p>
                      </div>
                    </div>
                    <div className="p-2 bg-zinc-50 rounded-lg group-hover:bg-primary group-hover:text-white transition-colors">
                      <Icons.ChevronRight className="w-4 h-4" />
                    </div>
                  </button>

                  <div className="bento-card !p-4 space-y-4">
                    <h4 className="micro-label">Other Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-lg bg-zinc-50 flex items-center justify-center text-zinc-400">
                            <Icons.Calendar className="w-4 h-4" />
                         </div>
                         <div>
                            <p className="text-[8px] text-zinc-400 font-bold uppercase">Date & Time</p>
                            <p className="text-[10px] font-bold text-zinc-900 italic">
                               {new Date(selectedHistoryAppointment.timestamp).toLocaleDateString()} • {new Date(selectedHistoryAppointment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                         </div>
                      </div>
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-lg bg-zinc-50 flex items-center justify-center text-zinc-400">
                            <Icons.DollarSign className="w-4 h-4" />
                         </div>
                         <div>
                            <p className="text-[8px] text-zinc-400 font-bold uppercase">Total Cost</p>
                            <p className="text-[10px] font-bold text-zinc-900 italic">
                               ${(DOCTORS.find(d => d.id === selectedHistoryAppointment.doctorId)?.price || 0) + 10}.00
                            </p>
                         </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                       <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                          <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Verified Payment</span>
                       </div>
                       <button className="text-[10px] font-black text-primary uppercase italic hover:underline">
                          Rate Specialist →
                       </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ) : view === 'doctor-dashboard' ? (
            <motion.div
              key="doctor-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full space-y-4"
            >
              <div className="flex justify-between items-end">
                <div>
                  <h1 className="text-2xl font-black tracking-tighter text-zinc-900 leading-none">Clinic Portal</h1>
                  <p className="text-zinc-500 font-medium text-[10px] mt-1 italic">Manage active vectors</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-3 max-h-[calc(100vh-18rem)] overflow-y-auto pr-2 custom-scrollbar">
                  {allAppointments.filter(a => a.status === 'requested' || a.status === 'confirmed').length > 0 ? (
                    allAppointments.filter(a => a.status === 'requested' || a.status === 'confirmed').map((apt) => {
                      return (
                        <div key={apt.id} className="bento-card !p-4 flex items-center justify-between group">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center border border-zinc-200">
                              <Icons.UserRound className="w-5 h-5 text-zinc-400" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-0.5">
                                <h3 className="font-bold text-sm text-zinc-900">Patient #{apt.id.slice(-4)}</h3>
                                <span className={`px-1.5 py-0.5 rounded text-[8px] uppercase font-black ${
                                  apt.type === 'online' ? 'bg-primary/10 text-primary' : 'bg-amber-100 text-amber-700'
                                }`}>
                                  {apt.type}
                                </span>
                              </div>
                              <p className="text-[10px] text-zinc-500 font-medium italic">Wait: {Math.floor(Math.random() * 20)}m • {SPECIALTIES.find(s => s.id === apt.specialtyId)?.name}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                              className="p-2 rounded-lg bg-zinc-50 text-zinc-400 hover:text-red-500 hover:bg-red-50 transition-all border border-transparent"
                            >
                              <Icons.Trash2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                              className="px-4 py-2 rounded-lg bg-primary text-white font-bold text-xs shadow-lg shadow-primary/20 hover:scale-[1.02] transition-all"
                            >
                              Accept
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bento-card text-center py-10 bg-zinc-50 border-dashed border-zinc-200 shadow-none">
                      <p className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest leading-none italic">Queue Empty</p>
                    </div>
                  )}
                </div>
                <div className="space-y-4">
                   <div className="bento-card !p-5">
                      <h4 className="micro-label mb-3">Unit Capacity</h4>
                      <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden mb-2">
                        <div className="h-full bg-primary w-[65%] rounded-full"></div>
                      </div>
                      <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest text-right">65% Active</p>
                   </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <>
          
          {/* Step 0: Patient Type Selection */}
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl py-4"
            >
              <div className="md:col-span-2 text-center mb-4">
                <h1 className="text-3xl sm:text-4xl font-bold text-zinc-900 tracking-tight mb-2">Patient Profile</h1>
                <p className="text-zinc-500 font-medium text-sm">Select the primary subject for this medical consultation.</p>
              </div>

              <button
                onClick={() => {
                  setConsultationTarget('self');
                  setStep(1);
                }}
                className="bento-card group p-8 flex flex-col items-center justify-center text-center gap-4 hover:border-primary transition-all border-2 border-transparent shadow-sm"
              >
                <div className="w-16 h-16 bg-primary-light text-primary rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                   <User className="w-8 h-8" />
                </div>
                <div>
                   <h2 className="text-xl font-bold tracking-tight mb-1">My Profile</h2>
                   <p className="text-zinc-400 font-bold uppercase text-[9px] tracking-widest">Self Consultation</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setConsultationTarget('other');
                  setStep(1);
                }}
                className="bento-card group p-8 flex flex-col items-center justify-center text-center gap-4 hover:border-primary transition-all border-2 border-transparent shadow-sm"
              >
                <div className="w-16 h-16 bg-zinc-100 text-zinc-400 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                   <Icons.Users className="w-8 h-8" />
                </div>
                <div>
                   <h2 className="text-xl font-bold tracking-tight mb-1">Other Person</h2>
                   <p className="text-zinc-400 font-bold uppercase text-[9px] tracking-widest">Dependent Subject</p>
                </div>
              </button>
            </motion.div>
          )}

          {/* Step 1: Symptom & Body Part Selection */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-4xl py-2"
            >
              <div className="mb-4">
                <h1 className="text-2xl font-bold text-zinc-900 tracking-tight mb-1">Health Assessment</h1>
                <p className="text-zinc-500 font-medium text-xs">Help us understand what's bothering you.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-8 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BODY_PARTS.map((bp) => (
                      <button
                        key={bp.id}
                        onClick={() => {
                          setSelectedBodyPart(bp);
                        }}
                        className={`bento-card !p-3 flex flex-col items-center justify-center gap-2 transition-all group ${
                          selectedBodyPart?.id === bp.id ? 'bg-primary-light border-primary/20 shadow-primary/5' : 'bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105 ${
                          selectedBodyPart?.id === bp.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-100 text-zinc-400'
                        }`}>
                          <GetIcon name={bp.icon} className="w-5 h-5" />
                        </div>
                        <span className={`font-bold text-[9px] uppercase tracking-wider text-center ${selectedBodyPart?.id === bp.id ? 'text-primary' : 'text-zinc-500'}`}>{bp.name}</span>
                      </button>
                    ))}
                  </div>

                  {selectedBodyPart && (
                    <div className="space-y-3">
                      {selectedSymptoms.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="bento-card !p-3 border-primary/20 bg-primary/5 shadow-none"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <h4 className="text-[9px] font-bold text-primary uppercase tracking-widest">Active Profile</h4>
                            <button 
                              onClick={() => setSelectedSymptoms([])}
                              className="text-[8px] text-zinc-400 hover:text-red-500 font-bold uppercase"
                            >
                              Clear
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedSymptoms.map((s) => (
                              <button
                                key={s}
                                onClick={() => toggleSymptom(s)}
                                className="px-2 py-1 bg-white border border-primary/20 rounded-lg text-[9px] font-bold text-primary flex items-center gap-1.5 group hover:border-red-200"
                              >
                                {s}
                                <Icons.X className="w-2.5 h-2.5 text-zinc-300 group-hover:text-red-400" />
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bento-card !p-3 shadow-none"
                      >
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="micro-label text-[9px] font-bold">List: {selectedBodyPart.name}</h4>
                        <span className={`text-[9px] font-bold ${selectedSymptoms.length >= 3 ? 'text-primary' : 'text-zinc-400'}`}>
                          {selectedSymptoms.length}/3
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 overflow-y-auto max-h-[120px] pr-2 custom-scrollbar">
                        {selectedBodyPart.symptoms.map((s) => (
                          <button
                            key={s}
                            onClick={() => toggleSymptom(s)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all border ${
                              selectedSymptoms.includes(s) 
                                ? 'bg-primary text-white border-primary shadow-sm' 
                                : 'bg-zinc-50 text-zinc-600 border-zinc-100 hover:border-zinc-300'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </div>
                  )}

                  <div className="bento-card !p-3 shadow-none">
                    <h4 className="micro-label mb-2 flex items-center gap-2 text-[9px]">
                      <Icons.PenLine className="w-2.5 h-2.5" />
                      Extra Details
                    </h4>
                    <input
                      type="text"
                      placeholder="Type details (optional)..."
                      value={customSymptom}
                      onChange={(e) => setCustomSymptom(e.target.value)}
                      className="w-full bento-input font-medium py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="md:col-span-4 space-y-3">
                  <div className="bento-card bg-zinc-50 !p-3 shadow-none">
                    <div className="mb-2">
                      <div className="micro-label mb-2">Duration Matrix</div>
                      <h3 className="text-sm font-bold text-zinc-900 mb-2">Timeline</h3>
                      <DurationInput />
                    </div>

                    <div className="mt-4">
                      <button
                        onClick={analyzeSymptoms}
                        disabled={selectedSymptoms.length === 0 && !customSymptom}
                        className={`w-full bento-button-primary flex items-center justify-center gap-2 !py-3 !text-[11px] font-black ${(selectedSymptoms.length > 0 || customSymptom) ? '' : 'opacity-50 grayscale cursor-not-allowed'}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        ANALYZE
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 2: AI Analysis & Specialty Suggestion */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[400px] w-full max-w-2xl mx-auto py-4"
            >
              {isAnalyzing ? (
                <div className="text-center space-y-4">
                  <div className="relative mx-auto w-16 h-16">
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 border-2 border-zinc-100 border-t-primary rounded-full"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-primary animate-pulse" />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight mb-1 text-zinc-900">Clinical Analysis</h2>
                    <p className="text-zinc-500 font-bold uppercase tracking-widest text-[8px]">Processing health markers...</p>
                  </div>
                </div>
              ) : (
                <div className="w-full bento-card border border-zinc-100 shadow-xl bg-white p-6 sm:p-10 text-center">
                  <div className="bg-primary/10 text-primary w-fit mx-auto px-4 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Sparkles className="w-2.5 h-2.5" />
                    Assessment Complete
                  </div>
                  
                  <h2 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Recommended Specialty</h2>
                  <h1 className="text-4xl font-bold tracking-tight text-primary mb-6">{aiSuggestion?.name}</h1>
                  
                  <div className="bg-zinc-50 p-4 rounded-2xl mb-8 flex items-center gap-4 text-left border border-zinc-100">
                    <div className="w-12 h-12 bg-primary text-white rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
                       <GetIcon name={aiSuggestion?.icon || 'Stethoscope'} className="w-6 h-6" />
                    </div>
                    <div>
                       <p className="text-zinc-600 font-medium text-xs leading-relaxed">{aiSuggestion?.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        setIsMatching(true);
                        setTimeout(() => {
                          setIsMatching(false);
                          setStep(3);
                        }, 2500); // Intermediate matching delay
                      }}
                      className="bento-button-primary !py-3 !text-xs"
                    >
                      Begin Now
                    </button>
                    <button
                      onClick={() => setStep(1)}
                      className="bento-button-secondary !py-3 !text-xs"
                    >
                      Refine
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Intermediate: Matching State */}
          {isMatching && (
            <motion.div
              key="matching"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[400px] w-full max-w-2xl mx-auto py-4 text-center"
            >
              <div className="relative mb-8">
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-[-40px] bg-primary rounded-full blur-3xl"
                />
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-zinc-100 border-t-primary rounded-full animate-spin" />
                  <Search className="w-10 h-10 text-primary animate-pulse" />
                </div>
              </div>
              <h1 className="text-3xl font-black tracking-tighter text-zinc-900 mb-2">Connecting to {selectedSpecialty?.name || 'Specialist'}</h1>
              <p className="text-zinc-500 font-medium italic text-xs">Scanning available medical vectors in your sector...</p>
              
              <div className="mt-8 flex gap-2">
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                    className="w-2 h-2 bg-primary rounded-full"
                  />
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && selectedSpecialty && !isMatching && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 w-full"
            >
              <div className="md:col-span-4 bento-card-dark bg-zinc-900 bento-shadow-large flex flex-col justify-between !p-5">
                <div>
                  <div className="micro-label text-blue-400 mb-1">Active Channel</div>
                  <h1 className="text-2xl font-black tracking-tighter mb-1">{selectedSpecialty.name}</h1>
                  <p className="text-zinc-400 italic text-xs line-clamp-2">{selectedSpecialty.description}</p>
                </div>
                <div className="space-y-3 mt-4">
                  <div className="flex flex-col">
                    <span className="micro-label text-zinc-600 mb-0.5">Regional Unit</span>
                    <span className="font-bold text-xs tracking-tight">Unit-A9 • NYC Central</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="micro-label text-zinc-600 mb-0.5">Queue Status</span>
                    <span className="font-bold text-green-500 italic text-xs tracking-tight">Low Wait Time</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-18rem)] pr-2 custom-scrollbar">
                <h2 className="micro-label mb-2 text-zinc-400">Available {selectedSpecialty.name}s</h2>
                
                {viewingDoctor ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bento-card border-primary ring-1 ring-primary/20 shadow-xl bg-white p-6"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex gap-4">
                        <img 
                          src={viewingDoctor.image} 
                          className="w-16 h-16 rounded-2xl object-cover border-2 border-primary/10" 
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h3 className="text-xl font-bold text-zinc-900">{viewingDoctor.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{viewingDoctor.experience}Y EXPERIENCE</span>
                            <span className="w-1 h-1 bg-zinc-300 rounded-full"></span>
                            <div className="flex items-center gap-1 text-[10px] font-bold text-primary">
                              <Star className="w-3 h-3 fill-primary" /> {viewingDoctor.rating}
                            </div>
                          </div>
                        </div>
                      </div>
                      <button onClick={() => setViewingDoctor(null)} className="p-2 bg-zinc-50 rounded-full hover:bg-zinc-100 italic transition-colors">
                        <Icons.ArrowLeft className="w-4 h-4 text-zinc-400" />
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <h4 className="micro-label mb-2">Professional Summary</h4>
                        <p className="text-xs text-zinc-600 leading-relaxed italic">{viewingDoctor.bio}</p>
                      </div>

                      <div>
                        <h4 className="micro-label mb-3">Core Expertise</h4>
                        <div className="flex flex-wrap gap-2">
                          {viewingDoctor.skills?.map(s => (
                            <span key={s} className="px-3 py-1 bg-primary/5 text-primary text-[10px] font-bold rounded-lg border border-primary/10">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="micro-label mb-3">Patient Reviews</h4>
                        <div className="space-y-3">
                          {viewingDoctor.reviewsDetailed?.map(r => (
                            <div key={r.id} className="p-3 bg-zinc-50 rounded-xl border border-zinc-100/50">
                              <div className="flex justify-between mb-1">
                                <span className="font-bold text-[10px] text-zinc-900">{r.patientName}</span>
                                <div className="flex gap-0.5">
                                  {Array.from({ length: r.rating }).map((_, i) => (
                                    <Star key={i} className="w-2 h-2 fill-primary text-primary" />
                                  ))}
                                </div>
                              </div>
                              <p className="text-[10px] text-zinc-500 italic">"{r.comment}"</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectDoctor(viewingDoctor)}
                      className="w-full bento-button-primary mt-8 !py-4 flex items-center justify-center gap-2 italic uppercase font-black"
                    >
                      <Activity className="w-4 h-4" />
                      Consult Now
                    </button>
                  </motion.div>
                ) : filteredDoctors.length > 0 ? (
                  filteredDoctors.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setViewingDoctor(d)}
                      className="w-full bento-card flex gap-4 hover:bento-shadow transition-all text-left bg-white group cursor-pointer !p-4"
                    >
                      <div className="relative shrink-0">
                        <img 
                          src={d.image} 
                          alt={d.name} 
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-zinc-100 border border-zinc-200"
                        />
                        <div className="absolute -bottom-1 -right-1 bg-primary text-white border border-white px-1.5 py-0.5 rounded text-[8px] font-bold flex items-center gap-0.5">
                          <Star className="w-2 h-2 fill-white" />
                          {d.rating}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        <div>
                          <div className="flex justify-between items-start">
                            <h3 className="text-sm font-bold text-zinc-900 truncate tracking-tight">{d.name}</h3>
                            <div className="flex flex-col items-end shrink-0">
                              <span className="text-[10px] text-zinc-400 font-medium">{d.experience}Y Exp.</span>
                              <div className="flex items-center gap-1 text-[9px] font-bold text-primary italic">
                                <Clock className="w-2.5 h-2.5" /> {d.travelTime} away
                              </div>
                            </div>
                          </div>
                          <p className="text-[10px] text-zinc-500 line-clamp-1 italic mb-1">{d.bio}</p>
                        </div>
                        
                        <div className="flex items-center justify-between pt-2 border-t border-zinc-50">
                          <div className="text-sm font-bold text-zinc-900">
                            ${d.price} <span className="text-[8px] micro-label">/ session</span>
                          </div>
                          <div className="text-[10px] font-bold text-primary group-hover:translate-x-0.5 transition-transform uppercase tracking-widest">Profile View →</div>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="bento-card text-center bg-white border-dashed border-zinc-200 py-10 shadow-none">
                    <AlertCircle className="w-10 h-10 text-zinc-100 mx-auto mb-2" />
                    <p className="text-[10px] text-zinc-400 font-medium mb-3">No specialists active in this sector.</p>
                    <button onClick={() => setStep(1)} className="bento-button-secondary !py-2 !text-[10px]">Modify Requirements</button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Step 3: Appointment Details */}
          {step === 3 && selectedDoctor && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 w-full max-w-4xl py-2"
            >
              <div className="md:col-span-4 bento-card border border-zinc-100 flex flex-col justify-between shadow-lg !p-4">
                <div>
                   <div className="micro-label mb-2">Selected Specialist</div>
                   <h2 className="text-xl font-bold tracking-tight text-zinc-900">{selectedDoctor.name}</h2>
                   <p className="text-zinc-400 text-[10px] mb-4 font-bold uppercase tracking-widest leading-none">{selectedSpecialty?.name} Team</p>
                   <div className="space-y-2">
                      <div className="flex justify-between text-[10px] py-1 border-b border-zinc-100">
                         <span className="text-zinc-400 font-bold uppercase tracking-widest">Rate</span>
                         <span className="font-bold text-primary">${selectedDoctor.price}/sess</span>
                      </div>
                      <div className="flex justify-between text-[10px] py-1">
                         <span className="text-zinc-400 font-bold uppercase tracking-widest">Vector</span>
                         <span className="font-bold text-zinc-600 italic">{appointmentType.toUpperCase()}</span>
                      </div>
                   </div>
                </div>
                <div className="mt-4 p-2.5 bg-primary-light border border-primary/10 rounded-xl flex items-center gap-2">
                   <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse"></div>
                   <p className="text-[9px] font-bold text-primary tracking-tight uppercase">Peer-to-Peer Secured</p>
                </div>
              </div>

              <div className="md:col-span-8 space-y-4">
                <div className="bento-card !p-4">
                   <h3 className="text-sm font-bold mb-3 tracking-tight">Deployment Spec</h3>
                   <div className="grid grid-cols-2 gap-3 mb-4">
                    <button
                      onClick={() => setAppointmentType('online')}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center text-center gap-2 ${
                        appointmentType === 'online' ? 'border-primary bg-primary-light' : 'border-zinc-100 bg-white hover:border-zinc-200'
                      }`}
                    >
                      <Video className={`w-4 h-4 ${appointmentType === 'online' ? 'text-primary' : 'text-zinc-400'}`} />
                      <span className="font-bold text-[10px] tracking-tight">Virtual Room</span>
                    </button>
                    <button
                      onClick={() => setAppointmentType('physical')}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center text-center gap-2 ${
                        appointmentType === 'physical' ? 'border-primary bg-primary-light' : 'border-zinc-100 bg-white hover:border-zinc-200'
                      }`}
                    >
                      <MapPin className={`w-4 h-4 ${appointmentType === 'physical' ? 'text-primary' : 'text-zinc-400'}`} />
                      <span className="font-bold text-[10px] tracking-tight">Physical Station</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3 bg-zinc-50 p-1.5 rounded-xl border border-zinc-100 focus-within:border-primary transition-all">
                       <input 
                        type="text" 
                        placeholder="Location/Vector address"
                        value={location?.address || ''}
                        onChange={(e) => setLocation({ lat: 0, lng: 0, ...location!, address: e.target.value })}
                        className="flex-1 bg-transparent px-2 text-[11px] font-bold focus:outline-none placeholder:text-zinc-300"
                      />
                      <button 
                        onClick={handleGetLocation}
                        disabled={isLocating}
                        className="p-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-all shadow-md active:scale-95"
                      >
                        {isLocating ? <Clock className="w-3 h-3 animate-spin" /> : <Icons.LocateFixedIcon className="w-3 h-3" />}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {selectedDoctor.availability.map((time) => (
                        <button 
                          key={time}
                          className="py-2 bg-white hover:bg-primary/5 border border-zinc-100 hover:border-primary/30 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all text-zinc-500 hover:text-primary"
                        >
                          {time}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setStep(4)}
                      className="w-full bento-button-primary !py-2.5 !text-[11px] font-black uppercase tracking-widest italic"
                    >
                      Authorize Spec
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 4: Checkout */}
          {step === 4 && selectedDoctor && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full max-w-4xl py-2"
            >
               <div className="lg:col-span-12 bento-card flex flex-col justify-between shadow-lg !p-4">
                <div className="flex flex-col sm:flex-row gap-6 mb-6">
                  <div className="flex-1">
                    <h1 className="text-xl font-bold tracking-tight mb-4 text-zinc-900">Summary & Authorization</h1>
                    <div className="flex gap-3 p-3 bg-zinc-50 rounded-xl border border-zinc-100 mb-4">
                       <img src={selectedDoctor.image} className="w-10 h-10 rounded-lg object-cover shadow-sm bg-white" referrerPolicy="no-referrer" />
                       <div>
                          <p className="font-bold text-sm text-zinc-900 leading-tight">{selectedDoctor.name}</p>
                          <p className="text-[9px] text-zinc-400 font-bold uppercase mt-0.5 tracking-widest">Consultant Specialist</p>
                       </div>
                    </div>
                    
                    <div className="space-y-2">
                       <div className="flex justify-between items-center text-[10px] font-bold border-b border-zinc-100 pb-2">
                          <span className="text-zinc-400 font-bold uppercase tracking-widest">Base Rate</span>
                          <span className="text-zinc-700">${selectedDoctor.price}.00</span>
                       </div>
                       <div className="flex justify-between items-center pt-1">
                          <span className="text-sm font-bold text-zinc-900">Total Obligation</span>
                          <span className="text-lg font-bold text-primary">${selectedDoctor.price + 10}.00</span>
                       </div>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-3">
                     <div className="bento-card bg-zinc-900 text-white shadow-xl flex-1 flex flex-col justify-between border-zinc-800 !p-4">
                        <div>
                          <h3 className="micro-label text-primary-light mb-3">Payment Method</h3>
                          <div className="p-2.5 bg-white/5 rounded-xl border border-white/10 flex items-center gap-3">
                             <CreditCard className="w-4 h-4 text-primary" />
                             <div>
                                <p className="font-bold text-xs tracking-widest">**** 4242</p>
                                <p className="text-[8px] text-zinc-400 font-bold uppercase mt-0.5">Primary Verified</p>
                             </div>
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-primary/5 text-center mt-3">
                           <p className="text-[8px] text-primary font-bold uppercase tracking-widest">
                              E2E Encrypted Auth
                           </p>
                        </div>
                     </div>
                  </div>
                </div>

                <button
                  onClick={handlePayment}
                  className="bento-button-primary w-full !py-3 !text-[11px] font-black uppercase italic tracking-widest"
                >
                  Pay Securely & Deploy
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 5: Confirmation */}
          {step === 5 && appointment && selectedDoctor && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center w-full max-w-xl py-4"
            >
              <div className="bento-card shadow-xl bg-white w-full text-center relative overflow-hidden !p-6 sm:!p-8">
                <div className="w-14 h-14 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                
                <h1 className="text-2xl font-bold tracking-tight mb-1 text-zinc-900">Unit Deployed</h1>
                <p className="text-zinc-500 font-medium mb-6 text-xs max-w-xs mx-auto">
                   Consultation verified. Your specialist has been mobilized.
                </p>

                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 text-left space-y-4 mb-6">
                  <div className="flex justify-between items-center border-b border-zinc-200 pb-3">
                    <div>
                      <p className="micro-label mb-0.5 text-[8px]">Status</p>
                      <p className="font-bold text-sm text-zinc-900">{currentApt?.detailedStatus || 'Confirmed'}</p>
                    </div>
                    <div className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-[8px] font-bold uppercase">Active</div>
                  </div>

                  <div className="flex items-center gap-3 pt-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm border border-zinc-100">
                      {currentApt?.type === 'online' ? <Video className="w-4 h-4 text-primary" /> : <MapPin className="w-4 h-4 text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xs text-zinc-900 truncate"> Care Unit {currentApt?.type === 'online' ? 'Digital' : 'Station'}</p>
                      <p className="text-[9px] text-zinc-500 truncate">{currentApt?.type === 'online' ? 'Secure channel open' : currentApt?.patientLocation?.address}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setMessages([{
                        id: 'welcome',
                        sender: 'doctor',
                        text: `Welcome, I am ${selectedDoctor.name}. Monitoring your symptoms now. How are you feeling currently?`,
                        timestamp: Date.now()
                      }]);
                      setIsChatOpen(true);
                    }}
                    className="bento-button-primary flex items-center justify-center gap-2 !py-2.5 !text-[10px]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Open Signal
                  </button>
                  <button onClick={reset} className="bento-button-secondary !py-2.5 !text-[10px]">
                    Reset
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          </>
          )}

        </AnimatePresence>

        {/* Clerkship Detail Overlay */}
        <AnimatePresence>
          {showClerkship && selectedHistoryAppointment && selectedHistoryAppointment.clerkship && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-white overflow-y-auto custom-scrollbar"
            >
              <div className="p-4 sm:p-8 max-w-2xl mx-auto space-y-8 pb-12">
                <div className="flex items-center justify-between mb-8 sticky top-0 py-4 bg-white/90 backdrop-blur-md z-10 border-b border-zinc-100">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                         <Icons.ClipboardList className="w-5 h-5" />
                      </div>
                      <div>
                         <h2 className="text-xl font-black tracking-tight text-zinc-900 leading-none">Summarised Clerkship</h2>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1 italic">Clinical Portfolio</p>
                      </div>
                   </div>
                   <button 
                     onClick={() => setShowClerkship(false)}
                     className="p-2 bg-zinc-100 rounded-full hover:bg-zinc-200 transition-colors"
                   >
                     <Icons.X className="w-5 h-5 text-zinc-400" />
                   </button>
                </div>

                {/* Bio-Data Section */}
                <section className="space-y-4">
                   <h3 className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] border-l-4 border-primary pl-3">
                      Patient Bio-Data
                   </h3>
                   <div className="bento-card bg-zinc-50 border-none shadow-none grid grid-cols-2 lg:grid-cols-3 gap-6 !p-6">
                      <div className="space-y-1">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Full Name</p>
                         <p className="text-xs font-bold text-zinc-900">{selectedHistoryAppointment.clerkship.bioData.name}</p>
                      </div>
                      <div className="space-y-1">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Age / Gender</p>
                         <p className="text-xs font-bold text-zinc-900">{selectedHistoryAppointment.clerkship.bioData.age}Y • {selectedHistoryAppointment.clerkship.bioData.gender}</p>
                      </div>
                      <div className="space-y-1">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Occupation</p>
                         <p className="text-xs font-bold text-zinc-900">{selectedHistoryAppointment.clerkship.bioData.occupation}</p>
                      </div>
                      <div className="col-span-2 space-y-1">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Residential Address</p>
                         <p className="text-xs font-bold text-zinc-900 leading-tight">{selectedHistoryAppointment.clerkship.bioData.address}</p>
                      </div>
                      <div className="space-y-1">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Contact Vector</p>
                         <p className="text-xs font-bold text-zinc-900">{selectedHistoryAppointment.clerkship.bioData.contact}</p>
                      </div>
                   </div>
                </section>

                {/* Clinical History Section */}
                <section className="space-y-4">
                   <h3 className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] border-l-4 border-primary pl-3">
                      Clinical History
                   </h3>
                   <div className="space-y-3">
                      <div className="bento-card border-l-primary border-l-4 !p-4">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.1em] mb-1">Presenting Complaint (PC)</p>
                         <p className="text-sm font-bold text-zinc-900 italic tracking-tight leading-relaxed">{selectedHistoryAppointment.clerkship.history.pc}</p>
                      </div>
                      <div className="bento-card !p-5 bg-white shadow-sm">
                         <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.1em] mb-2">History of Presenting Complaint (HPC)</p>
                         <p className="text-xs text-zinc-600 leading-relaxed font-medium">{selectedHistoryAppointment.clerkship.history.hpc}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                         <div className="bento-card bg-zinc-50 border-none !p-4">
                            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.1em] mb-2">Med / Surg History</p>
                            <p className="text-[11px] text-zinc-700 font-bold leading-relaxed">{selectedHistoryAppointment.clerkship.history.medicalSurgicalHx}</p>
                         </div>
                         <div className="bento-card bg-zinc-50 border-none !p-4">
                            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.1em] mb-2">Family / Social History</p>
                            <p className="text-[11px] text-zinc-700 font-bold leading-relaxed">{selectedHistoryAppointment.clerkship.history.famSocialHx}</p>
                         </div>
                      </div>
                   </div>
                </section>

                {/* Vitals Section */}
                <section className="space-y-4">
                   <h3 className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] border-l-4 border-primary pl-3">
                      Physiological Vitals
                   </h3>
                   <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                      <div className="bento-card !p-3 text-center bg-white shadow-sm border-zinc-100">
                         <Icons.Activity className="w-4 h-4 text-primary mx-auto mb-1" />
                         <p className="text-[8px] font-black text-zinc-300 uppercase">BP</p>
                         <p className="text-xs font-black text-zinc-900">{selectedHistoryAppointment.clerkship.vitals.bp}</p>
                      </div>
                      <div className="bento-card !p-3 text-center bg-white shadow-sm border-zinc-100">
                         <Icons.Droplets className="w-4 h-4 text-primary mx-auto mb-1" />
                         <p className="text-[8px] font-black text-zinc-300 uppercase">SpO2</p>
                         <p className="text-xs font-black text-zinc-900">{selectedHistoryAppointment.clerkship.vitals.spo2}</p>
                      </div>
                      <div className="bento-card !p-3 text-center bg-white shadow-sm border-zinc-100">
                         <Icons.Wind className="w-4 h-4 text-primary mx-auto mb-1" />
                         <p className="text-[8px] font-black text-zinc-300 uppercase">RR</p>
                         <p className="text-xs font-black text-zinc-900">{selectedHistoryAppointment.clerkship.vitals.rr}</p>
                      </div>
                      <div className="bento-card !p-3 text-center bg-white shadow-sm border-zinc-100">
                         <Icons.HeartPulse className="w-4 h-4 text-primary mx-auto mb-1" />
                         <p className="text-[8px] font-black text-zinc-300 uppercase">PR</p>
                         <p className="text-xs font-black text-zinc-900">{selectedHistoryAppointment.clerkship.vitals.pr}</p>
                      </div>
                      <div className="bento-card !p-3 text-center bg-white shadow-sm border-zinc-100">
                         <Icons.Thermometer className="w-4 h-4 text-primary mx-auto mb-1" />
                         <p className="text-[8px] font-black text-zinc-300 uppercase">Temp</p>
                         <p className="text-xs font-black text-zinc-900">{selectedHistoryAppointment.clerkship.vitals.temp}</p>
                      </div>
                   </div>
                </section>

                {/* Physical Examination Section */}
                <section className="space-y-4">
                   <h3 className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-[0.2em] border-l-4 border-primary pl-3">
                      Physical Examination
                   </h3>
                   <div className="bento-card !p-5 bg-zinc-900 text-white border-none shadow-xl">
                      <div className="flex items-center gap-3 mb-3 text-primary-light/50">
                         <Icons.Search className="w-4 h-4" />
                         <span className="text-[8px] font-bold uppercase tracking-widest">Clinical Findings Object</span>
                      </div>
                      <p className="text-xs font-medium leading-relaxed italic text-zinc-300">
                         {selectedHistoryAppointment.clerkship.physicalExamination}
                      </p>
                   </div>
                </section>

                <button
                  onClick={() => setShowClerkship(false)}
                  className="w-full bento-button-secondary !py-4 uppercase font-black tracking-widest text-[10px]"
                >
                  Close Clerkship Summary
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bento Chat Overlay */}
        <AnimatePresence>
          {isChatOpen && selectedDoctor && (
            <motion.div
              initial={{ opacity: 0, y: 100, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 100, scale: 0.95 }}
              className="fixed bottom-6 right-6 w-full max-w-[380px] z-[60] px-4 sm:px-0"
            >
              <div className="bento-card border border-zinc-200 shadow-2xl bg-white flex flex-col h-[520px] !p-0 overflow-hidden">
                {/* Chat Header */}
                <div className="p-4 bg-zinc-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={selectedDoctor.image} 
                      className="w-10 h-10 rounded-xl object-cover ring-1 ring-white/10" 
                      referrerPolicy="no-referrer" 
                    />
                    <div>
                      <h4 className="font-bold text-sm">{selectedDoctor.name}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                         <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest font-sans">Active Link</p>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsChatOpen(false)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50">
                  {messages.map((m) => (
                    <div 
                      key={m.id}
                      className={`flex ${m.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] p-3 rounded-2xl text-[13px] font-medium ${
                        m.sender === 'patient' 
                          ? 'bg-primary text-white rounded-tr-none shadow-md' 
                          : 'bg-white text-zinc-700 border border-zinc-100 rounded-tl-none shadow-sm'
                      }`}>
                        {m.text}
                        <div className={`text-[8px] mt-1 font-bold uppercase opacity-50 ${m.sender === 'patient' ? 'text-right' : 'text-left'}`}>
                          {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-zinc-100 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 shadow-sm">
                        <Loader2 className="w-3 h-3 animate-spin text-primary" />
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Processing...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-zinc-100">
                  <div className="flex items-center gap-2 bg-zinc-100 p-2 rounded-2xl border border-transparent focus-within:border-primary/20 transition-all">
                    <input 
                      type="text" 
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 bg-transparent px-2 py-1 text-sm font-medium focus:outline-none placeholder:text-zinc-400"
                    />
                    <button 
                      type="submit"
                      disabled={!chatInput.trim() || isSending}
                      className="p-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-all disabled:opacity-50 shadow-md shadow-primary/10 active:scale-95"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-xl border-t border-zinc-100 flex items-center justify-around px-4 z-50 shadow-2xl">
        <button 
          onClick={() => {
            setActiveTab('home');
            setView('booking');
          }}
          className={`flex flex-col items-center gap-0.5 min-w-[64px] transition-all ${activeTab === 'home' ? 'text-primary' : 'text-zinc-400 hover:text-zinc-600'}`}
        >
          <Icons.Home className={`w-4 h-4 ${activeTab === 'home' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
          <span className="text-[9px] font-bold uppercase tracking-wider">Home</span>
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center gap-0.5 min-w-[64px] transition-all ${activeTab === 'history' ? 'text-primary' : 'text-zinc-400 hover:text-zinc-600'}`}
        >
          <Icons.Calendar className={`w-4 h-4 ${activeTab === 'history' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
          <span className="text-[9px] font-bold uppercase tracking-wider">History</span>
        </button>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center gap-0.5 min-w-[64px] transition-all ${activeTab === 'profile' ? 'text-primary' : 'text-zinc-400 hover:text-zinc-600'}`}
        >
          <Icons.User className={`w-4 h-4 ${activeTab === 'profile' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
          <span className="text-[9px] font-bold uppercase tracking-wider">Profile</span>
        </button>
      </nav>

      {/* Bento Status Footer */}
      <footer className="h-8 px-8 bg-white border-t border-zinc-100 flex items-center justify-between text-zinc-300 micro-label tracking-tighter fixed bottom-16 w-full hidden md:flex">
        <div className="flex items-center gap-6">
           <div className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-zinc-200"></span>
              <span className="font-medium text-[8px]">Protocol v5.1.0</span>
           </div>
        </div>
        <div className="font-bold opacity-10 text-zinc-900 italic text-[8px]">SECURE.MEDPULSE</div>
      </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
