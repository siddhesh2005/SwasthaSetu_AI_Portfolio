import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Role = "patient" | "doctor";

export type User = {
  [x: string]: any;
  id: string;
  name: string;
  email: string;
  role: Role;
  dosha?: "Vata" | "Pitta" | "Kapha" | null;
};

export type Progress = {
  waterMl: number;
  waterGoalMl: number;
  mealsPlanned: number;
  mealsTaken: number;
  lastUpdated?: string;
};

export type Meal = {
  time: string;
  name: string;
  calories: number;
  properties: string[];
};

export type DietHistoryItem = {
  _id: string;
  patientId: string;
  date: string;
  foodName: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  vitamins?: string[];
  ayurvedicProperties?: string[];
  mealType?: string;
  quantity?: number;
  notes?: string;
};

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  rating: number;
};

export type DoctorSelfProfile = {
  id: string;
  name: string;
  age: number | null;
  gender: "Male" | "Female" | "Other" | null;
  licenseNo: string;
  hospital: string;
  specialty: string;
  phone: string;
  email: string;
  address?: string;
  bio?: string;
};

export type PatientProfile = {
  id: string;
  name: string;
  dosha: "Vata" | "Pitta" | "Kapha" | null;
  age: number | null;
  gender: "Male" | "Female" | "Other" | null;
  phone: string;
  address: string;
  height: number | null;
  weight: number | null;
  lifestyle: string;
  medicalHistory: string;
  allergies: string;
  conditions: string;
  medications: string;
  habits: string;
  sleepPattern: string;
  digestion: "Poor" | "Normal" | "Strong" | string | null;
  emergencyContact: string;
  notes: string;
  breakfastTime?: string;
  lunchTime?: string;
  snacksTime?: string;
  dinnerTime?: string;
  whatsappNumber?: string;
  enableWhatsAppReminders?: boolean;
  documents?: { name: string; url: string; type?: "pdf" | "image" }[];
};

// Keep this for reference but don't use it as a fallback
export const samplePatientProfile: PatientProfile = {
  id: "P-2025001",
  name: "John Doe",
  dosha: "Pitta",
  age: 32,
  gender: "Male",
  phone: "+91 98765 43210",
  address: "123, MG Road, Bengaluru, India",
  height: 178,
  weight: 72,
  lifestyle: "Non-smoker, occasional alcohol, daily yoga, vegetarian diet",
  medicalHistory: "Hypertension, seasonal allergies, mild acidity",
  allergies: "Penicillin",
  conditions: "",
  medications: "",
  habits: "",
  sleepPattern: "",
  digestion: null,
  emergencyContact: "Jane Doe (+91 91234 56789)",
  notes: "",
  documents: [
    { name: "Blood Test Report.pdf", url: "/mock/blood-test.pdf", type: "pdf" },
    { name: "X-Ray Scan.pdf", url: "/mock/xray.pdf", type: "pdf" },
    { name: "Prescription.pdf", url: "/mock/prescription.pdf", type: "pdf" },
  ],
};

// Helper function to create a basic patient profile from minimal data
const createBasicPatientProfile = (
  id: string,
  name: string,
  dosha?: "Vata" | "Pitta" | "Kapha" | null,
): PatientProfile => ({
  id: id,
  name: name,
  dosha: dosha || null,
  age: null,
  gender: null,
  phone: "",
  address: "",
  height: null,
  weight: null,
  lifestyle: "",
  medicalHistory: "",
  allergies: "",
  conditions: "",
  medications: "",
  habits: "",
  sleepPattern: "",
  digestion: null,
  emergencyContact: "",
  notes: "",
  documents: [],
});

export type ConsultRequest = {
  id: string;
  userId: string;
  doctorId: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  acceptedDate?: string;
  patientName?: string;
  patientDosha?: User["dosha"];
  patientProfile?: PatientProfile;
  plan?: { time: string; name: string; calories: number; waterMl?: number }[];
  // Additional fields for easier access
  age?: number;
  gender?: "Male" | "Female" | "Other";
  symptoms?: string;
  weight?: number;
  height?: number;
  emergencyContact?: string;
  lifestyle?: string;
  documents?: { name: string; url: string; type?: "pdf" | "image" }[];
};

export type Notification = {
  id: string;
  type: "info" | "success" | "warning" | "doctor" | "diet" | "water";
  title: string;
  message: string;
  time: string;
  read?: boolean;
};

export type ChatMessage = {
  id: string;
  requestId: string;
  from: "doctor" | "patient" | "system";
  text: string;
  ts: number;
};

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export type AppState = {
  currentUser: User | null;
  setCurrentUser: (u: User | null) => void;
  progress: Progress;
  setProgress: (p: Progress) => void;
  dietPlan: DietPlan | null;
  setDietPlan: (p: DietPlan | null) => void;
  dietHistory: DietHistoryItem[];
  setDietHistory: (h: DietHistoryItem[]) => void;
  waterHistory: WaterHistoryItem[];
  setWaterHistory: (h: WaterHistoryItem[]) => void;
  doctors: Doctor[];
  requests: ConsultRequest[];
  setRequests: React.Dispatch<React.SetStateAction<ConsultRequest[]>>;
  notifications: Notification[];
  addNotification: (n: Omit<Notification, "id" | "time" | "read">) => void;
  markAllRead: () => void;
  markNotificationRead: (id: string) => void;
  updateWater: (deltaMl: number) => void;
  markMealTaken: () => void;
  generateMockPlan: (overrides?: Partial<DietPlan>) => DietPlan;
  conversations: Record<string, ChatMessage[]>;
  addMessage: (
    requestId: string,
    msg: Omit<ChatMessage, "id" | "requestId" | "ts"> & { ts?: number },
  ) => void;
  userProfile: PatientProfile | null;
  setUserProfile: (p: PatientProfile) => void;
  doctorProfile: DoctorSelfProfile | null;
  setDoctorProfile: (p: DoctorSelfProfile) => void;
};

const AppStateContext = createContext<AppState | null>(null);

function makePlan(
  meals?: Partial<ConsultRequest["plan"]>,
): { time: string; name: string; calories: number; waterMl?: number }[] {
  return meals && Array.isArray(meals) && meals.length
    ? (meals as any)
    : [
      {
        time: "08:00",
        name: "Warm Spiced Oats",
        calories: 320,
        waterMl: 250,
      },
      {
        time: "12:30",
        name: "Moong Dal Khichdi",
        calories: 450,
        waterMl: 300,
      },
      {
        time: "19:30",
        name: "Steamed Veg + Ghee",
        calories: 420,
        waterMl: 250,
      },
    ];
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const loaded = load<User | null>("app:currentUser", null);
    console.log("[DEBUG FRONTEND] Initializing AppState. CurrentUser from localStorage:", loaded);
    return loaded;
  });
  const [progress, setProgress] = useState<Progress>(() => {
    const todayStr = new Date().toDateString();
    const loaded = load<Progress>("app:progress", {
      waterMl: 0,
      waterGoalMl: 2500,
      mealsPlanned: 4,
      mealsTaken: 0,
      lastUpdated: todayStr,
    });
    
    // Ensure 4 meals planned
    if (loaded.mealsPlanned !== 4) {
      loaded.mealsPlanned = 4;
    }
    
    // Reset if it's a new day
    if (loaded.lastUpdated !== todayStr) {
      loaded.waterMl = 0;
      loaded.mealsTaken = 0;
      loaded.lastUpdated = todayStr;
    }
    
    // Enforce 4 meals
    if (loaded.mealsPlanned !== 4) {
      loaded.mealsPlanned = 4;
    }
    
    return loaded;
  });
  const [dietPlan, setDietPlan] = useState<DietPlan | null>(() =>
    load<DietPlan | null>("app:dietPlan", null),
  );
  const [dietHistory, setDietHistory] = useState<DietHistoryItem[]>(() =>
    load<DietHistoryItem[]>("app:dietHistory", []),
  );
  const [waterHistory, setWaterHistory] = useState<WaterHistoryItem[]>(() =>
    load<WaterHistoryItem[]>("app:waterHistory", []),
  );
  const [doctors, setDoctors] = useState<Doctor[]>([
    {
      id: "d0",
      name: "Dr. Victor Doom",
      specialty: "Metabolic Care",
      rating: 4.9,
    },
    {
      id: "d1",
      name: "Dr. Anaya Verma",
      specialty: "Ayurvedic Diet",
      rating: 4.9,
    },
    {
      id: "d2",
      name: "Dr. Rohan Mehta",
      specialty: "Digestive Health",
      rating: 4.7,
    },
    {
      id: "d3",
      name: "Dr. Kavya Iyer",
      specialty: "Metabolic Care",
      rating: 4.8,
    },
  ]);

  // Fetch real doctors from backend
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/doctors/top-rated?limit=10");
        if (response.ok) {
          const data = await response.json();
          if (data.data && Array.isArray(data.data)) {
            const transformedDoctors: Doctor[] = data.data.map((doc: any) => ({
              id: doc._id,
              name: doc.name,
              specialty: doc.specialty || "General Medicine",
              rating: doc.rating || 4.5,
            }));
            setDoctors(transformedDoctors);
          }
        }
      } catch (error) {
        console.log("Using fallback doctors - API not available:", error);
        // Keep using fallback doctors if API is not available
      }
    };

    fetchDoctors();
  }, []);

  const [requests, setRequests] = useState<ConsultRequest[]>(() => {
    const loaded = load<ConsultRequest[]>("app:requests", []);
    if (loaded && loaded.length) return loaded;

    // Create seed data with multiple patients, each with their own profile
    const seed: ConsultRequest[] = [
      {
        id: "req_1001",
        userId: "u1001",
        doctorId: "d1",
        status: "accepted",
        createdAt: new Date().toISOString(),
        acceptedDate: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        patientName: "Riya Sharma",
        patientDosha: "Pitta",
        age: 29,
        gender: "Female",
        symptoms: "Frequent acidity and heartburn after meals",
        weight: 58,
        height: 165,
        emergencyContact: "Raj Sharma (+91 98765 11111)",
        lifestyle: "Early riser, yoga 5 days a week, vegetarian diet",
        documents: [
          { name: "Blood Test Report.pdf", url: "/mock/blood-test.pdf", type: "pdf" },
          { name: "Endoscopy Report.pdf", url: "/mock/endoscopy.pdf", type: "pdf" },
        ],
        patientProfile: {
          ...createBasicPatientProfile("P-1001", "Riya Sharma", "Pitta"),
          age: 29,
          gender: "Female",
          phone: "+91 98765 00001",
          address: "Delhi, India",
          height: 165,
          weight: 58,
          allergies: "Peanuts",
          conditions: "Acid reflux",
          lifestyle: "Early riser, yoga 5 days a week",
          medicalHistory: "Acidity issues",
          sleepPattern: "7 hrs/night, deep sleep",
          digestion: "Normal",
          notes: "Often feels acidity post lunch",
        },
        plan: makePlan(),
      },
      {
        id: "req_1002",
        userId: "u1002",
        doctorId: "",
        status: "pending",
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        patientName: "Neha Gupta",
        patientDosha: "Vata",
        age: 25,
        gender: "Female",
        symptoms: "Chronic anxiety, insomnia, and digestive issues",
        weight: 52,
        height: 160,
        emergencyContact: "Priya Gupta (+91 98765 22222)",
        lifestyle: "Software engineer, irregular schedule, high stress",
        documents: [
          { name: "Anxiety Assessment.pdf", url: "/mock/anxiety.pdf", type: "pdf" },
        ],
        patientProfile: {
          ...createBasicPatientProfile("P-1002", "Neha Gupta", "Vata"),
          age: 25,
          gender: "Female",
          phone: "+91 98765 00002",
          address: "Mumbai, India",
          height: 160,
          weight: 52,
          allergies: "Shellfish",
          conditions: "Anxiety, Insomnia",
          lifestyle: "Software engineer, irregular schedule",
          medicalHistory: "Anxiety disorders, sleep issues",
          sleepPattern: "5-6 hrs/night, disturbed sleep",
          digestion: "Poor",
          notes: "High stress levels, poor eating habits",
        },
      },
      {
        id: "req_1003",
        userId: "u1003",
        doctorId: "d3",
        status: "accepted",
        createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        acceptedDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        patientName: "Arjun Patel",
        patientDosha: "Kapha",
        age: 35,
        gender: "Male",
        symptoms: "Weight gain, low energy, and slow metabolism",
        weight: 85,
        height: 175,
        emergencyContact: "Meera Patel (+91 98765 33333)",
        lifestyle: "Sedentary job, minimal exercise, irregular eating",
        documents: [
          { name: "Metabolic Panel.pdf", url: "/mock/metabolic.pdf", type: "pdf" },
          { name: "Thyroid Test.pdf", url: "/mock/thyroid.pdf", type: "pdf" },
        ],
        patientProfile: {
          ...createBasicPatientProfile("P-1003", "Arjun Patel", "Kapha"),
          age: 35,
          gender: "Male",
          phone: "+91 98765 00003",
          address: "Ahmedabad, India",
          height: 175,
          weight: 85,
          allergies: "Dairy",
          conditions: "Obesity, Pre-diabetes",
          lifestyle: "Sedentary job, minimal exercise",
          medicalHistory: "Family history of diabetes",
          sleepPattern: "8-9 hrs/night, heavy sleep",
          digestion: "Slow",
          notes: "Weight management needed, low energy",
        },
        plan: makePlan(),
      },
      {
        id: "req_1004",
        userId: "u1004",
        doctorId: "",
        status: "pending",
        createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
        patientName: "Priya Singh",
        patientDosha: "Pitta",
        age: 28,
        gender: "Female",
        symptoms: "Severe migraines and irregular menstrual cycles",
        weight: 55,
        height: 162,
        emergencyContact: "Amit Singh (+91 98765 44444)",
        lifestyle: "Marketing professional, high stress, irregular sleep",
        documents: [
          { name: "Hormone Panel.pdf", url: "/mock/hormones.pdf", type: "pdf" },
          { name: "MRI Scan.pdf", url: "/mock/mri.pdf", type: "pdf" },
        ],
        patientProfile: {
          ...createBasicPatientProfile("P-1004", "Priya Singh", "Pitta"),
          age: 28,
          gender: "Female",
          phone: "+91 98765 00004",
          address: "Bangalore, India",
          height: 162,
          weight: 55,
          allergies: "None",
          conditions: "Migraine, PCOS",
          lifestyle: "Marketing professional, high stress",
          medicalHistory: "Hormonal imbalances, frequent headaches",
          sleepPattern: "6-7 hrs/night, light sleep",
          digestion: "Strong",
          notes: "Irregular periods, stress-related issues",
        },
      },
    ];
    return seed;
  });

  const [notifications, setNotifications] = useState<Notification[]>(() =>
    load<Notification[]>("app:notifications", []),
  );
  const [conversations, setConversations] = useState<
    Record<string, ChatMessage[]>
  >(() => load<Record<string, ChatMessage[]>>("app:conversations", {}));

  useEffect(() => {
    console.log("[DEBUG FRONTEND] Saving currentUser to localStorage:", currentUser);
    save("app:currentUser", currentUser);
  }, [currentUser]);
  useEffect(() => save("app:progress", progress), [progress]);
  useEffect(() => save("app:dietPlan", dietPlan), [dietPlan]);
  useEffect(() => save("app:dietHistory", dietHistory), [dietHistory]);
  useEffect(() => save("app:waterHistory", waterHistory), [waterHistory]);
  useEffect(() => save("app:requests", requests), [requests]);
  useEffect(() => save("app:notifications", notifications), [notifications]);
  useEffect(() => save("app:conversations", conversations), [conversations]);

  useEffect(() => {
    const fetchPatientData = async () => {
      if (!currentUser || currentUser.role !== "patient") return;

      try {
        // Fetch diet plan
        const planResponse = await fetch(`/api/patients/${currentUser.id}/diet-plan`);
        if (planResponse.ok) {
          const data = await planResponse.json();
          const planItems = Array.isArray(data.dietPlan) ? data.dietPlan : [];

          if (planItems.length === 0) {
            setDietPlan(null);
          } else {
            const formattedPlan = {
              date: new Date().toISOString().slice(0, 10),
              meals: planItems.map((item: any) => ({
                time: item.time,
                name: item.name,
                calories: item.calories,
                properties: item.properties || [],
              })),
            };
            setDietPlan(formattedPlan);
          }
        }

        // Fetch diet history
        const historyResponse = await fetch(`/api/diet-history/${currentUser.id}`);
        if (historyResponse.ok) {
          const historyData = await historyResponse.json();
          setDietHistory(historyData || []);
        }

        // Fetch water history
        const waterResponse = await fetch(`/api/water-history/${currentUser.id}`);
        if (waterResponse.ok) {
          const waterData = await waterResponse.json();
          setWaterHistory(waterData || []);
        }
      } catch (error) {
        console.error("Failed to fetch patient data:", error);
      }
    };

    fetchPatientData();
  }, [currentUser]);

  const getUserProfileKey = () =>
    `app:userProfile:${currentUser?.id || "anon"}`;
  const getDoctorProfileKey = () =>
    `app:doctorProfile:${currentUser?.id || "anon"}`;

  const [userProfile, _setUserProfile] = useState<PatientProfile | null>(() => {
    const cu = load<User | null>("app:currentUser", null);
    const key = `app:userProfile:${cu?.id || "anon"}`;
    return load<PatientProfile | null>(key, null);
  });
  const [doctorProfile, _setDoctorProfile] = useState<DoctorSelfProfile | null>(
    () => {
      const cu = load<User | null>("app:currentUser", null);
      const key = `app:doctorProfile:${cu?.id || "anon"}`;
      const fallback =
        cu && cu.role === "doctor"
          ? {
            id: cu.id,
            name: cu.name,
            age: null,
            gender: null,
            licenseNo: "",
            hospital: "",
            specialty: "",
            phone: "",
            email: cu.email,
            address: "",
            bio: "",
          }
          : null;
      return load<DoctorSelfProfile | null>(key, fallback);
    },
  );

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === "patient" && !userProfile) {
      _setUserProfile(
        createBasicPatientProfile(
          `P-${currentUser.id}`,
          currentUser.name,
          currentUser.dosha || null,
        ),
      );
    }
    if (currentUser.role === "doctor" && !doctorProfile) {
      _setDoctorProfile({
        id: currentUser.id,
        name: currentUser.name,
        age: null,
        gender: null,
        licenseNo: "",
        hospital: "",
        specialty: "",
        phone: "",
        email: currentUser.email,
        address: "",
        bio: "",
      });
    }
  }, [currentUser]);

  useEffect(() => {
    save(getUserProfileKey(), userProfile);
  }, [userProfile, currentUser]);
  useEffect(() => {
    save(getDoctorProfileKey(), doctorProfile);
  }, [doctorProfile, currentUser]);

  const setUserProfile = (p: PatientProfile) => _setUserProfile(p);
  const setDoctorProfile = (p: DoctorSelfProfile) => _setDoctorProfile(p);

  const addNotification = (n: Omit<Notification, "id" | "time" | "read">) => {
    setNotifications((prev) =>
      [
        { id: uid("ntf"), time: new Date().toISOString(), read: false, ...n },
        ...prev,
      ].slice(0, 50),
    );
  };
  const markAllRead = () => setNotifications([]);
  const markNotificationRead = (id: string) =>
    setNotifications((prev) => prev.filter((x) => x.id !== id));

  const updateWater = async (deltaMl: number) => {
    // Standard update
    setProgress((p) => ({
      ...p,
      waterMl: Math.max(0, Math.min(p.waterGoalMl, p.waterMl + deltaMl)),
    }));

    addNotification({
      type: "water",
      title: "Hydration logged",
      message: `+${deltaMl}ml water added.`,
    });

    if (currentUser?.id) {
      try {
        const payload = {
          patientId: currentUser.id,
          amountMl: deltaMl,
          date: new Date().toISOString()
        };

        const response = await fetch("/api/water-history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          const freshDataResponse = await fetch(`/api/water-history/${currentUser.id}`);
          if (freshDataResponse.ok) {
            const history = await freshDataResponse.json();
            setWaterHistory(history);
          }
        }
      } catch (err) {
        console.error("Failed to persist water intake", err);
      }
    }
  };

  // Keep progress.waterMl in sync with waterHistory for the current day
  useEffect(() => {
    if (!waterHistory || waterHistory.length === 0) return;
    
    const today = new Date().toDateString();
    const todayWater = waterHistory
      .filter(item => new Date(item.date).toDateString() === today)
      .reduce((sum, item) => sum + item.amountMl, 0);
      
    setProgress(prev => {
      if (prev.waterMl === todayWater) return prev;
      return { ...prev, waterMl: todayWater };
    });
  }, [waterHistory]);

  // Keep progress.mealsTaken in sync with dietHistory for the current day
  useEffect(() => {
    if (!dietHistory) return;
    
    const today = new Date().toDateString();
    const todayMealsCount = dietHistory.filter(item => new Date(item.date).toDateString() === today).length;
      
    setProgress(prev => {
      if (prev.mealsTaken === todayMealsCount) return prev;
      return { ...prev, mealsTaken: todayMealsCount };
    });
  }, [dietHistory]);

  const markMealTaken = async () => {
    const currentTaken = progress.mealsTaken;
    if (currentTaken >= progress.mealsPlanned) {
      addNotification({
        type: "info",
        title: "All meals recorded",
        message: "You have already recorded all meals for today.",
      });
      return;
    }

    const nextMealsTaken = currentTaken + 1;
    const mealDisplayNames = ["Breakfast", "Lunch", "Snacks", "Dinner"];
    const mealTypes = ["breakfast", "lunch", "snack", "dinner"];
    const typeOfMeal = mealDisplayNames[currentTaken];
    const enumType = mealTypes[currentTaken];

    setProgress((p) => ({
      ...p,
      mealsTaken: nextMealsTaken,
      mealsPlanned: 4, // Reinforce 4
    }));

    addNotification({
      type: "diet",
      title: "Meal recorded",
      message: `Marked ${typeOfMeal} as taken.`,
    });

    if (currentUser?.id) {
      try {
        const mealData = {
          patientId: currentUser.id,
          foodName: `Daily ${typeOfMeal}`,
          mealType: enumType,
          quantity: "1 serving",
          nutrients: { calories: 0 }
        };

        const response = await fetch("/api/diet-history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mealData),
        });

        if (response.ok) {
          const fetchRes = await fetch(`/api/diet-history/${currentUser.id}`);
          if (fetchRes.ok) {
            const data = await fetchRes.json();
            setDietHistory(Array.isArray(data) ? data : []);
            return;
          }
        }
      } catch (err) {
        console.error("Failed to save meal remotely", err);
      }
    }
    
    // Fallback if no user or remote failed
    const mockItem: DietHistoryItem = {
      _id: `mock_${Date.now()}`,
      patientId: currentUser?.id || "anon",
      date: new Date().toISOString(),
      foodName: `Daily ${typeOfMeal}`,
      calories: 0,
      mealType: typeOfMeal, // Can keep display name for the mock UI
    };
    setDietHistory(prev => [mockItem, ...prev]);
  };

  const generateMockPlan = (overrides?: Partial<DietPlan>): DietPlan => {
    const base: DietPlan = {
      date: new Date().toISOString().slice(0, 10),
      notes: "Personalized as per dosha balance with sattvic emphasis",
      meals: [
        {
          time: "08:00",
          name: "Warm Spiced Oats",
          calories: 320,
          properties: ["Warm", "Rasa: Madhura", "Sattvic"],
        },
        {
          time: "12:30",
          name: "Moong Dal Khichdi",
          calories: 450,
          properties: ["Light", "Tridoshic", "Sattvic"],
        },
        {
          time: "16:00",
          name: "Herbal Tea + Nuts",
          calories: 180,
          properties: ["Warm", "Rasa: Kashaya"],
        },
        {
          time: "19:30",
          name: "Steamed Veg + Ghee",
          calories: 420,
          properties: ["Light", "Grounding"],
        },
      ],
    };
    const plan = { ...base, ...overrides };
    setDietPlan(plan);
    addNotification({
      type: "diet",
      title: "Diet plan generated",
      message: `7-day plan for ${plan.date} created.`,
    });
    return plan;
  };

  const addMessage: AppState["addMessage"] = (requestId, msg) => {
    setConversations((prev) => {
      const next = { ...prev };
      const list = next[requestId] ? [...next[requestId]] : [];
      list.push({
        id: uid("msg"),
        requestId,
        from: msg.from,
        text: msg.text,
        ts: msg.ts ?? Date.now(),
      });
      next[requestId] = list.slice(-200);
      return next;
    });
  };

  const value = useMemo<AppState>(
    () => ({
      currentUser,
      setCurrentUser,
      progress,
      setProgress,
      dietPlan,
      setDietPlan,
      dietHistory,
      setDietHistory,
      waterHistory,
      setWaterHistory,
      doctors,
      requests,
      setRequests,
      notifications,
      addNotification,
      markAllRead,
      markNotificationRead,
      updateWater,
      markMealTaken,
      generateMockPlan,
      conversations,
      addMessage,
      userProfile,
      setUserProfile,
      doctorProfile,
      setDoctorProfile,
    }),
    [
      currentUser,
      progress,
      dietPlan,
      doctors,
      requests,
      notifications,
      conversations,
      userProfile,
      doctorProfile,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
