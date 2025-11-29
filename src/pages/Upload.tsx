import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { 
  Upload as UploadIcon, 
  CheckCircle, 
  Loader2, 
  FileText, 
  RefreshCw, 
  ArrowLeft, 
  X, 
  Save,
  ImagePlus
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PlayerSelect } from "@/components/PlayerSelect";

const Upload = () => {
  const [searchParams] = useSearchParams();
  const preSelectedTournamentId = searchParams.get("tournamentId");
  
  const navigate = useNavigate();
  const { toast } = useToast();

  // --- State ---
  const [step, setStep] = useState<"details" | "review">("details");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Data State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  
  const [tournamentId, setTournamentId] = useState<string>(preSelectedTournamentId || "");
  const [whitePlayerId, setWhitePlayerId] = useState<number | null>(null);
  const [blackPlayerId, setBlackPlayerId] = useState<number | null>(null);
  const [roundNumber, setRoundNumber] = useState("1");
  const [pgnResult, setPgnResult] = useState("");

  // Fetch Tournaments
  const { data: tournaments } = useQuery({
    queryKey: ["tournaments-list"],
    queryFn: async () => {
      const { data } = await supabase.from("tournaments").select("id, name").order("created_at", { ascending: false });
      return data || [];
    },
  });

  // --- Handlers ---

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreview(null);
    setUploadedImageUrl(null);
  };

  const handleProcess = async () => {
    if (!selectedFile || !whitePlayerId || !blackPlayerId || !tournamentId) {
      toast({ title: "Missing fields", description: "Please fill in all game details and select an image.", variant: "destructive" });
      return;
    }
    
    setIsProcessing(true);

    try {
      // 1. Upload Image
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Not authenticated");
      
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${uuidv4()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('scoresheets').upload(fileName, selectedFile);
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from('scoresheets').getPublicUrl(fileName);
      setUploadedImageUrl(publicUrl); // Save for later

      // 2. Simulate AI Processing
      await new Promise(resolve => setTimeout(resolve, 1500));

      // 3. Generate PGN
      const mockMoves = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3"; 
      const tournamentName = tournaments?.find(t => t.id === Number(tournamentId))?.name || "Unknown Tournament";
      
      const generatedPgn = `[Event "${tournamentName}"]
[Site "Nf3-Pro"]
[Date "${new Date().toISOString().split("T")[0]}"]
[Round "${roundNumber}"]
[White "Player ${whitePlayerId}"]
[Black "Player ${blackPlayerId}"]
[Result "*"]

${mockMoves} *`;

      setPgnResult(generatedPgn);
      setStep("review");

    } catch (error: any) {
      toast({ title: "Processing Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("User not found");
      if (!uploadedImageUrl) throw new Error("Image URL lost. Please retry.");

      const { data, error } = await supabase.from("games").insert({
        tournament_id: Number(tournamentId),
        white_player_id: whitePlayerId,
        black_player_id: blackPlayerId,
        round_number: Number(roundNumber),
        pgn: pgnResult,
        result: "*",
        uploaded_by: user.id,
        scoresheet_url: uploadedImageUrl
      }).select().single();

      if (error) throw error;

      toast({ title: "Game Saved!", description: "Redirecting to game viewer..." });
      navigate(`/game/${data.id}`);

    } catch (error: any) {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header Navigation */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Button variant="ghost" className="pl-0 hover:bg-transparent hover:text-muted-foreground" onClick={() => navigate(-1)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="text-3xl font-bold mt-2">Digitize Scoresheet</h1>
            <p className="text-muted-foreground">Tournament: {tournaments?.find(t => t.id === Number(tournamentId))?.name || "Select below"}</p>
          </div>
          
          {/* Step Indicator */}
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className={step === "details" ? "text-primary" : "text-muted-foreground"}>1. Details</span>
            <Separator orientation="vertical" className="h-4" />
            <span className={step === "review" ? "text-primary" : "text-muted-foreground"}>2. Review</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Game Details Form */}
          <div className="lg:col-span-7 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Game Information</CardTitle>
                <CardDescription>Enter the metadata before processing the image.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tournament</Label>
                    <Select value={tournamentId} onValueChange={setTournamentId} disabled={!!preSelectedTournamentId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {tournaments?.map(t => (
                          <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Round</Label>
                    <Input type="number" value={roundNumber} onChange={e => setRoundNumber(e.target.value)} />
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <PlayerSelect 
                    label="White Player" 
                    value={whitePlayerId} 
                    onChange={setWhitePlayerId} 
                    excludeId={blackPlayerId} 
                  />
                  <PlayerSelect 
                    label="Black Player" 
                    value={blackPlayerId} 
                    onChange={setBlackPlayerId} 
                    excludeId={whitePlayerId} 
                  />
                </div>

              </CardContent>
            </Card>

            {/* PGN Editor (Only visible in Review Step) */}
            {step === "review" && (
              <Card className="border-accent/50 shadow-md animate-in fade-in slide-in-from-bottom-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-accent" />
                    Review Generated PGN
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea 
                    value={pgnResult} 
                    onChange={(e) => setPgnResult(e.target.value)} 
                    className="font-mono text-sm h-[250px] resize-none"
                  />
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setStep("details")} className="flex-1">
                      Back to Edit
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving} className="flex-1">
                      {isSaving ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4" />}
                      Confirm & Save Game
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* RIGHT COLUMN: Image Upload & Preview */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <CardTitle>Scoresheet Image</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-4">
                
                {!preview ? (
                  <div className="flex-1 min-h-[300px] border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-muted-foreground bg-muted/10 hover:bg-muted/20 transition-colors relative cursor-pointer">
                    <input type="file" accept="image/*" onChange={handleFileSelect} className="absolute inset-0 opacity-0 cursor-pointer" />
                    <div className="p-4 bg-background rounded-full mb-3 shadow-sm">
                      <ImagePlus className="h-8 w-8 text-accent" />
                    </div>
                    <p className="font-medium">Click to upload scoresheet</p>
                    <p className="text-xs">Supports JPG, PNG (Max 5MB)</p>
                  </div>
                ) : (
                  <div className="relative rounded-lg overflow-hidden border bg-black/5">
                    <img src={preview} alt="Preview" className="w-full h-auto object-contain" />
                    <Button 
                      size="icon" 
                      variant="destructive" 
                      className="absolute top-2 right-2 h-8 w-8" 
                      onClick={handleClearFile}
                      disabled={step === "review"}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Main Action Button */}
                {step === "details" && (
                  <Button 
                    size="lg" 
                    className="w-full mt-auto" 
                    onClick={handleProcess} 
                    disabled={isProcessing || !preview}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Process Scoresheet
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Upload;