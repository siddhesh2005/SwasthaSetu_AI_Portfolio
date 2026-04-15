import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "@/context/app-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function DoctorMessages() {
  const { currentUser, doctors, requests, conversations, addMessage } = useAppState();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [realPatients, setRealPatients] = useState<any[]>([]);
  const [patientsLoaded, setPatientsLoaded] = useState(false);

  const doctorProfileId = currentUser?.id || doctors[0]?.id || "d1";

  // Fetch real accepted patients from backend
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setPatientsLoaded(false);
        setRealPatients([]);
        
        const response = await fetch(
          `http://localhost:8000/api/consultation-requests/doctor/${doctorProfileId}?status=accepted`
        );

        if (response.ok) {
          const data = await response.json();
          const patients = (data.data || []).map((req: any) => ({
            id: req._id,
            userId: req.patientId._id,
            doctorId: req.doctorId._id,
            status: req.status,
            createdAt: req.requestedAt,
            acceptedDate: req.acceptedAt,
            patientName: req.patientId.name,
            patientDosha: req.patientId.dosha,
            age: req.patientId.age,
            gender: req.patientId.gender,
            symptoms: req.message || "No symptoms provided",
          }));
          setRealPatients(patients);
          setPatientsLoaded(true);
        }
      } catch (error) {
        console.error("Error fetching patients:", error);
      }
    };

    if (currentUser?.id) {
      fetchPatients();
    }
  }, [doctorProfileId, currentUser?.id]);

  const myPatients = useMemo(() => 
    patientsLoaded ? realPatients : requests.filter(r => r.doctorId === doctorProfileId && r.status === "accepted"), 
    [patientsLoaded, realPatients, requests, doctorProfileId]
  );
  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);

  // Find the selected patient's details
  const activePatient = myPatients.find(r => r.userId === activePatientId) || null;

  // Poll indicator
  const [isSending, setIsSending] = useState(false);

  // Fetch message history for selected patient
  const fetchMessages = async (patientId: string, silent = false) => {
    try {
      const res = await fetch(`/api/messages/history/${patientId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('app:token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        
        // Mark as read after fetching
        fetch(`/api/messages/read/${patientId}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${localStorage.getItem('app:token')}` }
        });
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  useEffect(() => {
    // Set initial active patient if none selected
    if (!activePatientId && myPatients.length > 0) {
      setActivePatientId(myPatients[0].userId);
    }
  }, [myPatients, activePatientId]);

  useEffect(() => {
    if (!activePatientId) return;

    fetchMessages(activePatientId);

    const interval = setInterval(() => {
      fetchMessages(activePatientId, true);
    }, 5000);

    return () => clearInterval(interval);
  }, [activePatientId]);

  const send = async () => {
    if (!activePatientId || !draft.trim()) return;
    const textToSend = draft;
    setDraft("");
    setIsSending(true);

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('app:token')}`
        },
        body: JSON.stringify({
          receiverId: activePatientId,
          receiverModel: 'Patient',
          content: textToSend
        })
      });

      if (res.ok) {
        const newMessage = await res.json();
        setMessages(prev => [...prev, newMessage]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Button variant="outline" onClick={()=> navigate(-1)}>Back</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Patients</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 overflow-y-auto max-h-[500px]">
            {myPatients.map((r) => {
              return (
                <button key={r.userId} onClick={() => setActivePatientId(r.userId)} className={cn("w-full rounded-md border p-3 text-left hover:bg-muted transition-colors", activePatientId === r.userId && "bg-muted")}> 
                  <div className="text-sm font-medium">{r.patientName || `Patient ${r.userId}`}</div>
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-1">{r.symptoms || "Consultation active"}</div>
                </button>
              );
            })}
            {myPatients.length === 0 && <div className="text-sm text-muted-foreground text-center p-4">No active patients</div>}
          </div>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>{activePatient ? `Chat • ${activePatient.patientName || `Patient ${activePatient.userId}`}` : "Chat"}</CardTitle>
        </CardHeader>
        <CardContent>
          {activePatientId ? (
            <div className="flex h-[520px] flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto rounded-md border p-4 bg-muted/20">
                {messages.length === 0 && <div className="text-center text-sm text-muted-foreground flex h-full items-center justify-center">No messages yet. Send a message to start the conversation!</div>}
                {messages.map((m) => {
                  const isDoctor = m.senderModel === 'Doctor';
                  return (
                    <div key={m._id} className={isDoctor ? "flex justify-end" : "flex justify-start"}>
                      <div className="max-w-[75%] relative group">
                        <div className={cn("text-[10px] text-muted-foreground mb-1", isDoctor ? "text-right" : "text-left")}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div className={cn("px-4 py-2 shadow-sm whitespace-pre-wrap break-words", isDoctor ? "rounded-2xl rounded-tr-sm bg-primary text-primary-foreground" : "rounded-2xl rounded-tl-sm bg-background border")}>{m.content}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Input placeholder="Type a message to the patient..." value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e)=>{ if(e.key==='Enter'){ e.preventDefault(); send(); } }} disabled={isSending} />
                <Button onClick={send} disabled={isSending || !draft.trim()}>Send</Button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground flex h-[520px] items-center justify-center">Select a patient to start chatting.</div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
