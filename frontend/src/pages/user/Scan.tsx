import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAppState } from "@/context/app-state";
import { toast } from "@/hooks/use-toast";
import { Loader, Camera, Upload, ScanLine, CheckCircle, AlertCircle, Plus } from "lucide-react";

interface FoodAnalysis {
  foodName: string;
  quantity: string;
  nutrients: {
    calories: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  ingredients?: string[];
  ayurvedicAnalysis?: string;
  isSafe?: boolean;
  tags?: string[];
}

export default function Scan() {
  const { currentUser } = useAppState();
  const [code, setCode] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [result, setResult] = useState<FoodAnalysis | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [logging, setLogging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mealType, setMealType] = useState<string>("");
  const [customQuantity, setCustomQuantity] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
    } catch (e) {
      setError(
        "Camera access denied or unavailable. You can still upload an image or enter a barcode.",
      );
      setCameraOn(false);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  useEffect(() => () => stopCamera(), []);

  const captureImage = () => {
    if (cameraOn && videoRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current || document.createElement("canvas");
      canvasRef.current = canvas;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
        const base64Data = imageDataUrl.split(",")[1];
        setImageData(base64Data);
        setFileName("camera-capture.jpg");
        stopCamera();
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          const base64Data = result.split(",")[1];
          setImageData(base64Data);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const scanBarcode = async () => {
    if (!code.trim()) {
      toast({
        title: "Error",
        description: "Please enter a barcode",
        variant: "destructive",
      });
      return;
    }

    setScanning(true);
    setError(null);

    try {
      const response = await fetch("http://localhost:8000/api/scan/barcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode: code.trim(),
          patientId: currentUser?.id,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.foodData) {
          setResult(data.foodData);
          toast({
            title: "Barcode Scanned",
            description: `Found: ${data.foodData.foodName}`,
          });
        } else if (data.foodData) {
          // Handle fallback case when AI is unavailable
          setResult(data.foodData);
          toast({
            title: "Barcode Scanned (Limited Analysis)",
            description: data.message || `Found: ${data.foodData.foodName} (AI analysis unavailable)`,
            variant: "default",
          });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to scan barcode");
      }
    } catch (error: any) {
      console.error("Barcode scan error:", error);
      setError(error.message || "Failed to scan barcode");
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to scan barcode",
        variant: "destructive",
      });
    } finally {
      setScanning(false);
    }
  };

  const scanImage = async () => {
    if (!imageData) {
      toast({
        title: "Error",
        description: "Please capture or upload an image first",
        variant: "destructive",
      });
      return;
    }

    setScanning(true);
    setError(null);

    try {
      const response = await fetch("http://localhost:8000/api/scan/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData,
          patientId: currentUser?.id,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.foodData) {
          setResult(data.foodData);
          toast({
            title: "Image Analyzed",
            description: `Found: ${data.foodData.foodName}`,
          });
        } else if (data.foodData) {
          // Handle fallback case when AI is unavailable
          setResult(data.foodData);
          toast({
            title: "Image Analyzed (Limited Analysis)",
            description: data.message || `Found: ${data.foodData.foodName} (AI analysis unavailable)`,
            variant: "default",
          });
        } else {
          throw new Error("Invalid response format");
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to analyze image");
      }
    } catch (error: any) {
      console.error("Image scan error:", error);
      setError(error.message || "Failed to analyze image");
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze image",
        variant: "destructive",
      });
    } finally {
      setScanning(false);
    }
  };

  const logMeal = async () => {
    if (!result || !mealType) {
      toast({
        title: "Error",
        description: "Please select a meal type and ensure food is analyzed",
        variant: "destructive",
      });
      return;
    }

    setLogging(true);

    try {
      const mealData = {
        patientId: currentUser?.id,
        foodName: result.foodName,
        mealType,
        quantity: customQuantity || result.quantity,
        nutrients: result.nutrients,
        barcode: code || undefined,
        ingredients: result.ingredients,
        ayurvedicAnalysis: result.ayurvedicAnalysis,
        isSafe: result.isSafe,
      };

      const response = await fetch("http://localhost:8000/api/diet-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mealData),
      });

      if (response.ok) {
        toast({
          title: "Meal Logged",
          description: `${result.foodName} has been added to your diet history`,
        });

        // Reset form
        setResult(null);
        setCode("");
        setFileName(null);
        setImageData(null);
        setMealType("");
        setCustomQuantity("");
        setError(null);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to log meal");
      }
    } catch (error: any) {
      console.error("Meal logging error:", error);
      toast({
        title: "Logging Failed",
        description: error.message || "Failed to log meal",
        variant: "destructive",
      });
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-emerald-50 p-4 sm:p-6 overflow-x-hidden">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Food Scanner</h1>
          <p className="text-slate-600">Scan barcodes or upload images to analyze food items and track your nutrition</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Scanning Interface */}
          <div className="space-y-6">
            {/* Barcode Scanner */}
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-semibold text-slate-800">Barcode Scanner</CardTitle>
                    <p className="text-sm text-slate-500 mt-1">Enter or scan a product barcode</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <ScanLine className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex space-x-2">
                    <Input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Enter barcode number"
                      className="flex-1"
                      disabled={scanning}
                    />
                    <Button
                      onClick={scanBarcode}
                      disabled={scanning || !code.trim()}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {scanning ? <Loader className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Image Scanner */}
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-semibold text-slate-800">Image Analysis</CardTitle>
                    <p className="text-sm text-slate-500 mt-1">Upload or capture a food image</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Camera className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Camera/Image Upload */}
                  <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                    {!cameraOn && !imageData ? (
                      <div className="space-y-4">
                        <div className="flex justify-center space-x-3">
                          <Button
                            onClick={startCamera}
                            variant="outline"
                            className="flex items-center gap-2"
                          >
                            <Camera className="h-4 w-4" />
                            Camera
                          </Button>
                          <Button
                            onClick={() => fileInputRef.current?.click()}
                            variant="outline"
                            className="flex items-center gap-2"
                          >
                            <Upload className="h-4 w-4" />
                            Upload
                          </Button>
                        </div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                        <p className="text-xs text-slate-500">Supported formats: JPG, PNG, WebP</p>
                      </div>
                    ) : cameraOn ? (
                      <div className="space-y-4">
                        <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
                          <video
                            ref={videoRef}
                            className="h-full w-full object-cover"
                            muted
                            playsInline
                          />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-16 w-16 rounded-full border-4 border-white/20 flex items-center justify-center">
                              <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse"></div>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-center space-x-3">
                          <Button
                            onClick={captureImage}
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            <Camera className="h-4 w-4 mr-2" />
                            Capture
                          </Button>
                          <Button
                            variant="outline"
                            onClick={stopCamera}
                            className="border-slate-300 hover:bg-slate-50"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : imageData ? (
                      <div className="space-y-4">
                        <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
                          <img
                            src={`data:image/jpeg;base64,${imageData}`}
                            alt="Captured food"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setImageData(null);
                                setFileName(null);
                              }}
                            >
                              ×
                            </Button>
                          </div>
                        </div>
                        <div className="flex justify-center">
                          <Button
                            onClick={scanImage}
                            disabled={scanning}
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            {scanning ? <Loader className="h-4 w-4 animate-spin mr-2" /> : <ScanLine className="h-4 w-4 mr-2" />}
                            Analyze Image
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {fileName && !cameraOn && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      {fileName}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Results & Logging */}
          <div className="space-y-6">
            {/* Analysis Results */}
            {result && (
              <Card className="border-0 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-semibold text-slate-800">Analysis Results</CardTitle>
                      <p className="text-sm text-slate-500 mt-1">Nutritional information and Ayurvedic analysis</p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-6">
                    {/* Food Info */}
                    <div className="bg-slate-50 rounded-lg p-4">
                      <h3 className="font-semibold text-lg text-slate-800 mb-2">{result.foodName}</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-500">Quantity:</span>
                          <span className="ml-2 font-medium">{result.quantity}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Calories:</span>
                          <span className="ml-2 font-medium">{result.nutrients.calories} kcal</span>
                        </div>
                        {result.nutrients.protein && (
                          <div>
                            <span className="text-slate-500">Protein:</span>
                            <span className="ml-2 font-medium">{result.nutrients.protein}g</span>
                          </div>
                        )}
                        {result.nutrients.carbs && (
                          <div>
                            <span className="text-slate-500">Carbs:</span>
                            <span className="ml-2 font-medium">{result.nutrients.carbs}g</span>
                          </div>
                        )}
                        {result.nutrients.fat && (
                          <div>
                            <span className="text-slate-500">Fat:</span>
                            <span className="ml-2 font-medium">{result.nutrients.fat}g</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ayurvedic Analysis */}
                    {result.ayurvedicAnalysis && (
                      <div className="bg-amber-50 rounded-lg p-4">
                        <h4 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          Ayurvedic Analysis
                        </h4>
                        <p className="text-sm text-amber-700">{result.ayurvedicAnalysis}</p>
                      </div>
                    )}

                    {/* Tags */}
                    {result.tags && result.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {result.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* Safety Indicator */}
                    {result.isSafe !== undefined && (
                      <Alert className={result.isSafe ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                        <AlertCircle className={`h-4 w-4 ${result.isSafe ? "text-green-600" : "text-red-600"}`} />
                        <AlertDescription className={result.isSafe ? "text-green-700" : "text-red-700"}>
                          {result.isSafe ? "Generally safe for Ayurvedic diet" : "May not be suitable for Ayurvedic diet"}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Meal Logging */}
            {result && (
              <Card className="border-0 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-semibold text-slate-800">Log Meal</CardTitle>
                      <p className="text-sm text-slate-500 mt-1">Add this food to your diet history</p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Plus className="h-5 w-5 text-purple-600" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="mealType">Meal Type</Label>
                        <Select value={mealType} onValueChange={setMealType}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select meal type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="breakfast">Breakfast</SelectItem>
                            <SelectItem value="lunch">Lunch</SelectItem>
                            <SelectItem value="dinner">Dinner</SelectItem>
                            <SelectItem value="snack">Snack</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="quantity">Quantity (Optional)</Label>
                        <Input
                          id="quantity"
                          value={customQuantity}
                          onChange={(e) => setCustomQuantity(e.target.value)}
                          placeholder={result.quantity}
                        />
                      </div>
                    </div>

                    <Button
                      onClick={logMeal}
                      disabled={logging || !mealType}
                      className="w-full bg-purple-600 hover:bg-purple-700"
                    >
                      {logging ? <Loader className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                      Log Meal
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Error Display */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Instructions */}
            {!result && (
              <Card className="border-0 shadow-lg overflow-hidden">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="h-16 w-16 mx-auto rounded-full bg-slate-100 flex items-center justify-center">
                      <ScanLine className="h-8 w-8 text-slate-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800 mb-2">How to Use</h3>
                      <div className="text-sm text-slate-600 space-y-2">
                        <p>• Enter a barcode number or scan using your camera</p>
                        <p>• Upload a food image for AI analysis</p>
                        <p>• Review nutritional info and Ayurvedic analysis</p>
                        <p>• Log the meal to track your diet</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
