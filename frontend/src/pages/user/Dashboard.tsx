import React, { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppState, type Doctor } from "@/context/app-state";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ChefHat, Salad, Stethoscope, ScanLine, Bot, Droplet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import DoctorSearchModal from "@/components/doctor/DoctorSearchModal";
import MealPlanWeekly, { type DayMealPlan } from "@/components/doctor/dietPlan/MealPlanWeekly";
import { convertTo7DayWeeklyPlan, getOneWeekFromToday } from "@/lib/mealPlanUtils";

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    currentUser,
    progress,
    dietPlan,
    dietHistory,
    doctors,
    requests,
    setRequests,
    notifications,
    addNotification,
    markAllRead,
    markNotificationRead,
    markMealTaken,
    waterHistory,
    updateWater,
    setDietHistory,
  } = useAppState();

  const [connectOpen, setConnectOpen] = useState(false);
  const [weeklyDietPlan, setWeeklyDietPlan] = useState<DayMealPlan[] | null>(null);
  const [planDates, setPlanDates] = useState<{ startDate?: string; endDate?: string }>({});
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor & {
    experience?: string;
    bio?: string;
    hospital?: string;
    location?: string;
    availability?: string;
  } | null>(null);
  const [dietPlanOpen, setDietPlanOpen] = useState(false);

  // Fetch weekly diet plan from backend
  useEffect(() => {
    const fetchWeeklyDietPlan = async () => {
      if (!currentUser || currentUser.role !== "patient") return;

      try {
        console.log("[DEBUG] Dashboard fetching diet plan for patient ID:", currentUser.id);
        const response = await fetch(`/api/patients/${currentUser.id}/diet-plan`);
        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] Dashboard fetched diet plan result:", {
            weeklyDietPlanExists: !!data.weeklyDietPlan,
            patientId: data.patientId,
            planStartDate: data.weeklyDietPlan?.startDate
          });
          
          if (data.weeklyDietPlan && data.weeklyDietPlan.days) {
            console.log("[DEBUG] Setting weekly diet plan with", data.weeklyDietPlan.days.length, "days");
            setWeeklyDietPlan(data.weeklyDietPlan.days);
            setPlanDates({
              startDate: data.weeklyDietPlan.startDate,
              endDate: data.weeklyDietPlan.endDate,
            });
          }
        }
      } catch (error) {
        console.error("Failed to fetch weekly diet plan:", error);
      }
    };

    fetchWeeklyDietPlan();
  }, [currentUser]);

  // Fetch latest diet history to catch updates from WhatsApp
  useEffect(() => {
    const fetchLatestDietHistory = async () => {
      if (!currentUser || currentUser.role !== "patient") return;
      try {
        const response = await fetch(`/api/diet-history/${currentUser.id}`);
        if (response.ok) {
          const historyData = await response.json();
          setDietHistory(historyData || []);
        }
      } catch (error) {
        console.error("Failed to fetch latest diet history:", error);
      }
    };

    fetchLatestDietHistory();
  }, [currentUser, setDietHistory]);


  // Find the doctor who assigned the diet plan
  const assignedDoctor = useMemo(() => {
    if (!dietPlan) return null;
    const acceptedRequest = requests.find(r => r.status === "accepted");
    if (acceptedRequest) {
      return doctors.find(d => d.id === acceptedRequest.doctorId);
    }
    return null;
  }, [dietPlan, requests, doctors]);

  // For demo purposes, show all doctors as consulted
  const consultedDoctors = [...doctors];
  
  // In a real app, you would use this logic:
  // const consultedDoctorIds = requests.map(r => r.doctorId);
  // const consultedDoctors = doctors.filter(d => consultedDoctorIds.includes(d.id));

  const statCards = [
    { 
      title: "Dosha", 
      icon: Bot, 
      value: currentUser?.dosha || "Kapha", 
      subtitle: "Complete quiz to personalize",
      bgGradient: "from-emerald-500 to-teal-400",
      iconColor: "text-white"
    },
    { 
      title: "Water Intake", 
      icon: Droplet, 
      value: `${progress.waterMl} / ${progress.waterGoalMl} ml`, 
      subtitle: "Track hydration (Click to add +250ml)",
      bgGradient: "from-blue-500 to-cyan-400",
      iconColor: "text-white",
      onClick: () => updateWater(250)
    },
    { 
      title: "Meals", 
      icon: Salad, 
      value: `${progress.mealsTaken}/${progress.mealsPlanned}`, 
      subtitle: "Click to mark as taken",
      bgGradient: "from-amber-500 to-yellow-400",
      iconColor: "text-white",
      onClick: markMealTaken
    },
    { 
      title: "Last Plan", 
      icon: ChefHat, 
      value: dietPlan ? dietPlan.date : "None", 
      subtitle: "Generate a plan to get started",
      bgGradient: "from-rose-500 to-pink-400",
      iconColor: "text-white"
    }
  ];

  // Animation variants for cards
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
    hover: { y: -5, transition: { duration: 0.2 } }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-slate-50 p-4 sm:p-6 overflow-x-hidden">
      <div className="w-full mx-auto space-y-4 sm:space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Welcome back, {currentUser?.name || 'Guest'}
            </h1>
            <p className="text-slate-500 mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((item, index) => (
            <motion.div 
              key={index} 
              variants={cardVariants} 
              initial="hidden" 
              animate="visible" 
              whileHover="hover"
              onClick={item.onClick}
              className={item.onClick ? "cursor-pointer" : ""}
            >
              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
                <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${item.bgGradient} rounded-full -mr-12 -mt-12 opacity-10`}></div>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                  <CardTitle className="text-sm font-medium text-slate-700">{item.title}</CardTitle>
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${item.bgGradient} ${item.iconColor} shadow-md`}>
                    <item.icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent className="relative z-10">
                  <div className="text-2xl font-bold text-slate-800">{item.value}</div>
                  <p className="text-xs text-slate-500">{item.subtitle}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Second Row: Weekly Diet Plan */}
        <AnimatePresence>
          {weeklyDietPlan && weeklyDietPlan.length > 0 ? (
            <motion.div key="weekly-diet-plan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <MealPlanWeekly
                weekPlan={weeklyDietPlan}
                assignedDoctor={assignedDoctor?.name}
                startDate={planDates.startDate}
                endDate={planDates.endDate}
              />
            </motion.div>
          ) : dietPlan && dietPlan.meals && dietPlan.meals.length > 0 ? (
            <motion.div key="diet-plan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <MealPlanWeekly
                weekPlan={convertTo7DayWeeklyPlan(
                  [{ meals: dietPlan.meals }], 
                  getOneWeekFromToday()
                )}
                assignedDoctor={assignedDoctor?.name}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
        {/* Third Row: Consulted Doctors and Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
          {/* Left: Consulted Doctors */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover="hover">
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-slate-800">Consulted Doctors</CardTitle>
                    <p className="text-xs text-slate-500 mt-1">Your healthcare providers</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Stethoscope className="h-5 w-5 text-emerald-500" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {consultedDoctors.length === 0 ? (
                  <div className="text-sm text-muted-foreground">You have not consulted any doctors yet.</div>
                ) : (
                  <div className="space-y-3">
                    {consultedDoctors.map((d) => (
                      <Card
                        key={d.id}
                        className="p-3 bg-white/70 backdrop-blur-sm border shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                        onClick={() => setSelectedDoctor(d)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{d.name}</div>
                            <div className="text-xs text-muted-foreground">{d.specialty}</div>
                          </div>
                          <Badge variant="secondary">★ {d.rating}</Badge>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>



          {/* Right: Quick Actions */}
          <div className="space-y-4">
            {/* Quick Actions */}
            <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover="hover">
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3">
                  {/* Connect with Doctor */}
                  <DoctorSearchModal
                    open={connectOpen}
                    onOpenChange={setConnectOpen}
                    patientId={currentUser?.id || ""}
                    onRequestSent={() => {
                      toast({
                        title: "Consultation requested",
                        description: "Your request has been sent to the doctor. You'll receive a notification when they respond."
                      });
                    }}
                  />
                  
                  <Button 
                    variant="outline" 
                    className="w-full flex gap-2"
                    onClick={() => setConnectOpen(true)}
                  >
                    <Stethoscope className="h-4 w-4" /> Connect with Doctor
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full flex gap-2" 
                    onClick={() => navigate('/recipes')}
                  >
                    <ChefHat className="h-4 w-4" /> Generate Recipe
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full flex gap-2" 
                    onClick={() => navigate('/scan')}
                  >
                    <ScanLine className="h-4 w-4" /> Scan Barcode
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* Doctor Details Dialog */}
        <Dialog open={!!selectedDoctor} onOpenChange={(open) => !open && setSelectedDoctor(null)}>
          <DialogContent className="sm:max-w-2xl">
            {selectedDoctor && (
              <div className="space-y-6">
                <DialogHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogTitle className="text-2xl">{selectedDoctor.name}</DialogTitle>
                      <DialogDescription className="text-base">
                        {selectedDoctor.specialty}
                      </DialogDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-sm px-2 py-1">
                        ★ {selectedDoctor.rating}
                      </Badge>
                    </div>
                  </div>
                </DialogHeader>
                
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Left Column */}
                  <div className="space-y-4">
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">ABOUT</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedDoctor.bio || 'Experienced healthcare professional with a focus on patient wellness and preventive care.'}
                      </p>
                    </div>
                    
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">SPECIALIZATIONS</h4>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs">General Medicine</Badge>
                        {selectedDoctor.specialty && (
                          <Badge variant="outline" className="text-xs">{selectedDoctor.specialty}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Right Column */}
                  <div className="space-y-4">
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">LOCATION</h4>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{selectedDoctor.hospital || 'City General Hospital'}</p>
                        <p className="text-sm text-muted-foreground">
                          {selectedDoctor.location || '123 Main St, City, Country'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">AVAILABILITY</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedDoctor.availability || 'Monday - Friday, 9:00 AM - 5:00 PM'}
                      </p>
                      {selectedDoctor.experience && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {selectedDoctor.experience} years of experience
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-3 pt-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedDoctor(null)}
                    className="px-6"
                  >
                    Close
                  </Button>
                  <Button 
                    onClick={() => {
                      if (!currentUser) {
                        toast({
                          variant: "destructive",
                          title: "Authentication required",
                          description: "Please sign in to request a consultation."
                        });
                        return;
                      }
                      
                      const newRequest = {
                        id: `req_${Date.now()}`,
                        userId: currentUser.id,
                        doctorId: selectedDoctor.id,
                        status: "pending" as const,
                        createdAt: new Date().toISOString(),
                        patientName: currentUser.name,
                        patientDosha: currentUser.dosha
                      };
                      
                      setRequests([...requests, newRequest]);
                      setSelectedDoctor(null);
                      addNotification({
                        type: "doctor",
                        title: "Consultation requested",
                        message: `We'll connect you with Dr. ${selectedDoctor.name} shortly.`
                      });
                      toast({
                        title: "Consultation requested",
                        description: `We'll connect you with Dr. ${selectedDoctor.name} shortly. You'll see updates in Notifications.`
                      });
                    }}
                    className="px-6"
                  >
                    Request Consultation
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Notifications */}
        <motion.div variants={cardVariants} initial="hidden" animate="visible" whileHover="hover">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Notifications</CardTitle>
              <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {notifications.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No notifications yet.</div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div key={n.id} className="flex items-start gap-3 rounded-md border p-2 hover:bg-muted transition-colors">
                      <span className={`mt-1 inline-block h-2 w-2 rounded-full ${n.read ? 'bg-muted' : 'bg-primary'}`} />
                      <div className="flex-1">
                        <div className="text-sm font-medium">{n.title}</div>
                        <div className="text-xs text-muted-foreground">{n.message}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-[10px] text-muted-foreground">{new Date(n.time).toLocaleTimeString()}</div>
                        <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>Mark read</Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Previous Meals */}
        <AnimatePresence>
          <motion.div key="diet-history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Meal History</CardTitle>
                  <CardDescription>Track your dietary consistency</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setDietPlanOpen(true)}>
                  View Plan
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                  {dietHistory.filter(h => new Date(h.date).toDateString() === new Date().toDateString()).length === 0 ? (
                    <div className="text-sm text-slate-500 p-6 text-center border-2 rounded-xl border-dashed">
                      No meals logged for today. 
                      <div className="mt-2 text-xs">Mark your meals to see them appear here!</div>
                    </div>
                  ) : (
                    dietHistory
                      .filter(h => new Date(h.date).toDateString() === new Date().toDateString())
                      .map((m) => (
                      <div key={m._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-lg shadow-sm hover:shadow-md transition-shadow bg-white gap-2">
                        <div>
                          <div className="font-medium text-slate-800">{m.foodName}</div>
                          <div className="text-xs text-muted-foreground flex gap-2 items-center mt-1">
                            <span>{new Date(m.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            •
                            <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-600 border-slate-200">
                              {m.mealType || 'Meal'}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right flex items-center justify-end">
                          <div className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-sm border border-emerald-100">
                            {m.calories ? `${m.calories} kcal` : '-- kcal'}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Full Diet Plan Modal */}
      <Dialog open={dietPlanOpen} onOpenChange={setDietPlanOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Complete Diet Plan</DialogTitle>
            <DialogDescription>
              Your personalized diet plan for {dietPlan?.date}
            </DialogDescription>
          </DialogHeader>
          {dietPlan && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-gray-700">
                <thead className="text-xs text-gray-500 uppercase bg-gray-100">
                  <tr>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Meal</th>
                    <th className="px-3 py-2">Properties</th>
                    <th className="px-3 py-2">Calories</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {dietPlan.meals.map((m, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">{m.time}</td>
                      <td className="px-3 py-2">{m.name}</td>
                      <td className="px-3 py-2 flex flex-wrap gap-1">
                        {m.properties.map((p, i) => (
                          <Badge key={i} variant="secondary">{p}</Badge>
                        ))}
                      </td>
                      <td className="px-3 py-2">{m.calories}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
