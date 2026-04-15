import React, { useState, useEffect, useMemo } from "react";
import { Loader, Search, Star, MapPin, Briefcase, MessageSquare } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

export interface DoctorSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  onRequestSent?: () => void;
}

interface Doctor {
  _id: string;
  name: string;
  specialty: string;
  hospital: string;
  location?: string;
  rating: number;
  totalRatings?: number;
  bio?: string;
  experience?: number;
  verified?: boolean;
  phone?: string;
  availability?: {
    days?: string[];
    startTime?: string;
    endTime?: string;
  };
}

export default function DoctorSearchModal({
  open,
  onOpenChange,
  patientId,
  onRequestSent,
}: DoctorSearchModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch doctors on mount and when search query changes
  useEffect(() => {
    if (!open) return;

    const fetchDoctors = async () => {
      setLoading(true);
      try {
        let url = "http://localhost:8000/api/doctors/top-rated?limit=20";
        if (searchQuery.trim()) {
          url = `http://localhost:8000/api/doctors/search/${encodeURIComponent(searchQuery)}`;
        }

        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          setDoctors(data.data || []);
        } else {
          toast({
            title: "Error",
            description: "Failed to fetch doctors",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error fetching doctors:", error);
        toast({
          title: "Error",
          description: "Failed to load doctors. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    // Debounce search
    const timer = setTimeout(fetchDoctors, 300);
    return () => clearTimeout(timer);
  }, [open, searchQuery]);

  const handleSendRequest = async () => {
    if (!selectedDoctor) return;

    setSubmitting(true);
    try {
      const response = await fetch("http://localhost:8000/api/consultation-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          doctorId: selectedDoctor._id,
          message: message || undefined,
        }),
      });

      if (response.ok) {
        toast({
          title: "Request Sent",
          description: `Your consultation request has been sent to Dr. ${selectedDoctor.name}`,
        });
        setSelectedDoctor(null);
        setMessage("");
        onOpenChange(false);
        onRequestSent?.();
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to send request",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error sending request:", error);
      toast({
        title: "Error",
        description: "Failed to send consultation request",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Find & Connect with Doctor</DialogTitle>
        </DialogHeader>

        {!selectedDoctor ? (
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by doctor name, specialty, or hospital..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Doctors List */}
            {loading ? (
              <div className="flex justify-center items-center py-8">
                <Loader className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : doctors.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No doctors found. Try a different search.
              </div>
            ) : (
              <div className="grid gap-3">
                {doctors.map((doctor) => (
                  <Card
                    key={doctor._id}
                    className="p-4 hover:shadow-md transition-all cursor-pointer border hover:border-primary"
                    onClick={() => setSelectedDoctor(doctor)}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg">Dr. {doctor.name}</h3>
                          {doctor.verified && (
                            <Badge variant="secondary" className="text-xs">
                              ✓ Verified
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                          <div className="flex items-center gap-1">
                            <Briefcase className="h-4 w-4" />
                            {doctor.specialty}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {doctor.hospital}
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {doctor.bio || "Experienced healthcare professional"}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center gap-1 mb-2 justify-end">
                          <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                          <span className="font-semibold">{doctor.rating}</span>
                          <span className="text-xs text-muted-foreground">
                            ({doctor.totalRatings || 0})
                          </span>
                        </div>
                        {doctor.experience && (
                          <div className="text-xs text-muted-foreground">
                            {doctor.experience}+ years exp
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          // Doctor Details & Request Form
          <div className="space-y-4">
            <Button
              variant="outline"
              onClick={() => setSelectedDoctor(null)}
              className="w-full"
            >
              ← Back to Doctors
            </Button>

            <Card className="p-6 bg-muted/50">
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold">Dr. {selectedDoctor.name}</h2>
                  <p className="text-muted-foreground">{selectedDoctor.specialty}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      RATING
                    </p>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-bold">{selectedDoctor.rating}</span>
                      <span className="text-xs text-muted-foreground">
                        ({selectedDoctor.totalRatings || 0} reviews)
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      EXPERIENCE
                    </p>
                    <p className="font-semibold">
                      {selectedDoctor.experience || 5}+ years
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      HOSPITAL
                    </p>
                    <p className="font-semibold">{selectedDoctor.hospital}</p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      LOCATION
                    </p>
                    <p className="font-semibold">{selectedDoctor.location || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                    BIO
                  </p>
                  <p className="text-sm">
                    {selectedDoctor.bio ||
                      "Experienced healthcare professional with a focus on patient wellness."}
                  </p>
                </div>

                {selectedDoctor.availability?.days && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      AVAILABILITY
                    </p>
                    <p className="text-sm">
                      {selectedDoctor.availability.days.join(", ")} •{" "}
                      {selectedDoctor.availability.startTime} -{" "}
                      {selectedDoctor.availability.endTime}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Message Section */}
            <div className="space-y-2">
              <label className="text-sm font-semibold flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Message (Optional)
              </label>
              <Textarea
                placeholder="Describe your health concerns, symptoms, or reason for consultation..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-[120px]"
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground">{message.length}/1000</p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setSelectedDoctor(null)}
                disabled={submitting}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSendRequest}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  "Send Request"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
