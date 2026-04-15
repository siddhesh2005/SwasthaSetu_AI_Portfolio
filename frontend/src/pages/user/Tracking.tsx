import React, { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { 
  AreaChart, Area, CartesianGrid, XAxis, YAxis, LineChart, Line, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Brush
} from "recharts";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from "date-fns";
import { useAppState, PatientProfile } from "@/context/app-state";
import axios from "axios";

// Icons
import { Droplet } from "lucide-react";

// Meal plan types (kept for future use if needed)

interface Meal {
  breakfast: string;
  lunch: string;
  dinner: string;
}

interface MealPlan {
  day: string;
  meals: Meal;
}

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface MealDetails {
  ayur: {
    dosha: string;
    rasa: string;
    properties: string[];
  };
  modern: {
    calories: number;
    protein: string;
    carbs: string;
    fat: string;
  };
}

// Sample weekly meal plan
const weeklyMealPlan: MealPlan[] = [
  { day: 'Sunday', meals: { breakfast: 'Omelet with vegetables and feta cheese', lunch: 'Grilled salmon with quinoa and roasted vegetables', dinner: 'Grilled steak with mashed potatoes and green beans' } },
  { day: 'Monday', meals: { breakfast: 'Oatmeal with berries and nuts', lunch: 'Grilled chicken salad with olive oil dressing', dinner: 'Baked salmon with quinoa and steamed vegetables' } },
  { day: 'Tuesday', meals: { breakfast: 'Scrambled eggs with whole grain toast', lunch: 'Quinoa bowl with chickpeas and vegetables', dinner: 'Grilled chicken with sweet potato and broccoli' } },
  { day: 'Wednesday', meals: { breakfast: 'Greek yogurt with granola and fruit', lunch: 'Turkey and avocado wrap with side salad', dinner: 'Stir-fried tofu with brown rice and vegetables' } },
  { day: 'Thursday', meals: { breakfast: 'Smoothie with spinach, banana, and protein powder', lunch: 'Grilled fish with quinoa and roasted vegetables', dinner: 'Lean beef with mashed cauliflower and green beans' } },
  { day: 'Friday', meals: { breakfast: 'Avocado toast with poached eggs', lunch: 'Chicken and vegetable stir-fry with brown rice', dinner: 'Baked cod with roasted sweet potatoes and asparagus' } },
  { day: 'Saturday', meals: { breakfast: 'Pancakes with fresh fruit and maple syrup', lunch: 'Grilled chicken Caesar salad', dinner: 'Homemade vegetable lasagna with side salad' } },
];

// MealCard component
interface MealCardProps {
  title: string;
  content: string;
  icon: React.ReactNode;
}

const MealCard = ({ title, content, icon }: MealCardProps) => (
  <motion.div whileHover={{ scale: 1.03 }} transition={{ type: "spring", stiffness: 300 }}>
    <Card className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            {icon}
          </div>
          <CardTitle className="text-base font-semibold text-gray-800 capitalize">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600">{content}</p>
      </CardContent>
    </Card>
  </motion.div>
);

export default function Tracking() {
  const appState = useAppState();
  const [reminders, setReminders] = useState(false);
  
  // Sync reminders state with user profile
  useEffect(() => {
    if (appState?.userProfile?.enableWhatsAppReminders !== undefined) {
      setReminders(appState.userProfile.enableWhatsAppReminders);
    }
  }, [appState?.userProfile?.enableWhatsAppReminders]);

  const toggleReminders = async (checked: boolean) => {
    setReminders(checked);
    if (!currentUser?.id || !appState?.userProfile) return;

    try {
      const cleanId = currentUser.id.startsWith("P-") ? currentUser.id.substring(2) : currentUser.id;
      const updatedProfile = { 
        ...appState.userProfile, 
        enableWhatsAppReminders: checked 
      };
      await axios.put(`/api/patients/profile/${cleanId}`, updatedProfile);
      setUserProfile(updatedProfile);
      console.log(`[DEBUG] WhatsApp reminders ${checked ? 'enabled' : 'disabled'}`);
    } catch (error) {
      console.error("Failed to update reminder settings:", error);
      // Revert UI on failure
      setReminders(!checked);
    }
  };
  const [notif, setNotif] = useState<string | null>(null);
  
  // Provide default values if appState is not available yet
  const {
    currentUser,
    progress = { 
      waterMl: 0, 
      waterGoalMl: 2000, 
      mealsTaken: 0, 
      mealsPlanned: 4 
    },
    dietHistory = [],
    waterHistory = [],
    updateWater = () => {},
    markMealTaken = () => {},
    setUserProfile = () => {}
  } = appState || {};

  // Sample chart data for weekly hydration
  const chartData = [
    { day: 'Mon', water: 1800 },
    { day: 'Tue', water: 2200 },
    { day: 'Wed', water: 1900 },
    { day: 'Thu', water: 2400 },
    { day: 'Fri', water: 2100 },
    { day: 'Sat', water: 2300 },
    { day: 'Sun', water: progress?.waterMl || 2000 },
  ];

  useEffect(() => {
    if (!reminders) return;
    const id = setInterval(() => {
      setNotif("Time to drink water (250ml)?");
    }, 8000);
    return () => clearInterval(id);
  }, [reminders]);

  // Meal details data with Ayurvedic and modern information
  const mealDetails: Record<MealType, MealDetails> = {
    breakfast: {
      title: "Oatmeal with Fruits",
      description: "A healthy and filling breakfast option with complex carbs and natural sugars.",
      ayurvedicInfo: {
        dosha: "Balances Vata and Pitta, increases Kapha in excess",
        qualities: "Heavy, moist, nourishing, grounding",
        benefits: [
          "Supports Ojas (vitality)",
          "Nourishes Dhatus (tissues)",
          "Promotes digestive strength (Agni)",
          "Calms the nervous system"
        ],
        bestTime: "6-10 AM (Kapha time of day)",
        spices: "Cinnamon, cardamom, nutmeg (enhance digestion)"
      },
      modernNutrition: {
        calories: 350,
        protein: "12g",
        carbs: "58g",
        fat: "6g",
        fiber: "8g",
        keyNutrients: [
          "Rich in Beta-glucan (supports heart health)",
          "High in B-vitamins (energy production)",
          "Good source of antioxidants",
          "Low glycemic index (sustained energy)"
        ]
      },
      ingredients: [
        "1/2 cup rolled oats",
        "1 cup almond milk",
        "1/2 banana, sliced",
        "1/4 cup mixed berries",
        "1 tbsp honey",
        "1 tbsp chia seeds"
      ],
      instructions: [
        "Bring almond milk to a boil in a small saucepan.",
        "Add oats and reduce heat to medium-low.",
        "Cook for 5-7 minutes, stirring occasionally.",
        "Top with banana, berries, honey, and chia seeds."
      ]
    },
    lunch: {
      title: "Quinoa Salad Bowl",
      description: "A protein-packed lunch with fresh vegetables and a light dressing.",
      ayurvedicInfo: {
        dosha: "Balances Vata and Pitta, light for Kapha",
        qualities: "Light, dry, cooling, easy to digest",
        benefits: [
          "Supports Pitta dosha with cooling ingredients",
          "Enhances digestive fire (Agni)",
          "Provides sustained energy",
          "Detoxifying properties"
        ],
        bestTime: "12-2 PM (Pitta time of day)",
        spices: "Cumin, coriander, fennel (aids digestion)"
      },
      modernNutrition: {
        calories: 420,
        protein: "18g",
        carbs: "55g",
        fat: "15g",
        fiber: "12g",
        keyNutrients: [
          "Complete plant-based protein",
          "Rich in iron and magnesium",
          "High in fiber and antioxidants",
          "Source of healthy omega-3s"
        ]
      },
      ingredients: [
        "1/2 cup cooked quinoa",
        "1 cup mixed greens",
        "1/4 avocado, diced",
        "1/4 cup cherry tomatoes, halved",
        "1/4 cup cucumber, diced",
        "2 tbsp feta cheese",
        "1 tbsp olive oil",
        "1 tbsp lemon juice"
      ],
      instructions: [
        "Combine all vegetables and quinoa in a bowl.",
        "Whisk together olive oil, lemon juice, salt, and pepper.",
        "Drizzle dressing over the salad and toss to combine.",
        "Top with feta cheese and serve."
      ]
    },
    dinner: {
      title: "Grilled Salmon with Vegetables",
      description: "A light yet satisfying dinner rich in omega-3s and fiber.",
      ayurvedicInfo: {
        dosha: "Balances Vata, good for Kapha, use in moderation for Pitta",
        qualities: "Heavy, oily, nourishing, building",
        benefits: [
          "Nourishes all Dhatus (tissues)",
          "Supports nervous system",
          "Promotes Ojas (vital essence)",
          "Strengthens reproductive system"
        ],
        bestTime: "6-8 PM (Vata time of day)",
        spices: "Turmeric, black pepper, ginger (aids digestion)"
      },
      modernNutrition: {
        calories: 480,
        protein: "35g",
        carbs: "30g",
        fat: "25g",
        omega3: "2.5g",
        keyNutrients: [
          "Excellent source of Omega-3 fatty acids",
          "High in Vitamin D and B12",
          "Rich in selenium and potassium",
          "Anti-inflammatory properties"
        ]
      },
      ingredients: [
        "1 salmon fillet (6oz)",
        "1 cup mixed vegetables (broccoli, carrots, bell peppers)",
        "1 tbsp olive oil",
        "1/2 lemon, sliced",
        "1 clove garlic, minced",
        "1/2 tsp dried herbs",
        "Salt and pepper to taste"
      ],
      instructions: [
        "Preheat grill to medium-high heat.",
        "Season salmon with salt, pepper, and herbs.",
        "Toss vegetables with olive oil, garlic, salt, and pepper.",
        "Grill salmon for 4-5 minutes per side.",
        "Grill vegetables until tender, about 8-10 minutes.",
        "Serve with lemon wedges."
      ]
    }
  };

  // Prepare chart data
  const historicalCalorieData = useMemo(() => {
    if (!dietHistory) return [];
    
    // Group calories by date
    const grouped = dietHistory.reduce((acc: Record<string, number>, item) => {
      const dateKey = format(new Date(item.date), 'yyyy-MM-dd');
      acc[dateKey] = (acc[dateKey] || 0) + item.calories;
      return acc;
    }, {});

    // Sort dates
    return Object.keys(grouped).sort().map(date => ({
      date: format(new Date(date), 'MMM dd'),
      fullDate: date,
      calories: grouped[date]
    }));
  }, [dietHistory]);
  const historicalWaterData = useMemo(() => {
    if (!waterHistory) return [];
    
    // Group water by date
    const grouped = waterHistory.reduce((acc: Record<string, number>, item) => {
      const dateKey = format(new Date(item.date), 'yyyy-MM-dd');
      acc[dateKey] = (acc[dateKey] || 0) + item.amountMl;
      return acc;
    }, {});

    // Sort dates
    return Object.keys(grouped).sort().map(date => ({
      date: format(new Date(date), 'MMM dd'),
      fullDate: date,
      amount: grouped[date]
    }));
  }, [waterHistory]);

  const weeklyHydrationData = useMemo(() => {
    const today = new Date();
    const start = startOfWeek(today, { weekStartsOn: 1 });
    const end = endOfWeek(today, { weekStartsOn: 1 });
    
    const daysInWeek = eachDayOfInterval({ start, end });
    
    return daysInWeek.map(day => {
      const dateKey = format(day, 'yyyy-MM-dd');
      const histEntry = historicalWaterData.find(h => h.fullDate === dateKey);
      return {
        day: format(day, 'EEE'),
        amount: histEntry ? histEntry.amount : 0,
        isToday: isSameDay(day, today)
      };
    });
  }, [historicalWaterData]);

  // Prepare chart data for weekly hydration (focused view)

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-4 sm:p-6 overflow-x-hidden">
      <div className="w-full mx-auto space-y-4 sm:space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Health Tracking</h1>
            <p className="text-gray-600 mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • Monitor your daily wellness progress
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <div className="w-2 h-2 bg-sky-500 rounded-full"></div>
                Water Intake
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-sky-600 mb-2">{progress.waterMl}<span className="text-lg text-gray-500">/{progress.waterGoalMl} ml</span></div>
              <Progress value={Math.round(progress.waterMl / progress.waterGoalMl * 100)} className="mb-4 h-2" />
              <div className="text-sm text-emerald-600 mb-3">↑ {Math.round(progress.waterMl / progress.waterGoalMl * 100)}% of daily goal</div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => updateWater(250)} className="text-xs">+250ml</Button>
                <Button size="sm" variant="outline" onClick={() => updateWater(500)} className="text-xs">+500ml</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                Meals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-600 mb-2">{progress.mealsTaken}<span className="text-lg text-gray-500">/{progress.mealsPlanned}</span></div>
              <div className="text-sm text-emerald-600 mb-3">↑ {Math.round(progress.mealsTaken / progress.mealsPlanned * 100)}% completed</div>
              <Button size="sm" onClick={markMealTaken} className="bg-emerald-500 hover:bg-emerald-600">Mark Meal</Button>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                Smart Reminders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <Switch checked={reminders} onCheckedChange={toggleReminders} />
                <div className="text-sm text-gray-600">Auto notifications</div>
              </div>
              {notif && (
                <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">
                  <div className="font-medium text-sky-800">💧 Hydration Reminder</div>
                  <div className="mt-1 text-sky-700">{notif}</div>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => { updateWater(250); setNotif(null); }} className="bg-sky-500 hover:bg-sky-600 text-xs">Done</Button>
                    <Button size="sm" variant="outline" onClick={() => setNotif(null)} className="text-xs">Later</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                Weekly Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-gray-600 leading-relaxed">
                🎯 Hydration improving steadily this week. Keep warm meals and avoid iced drinks in the evening for better results.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <div className="w-3 h-3 bg-sky-500 rounded-full"></div>
                Water Intake History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalWaterData}>
                    <defs>
                      <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      label={{ value: 'ml', angle: -90, position: 'insideLeft', fill: '#64748b' }}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => [`${value} ml`, 'Water Intake']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#3b82f6" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorWater)" 
                    />
                    {historicalWaterData.length > 7 && (
                      <Brush 
                        dataKey="date" 
                        height={30} 
                        stroke="#3b82f6" 
                        fill="#f8fafc"
                        travellerWidth={10}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                Daily Calorie Intake
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-500 mb-2">Calorie Intake (Last 7 Days)</div>
                <div className="h-[calc(100%-1.5rem)] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={historicalCalorieData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="calorieGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickFormatter={(value) => value >= 1000 ? `${value / 1000}k` : value}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="calories" 
                        stroke="#f97316" 
                        strokeWidth={2} 
                        fill="url(#calorieGradient)" 
                        activeDot={{ r: 6, fill: '#ea580c' }}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'white',
                          borderRadius: '0.5rem',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                        }}
                        formatter={(value: number) => [`${value} kcal`, 'Calories']}
                      />
                      <Brush 
                        dataKey="date" 
                        height={30} 
                        stroke="#f97316"
                        fill="#fff7ed"
                        startIndex={Math.max(0, historicalCalorieData.length - 7)}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex items-center justify-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                    <span className="text-gray-600">Calories</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Diet History and Weekly Hydration Section */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Hydration */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-slate-800">Weekly Hydration</CardTitle>
                    <p className="text-xs text-slate-500 mt-1">Track your performance this week</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Droplet className="h-5 w-5 text-blue-500" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[280px] w-full pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyHydrationData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis 
                        dataKey="day" 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#64748b', fontSize: 12 }}
                      />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => [`${value} ml`, 'Hydration']}
                      />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                        {weeklyHydrationData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.isToday ? '#3b82f6' : '#bfdbfe'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100 italic text-xs text-blue-700 text-center">
                  Consistency is key to balancing your {currentUser?.dosha || 'dosha'}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Diet History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-slate-800">Diet History</CardTitle>
                <p className="text-xs text-slate-500 mt-1">Recent meals logged</p>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {dietHistory.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No meals logged yet.</div>
                  ) : (
                    dietHistory.slice(0, 5).map((item) => (
                      <div key={item._id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <div className="font-medium">{item.foodName}</div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(item.date).toLocaleDateString()} • {item.mealType || 'Meal'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{item.calories} kcal</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>


      </div>
    </div>
  );
}
