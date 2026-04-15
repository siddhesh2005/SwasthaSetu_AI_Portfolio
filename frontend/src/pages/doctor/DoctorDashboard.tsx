"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppState, type ConsultRequest } from "@/context/app-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { 
  Clock, 
  CheckCircle, 
  Users, 
  FileText, 
  Activity,
  Calendar,
  ArrowLeft,
  Loader
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function DoctorDashboard() {
  const { currentUser, doctors, requests, setRequests } = useAppState();
  const [selectedPatient, setSelectedPatient] = useState<ConsultRequest | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [realRequests, setRealRequests] = useState<ConsultRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const doctorProfileId = currentUser?.id || doctors[0]?.id || "d1";
  const [realRequestsLoaded, setRealRequestsLoaded] = useState(false);

  // Fetch real consultation requests from backend
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        setRealRequestsLoaded(false);
        setRealRequests([]);
        const response = await fetch(
          `http://localhost:8000/api/consultation-requests/doctor/${doctorProfileId}`
        );

        if (response.ok) {
          const data = await response.json();
          const consultRequests = (data.data || []).map((req: any) => ({
            id: req._id,
            userId: req.patientId._id,
            doctorId: req.doctorId._id,
            status: req.status,
            createdAt: req.requestedAt,
            acceptedDate: req.acceptedAt,
            patientName: req.patientId.name,
            patientDosha: req.patientId.dosha,
            patientProfile: {
              id: req.patientId._id,
              name: req.patientId.name,
              dosha: req.patientId.dosha,
              gender: req.patientId.gender,
              age: req.patientId.age,
              phone: req.patientId.contact,
              address: req.patientId.address?.city || "",
              height: req.patientId.height,
              weight: req.patientId.weight,
              allergies: req.patientId.allergies?.join(", ") || "",
              conditions: req.patientId.diseases?.join(", ") || "",
              lifestyle: "",
              medicalHistory: req.patientId.diseases?.join(", ") || "",
              medications: "",
              habits: "",
              sleepPattern: "",
              digestion: null,
              emergencyContact: "",
              notes: req.message || "",
            },
            age: req.patientId.age,
            gender: req.patientId.gender,
            symptoms: req.message || "No symptoms provided",
            weight: req.patientId.weight,
            height: req.patientId.height,
          }));
          setRealRequests(consultRequests);
          setRealRequestsLoaded(true);
        }
      } catch (error) {
        console.error("Error fetching consultation requests:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load consultation requests"
        });
      } finally {
        setLoading(false);
      }
    };

    if (currentUser?.id) {
      fetchRequests();
    }
  }, [doctorProfileId, currentUser?.id]);

  // Use real requests after successful backend load or fallback to mock when backend isn't ready
  const allRequests = realRequestsLoaded ? realRequests : requests;

  // Get pending requests
  const pendingRequests = useMemo(() => 
    allRequests.filter(request => request.status === "pending"),
    [allRequests]
  );

  // Get counts for different statuses
  const stats = useMemo(() => ({
    pending: allRequests.filter(r => r.status === "pending").length,
    active: allRequests.filter(r => r.status === "accepted").length,
    consulted: allRequests.filter(r => r.status === "rejected").length, // Using rejected as consulted
    total: allRequests.length,
  }), [allRequests]);

  // Helper function to get patient name
  const getPatientName = (request: ConsultRequest) => {
    return request.patientName || request.patientProfile?.name || "Unknown Patient";
  };

  // Helper function to get patient dosha
  const getPatientDosha = (request: ConsultRequest) => {
    return request.patientDosha || request.patientProfile?.dosha || "N/A";
  };

  // Helper function to get patient age
  const getPatientAge = (request: ConsultRequest) => {
    return request.age || request.patientProfile?.age || 0;
  };

  // Helper function to get patient gender
  const getPatientGender = (request: ConsultRequest) => {
    return request.gender || request.patientProfile?.gender || "N/A";
  };

  // Helper function to get patient symptoms
  const getPatientSymptoms = (request: ConsultRequest) => {
    return request.symptoms || request.patientProfile?.conditions || "No symptoms provided";
  };

  // Helper function to get patient weight
  const getPatientWeight = (request: ConsultRequest) => {
    return request.weight || request.patientProfile?.weight;
  };

  // Helper function to get patient height
  const getPatientHeight = (request: ConsultRequest) => {
    return request.height || request.patientProfile?.height;
  };

  // Helper function to get patient emergency contact
  const getPatientEmergencyContact = (request: ConsultRequest) => {
    return request.emergencyContact || request.patientProfile?.emergencyContact || "No emergency contact provided";
  };

  // Helper function to get patient lifestyle
  const getPatientLifestyle = (request: ConsultRequest) => {
    return request.lifestyle || request.patientProfile?.lifestyle || "No lifestyle information provided";
  };

  // Helper function to get patient documents
  const getPatientDocuments = (request: ConsultRequest) => {
    return request.documents || request.patientProfile?.documents || [];
  };

  // Handle patient selection
  const handleSelectPatient = (request: ConsultRequest) => {
    if (request?.id) {
      setSelectedPatient(request);
      setSearchParams({ patient: request.id });
    }
  };

  // Handle accepting a request
  const handleAcceptRequest = async (id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/consultation-requests/${id}/accept`,
        { method: "PUT" }
      );

      if (response.ok) {
        const result = await response.json();
        // Update local state
        setRealRequests(prevRequests =>
          prevRequests.map(request =>
            request.id === id
              ? { ...request, status: "accepted" as const, acceptedDate: new Date().toISOString() }
              : request
          )
        );

        if (selectedPatient?.id === id) {
          setSelectedPatient(prev =>
            prev ? { ...prev, status: "accepted", acceptedDate: new Date().toISOString() } : null
          );
        }

        toast({
          title: "Accepted",
          description: "Consultation request has been accepted."
        });
      } else {
        throw new Error("Failed to accept request");
      }
    } catch (error) {
      console.error("Error accepting request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to accept consultation request"
      });
    }
  };

  // Handle rejecting a request
  const handleRejectRequest = async (id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/consultation-requests/${id}/reject`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Request rejected by doctor" })
        }
      );

      if (response.ok) {
        // Update local state
        setRealRequests(prevRequests =>
          prevRequests.map(request =>
            request.id === id
              ? { ...request, status: "rejected" as const }
              : request
          )
        );

        if (selectedPatient?.id === id) {
          setSelectedPatient(prev =>
            prev ? { ...prev, status: "rejected" } : null
          );
        }

        toast({
          title: "Rejected",
          description: "Consultation request has been rejected."
        });
      } else {
        throw new Error("Failed to reject request");
      }
    } catch (error) {
      console.error("Error rejecting request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to reject consultation request"
      });
    }
  };

  // Load selected patient from URL on mount
  useEffect(() => {
    const patientId = searchParams.get("patient");
    if (patientId) {
      const request = allRequests.find(r => r.id === patientId);
      if (request) setSelectedPatient(request);
    }
  }, [searchParams, allRequests]);

  // If a patient is selected, show patient details
  if (selectedPatient) {
    return (
      <div className="p-6">
        {/* Back Navigation */}
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedPatient(null);
              setSearchParams({});
            }}
            className="text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
        <div className="grid gap-8 lg:grid-cols-3">
            {/* Patient Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Patient Header Card */}
              <Card className="shadow-sm border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xl font-semibold text-blue-700">
                        {getPatientName(selectedPatient)
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-semibold text-gray-900">{getPatientName(selectedPatient)}</h2>
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                        <span>{getPatientGender(selectedPatient)}, {getPatientAge(selectedPatient)} years</span>
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                          {getPatientDosha(selectedPatient)} Constitution
                        </span>
                      </div>
                      <div className="mt-3 p-4 bg-orange-50 rounded-lg border-l-4 border-orange-400">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium text-orange-800">Chief Complaint:</span> {getPatientSymptoms(selectedPatient)}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Information */}
              <Card className="shadow-sm border-gray-200">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-lg font-medium text-gray-900">Patient Details</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Physical Metrics</label>
                        <div className="mt-2 space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Weight:</span>
                            <span className="text-sm font-medium text-gray-900">
                              {getPatientWeight(selectedPatient) ? `${getPatientWeight(selectedPatient)} kg` : "Not provided"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Height:</span>
                            <span className="text-sm font-medium text-gray-900">
                              {getPatientHeight(selectedPatient) ? `${getPatientHeight(selectedPatient)} cm` : "Not provided"}
                            </span>
                          </div>
                          {getPatientWeight(selectedPatient) && getPatientHeight(selectedPatient) && (
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">BMI:</span>
                              <span className="text-sm font-medium text-gray-900">
                                {(Number(getPatientWeight(selectedPatient)) / Math.pow(Number(getPatientHeight(selectedPatient)) / 100, 2)).toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Contact Information</label>
                        <div className="mt-2">
                          <p className="text-sm text-gray-900">
                            {getPatientEmergencyContact(selectedPatient)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Lifestyle & Background</label>
                        <p className="mt-2 text-sm text-gray-900 leading-relaxed">
                          {getPatientLifestyle(selectedPatient)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Medical Documents */}
                  {getPatientDocuments(selectedPatient).length > 0 && (
                    <div className="mt-8 pt-6 border-t border-gray-100">
                      <h3 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
                        <FileText className="w-4 h-4 mr-2" />
                        Medical Documents ({getPatientDocuments(selectedPatient).length})
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {getPatientDocuments(selectedPatient).map((doc: any, index: number) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                          >
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                                <FileText className="w-4 h-4 text-blue-600" />
                              </div>
                              <span className="text-sm font-medium text-gray-900">{doc.name}</span>
                            </div>
                            <Button variant="outline" size="sm" className="text-blue-600 border-blue-200 hover:bg-blue-50">
                              View
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Consultation Actions */}
            <div className="space-y-6">
              {/* Status Card */}
              <Card className="shadow-sm border-gray-200">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-lg font-medium text-gray-900">Consultation Status</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-6">
                    <div className="text-center">
                      <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                        selectedPatient.status === 'pending' 
                          ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                          : selectedPatient.status === 'accepted'
                          ? 'bg-green-50 text-green-800 border border-green-200'
                          : 'bg-gray-50 text-gray-800 border border-gray-200'
                      }`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          selectedPatient.status === 'pending' ? 'bg-yellow-500' :
                          selectedPatient.status === 'accepted' ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                        {selectedPatient.status.charAt(0).toUpperCase() + selectedPatient.status.slice(1)}
                      </div>
                    </div>
                    
                    {selectedPatient.status === "pending" && (
                      <div className="space-y-3">
                        <Button
                          onClick={() => handleAcceptRequest(selectedPatient.id)}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Accept Consultation
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleRejectRequest(selectedPatient.id)}
                          className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          Decline Request
                        </Button>
                      </div>
                    )}

                    {selectedPatient.status === "accepted" && (
                      <div className="space-y-3">
                        <div className="text-center text-sm text-gray-600">
                          <p>Consultation accepted on</p>
                          <p className="font-medium text-gray-900">
                            {selectedPatient.acceptedDate 
                              ? new Date(selectedPatient.acceptedDate).toLocaleDateString('en-US', { 
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })
                              : 'Date not available'
                            }
                          </p>
                        </div>
                        <Button
                          onClick={() => {
                            window.location.href = `/doctor/diet-generator?patientId=${selectedPatient.userId}`;
                          }}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          Generate Diet Plan
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Patient Timeline */}
              <Card className="shadow-sm border-gray-200">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-lg font-medium text-gray-900">Timeline</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Request Submitted</p>
                        <p className="text-xs text-gray-500">
                          {new Date(selectedPatient.createdAt || Date.now()).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                    {selectedPatient.acceptedDate && (
                      <div className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Consultation Accepted</p>
                          <p className="text-xs text-gray-500">
                            {new Date(selectedPatient.acceptedDate).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
      </div>
    );
  }

  // Main dashboard view
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading consultation requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Clean Stats Grid */}
      <div className="grid gap-6 md:grid-cols-4 mb-8">
          {/* Pending Card */}
          <Card className="shadow-sm border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                    Pending
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 mt-2">
                    {stats.pending}
                  </p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                Awaiting response
              </p>
            </CardContent>
          </Card>

          {/* Active Card */}
          <Card className="shadow-sm border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                    Active
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 mt-2">
                    {stats.active}
                  </p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <Activity className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                Under treatment
              </p>
            </CardContent>
          </Card>

          {/* Completed Card */}
          <Card className="shadow-sm border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                    Completed
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 mt-2">
                    {stats.consulted}
                  </p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                Consultations done
              </p>
            </CardContent>
          </Card>

          {/* Total Card */}
          <Card className="shadow-sm border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                    Total
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 mt-2">
                    {stats.total}
                  </p>
                </div>
                <div className="p-3 bg-gray-100 rounded-lg">
                  <Users className="w-6 h-6 text-gray-600" />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                All patients
              </p>
            </CardContent>
          </Card>
        </div>

      {/* Clean Consultation Requests */}
      <Card className="shadow-sm border-gray-200">
          <CardHeader className="border-b border-gray-100 bg-white">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-medium text-gray-900">
                  Consultation Requests
                </CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Review and manage patient requests
                </p>
              </div>
              {pendingRequests.length > 0 && (
                <span className="px-3 py-1 text-sm bg-blue-50 text-blue-700 rounded-lg font-medium border border-blue-200">
                  {pendingRequests.length} pending
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {pendingRequests.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-12 h-12 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-900 mb-1">No pending requests</h3>
                <p className="text-sm text-gray-500">
                  All consultation requests have been reviewed
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingRequests.map((request, index) => (
                  <div
                    key={request.id}
                    className="p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex space-x-4">
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-700">
                            {getPatientName(request)
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <h4 className="text-sm font-medium text-gray-900">
                              {getPatientName(request)}
                            </h4>
                            <span className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded border border-blue-200">
                              {getPatientDosha(request)}
                            </span>
                          </div>
                          <div className="flex items-center mt-1 text-sm text-gray-500 space-x-4">
                            <span>{getPatientGender(request)?.toLowerCase() || 'N/A'}, {getPatientAge(request)} years</span>
                            <span className="flex items-center">
                              <Calendar className="w-3 h-3 mr-1" />
                              {new Date(request.createdAt || Date.now()).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Chief complaint:</span> {getPatientSymptoms(request)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSelectPatient(request)}
                          className="border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          Review
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRejectRequest(request.id)}
                          className="border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          Decline
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleAcceptRequest(request.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Accept
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  );
}
