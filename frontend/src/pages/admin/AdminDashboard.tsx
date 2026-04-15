import React, { useEffect, useState } from "react";
import { useAppState } from "@/context/app-state";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Doctor = {
  _id: string;
  name: string;
  email: string;
  hospital: string;
  licenseNo: string;
  stateMedicalCouncil: string;
  registrationYear: number;
  phone: string;
  verified: boolean;
};

export default function AdminDashboard() {
  const { currentUser } = useAppState();
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const fetchPendingDoctors = async () => {
    try {
      const token = localStorage.getItem("app:token");
      const res = await fetch("/api/admin/all-doctors", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        console.log("[DEBUG ADMIN] Doctors fetched from backend:", data.doctors);
        setDoctors(data.doctors);
      }
    } catch (err) {
      console.error("Failed to fetch doctors", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingDoctors();
  }, []);

  const handleVerify = async (id: string) => {
    setVerifyingId(id);
    try {
      const token = localStorage.getItem("app:token");
      const res = await fetch(`/api/admin/verify-doctor/${id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.ok) {
        toast({ title: "Doctor Verified Successfully!" });
        // Refresh the whole list to show updated status
        fetchPendingDoctors();
      } else {
        toast({ title: "Failed to verify doctor", variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "An error occurred", variant: "destructive" });
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-light text-gray-900 font-serif">Admin Dashboard</h1>
        <p className="text-gray-500">Manage pending doctor verifications</p>
      </div>

      <div className="space-y-12">
        {/* Pending Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
            <h2 className="text-xl font-medium text-gray-800">Pending Verification ({doctors.filter(d => !d.verified).length})</h2>
          </div>
          
          {doctors.filter(d => !d.verified).length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-200 p-8 text-center">
              <p className="text-gray-400">No pending doctors.</p>
            </div>
          ) : (
            <div className="grid gap-6">
              {doctors.filter(d => !d.verified).map(doctor => (
                <DoctorCard key={doctor._id} doctor={doctor} onVerify={handleVerify} verifyingId={verifyingId} />
              ))}
            </div>
          )}
        </section>

        {/* Verified Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 bg-green-500 rounded-full" />
            <h2 className="text-xl font-medium text-gray-800">Verified Practitioners ({doctors.filter(d => d.verified).length})</h2>
          </div>
          
          {doctors.filter(d => d.verified).length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-200 p-8 text-center text-gray-400">
              No verified doctors yet.
            </div>
          ) : (
            <div className="grid gap-6 opacity-80">
              {doctors.filter(d => d.verified).map(doctor => (
                <DoctorCard key={doctor._id} doctor={doctor} onVerify={handleVerify} verifyingId={verifyingId} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function DoctorCard({ doctor, onVerify, verifyingId }: { doctor: Doctor, onVerify: (id: string) => void, verifyingId: string | null }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-bold text-gray-900">{doctor.name}</h3>
          <span className={cn(
            "px-3 py-1 text-xs font-medium rounded-full",
            doctor.verified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
          )}>
            {doctor.verified ? "Verified" : "Pending"}
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 mt-4">
          <div>
            <p><b>Email:</b> {doctor.email}</p>
            <p><b>Phone:</b> {doctor.phone || "N/A"}</p>
            <p><b>Hospital:</b> {doctor.hospital}</p>
          </div>
          <div>
            <p><b>Reg No:</b> <span className="font-mono bg-gray-100 px-1 py-0.5 rounded text-gray-900">{doctor.licenseNo}</span></p>
            <p><b>Council:</b> {doctor.stateMedicalCouncil}</p>
            <p><b>Reg Year:</b> {doctor.registrationYear}</p>
          </div>
        </div>
      </div>

      {!doctor.verified && (
        <div className="flex gap-3 w-full md:w-auto">
          <button
            onClick={() => onVerify(doctor._id)}
            disabled={verifyingId === doctor._id}
            className="flex-1 md:flex-none px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {verifyingId === doctor._id ? (
              <Loader2 className="animate-spin h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Approve Doctor
          </button>
        </div>
      )}
    </div>
  );
}
