import { useEffect, useState } from "react";
import { useAppState } from "@/context/app-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";

export default function DoctorProfile() {
  const { currentUser, doctorProfile, setDoctorProfile } = useAppState();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    async function loadDoctor() {
      if (!currentUser?.id) return;
      try {
        const res = await fetch(`/api/doctors/profile/${currentUser.id}`);
        const json = await res.json();
        if (res.ok && json.data) {
           const d = json.data;
           setForm({
             id: d._id || currentUser.id,
             name: d.name || "Dr. Dummy User",
             email: d.email || currentUser.email,
             gender: d.gender || "Other",
             age: d.age || 45,
             phone: d.phone || "800-123-4567",
             hospital: d.hospital || "General Ayurveda Clinic",
             specialty: d.specialty || "Holistic Medicine",
             location: d.location || "Central Station Area",
             licenseNo: d.licenseNo || "MD-123-XYZ",
             address: d.address || "1 Medical Way, Suite 100",
             bio: d.bio || "An experienced specialist dedicated to traditional and holistic integrations."
           });
        }
      } catch (err) {
        console.error("Failed to fetch doctor profile", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDoctor();
  }, [currentUser]);

  if (!currentUser) return null;
  if (isLoading) return <div className="p-4 flex items-center justify-center">Loading profile...</div>;
  if (!form) return <div className="p-4 flex items-center justify-center">Profile not found.</div>;


  const onChange = (key: string, value: any) =>
    setForm({ ...form, [key]: value });

  return (
    <div className="space-y-4 p-2 sm:p-4">
      {!currentUser.verified ? (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-r-md flex items-start gap-4">
          <AlertCircle className="h-6 w-6 text-yellow-600 mt-0.5" />
          <div>
            <h3 className="text-yellow-800 font-semibold mb-1">Your account is pending verification</h3>
            <p className="text-yellow-700 text-sm">
              You cannot access the patient dashboard or consult patients until our team manually verifies your medical license. This usually takes 24-48 hours.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            className="gap-2"
            onClick={() => navigate("/doctor")}
          >
            <ArrowLeft className="h-4 w-4" /> Back to Doctor Dashboard
          </Button>
        </div>
      )}

      {currentUser.verified && (
        <div className="flex items-center gap-2 px-1 mb-2">
          <CheckCircle2 className="h-5 w-5 text-green-500" />
          <span className="text-sm font-medium text-green-700">Verified Practitioner</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Doctor Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Full Name</Label>
            <Input
              value={form.name}
              onChange={(e) => onChange("name", e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Age</Label>
            <Input
              type="number"
              value={form.age ?? ""}
              onChange={(e) =>
                onChange("age", e.target.value ? Number(e.target.value) : null)
              }
            />
          </div>
          <div>
            <Label className="text-xs">Gender</Label>
            <Select
              value={form.gender || ""}
              onValueChange={(v) => onChange("gender", v || null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">License No.</Label>
            <Input
              value={form.licenseNo}
              onChange={(e) => onChange("licenseNo", e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Hospital/Clinic</Label>
            <Input
              value={form.hospital}
              onChange={(e) => onChange("hospital", e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Specialty</Label>
            <Input
              value={form.specialty}
              onChange={(e) => onChange("specialty", e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input
              value={form.phone}
              onChange={(e) => onChange("phone", e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => onChange("email", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Address</Label>
            <Input
              value={form.address || ""}
              onChange={(e) => onChange("address", e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Bio</Label>
            <Input
              value={form.bio || ""}
              onChange={(e) => onChange("bio", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={async () => {
          if (!form) return;
          try {
             const res = await fetch(`/api/doctors/profile/${form.id}`, {
               method: "PUT",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify(form)
             });
             if (res.ok) {
               setDoctorProfile(form);
               alert("Doctor Profile securely saved!");
             } else {
               alert("Failed to save doctor profile");
             }
          } catch(e) {
             console.error("error saving doctor profile", e);
             alert("Error occurred saving to Database.");
          }
        }}>
          Save Changes
        </Button>
      </div>
    </div>
  );
}
